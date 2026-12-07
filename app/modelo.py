"""
Modelo de downscaling GFS (27 km) -> mapas de 3 km. Hackathon IA PUCP 2026.

Es el MISMO modelo del leaderboard de Kaggle: la red `Net` (w=128) del notebook,
en un ensamble de 5 semillas entrenadas con todos los datos (promedio de sus salidas).

Archivos que necesita (carpeta models/ en la raíz del repo):
    modelo_w128_full.pt, modelo_w128_full_s1.pt ... modelo_w128_full_s4.pt
    norm.npz   (mu_x, sd_x, CLIM, ASD + dem y coordenadas de las grillas)
"""
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

RAIZ = Path(__file__).resolve().parent.parent
MODELS = RAIZ / "models"
PESOS = ["modelo_w128_full.pt"] + [f"modelo_w128_full_s{i}.pt" for i in range(1, 5)]
NORM = "norm.npz"


class Net(nn.Module):
    """Misma red del notebook. grid y dem pasan a ser buffers (no se guardan en los pesos)."""

    def __init__(self, grid, dem, w=128):
        super().__init__()
        self.register_buffer("grid", grid, persistent=False)
        self.register_buffer("dem", dem, persistent=False)
        self.enc = nn.Sequential(nn.Conv2d(14, w, 3, padding=1), nn.GELU(),
                                 nn.Conv2d(w, w, 3, padding=1), nn.GELU())
        self.static = nn.Parameter(torch.zeros(1, 8, 70, 35))
        self.dec = nn.Sequential(
            nn.Conv2d(w + 9, w, 3, padding=1), nn.GELU(),
            nn.Conv2d(w, w, 3, padding=1), nn.GELU(),
            nn.Conv2d(w, 4, 1))

    def forward(self, x, h):                     # x: (B,3,17,13,4), h: (B,) hora UTC
        B = x.shape[0]
        x = x.permute(0, 1, 4, 2, 3).reshape(B, 12, 17, 13)
        ang = 2 * np.pi * h / 24
        hh = torch.stack([torch.sin(ang), torch.cos(ang)], 1)[..., None, None].expand(B, 2, 17, 13)
        f = self.enc(torch.cat([x, hh], 1))
        f = F.grid_sample(f, self.grid.expand(B, -1, -1, -1), align_corners=True)
        f = torch.cat([f, self.dem.expand(B, -1, -1, -1), self.static.expand(B, -1, -1, -1)], 1)
        return self.dec(f).permute(0, 2, 3, 1)   # (B,70,35,4) anomalía normalizada


class ModeloAndes:
    def __init__(self, static=None, device=None):
        # `static` ya no hace falta: norm.npz trae el dem y las coordenadas de las grillas.
        self.dev = device or ("cuda" if torch.cuda.is_available() else "cpu")

        norm = np.load(MODELS / NORM)
        self.mu_x, self.sd_x = norm["mu_x"], norm["sd_x"]
        self.clim = torch.tensor(norm["CLIM"], dtype=torch.float32, device=self.dev)      # (24,70,35,4)
        self.asd = torch.tensor(norm["ASD"], dtype=torch.float32, device=self.dev)        # (4,)

        # Grilla WRF dentro de la grilla GFS (igual que en el notebook)
        glat, glon = norm["gfs_lats"], norm["gfs_lons"]
        wlat, wlon = norm["wrf_lats"], norm["wrf_lons"]
        LAT, LON = np.meshgrid(wlat, wlon, indexing="ij")
        gy = (LAT - glat[0]) / (glat[-1] - glat[0]) * 2 - 1
        gx = (LON - glon[0]) / (glon[-1] - glon[0]) * 2 - 1
        grid = torch.tensor(np.stack([gx, gy], -1)[None], dtype=torch.float32, device=self.dev)
        dem = norm["dem"]
        dem = torch.tensor((dem - dem.mean()) / dem.std(), dtype=torch.float32, device=self.dev)[None, None]

        self.modelos = []
        for nombre in PESOS:
            m = Net(grid, dem, w=128).to(self.dev)
            m.load_state_dict(torch.load(MODELS / nombre, map_location=self.dev))
            m.eval()
            self.modelos.append(m)

    @torch.no_grad()
    def predecir(self, Xw, times, bs=128):
        """Xw: (N,3,17,13,4) en unidades físicas. times: N horas UTC 'YYYYMMDDHH'.
        Devuelve (N,70,35,4) [RH,T,U,V], fila 0 = sur (igual que Kaggle)."""
        horas = np.array([int(str(k)[-2:]) for k in times])
        salidas = []
        for s in range(0, len(Xw), bs):
            x = torch.tensor((Xw[s:s + bs] - self.mu_x) / self.sd_x, dtype=torch.float32, device=self.dev)
            h = torch.tensor(horas[s:s + bs], dtype=torch.long, device=self.dev)
            ys = [self.clim[h] + m(x, h.float()) * self.asd for m in self.modelos]
            salidas.append(torch.stack(ys).mean(0).cpu().numpy())
        P = np.concatenate(salidas)
        P[..., 0] = np.clip(P[..., 0], 0, 100)   # la humedad real va de 0 a 100 %
        return P
