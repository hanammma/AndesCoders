"""Experimentos v2. Uso: python exp2.py NOMBRE [EPOCHS]
Banderas en NOMBRE (separadas por _): fut, res, hr, skip, d8, ema, wv
Guarda predicciones de validación en preds/NOMBRE.npy para evaluar ensambles."""
import sys, time, os, copy
import numpy as np, pandas as pd, torch, torch.nn as nn, torch.nn.functional as F

NAME = sys.argv[1]; EPOCHS = int(sys.argv[2]) if len(sys.argv) > 2 else 12
FL = set(NAME.split('_'))
SEED = int(os.environ.get('SEED', 0))
D = os.environ.get('QASA_DATA', 'data') + '/'
torch.set_num_threads(int(os.environ.get('THREADS', 4))); torch.manual_seed(SEED); np.random.seed(SEED)
tr, st = np.load(D + 'train.npz'), np.load(D + 'static.npz')
Xtr, Ytr, ttr = tr['X'], tr['Y'], tr['times'].astype(str)
dem = st['dem']
hour = lambda t: np.array([int(k[-2:]) for k in t])
val = ttr >= '2024061600'; trn = ~val

def climatology(Y, t):
    h = hour(t); return np.stack([Y[h == k].mean(0) for k in range(24)])
clim = climatology(Ytr[trn], ttr[trn])
clim_rmse_val = np.sqrt(((clim[hour(ttr[val])] - Ytr[val]) ** 2).mean(axis=(0, 1, 2)))
def local_score(p, y):
    r = np.sqrt(((p - y) ** 2).mean(axis=(0, 1, 2))); return 1 - (r / clim_rmse_val).mean(), (1 - r / clim_rmse_val).round(3)

LAGS = [3, 2, 1, 0, -1, -2, -3] if 'fut' in FL else [2, 1, 0]
I0 = LAGS.index(0)
def windows(X, t, lags):
    ts = pd.to_datetime(t, format='%Y%m%d%H'); pos = {k: i for i, k in enumerate(ts)}
    out = np.empty((len(X), len(lags)) + X.shape[1:], np.float32)
    for i, k in enumerate(ts):
        for j, lag in enumerate(lags):
            idx = pos.get(k - pd.Timedelta(hours=lag)); out[i, j] = X[idx] if idx is not None else X[i]
    return out
L = len(LAGS)
W = windows(Xtr, ttr, LAGS)
mu_x = Xtr[trn].mean((0, 1, 2)); sd_x = Xtr[trn].std((0, 1, 2))
asd = (Ytr[trn] - clim[hour(ttr[trn])]).std((0, 1, 2))
glat, glon, wlat, wlon = st['gfs_lats'], st['gfs_lons'], st['wrf_lats'], st['wrf_lons']
LAT, LON = np.meshgrid(wlat, wlon, indexing='ij')
gy = (LAT - glat[0]) / (glat[-1] - glat[0]) * 2 - 1; gx = (LON - glon[0]) / (glon[-1] - glon[0]) * 2 - 1
GRID = torch.tensor(np.stack([gx, gy], -1)[None], dtype=torch.float32)
demn = (dem - dem.mean()) / dem.std()
DEMt = torch.tensor(demn, dtype=torch.float32)[None, None]
dy, dx = np.gradient(demn)
SLOPE = torch.tensor(np.stack([dy, dx]), dtype=torch.float32)[None]

class Res(nn.Module):
    def __init__(s, w, d): super().__init__(); s.c1 = nn.Conv2d(w, w, 3, padding=d, dilation=d); s.c2 = nn.Conv2d(w, w, 3, padding=1)
    def forward(s, x): return x + s.c2(F.gelu(s.c1(F.gelu(x))))

