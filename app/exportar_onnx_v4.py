"""Exporta el modelo v4 de Kaggle (0.49368 en el público) a ONNX para la web.

v4 = punto de partida (GFS de la hora t llevado a 3 km + sesgo medio WRF-GFS por hora y píxel)
     + corrección de una red con decoder residual, mirando el GFS de t-3 a t+3.
El grafo incluye la normalización, el punto de partida y el promedio de las semillas:
    entrada  x: (N, 7, 17, 13, 4) GFS en unidades físicas [RH %, T K, U m/s, V m/s], lags [3,2,1,0,-1,-2,-3]
             h: (N,) hora UTC (0..23, entero)
    salida   y: (N, 70, 35, 4) mapa de 3 km en unidades físicas, fila 0 = sur

Uso: python app/exportar_onnx_v4.py [n_semillas]  ->  qasa-web/public/modelo.onnx (y verifica contra PyTorch)
"""
import sys
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "qasa-web" / "public" / "modelo.onnx"
NZ = np.load(RAIZ / "models" / "norm_v4.npz")
LAGS = [int(v) for v in NZ["LAGS"]]
W = int(NZ["W"])
I0 = LAGS.index(0)

glat, glon, wlat, wlon = NZ["gfs_lats"], NZ["gfs_lons"], NZ["wrf_lats"], NZ["wrf_lons"]
LAT, LON = np.meshgrid(wlat, wlon, indexing="ij")
gy = (LAT - glat[0]) / (glat[-1] - glat[0]) * 2 - 1
gx = (LON - glon[0]) / (glon[-1] - glon[0]) * 2 - 1
GRID = torch.tensor(np.stack([gx, gy], -1)[None], dtype=torch.float32)
dem = NZ["dem"]
demn = (dem - dem.mean()) / dem.std()
DEM = torch.tensor(demn, dtype=torch.float32)[None, None]
SLOPE = torch.tensor(np.stack(np.gradient(demn)), dtype=torch.float32)[None]


class Res(nn.Module):
    def __init__(self, w, d):
        super().__init__()
        self.c1 = nn.Conv2d(w, w, 3, padding=d, dilation=d); self.c2 = nn.Conv2d(w, w, 3, padding=1)

    def forward(self, x):
        return x + self.c2(F.gelu(self.c1(F.gelu(x))))


class Net(nn.Module):   # igual que en train/build_notebook_v4.py (res=True)
    def __init__(self, w=128, L=7):
        super().__init__()
        self.enc = nn.Sequential(nn.Conv2d(4 * L + 2, w, 3, padding=1), nn.GELU(),
                                 nn.Conv2d(w, w, 3, padding=1), nn.GELU())
        self.static = nn.Parameter(torch.zeros(1, 8, 70, 35))
        self.dec = nn.Sequential(nn.Conv2d(w + 11, w, 3, padding=1), Res(w, 1), Res(w, 2), Res(w, 4),
                                 nn.GELU(), nn.Conv2d(w, 4, 1))

    def forward(self, x, h):
        B = x.shape[0]
        x = x.permute(0, 1, 4, 2, 3).reshape(B, -1, 17, 13)
        a = 2 * np.pi * h / 24
        hh = torch.stack([torch.sin(a), torch.cos(a)], 1)[..., None, None].expand(B, 2, 17, 13)
        f = F.grid_sample(self.enc(torch.cat([x, hh], 1)), GRID.expand(B, -1, -1, -1), align_corners=True)
        parts = [f, DEM.expand(B, -1, -1, -1), self.static.expand(B, -1, -1, -1), SLOPE.expand(B, -1, -1, -1)]
        return self.dec(torch.cat(parts, 1)).permute(0, 2, 3, 1)


class EnsambleV4(nn.Module):
    def __init__(self, semillas):
        super().__init__()
        self.redes = nn.ModuleList()
        for s in semillas:
            n = Net(W, len(LAGS)); n.load_state_dict(torch.load(RAIZ / "models" / f"modelo_v4_s{s}.pt", map_location="cpu"))
            self.redes.append(n.eval())
        self.register_buffer("mu", torch.tensor(NZ["mu_x"], dtype=torch.float32))
        self.register_buffer("sd", torch.tensor(NZ["sd_x"], dtype=torch.float32))
        self.register_buffer("B", torch.tensor(NZ["B"], dtype=torch.float32))
        self.register_buffer("asd", torch.tensor(NZ["ASD"], dtype=torch.float32))

    def forward(self, x, h):
        n = x.shape[0]
        x0 = x[:, I0].permute(0, 3, 1, 2)                      # GFS de la hora t
        up = F.grid_sample(x0, GRID.expand(n, -1, -1, -1), align_corners=True).permute(0, 2, 3, 1)
        base = up + self.B[h]
        xn = (x - self.mu) / self.sd
        hf = h.float()
        corr = torch.stack([r(xn, hf) for r in self.redes]).mean(0)
        y = base + corr * self.asd
        return torch.cat([y[..., :1].clamp(0, 100), y[..., 1:]], -1)


def ventanas(X, t):
    import pandas as pd
    ts = pd.to_datetime([str(k) for k in t], format="%Y%m%d%H"); pos = {k: i for i, k in enumerate(ts)}
    out = np.empty((len(X), len(LAGS)) + X.shape[1:], np.float32)
    for i, k in enumerate(ts):
        for j, lag in enumerate(LAGS):
            idx = pos.get(k - pd.Timedelta(hours=lag)); out[i, j] = X[idx] if idx is not None else X[i]
    return out


def main():
    ns = int(sys.argv[1]) if len(sys.argv) > 1 else 5
    ens = EnsambleV4(range(ns)).eval()
    te = np.load(RAIZ / "data" / "test.npz")
    Xw = ventanas(te["X"], te["times"])[100:106]
    h = torch.tensor([int(str(k)[-2:]) for k in te["times"][100:106]], dtype=torch.long)
    x = torch.tensor(Xw)
    torch.onnx.export(ens, (x, h), str(SALIDA), input_names=["x", "h"], output_names=["y"],
                      dynamic_axes={"x": {0: "n"}, "h": {0: "n"}, "y": {0: "n"}}, opset_version=17, dynamo=False)
    import onnxruntime as ort
    y_onnx = ort.InferenceSession(str(SALIDA)).run(None, {"x": Xw, "h": h.numpy()})[0]
    with torch.no_grad():
        y_pt = ens(x, h).numpy()
    print(f"{SALIDA} · {SALIDA.stat().st_size / 1e6:.1f} MB · {ns} semillas · máx. diferencia vs PyTorch: {np.abs(y_onnx - y_pt).max():.2e}")
    if ns == 10:   # con las 10 semillas debe reproducir la predicción del notebook de Kaggle
        ref = np.load(RAIZ / "data" / "pred_v4_ensamble.npy")[100:106] if (RAIZ / "data" / "pred_v4_ensamble.npy").exists() else None
        if ref is not None: print("vs Kaggle:", np.abs(y_onnx - ref).max())


if __name__ == "__main__":
    main()
