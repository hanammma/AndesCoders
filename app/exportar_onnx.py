"""Exporta el ensamble de Kaggle (app/modelo.py) a ONNX para correrlo en el navegador.

El grafo incluye la normalización, la climatología por hora y el promedio de las 5 semillas:
    entrada  x: (N, 3, 17, 13, 4) GFS en unidades físicas [RH %, T K, U m/s, V m/s]
             h: (N,) hora UTC (0..23, entero)
    salida   y: (N, 70, 35, 4) mapa de 3 km en unidades físicas, fila 0 = sur

Uso: python app/exportar_onnx.py   ->  docs/modelo.onnx (y verifica contra PyTorch)
"""
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn

from modelo import ModeloAndes

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "docs" / "modelo.onnx"


class Grupo(nn.Module):
    def __init__(self, g):
        super().__init__()
        self.modelos = nn.ModuleList(g["modelos"])
        self.register_buffer("mu", torch.tensor(g["mu_x"], dtype=torch.float32))
        self.register_buffer("sd", torch.tensor(g["sd_x"], dtype=torch.float32))
        self.register_buffer("clim", g["clim"].float())
        self.register_buffer("asd", g["asd"].float())

    def forward(self, x, h):   # suma de las salidas físicas de sus modelos
        x = (x - self.mu) / self.sd
        hf = h.float()
        return torch.stack([self.clim[h] + red(x, hf) * self.asd for red in self.modelos]).sum(0)


class Ensamble(nn.Module):
    def __init__(self, m: ModeloAndes):
        super().__init__()
        self.grupos = nn.ModuleList(Grupo(g) for g in m.grupos)
        self.n = m.n_modelos

    def forward(self, x, h):
        y = torch.stack([g(x, h) for g in self.grupos]).sum(0) / self.n
        rh = y[..., :1].clamp(0, 100)             # la humedad real va de 0 a 100 %
        return torch.cat([rh, y[..., 1:]], -1)


def main():
    m = ModeloAndes(device="cpu")
    ens = Ensamble(m).eval()
    te = np.load(RAIZ / "data" / "test.npz")
    from gfs_forecast import make_windows
    Xw, t = make_windows(te["X"][:6], te["times"][:6])
    x = torch.tensor(Xw, dtype=torch.float32)
    h = torch.tensor([int(str(k)[-2:]) for k in t], dtype=torch.long)

    SALIDA.parent.mkdir(exist_ok=True)
    torch.onnx.export(ens, (x, h), str(SALIDA), input_names=["x", "h"], output_names=["y"],
                      dynamic_axes={"x": {0: "n"}, "h": {0: "n"}, "y": {0: "n"}},
                      opset_version=17, dynamo=False)

    import onnxruntime as ort
    y_onnx = ort.InferenceSession(str(SALIDA)).run(None, {"x": Xw.astype(np.float32), "h": h.numpy()})[0]
    y_pt = m.predecir(Xw, t)
    print(f"{SALIDA} · {SALIDA.stat().st_size / 1e6:.1f} MB · máx. diferencia vs PyTorch: {np.abs(y_onnx - y_pt).max():.2e}")


if __name__ == "__main__":
    main()
