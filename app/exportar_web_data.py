"""Genera docs/static.json: relieve, coordenadas y una noche de ejemplo (GFS del test de Kaggle)
para que la demo funcione aunque Open-Meteo no responda. Uso: python app/exportar_web_data.py"""
import json
from pathlib import Path
import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
norm = np.load(RAIZ / "models" / "norm.npz")
te = np.load(RAIZ / "data" / "test.npz")
t = te["times"].astype(str)
i0, i1 = list(t).index("2024080120"), list(t).index("2024080218")   # noche fría de julio
ej_t, ej_X = t[i0:i1 + 1], te["X"][i0:i1 + 1]
assert len(ej_t) == i1 - i0 + 1

r = lambda a, d: np.round(np.asarray(a, dtype=float), d).tolist()
out = {
    "dem": r(norm["dem"], 0), "wrf_lats": r(norm["wrf_lats"], 4), "wrf_lons": r(norm["wrf_lons"], 4),
    "gfs_lats": r(norm["gfs_lats"], 2), "gfs_lons": r(norm["gfs_lons"], 2),
    "lags": [2, 1, 0],
    "ejemplo": {"times": ej_t.tolist(), "X": r(ej_X, 2)},
}
(RAIZ / "docs" / "static.json").write_text(json.dumps(out, separators=(",", ":")))
print("ok", len(ej_t), "horas de ejemplo", (RAIZ / "docs" / "static.json").stat().st_size // 1024, "KB")
