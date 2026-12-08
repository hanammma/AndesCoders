"""Entrenamiento final con TODA la data y predicción del test, una semilla por llamada.
Uso: SEED=0 python final.py NOMBRE EPOCHS   -> final/NOMBRE/modelo_s{SEED}.pt, pred_s{SEED}.npy, norm.npz
Reusa la arquitectura de exp2.py (mismas banderas)."""
import sys, os, time, copy
import numpy as np, torch, torch.nn.functional as F

NAME, EPOCHS = sys.argv[1], int(sys.argv[2])
sys.argv = ['exp2.py', NAME, '1']
# Importa definiciones de exp2 sin ejecutar su entrenamiento: se corta antes de 'm = Net()'.
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'exp2.py')).read().split('\nm = Net()')[0]
g = {'__file__': 'exp2.py'}; exec(src, g)
np_, torch_ = g['np'], g['torch']
SEED = int(os.environ.get('SEED', 0)); torch.manual_seed(SEED); np.random.seed(SEED)
Xtr, Ytr, ttr, hour, windows, LAGS = g['Xtr'], g['Ytr'], g['ttr'], g['hour'], g['windows'], g['LAGS']

# Normalización con TODA la data (se sobreescribe en el módulo de exp2)
clim = g['climatology'](Ytr, ttr)
g['mu_x'] = Xtr.mean((0, 1, 2)); g['sd_x'] = Xtr.std((0, 1, 2))
asd = (Ytr - clim[hour(ttr)]).std((0, 1, 2))
g['CLIM'], g['ASD'] = g['T'](clim), g['T'](asd)
T, prep, predict, W, FL = g['T'], g['prep'], g['predict'], g['W'], g['FL']

m = g['Net']()
ema = copy.deepcopy(m) if 'ema' in FL else None
opt = torch.optim.AdamW(m.parameters(), lr=2e-3, weight_decay=1e-4)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=2e-3, total_steps=EPOCHS * int(np.ceil(len(ttr) / 32)))
itr = np.arange(len(ttr))
out = f'final/{NAME}'; os.makedirs(out, exist_ok=True)
CK = f'{out}/ckpt_s{SEED}.pt'; ep0 = 0
if os.path.exists(CK):  # reanuda tras un reinicio del servidor
    ck = torch.load(CK, map_location='cpu', weights_only=False)
    m.load_state_dict(ck['m']); opt.load_state_dict(ck['opt']); sched.load_state_dict(ck['sched'])
    if ema is not None: ema.load_state_dict(ck['ema'])
    np.random.set_state(ck['np']); torch.set_rng_state(ck['torch']); ep0 = ck['ep']
    print(f'reanudo {NAME} s{SEED} desde ep{ep0}', flush=True)
# Solo predecir: si PESOS apunta a una carpeta con modelo_s{SEED}.pt, se cargan esos pesos y no se entrena.
_P = os.environ.get('PESOS')
if _P and os.path.exists(f'{_P}/modelo_s{SEED}.pt'):
    m.load_state_dict(torch.load(f'{_P}/modelo_s{SEED}.pt', map_location='cpu')); ep0 = EPOCHS
    print(f'pesos guardados: {_P}/modelo_s{SEED}.pt (sin entrenar)', flush=True)
for ep in range(ep0, EPOCHS):
    m.train(); np.random.shuffle(itr); t0 = time.time()
    for s in range(0, len(itr), 32):
        b = itr[s:s+32]; x, h = prep(W[b], ttr[b])
        loss = (((m(x, h.float()) - (T(Ytr[b]) - g['CLIM'][h]) / g['ASD']) ** 2) * g['LW']).mean()
        opt.zero_grad(); loss.backward(); opt.step(); sched.step()
        if ema is not None:
            with torch.no_grad():
                for pe, pm in zip(ema.parameters(), m.parameters()): pe.mul_(0.995).add_(pm, alpha=0.005)
    torch.save({'m': m.state_dict(), 'opt': opt.state_dict(), 'sched': sched.state_dict(),
                'ema': ema.state_dict() if ema is not None else None, 'np': np.random.get_state(),
                'torch': torch.get_rng_state(), 'ep': ep + 1}, CK + '.tmp'); os.replace(CK + '.tmp', CK)
    print(f'final {NAME} s{SEED} ep{ep+1:02d} {time.time()-t0:.0f}s', flush=True)
fin = ema if ema is not None else m

te = np.load(g['D'] + 'test.npz'); Xte, tte = te['X'], te['times'].astype(str)
P = predict(fin, windows(Xte, tte, LAGS), tte)
torch.save(fin.state_dict(), f'{out}/modelo_s{SEED}.pt')
np.save(f'{out}/pred_s{SEED}.npy', P.astype(np.float32))
st = np.load(g['D'] + 'static.npz')
np.savez(f'{out}/norm.npz', mu_x=g['mu_x'], sd_x=g['sd_x'], CLIM=clim, ASD=asd, dem=st['dem'],
         gfs_lats=st['gfs_lats'], gfs_lons=st['gfs_lons'], wrf_lats=st['wrf_lats'], wrf_lons=st['wrf_lons'],
         LAGS=np.array(LAGS), FLAGS=np.array(sorted(FL)))
print(f'FINAL_OK {NAME} s{SEED}', flush=True)
