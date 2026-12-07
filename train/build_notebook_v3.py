"""Genera train/notebook_v3_kaggle.ipynb (modelo v3: parte del GFS interpolado, no de la climatología).
Uso: python train/build_notebook_v3.py"""
import json
from pathlib import Path

CELLS = [
("md", """# Andes Coders · Modelo v3 (Kaggle, GPU T4)

Entrena el modelo v3 y genera `submission_v3.csv`.

**La idea:** el puntaje 0 de Kaggle es la climatología de febrero a junio, pero el test es julio-agosto (época seca).
El v1/v2 partía de esa climatología y la red aprendía la diferencia; en julio ese punto de partida está muy lejos.
El v3 parte del **GFS de esa misma hora llevado a 3 km (interpolación bilineal) + el sesgo medio WRF−GFS de esa hora**,
y la red aprende la corrección. Si el GFS dice "más seco", el punto de partida ya es más seco.

Validación tipo "mes siguiente" (entrena hasta mayo, evalúa todo junio): v1 0.3488 → **v3 0.3737**.

**Pasos:** *Settings → Accelerator → GPU T4*, agregar la data de la competencia y *Run all*.
Para probar variantes cambia solo la celda de configuración."""),
("code", """import glob, os, time
import numpy as np, pandas as pd
import torch, torch.nn as nn, torch.nn.functional as F

def find(name):
    hits = glob.glob(f'/kaggle/input/**/{name}', recursive=True) + glob.glob(f'**/{name}', recursive=True)
    assert hits, f'No encuentro {name}'
    return hits[0]

tr, te, st = np.load(find('train.npz')), np.load(find('test.npz')), np.load(find('static.npz'))
Xtr, Ytr, ttr = tr['X'], tr['Y'], tr['times'].astype(str)
Xte, tte = te['X'], te['times'].astype(str)
dem = st['dem']
VARS = ['RH', 'T', 'U', 'V']
dev = 'cuda' if torch.cuda.is_available() else 'cpu'
print(dev, Xtr.shape, Ytr.shape, Xte.shape)"""),
("code", """# ---- Configuración ----
LAGS = [2, 1, 0]     # horas del GFS hacia atrás respecto de t
W = 128              # ancho de la red (prueba 192 o 256 con GPU)
EPOCHS = 25
SEEDS = [0, 1, 2, 3, 4]
BS = 32
VALIDAR = True       # primero valida: entrena hasta mayo y evalúa todo junio"""),
("code", """hour = lambda t: np.array([int(k[-2:]) for k in t])
Htr, Hte = hour(ttr), hour(tte)

def windows(X, t, lags):
    ts = pd.to_datetime(t, format='%Y%m%d%H')
    pos = {k: i for i, k in enumerate(ts)}
    out = np.empty((len(X), len(lags)) + X.shape[1:], np.float32)
    for i, k in enumerate(ts):
        for j, lag in enumerate(lags):
            idx = pos.get(k - pd.Timedelta(hours=lag))
            out[i, j] = X[idx] if idx is not None else X[i]   # hueco: repite la hora actual
    return out

Wtr, Wte = windows(Xtr, ttr, LAGS), windows(Xte, tte, LAGS)

# Grilla WRF (3 km) dentro de la grilla GFS (27 km), para grid_sample
glat, glon, wlat, wlon = st['gfs_lats'], st['gfs_lons'], st['wrf_lats'], st['wrf_lons']
LAT, LON = np.meshgrid(wlat, wlon, indexing='ij')
gy = (LAT - glat[0]) / (glat[-1] - glat[0]) * 2 - 1
gx = (LON - glon[0]) / (glon[-1] - glon[0]) * 2 - 1
GRID_cpu = torch.tensor(np.stack([gx, gy], -1)[None], dtype=torch.float32)
T_ = lambda a: torch.tensor(np.asarray(a), dtype=torch.float32, device=dev)
GRID = GRID_cpu.to(dev)
DEM = T_((dem - dem.mean()) / dem.std())[None, None]

def up(X):
    # GFS (N,17,13,4) -> grilla de 3 km (N,70,35,4), interpolación bilineal
    x = torch.tensor(X, dtype=torch.float32).permute(0, 3, 1, 2)
    return F.grid_sample(x, GRID_cpu.expand(len(x), -1, -1, -1), align_corners=True).permute(0, 2, 3, 1).numpy()

Xup_tr, Xup_te = up(Xtr), up(Xte)"""),
("code", """def normalizacion(idx):
    # Punto de partida = GFS interpolado + sesgo medio (WRF - GFS) por hora y píxel
    B = np.stack([(Ytr[idx] - Xup_tr[idx])[Htr[idx] == k].astype(np.float64).mean(0) for k in range(24)]).astype(np.float32)
    base_tr = Xup_tr + B[Htr]
    asd = (Ytr[idx] - base_tr[idx]).std((0, 1, 2))
    mu_x, sd_x = Xtr[idx].mean((0, 1, 2)), Xtr[idx].std((0, 1, 2))
    return dict(B=B, base_tr=base_tr, asd=asd, mu_x=mu_x, sd_x=sd_x)

class Net(nn.Module):
    def __init__(self, w=128, L=3):
        super().__init__()
        self.enc = nn.Sequential(nn.Conv2d(4 * L + 2, w, 3, padding=1), nn.GELU(),
                                 nn.Conv2d(w, w, 3, padding=1), nn.GELU())
        self.static = nn.Parameter(torch.zeros(1, 8, 70, 35))
        self.dec = nn.Sequential(nn.Conv2d(w + 9, w, 3, padding=1), nn.GELU(),
                                 nn.Conv2d(w, w, 3, padding=1), nn.GELU(), nn.Conv2d(w, 4, 1))
    def forward(self, x, h):                      # x: (B,L,17,13,4) normalizado, h: (B,) hora UTC
        B = x.shape[0]
        x = x.permute(0, 1, 4, 2, 3).reshape(B, -1, 17, 13)
        a = 2 * np.pi * h / 24
        hh = torch.stack([torch.sin(a), torch.cos(a)], 1)[..., None, None].expand(B, 2, 17, 13)
        f = F.grid_sample(self.enc(torch.cat([x, hh], 1)), GRID.expand(B, -1, -1, -1), align_corners=True)
        f = torch.cat([f, DEM.expand(B, -1, -1, -1), self.static.expand(B, -1, -1, -1)], 1)
        return self.dec(f).permute(0, 2, 3, 1)   # corrección normalizada sobre el punto de partida

def entrenar(idx, seed, nz, epochs=EPOCHS, val_fn=None):
    torch.manual_seed(seed); np.random.seed(seed)
    m = Net(W, len(LAGS)).to(dev)
    opt = torch.optim.AdamW(m.parameters(), lr=2e-3, weight_decay=1e-4)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=2e-3, total_steps=epochs * int(np.ceil(len(idx) / BS)))
    ASD = T_(nz['asd']); idx = idx.copy()
    for ep in range(epochs):
        m.train(); np.random.shuffle(idx); t0 = time.time()
        for s in range(0, len(idx), BS):
            b = idx[s:s + BS]
            x = T_((Wtr[b] - nz['mu_x']) / nz['sd_x']); h = T_(Htr[b])
            y = T_((Ytr[b] - nz['base_tr'][b]) / nz['asd'])
            loss = F.mse_loss(m(x, h), y)
            opt.zero_grad(); loss.backward(); opt.step(); sched.step()
        msg = f'semilla {seed} · época {ep + 1:02d} · {time.time() - t0:.0f}s'
        if val_fn is not None and (ep % 5 == 4 or ep == epochs - 1):
            msg += f' · val {val_fn(m)}'
        print(msg)
    return m

@torch.no_grad()
def predecir(m, Wx, H, base, nz, bs=128):
    m.eval(); out = []; ASD = T_(nz['asd'])
    for s in range(0, len(Wx), bs):
        x = T_((Wx[s:s + bs] - nz['mu_x']) / nz['sd_x']); h = T_(H[s:s + bs])
        out.append((T_(base[s:s + bs]) + m(x, h) * ASD).cpu().numpy())
    P = np.concatenate(out)
    P[..., 0] = np.clip(P[..., 0], 0, 100)   # la humedad real va de 0 a 100 %
    return P"""),
("md", """## 1. Validación tipo "mes siguiente"
Entrena hasta el 31 de mayo y evalúa todo junio, con la climatología de entrenamiento como puntaje 0 (igual que Kaggle).
Referencias en CPU con 12 épocas: v1 0.3488 · v3 0.3737."""),
("code", """if VALIDAR:
    val = ttr >= '2024060100'; trn = ~val
    nz_v = normalizacion(trn)
    clim = np.stack([Ytr[trn & (Htr == k)].astype(np.float64).mean(0) for k in range(24)])
    clim_rmse = np.sqrt(((clim[Htr[val]] - Ytr[val]) ** 2).mean(axis=(0, 1, 2)))
    def score(m):
        p = predecir(m, Wtr[val], Htr[val], nz_v['base_tr'][val], nz_v)
        r = np.sqrt(((p - Ytr[val]) ** 2).mean(axis=(0, 1, 2)))
        return f'{1 - (r / clim_rmse).mean():.4f} RH/T/U/V {(1 - r / clim_rmse).round(3)}'
    _ = entrenar(np.where(trn)[0], 0, nz_v, val_fn=score)"""),
("md", "## 2. Ensamble final: varias semillas con toda la data"),
("code", """todo = np.arange(len(ttr))
nz = normalizacion(todo)
base_te = Xup_te + nz['B'][Hte]
os.makedirs('models', exist_ok=True)
np.savez('models/norm_v3.npz', mu_x=nz['mu_x'], sd_x=nz['sd_x'], B=nz['B'], ASD=nz['asd'], dem=dem,
         gfs_lats=glat, gfs_lons=glon, wrf_lats=wlat, wrf_lons=wlon, LAGS=np.array(LAGS))
preds = []
for seed in SEEDS:
    m = entrenar(todo, seed, nz)
    torch.save(m.state_dict(), f'models/modelo_v3_s{seed}.pt')
    preds.append(predecir(m, Wte, Hte, base_te, nz))
    np.save(f'pred_v3_s{seed}.npy', preds[-1].astype(np.float32))
P = np.mean(preds, 0)
print(P.shape)"""),
("code", """sample = pd.read_csv(find('sample_submission.csv'))
pos = {k: i for i, k in enumerate(tte)}
parts = sample['id'].str.split('_', expand=True)
ti = parts[0].map(pos).values; r = parts[1].astype(int).values; c = parts[2].astype(int).values
sub = pd.DataFrame({'id': sample['id']})
for k, v in enumerate(VARS):
    sub[v] = P[ti, r, c, k].astype(np.float64).round(3)
sub.to_csv('submission_v3.csv', index=False)
print(sub.shape, sub.isna().sum().sum())
sub.head()"""),
("md", """**Después de correrlo:** descarga `submission_v3.csv` y súbelo en *Submit Prediction*.
Descarga también `models/` (pesos `modelo_v3_s*.pt` + `norm_v3.npz`) y los `pred_v3_s*.npy`: sirven para ensamblar con otras corridas."""),
]


def build(out):
    cells = []
    for kind, src in CELLS:
        lines = [l + "\n" for l in src.split("\n")]
        lines[-1] = lines[-1].rstrip("\n")
        if kind == "md":
            cells.append({"cell_type": "markdown", "metadata": {}, "source": lines})
        else:
            cells.append({"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [], "source": lines})
    nb = {"cells": cells, "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
                                       "language_info": {"name": "python"}}, "nbformat": 4, "nbformat_minor": 5}
    Path(out).write_text(json.dumps(nb, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    build(Path(__file__).parent / "notebook_v3_kaggle.ipynb")
    print("ok")
