"""Genera train/notebook_v5_kaggle.ipynb: entrena VARIAS variantes con toda la data y guarda sus predicciones,
para mezclarlas con el v4, el v3 y el v1 (la mezcla de modelos distintos es lo que más sube el puntaje).
Reutiliza las celdas de datos y de la red del v4. Uso: python train/build_notebook_v5.py"""
from pathlib import Path
import build_notebook_v4 as v4

INTRO = ("md", """# Andes Coders · Modelo v5: variantes para la mezcla (Kaggle, GPU T4)

La mezcla 50 % v4 + 25 % v3 + 25 % v1 sacó **0.49897** en el público (cada modelo solo: 0.4937, 0.4906, 0.4754).
En la validación de junio, mezclar tres variantes distintas de la red sube de ~0.375 a 0.392: **la diversidad es lo que más rinde**.

Este notebook entrena 4 variantes nuevas con toda la data (5 semillas cada una) y guarda la predicción del test de cada una
en `pred_v5_<variante>.npy`. Al final quedan juntas en `v5_preds.zip`: descárgalo y súbelo al chat para armar la mezcla.

**Pasos:** *Settings → Accelerator → GPU T4*, agregar la data de la competencia y *Run all* (~40 min).
Cada variante se guarda apenas termina, así que si se corta a medias igual sirve lo que alcanzó.""")

CONFIG = ("code", """# ---- Variantes (todas parten del GFS interpolado + sesgo por hora) ----
VARIANTES = {
    'w192':          dict(w=192, lags=[2, 1, 0], res=False, epochs=20),
    'fut':           dict(w=128, lags=[3, 2, 1, 0, -1, -2, -3], res=False, epochs=20),
    'w256':          dict(w=256, lags=[2, 1, 0], res=False, epochs=15),
    'w192_res_fut':  dict(w=192, lags=[3, 2, 1, 0, -1, -2, -3], res=True, epochs=15),
}
SEMILLAS = [0, 1, 2, 3, 4]
BS = 32""")

ENTRENAR = ("code", """import zipfile
todo = np.arange(len(ttr))
nz = normalizacion(todo)
base_te = Xup_te + nz['B'][Hte]
for nombre, cfg in VARIANTES.items():
    if os.path.exists(f'pred_v5_{nombre}.npy'):
        print('ya estaba', nombre); continue
    t0 = time.time(); Wtr, Wte = ventanas(cfg['lags']); preds = []
    for seed in SEMILLAS:
        m = entrenar(cfg, todo, seed, nz, Wtr)
        preds.append(predecir(m, Wte, Hte, base_te, nz))
        print(nombre, 'semilla', seed, f'{time.time() - t0:.0f}s')
    np.save(f'pred_v5_{nombre}.npy', np.mean(preds, 0).astype(np.float32))
    with zipfile.ZipFile('v5_preds.zip', 'w', zipfile.ZIP_DEFLATED) as z:   # se rehace con lo que haya hasta ahora
        for f in sorted(os.listdir('.')):
            if f.startswith('pred_v5_') and f.endswith('.npy'):
                z.write(f)
    print('LISTA', nombre, f'{time.time() - t0:.0f}s')""")

SUB = ("code", """# Envío de respaldo: promedio simple de las variantes v5 (la mezcla buena se arma con el v4, v3 y v1)
P = np.mean([np.load(f) for f in sorted(os.listdir('.')) if f.startswith('pred_v5_')], 0)
P[..., 0] = np.clip(P[..., 0], 0, 100)
sample = pd.read_csv(find('sample_submission.csv'))
pos = {k: i for i, k in enumerate(tte)}
parts = sample['id'].str.split('_', expand=True)
ti = parts[0].map(pos).values; r = parts[1].astype(int).values; c = parts[2].astype(int).values
sub = pd.DataFrame({'id': sample['id']})
for k, v in enumerate(VARS):
    sub[v] = P[ti, r, c, k].astype(np.float64).round(3)
sub.to_csv('submission_v5.csv', index=False)
print(sub.shape, sub.isna().sum().sum())""")

FIN = ("md", """**Después de correrlo:** descarga **`v5_preds.zip`** (pestaña *Output*) y súbelo al chat.
`submission_v5.csv` es solo un respaldo; la mezcla con el v4, v3 y v1 debería salir mejor.""")

C = v4.CELLS
CELLS = [INTRO, C[1], CONFIG, C[3], C[4], ENTRENAR, SUB, FIN]

if __name__ == "__main__":
    v4.CELLS[:] = CELLS
    v4.build(Path(__file__).parent / "notebook_v5_kaggle.ipynb")
    print("ok")
