"""Genera qasa-web/public/landing.json: la mínima de la noche de ejemplo (1-2 ago 2024) según el GFS
de 27 km y según nuestro modelo de 3 km, para el gráfico comparativo de la landing.
Uso: python app/exportar_landing.py"""
import json, sys
from pathlib import Path
import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "app"))
import onnxruntime as ort              # noqa: E402
from exportar_onnx_v4 import ventanas   # noqa: E402  (el mismo modelo v4 que corre en la web)

norm = np.load(RAIZ / "models" / "norm.npz")
te = np.load(RAIZ / "data" / "test.npz")
X, t = te["X"], te["times"].astype(str)
noche = [i for i, s in enumerate(t) if "2024080123" <= s <= "2024080212"]   # 18:00 a 07:00 de Lima

Xw = ventanas(X, t)[noche]
h = np.array([int(s[-2:]) for s in t[noche]], dtype=np.int64)
Y = ort.InferenceSession(str(RAIZ / "qasa-web" / "public" / "modelo.onnx")).run(None, {"x": Xw, "h": h})[0]
tmin_modelo = Y[..., 1].min(0) - 273.15                   # (70, 35), fila 0 = sur
tmin_gfs = X[noche, ..., 1].min(0) - 273.15               # (17, 13), fila 0 = norte

r = lambda a, d: np.round(np.asarray(a, dtype=float), d).tolist()
out = {
    "noche": "1 al 2 de agosto de 2024",
    "wrf_lats": r(norm["wrf_lats"], 4), "wrf_lons": r(norm["wrf_lons"], 4),
    "gfs_lats": r(norm["gfs_lats"], 2), "gfs_lons": r(norm["gfs_lons"], 2),
    "dem": r(norm["dem"], 0), "tmin_modelo": r(tmin_modelo, 1), "tmin_gfs": r(tmin_gfs, 1),
}
dest = RAIZ / "qasa-web" / "public" / "landing.json"
dest.parent.mkdir(parents=True, exist_ok=True)
dest.write_text(json.dumps(out, separators=(",", ":")))
print("ok", dest, dest.stat().st_size // 1024, "KB",
      f"modelo {tmin_modelo.min():.1f}..{tmin_modelo.max():.1f} °C · gfs {tmin_gfs.min():.1f}..{tmin_gfs.max():.1f} °C")
