"""Entrenamiento final v3 con TODA la data (GFS interpolado + sesgo como punto de partida).
Uso: SEED=0 python final3.py NOMBRE EPOCHS  -> final3/NOMBRE/{modelo_sS.pt, pred_sS.npy, norm.npz}. Reanuda tras reinicios."""
import sys, os, time, re
import numpy as np, pandas as pd, torch, torch.nn as nn, torch.nn.functional as F
NAME, EPOCHS = sys.argv[1], int(sys.argv[2]); FL = set(NAME.split('_')); SEED = int(os.environ.get('SEED', 0))
torch.set_num_threads(4); torch.manual_seed(SEED); np.random.seed(SEED)
D = os.environ.get('QASA_DATA', 'data') + '/'
tr, te, st = np.load(D + 'train.npz'), np.load(D + 'test.npz'), np.load(D + 'static.npz')
Xtr, Ytr, ttr = tr['X'], tr['Y'], tr['times'].astype(str); Xte, tte = te['X'], te['times'].astype(str)
hour = lambda t: np.array([int(k[-2:]) for k in t]); H, Hte = hour(ttr), hour(tte)
LAGS = [3, 2, 1, 0, -1, -2, -3] if 'fut' in FL else [2, 1, 0]; L = len(LAGS)
def windows(X, t, lags):
    ts = pd.to_datetime(t, format='%Y%m%d%H'); pos = {k: i for i, k in enumerate(ts)}
    out = np.empty((len(X), len(lags)) + X.shape[1:], np.float32)
    for i, k in enumerate(ts):
        for j, lag in enumerate(lags):
            idx = pos.get(k - pd.Timedelta(hours=lag)); out[i, j] = X[idx] if idx is not None else X[i]
    return out
W, Wte = windows(Xtr, ttr, LAGS), windows(Xte, tte, LAGS)
glat, glon, wlat, wlon = st['gfs_lats'], st['gfs_lons'], st['wrf_lats'], st['wrf_lons']
LAT, LON = np.meshgrid(wlat, wlon, indexing='ij')
gy = (LAT - glat[0]) / (glat[-1] - glat[0]) * 2 - 1; gx = (LON - glon[0]) / (glon[-1] - glon[0]) * 2 - 1
GRID = torch.tensor(np.stack([gx, gy], -1)[None], dtype=torch.float32)
dem = st['dem']; demn = (dem - dem.mean()) / dem.std(); DEMt = torch.tensor(demn, dtype=torch.float32)[None, None]
def up(X):
    x = torch.tensor(X, dtype=torch.float32).permute(0, 3, 1, 2)
    return F.grid_sample(x, GRID.expand(len(x), -1, -1, -1), align_corners=True).permute(0, 2, 3, 1).numpy()
Xup, Xup_te = up(Xtr), up(Xte)
B = np.stack([(Ytr - Xup)[H == k].astype(np.float64).mean(0) for k in range(24)]).astype(np.float32)
BASE, BASE_te = Xup + B[H], Xup_te + B[Hte]
asd = (Ytr - BASE).std((0, 1, 2)); mu_x = Xtr.mean((0, 1, 2)); sd_x = Xtr.std((0, 1, 2))
T = lambda a: torch.tensor(np.asarray(a), dtype=torch.float32); ASD = T(asd)
class Net(nn.Module):
    def __init__(s, w=128):
        super().__init__()
        s.enc = nn.Sequential(nn.Conv2d(4 * L + 2, w, 3, padding=1), nn.GELU(), nn.Conv2d(w, w, 3, padding=1), nn.GELU())
        s.static = nn.Parameter(torch.zeros(1, 8, 70, 35))
        s.dec = nn.Sequential(nn.Conv2d(w + 9 + (4 if 'skip' in FL else 0), w, 3, padding=1), nn.GELU(), nn.Conv2d(w, w, 3, padding=1), nn.GELU(), nn.Conv2d(w, 4, 1))
    def forward(s, x, h):
        B_ = x.shape[0]; x = x.permute(0, 1, 4, 2, 3).reshape(B_, -1, 17, 13)
        a = 2 * np.pi * h / 24; sc = torch.stack([torch.sin(a), torch.cos(a)], 1)[..., None, None]
        f = F.grid_sample(s.enc(torch.cat([x, sc.expand(B_, 2, 17, 13)], 1)), GRID.expand(B_, -1, -1, -1), align_corners=True)
        parts = [f, DEMt.expand(B_, -1, -1, -1), s.static.expand(B_, -1, -1, -1)]
        if 'skip' in FL: parts.append(s.xup)
        return s.dec(torch.cat(parts, 1)).permute(0, 2, 3, 1)
