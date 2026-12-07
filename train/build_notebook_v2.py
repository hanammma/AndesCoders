"""Genera train/notebook_v2_kaggle.ipynb a partir de las celdas de abajo.
Uso: python train/build_notebook_v2.py"""
import json
from pathlib import Path

CELLS = [
("md", """# Andes Coders · Modelo v2 (Kaggle, GPU T4)

Entrena el modelo v2 y genera `submission_v2.csv`.

**Cambios frente al v1 (CNN w=128 del starter, 0.473 en el público):**
1. **Ventana temporal de 7 horas** del GFS: t-3 … t+3 (antes solo t-2 … t). El test y el producto tienen las horas siguientes del pronóstico.
2. **Decoder más profundo** en la grilla de 3 km: bloques residuales con dilatación 1, 2 y 4, para ver más relieve.
3. **Pendiente del terreno** (gradiente del DEM) como entrada extra.

**Pasos:** *Settings → Accelerator → GPU T4*, agregar la data de la competencia y *Run all*.
Primero valida (últimas 2 semanas de junio), luego entrena 5 semillas con toda la data y promedia."""),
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
("code", """# ---- Configuración (la que ganó en la validación local) ----
LAGS = __LAGS__      # horas hacia atrás (+) y hacia adelante (-) respecto de t
ARCH = '__ARCH__'
W = 128
EPOCHS = __EPOCHS__
SEEDS = [0, 1, 2, 3, 4]
BS = 32"""),
("code", """hour = lambda t: np.array([int(k[-2:]) for k in t])

def climatology(Y, t):
    h = hour(t)
    return np.stack([Y[h == k].mean(0) for k in range(24)])   # (24,70,35,4)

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

# Grilla WRF dentro de la grilla GFS (para grid_sample), relieve y pendientes
glat, glon, wlat, wlon = st['gfs_lats'], st['gfs_lons'], st['wrf_lats'], st['wrf_lons']
LAT, LON = np.meshgrid(wlat, wlon, indexing='ij')
gy = (LAT - glat[0]) / (glat[-1] - glat[0]) * 2 - 1
gx = (LON - glon[0]) / (glon[-1] - glon[0]) * 2 - 1
demn = (dem - dem.mean()) / dem.std()
dy, dx = np.gradient(demn)
T_ = lambda a: torch.tensor(np.asarray(a), dtype=torch.float32, device=dev)
GRID = T_(np.stack([gx, gy], -1)[None])
DEM = T_(demn[None, None])
SLOPE = T_(np.stack([dy, dx])[None])"""),
("code", """class Res(nn.Module):
    def __init__(self, w, d):
        super().__init__()
        self.c1 = nn.Conv2d(w, w, 3, padding=d, dilation=d)
        self.c2 = nn.Conv2d(w, w, 3, padding=1)
    def forward(self, x):
        return x + self.c2(F.gelu(self.c1(F.gelu(x))))

class Net(nn.Module):
    def __init__(self, w=128, L=7, arch='res'):
        super().__init__()
        self.arch = arch
        self.enc = nn.Sequential(nn.Conv2d(4 * L + 2, w, 3, padding=1), nn.GELU(),
                                 nn.Conv2d(w, w, 3, padding=1), nn.GELU())
        self.static = nn.Parameter(torch.zeros(1, 8, 70, 35))
        extra = 11 if arch == 'res' else 9
        if arch == 'res':
            self.dec = nn.Sequential(nn.Conv2d(w + extra, w, 3, padding=1),
                                     Res(w, 1), Res(w, 2), Res(w, 4), nn.GELU(), nn.Conv2d(w, 4, 1))
        else:
            self.dec = nn.Sequential(nn.Conv2d(w + extra, w, 3, padding=1), nn.GELU(),
                                     nn.Conv2d(w, w, 3, padding=1), nn.GELU(), nn.Conv2d(w, 4, 1))
    def forward(self, x, h):                      # x: (B,L,17,13,4) normalizado, h: (B,) hora UTC
        B = x.shape[0]
        x = x.permute(0, 1, 4, 2, 3).reshape(B, -1, 17, 13)
        a = 2 * np.pi * h / 24
        hh = torch.stack([torch.sin(a), torch.cos(a)], 1)[..., None, None].expand(B, 2, 17, 13)
        f = F.grid_sample(self.enc(torch.cat([x, hh], 1)), GRID.expand(B, -1, -1, -1), align_corners=True)
        parts = [f, DEM.expand(B, -1, -1, -1), self.static.expand(B, -1, -1, -1)]
        if self.arch == 'res':
            parts.append(SLOPE.expand(B, -1, -1, -1))
        return self.dec(torch.cat(parts, 1)).permute(0, 2, 3, 1)   # anomalía normalizada"""),
("code", """def entrenar(idx, seed, norm, epochs=EPOCHS, val_idx=None, val_fn=None):
    mu_x, sd_x, CLIM, ASD = norm
    torch.manual_seed(seed); np.random.seed(seed)
    m = Net(W, len(LAGS), ARCH).to(dev)
    opt = torch.optim.AdamW(m.parameters(), lr=2e-3, weight_decay=1e-4)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=2e-3, total_steps=epochs * int(np.ceil(len(idx) / BS)))
    idx = idx.copy()
    for ep in range(epochs):
        m.train(); np.random.shuffle(idx); t0 = time.time()
        for s in range(0, len(idx), BS):
            b = idx[s:s + BS]
            x = T_((Wtr[b] - mu_x) / sd_x); h = torch.tensor(hour(ttr[b]), device=dev)
            loss = F.mse_loss(m(x, h.float()), (T_(Ytr[b]) - CLIM[h]) / ASD)
            opt.zero_grad(); loss.backward(); opt.step(); sched.step()
        msg = f'semilla {seed} · época {ep + 1:02d} · {time.time() - t0:.0f}s'
        if val_fn is not None:
            msg += f' · val {val_fn(m)}'
        print(msg)
    return m

@torch.no_grad()
def predecir(m, Wx, t, norm, bs=128):
    mu_x, sd_x, CLIM, ASD = norm
    m.eval(); out = []
    for s in range(0, len(Wx), bs):
        x = T_((Wx[s:s + bs] - mu_x) / sd_x); h = torch.tensor(hour(t[s:s + bs]), device=dev)
        out.append((CLIM[h] + m(x, h.float()) * ASD).cpu().numpy())
    return np.concatenate(out)

def normalizacion(mask):
    clim = climatology(Ytr[mask], ttr[mask])
    asd = (Ytr[mask] - clim[hour(ttr[mask])]).std((0, 1, 2))
    return (Xtr[mask].mean((0, 1, 2)), Xtr[mask].std((0, 1, 2)), T_(clim), T_(asd)), clim, asd"""),
("md", """## 1. Validación (opcional, ~5 min en T4)
Misma validación del starter: entrena hasta el 15 de junio y evalúa en la segunda quincena de junio.
Referencia del v1 con este mismo split: ver `REPORTE_PRODUCTO.md`."""),
("code", """VALIDAR = True
if VALIDAR:
    val = ttr >= '2024061600'; trn = ~val
    norm_v, clim_v, _ = normalizacion(trn)
    clim_rmse = np.sqrt(((clim_v[hour(ttr[val])] - Ytr[val]) ** 2).mean(axis=(0, 1, 2)))
    def score(m):
        p = predecir(m, Wtr[val], ttr[val], norm_v)
        r = np.sqrt(((p - Ytr[val]) ** 2).mean(axis=(0, 1, 2)))
        return f'{1 - (r / clim_rmse).mean():.4f} RH/T/U/V {(1 - r / clim_rmse).round(3)}'
    _ = entrenar(np.where(trn)[0], 0, norm_v, val_fn=score)"""),
("md", "## 2. Ensamble final: 5 semillas con toda la data"),
("code", """todo = np.ones(len(ttr), bool)
norm_f, clim_f, asd_f = normalizacion(todo)
os.makedirs('models', exist_ok=True)
np.savez('models/norm_v2.npz', mu_x=norm_f[0], sd_x=norm_f[1], CLIM=clim_f, ASD=asd_f, dem=dem,
         gfs_lats=glat, gfs_lons=glon, wrf_lats=wlat, wrf_lons=wlon, LAGS=np.array(LAGS))
preds = []
for seed in SEEDS:
    m = entrenar(np.arange(len(ttr)), seed, norm_f)
    torch.save(m.state_dict(), f'models/modelo_v2_s{seed}.pt')
    preds.append(predecir(m, Wte, tte, norm_f))
P = np.mean(preds, 0)
P[..., 0] = np.clip(P[..., 0], 0, 100)   # la humedad real va de 0 a 100 %
print(P.shape)"""),
("code", """sample = pd.read_csv(find('sample_submission.csv'))
pos = {k: i for i, k in enumerate(tte)}
parts = sample['id'].str.split('_', expand=True)
ti = parts[0].map(pos).values; r = parts[1].astype(int).values; c = parts[2].astype(int).values
sub = pd.DataFrame({'id': sample['id']})
for k, v in enumerate(VARS):
    sub[v] = P[ti, r, c, k].round(3)
sub.to_csv('submission_v2.csv', index=False)
print(sub.shape, sub.isna().sum().sum())
sub.head()"""),
("md", """**Después de correrlo:** descarga `submission_v2.csv` y súbelo en *Submit Prediction*.
Descarga también la carpeta `models/` (5 pesos `modelo_v2_s*.pt` + `norm_v2.npz`) y súbela al repo: el producto usa estos mismos pesos."""),
]


def build(lags, arch, epochs, out):
    cells = []
    for kind, src in CELLS:
        src = src.replace("__LAGS__", str(lags)).replace("__ARCH__", arch).replace("__EPOCHS__", str(epochs))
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
    import sys
    lags = eval(sys.argv[1]) if len(sys.argv) > 1 else [3, 2, 1, 0, -1, -2, -3]
    arch = sys.argv[2] if len(sys.argv) > 2 else "res"
    epochs = int(sys.argv[3]) if len(sys.argv) > 3 else 25
    build(lags, arch, epochs, Path(__file__).parent / "notebook_v2_kaggle.ipynb")
    print("ok")