class Net(nn.Module):
    def __init__(s, w=128):
        super().__init__()
        s.enc = nn.Sequential(nn.Conv2d(4 * L + 2, w, 3, padding=1), nn.GELU(), nn.Conv2d(w, w, 3, padding=1), nn.GELU())
        s.static = nn.Parameter(torch.zeros(1, 8, 70, 35))
        extra = 9 + (2 if 'res' in FL else 0) + (2 if 'hr' in FL else 0) + (4 if 'skip' in FL else 0)
        if 'res' in FL:
            blocks = [Res(w, 1), Res(w, 2), Res(w, 4)] + ([Res(w, 8)] if 'd8' in FL else [])
            s.dec = nn.Sequential(nn.Conv2d(w + extra, w, 3, padding=1), *blocks, nn.GELU(), nn.Conv2d(w, 4, 1))
        else:
            s.dec = nn.Sequential(nn.Conv2d(w + extra, w, 3, padding=1), nn.GELU(), nn.Conv2d(w, w, 3, padding=1), nn.GELU(), nn.Conv2d(w, 4, 1))
    def forward(s, x, h):
        B = x.shape[0]
        xt = x[:, I0].permute(0, 3, 1, 2)                         # (B,4,17,13) hora t normalizada
        x = x.permute(0, 1, 4, 2, 3).reshape(B, -1, 17, 13)
        a = 2 * np.pi * h / 24; sc = torch.stack([torch.sin(a), torch.cos(a)], 1)[..., None, None]
        f = F.grid_sample(s.enc(torch.cat([x, sc.expand(B, 2, 17, 13)], 1)), GRID.expand(B, -1, -1, -1), align_corners=True)
        parts = [f, DEMt.expand(B, -1, -1, -1), s.static.expand(B, -1, -1, -1)]
        if 'res' in FL: parts.append(SLOPE.expand(B, -1, -1, -1))
        if 'hr' in FL: parts.append(sc.expand(B, 2, 70, 35))
        if 'skip' in FL: parts.append(F.grid_sample(xt, GRID.expand(B, -1, -1, -1), align_corners=True))
        return s.dec(torch.cat(parts, 1)).permute(0, 2, 3, 1)

T = lambda a: torch.tensor(a, dtype=torch.float32)
CLIM, ASD = T(clim), T(asd)
LW = T([1, 1, 1.5, 1.5]) if 'wv' in FL else T([1, 1, 1, 1])
def prep(w, t): return T((w - mu_x) / sd_x), torch.tensor(hour(t))
def predict(m, w, t):
    m.eval(); o = []
    with torch.no_grad():
        for s in range(0, len(w), 128):
            x, h = prep(w[s:s+128], t[s:s+128]); o.append((CLIM[h] + m(x, h.float()) * ASD).numpy())
    return np.concatenate(o)

m = Net()
ema = copy.deepcopy(m) if 'ema' in FL else None
opt = torch.optim.AdamW(m.parameters(), lr=2e-3, weight_decay=1e-4)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=2e-3, total_steps=EPOCHS * int(np.ceil(trn.sum() / 32)))
itr = np.where(trn)[0]; best = -9
for ep in range(EPOCHS):
    m.train(); np.random.shuffle(itr); t0 = time.time()
    for s in range(0, len(itr), 32):
        b = itr[s:s+32]; x, h = prep(W[b], ttr[b])
        loss = (((m(x, h.float()) - (T(Ytr[b]) - CLIM[h]) / ASD) ** 2) * LW).mean()
        opt.zero_grad(); loss.backward(); opt.step(); sched.step()
        if ema is not None:
            with torch.no_grad():
                for pe, pm in zip(ema.parameters(), m.parameters()): pe.mul_(0.995).add_(pm, alpha=0.005)
    ev = ema if ema is not None else m
    P = predict(ev, W[val], ttr[val])
    sc, pv = local_score(P, Ytr[val]); best = max(best, sc)
    print(f'{NAME} ep{ep+1:02d} val {sc:.4f} RH/T/U/V {pv} {time.time()-t0:.0f}s', flush=True)
os.makedirs('preds', exist_ok=True)
np.save(f'preds/{NAME}_s{SEED}.npy', P.astype(np.float32))
print(f'RESULT {NAME} best {best:.4f} last {sc:.4f} {pv}', flush=True)