itr = np.arange(len(ttr))
rw = [int(f[2:]) for f in FL if re.fullmatch(r'rw\d+', f)]
if rw:
    ts = pd.to_datetime(ttr, format='%Y%m%d%H'); age = (ts.max() - ts).total_seconds().values / 86400
    pw = 0.5 ** (age / rw[0]); pw /= pw.sum()
WID = next((int(f[1:]) for f in FL if re.fullmatch(r'w\d+', f)), 128)
m = Net(WID); opt = torch.optim.AdamW(m.parameters(), lr=2e-3, weight_decay=1e-4)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=2e-3, total_steps=EPOCHS * int(np.ceil(len(itr) / 32)))
out = f'final3/{NAME}'; os.makedirs(out, exist_ok=True); CK = f'{out}/ckpt_s{SEED}.pt'; ep0 = 0
if os.path.exists(CK):
    ck = torch.load(CK, map_location='cpu', weights_only=False)
    m.load_state_dict(ck['m']); opt.load_state_dict(ck['opt']); sched.load_state_dict(ck['sched'])
    np.random.set_state(ck['np']); torch.set_rng_state(ck['torch']); ep0 = ck['ep']
    print(f'reanudo {NAME} s{SEED} desde ep{ep0}', flush=True)
# Solo predecir: si PESOS apunta a una carpeta con modelo_s{SEED}.pt, se cargan esos pesos y no se entrena.
_P = os.environ.get('PESOS')
if _P and os.path.exists(f'{_P}/modelo_s{SEED}.pt'):
    m.load_state_dict(torch.load(f'{_P}/modelo_s{SEED}.pt', map_location='cpu')); ep0 = EPOCHS
    print(f'pesos guardados: {_P}/modelo_s{SEED}.pt (sin entrenar)', flush=True)
for ep in range(ep0, EPOCHS):
    m.train(); t0 = time.time()
    order = np.random.choice(itr, len(itr), p=pw) if rw else np.random.permutation(itr)
    for s in range(0, len(order), 32):
        b = order[s:s+32]
        if 'skip' in FL: m.xup = T((Xup[b] - mu_x) / sd_x).permute(0, 3, 1, 2)
        loss = ((m(T((W[b] - mu_x) / sd_x), T(H[b])) - T((Ytr[b] - BASE[b]) / asd)) ** 2).mean()
        opt.zero_grad(); loss.backward(); opt.step(); sched.step()
    torch.save({'m': m.state_dict(), 'opt': opt.state_dict(), 'sched': sched.state_dict(), 'np': np.random.get_state(),
                'torch': torch.get_rng_state(), 'ep': ep + 1}, CK + '.tmp'); os.replace(CK + '.tmp', CK)
    print(f'final3 {NAME} s{SEED} ep{ep+1:02d} {time.time()-t0:.0f}s', flush=True)
m.eval(); P = []
with torch.no_grad():
    for s in range(0, len(Wte), 128):
        if 'skip' in FL: m.xup = T((Xup_te[s:s+128] - mu_x) / sd_x).permute(0, 3, 1, 2)
        P.append(BASE_te[s:s+128] + (m(T((Wte[s:s+128] - mu_x) / sd_x), T(Hte[s:s+128])) * ASD).numpy())
P = np.concatenate(P)
torch.save(m.state_dict(), f'{out}/modelo_s{SEED}.pt'); np.save(f'{out}/pred_s{SEED}.npy', P.astype(np.float32))
np.savez(f'{out}/norm.npz', mu_x=mu_x, sd_x=sd_x, B=B, ASD=asd, dem=dem, gfs_lats=glat, gfs_lons=glon,
         wrf_lats=wlat, wrf_lons=wlon, LAGS=np.array(LAGS), FLAGS=np.array(sorted(FL)))
print(f'FINAL_OK {NAME} s{SEED}', flush=True)
