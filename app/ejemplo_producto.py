"""
Hackathon IA PUCP 2026 · Ejemplo mínimo de producto, de punta a punta.

    GFS actual (Open-Meteo)  ->  tu modelo de downscaling  ->  algo útil para un usuario

Este ejemplo hace un "alerta de heladas" muy simple para las próximas 24 horas:
  1. Descarga el pronóstico GFS actual con gfs_forecast.py (grilla 17x13).
  2. Lo pasa por `predecir()`, que devuelve mapas de 3 km (70x35) de RH, T, U, V.
  3. Marca las zonas donde la temperatura baja de 0 °C y guarda un mapa en salidas/.

IMPORTANTE: `predecir()` trae un MODELO DE RELLENO (interpolación + corrección por
altura), solo para que el ejemplo corra. NO es un modelo válido para la hackathon.
Reemplázalo por TU modelo de Kaggle, con los mismos pesos de tu submission final.

Uso:
    pip install -r requirements.txt
    python app/ejemplo_producto.py
    python app/ejemplo_producto.py --desde 2026-07-01 --hasta 2026-07-02   # fechas pasadas

Por defecto lee data/static.npz (se baja de la competencia en Kaggle, pestaña Data)
y guarda el mapa en app/salidas/.
"""
import argparse
import os
from pathlib import Path
from datetime import datetime, timedelta

import numpy as np

from gfs_forecast import LATS as GFS_LATS, LONS as GFS_LONS, get_gfs_forecast, make_windows

VARS = ["RH", "T", "U", "V"]
APP = Path(__file__).resolve().parent          # carpeta app/
RAIZ = APP.parent                                # raíz del repositorio


# ---------------------------------------------------------------------------
# 1. TU MODELO VA AQUÍ
# ---------------------------------------------------------------------------
def predecir_relleno(Xw, static):
    """
    Entrada:
      Xw     : (N, 3, 17, 13, 4) ventanas [t-2, t-1, t] del GFS, en unidades físicas
               (RH %, T K, U m/s, V m/s). Fila 0 = norte.
      static : contenido de static.npz (dem, wrf_lats, wrf_lons, ...)
    Salida:
      Y      : (N, 70, 35, 4) mapas a 3 km, mismas unidades. FILA 0 = SUR (como en Kaggle).

    Reemplaza este cuerpo por tu modelo. Ejemplo con PyTorch:
        modelo = MiRed(); modelo.load_state_dict(torch.load("models/mi_modelo.pt"))
        Xn = normalizar(Xw)            # igual que en tu entrenamiento
        Y = desnormalizar(modelo(Xn))  # (N, 70, 35, 4)
    """
    # --- MODELO DE RELLENO (no usar en la entrega) ---
    Xt = Xw[:, -1]                                        # solo la hora t
    Y = _interpolar_a_wrf(Xt, static["wrf_lats"], static["wrf_lons"])
    dem = static["dem"].astype(np.float32)
    dem_suave = _suavizar(dem, k=9)                       # relieve "visto" a baja resolución
    Y[..., 1] -= 0.0065 * (dem - dem_suave)               # T baja ~6.5 °C por km extra de altura
    return Y


_MODELO = None


def predecir(Xw, static, times):
    """TU modelo de Kaggle (ensamble de 5 semillas w=128). Ver app/modelo.py."""
    global _MODELO
    if _MODELO is None:
        from modelo import ModeloAndes
        _MODELO = ModeloAndes()
    return _MODELO.predecir(Xw, times)


# ---------------------------------------------------------------------------
# 2. LO QUE EL PRODUCTO HACE CON LA SALIDA DEL MODELO
# ---------------------------------------------------------------------------
# Zona donde hay agricultura. Supuesto editable: en Áncash hay papa hasta ~4100 msnm (boletines de
# SENAMHI) y el Callejón de Huaylas se cultiva desde ~2500 msnm. Por encima, casi no hay cultivos.
ALT_MIN, ALT_MAX = 2500, 4100

# Intensidad de heladas (SENAMHI / Comunidad Andina): las "agronómicas" ocurren sobre 0 °C.
NIVELES = ["Sin riesgo (más de 3 °C)", "Bajo (0 a 3 °C)", "Moderado (-3 a 0 °C)", "Alto (menos de -3 °C)"]


def zona_agricola(static, alt_min=ALT_MIN, alt_max=ALT_MAX):
    dem = static["dem"]
    return (dem >= alt_min) & (dem <= alt_max)


def nivel_riesgo(tmin_c):
    """0 sin riesgo, 1 bajo (0 a 3 °C), 2 moderado (-3 a 0 °C), 3 alto (menos de -3 °C)."""
    nivel = np.zeros(tmin_c.shape, dtype=int)
    nivel[tmin_c <= 3] = 1
    nivel[tmin_c <= 0] = 2
    nivel[tmin_c < -3] = 3
    return nivel


def alerta_heladas(Y, times, static):
    """Para cada píxel: temperatura mínima, hora (UTC) de la mínima y nivel de riesgo.
    Fuera de la zona agrícola el nivel es -1 (no se alerta ahí)."""
    T_c = Y[..., 1] - 273.15                               # (N, 70, 35)
    tmin = T_c.min(axis=0)
    hora_min = np.asarray(times)[T_c.argmin(axis=0)]
    nivel = np.where(zona_agricola(static), nivel_riesgo(tmin), -1)
    return tmin, hora_min, nivel


def a_hora_lima(t_utc):
    return (datetime.strptime(str(t_utc), "%Y%m%d%H") - timedelta(hours=5)).strftime("%a %d/%m %H:00")


def guardar_mapa(tmin, nivel, static, titulo, ruta):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.colors import ListedColormap
    from matplotlib.patches import Patch

    lats, lons = static["wrf_lats"], static["wrf_lons"]
    ext = [lons.min(), lons.max(), lats.min(), lats.max()]
    zona = nivel >= 0
    colores = ["#9ad77a", "#ffe066", "#ff9f43", "#d63031"]
    fig, ax = plt.subplots(1, 2, figsize=(10, 8), constrained_layout=True)

    ax[0].imshow(static["dem"], origin="lower", extent=ext, cmap="gray", alpha=0.45)      # relieve de fondo
    im = ax[0].imshow(np.where(zona, tmin, np.nan), origin="lower", extent=ext, cmap="coolwarm")
    ax[0].set_title("Temperatura mínima en zona agrícola (°C)")
    fig.colorbar(im, ax=ax[0], shrink=0.7)

    ax[1].imshow(static["dem"], origin="lower", extent=ext, cmap="gray")
    ax[1].imshow(np.where(zona, nivel, np.nan), origin="lower", extent=ext,
                 cmap=ListedColormap(colores), vmin=0, vmax=3, alpha=0.85)
    ax[1].set_title(f"Riesgo de helada ({ALT_MIN}-{ALT_MAX} msnm)")
    ax[1].legend(handles=[Patch(color=c, label=n) for c, n in zip(colores, NIVELES)],
                 loc="lower right", fontsize=8, framealpha=0.9)
    for a in ax:
        a.set_xlabel("Longitud"); a.set_ylabel("Latitud")
    fig.suptitle(titulo)
    fig.savefig(ruta, dpi=130)
    plt.close(fig)


# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------
def _interpolar_a_wrf(Xt, wrf_lats, wrf_lons):
    """Bilineal por coordenadas: (N, 17, 13, 4) GFS -> (N, 70, 35, 4) WRF (fila 0 = sur)."""
    lat_g = GFS_LATS[::-1]                     # pasar a sur -> norte (creciente)
    Xs = Xt[:, ::-1]
    fi = np.interp(wrf_lats, lat_g, np.arange(len(lat_g)))
    fj = np.interp(wrf_lons, GFS_LONS, np.arange(len(GFS_LONS)))
    i0 = np.clip(np.floor(fi).astype(int), 0, len(lat_g) - 2); di = (fi - i0)[None, :, None, None]
    j0 = np.clip(np.floor(fj).astype(int), 0, len(GFS_LONS) - 2); dj = (fj - j0)[None, None, :, None]
    A = Xs[:, i0][:, :, j0]; B = Xs[:, i0][:, :, j0 + 1]
    C = Xs[:, i0 + 1][:, :, j0]; D = Xs[:, i0 + 1][:, :, j0 + 1]
    return ((A * (1 - dj) + B * dj) * (1 - di) + (C * (1 - dj) + D * dj) * di).astype(np.float32)


def _suavizar(a, k=9):
    p = k // 2
    ap = np.pad(a, p, mode="edge")
    out = np.zeros_like(a, dtype=np.float32)
    for di in range(k):
        for dj in range(k):
            out += ap[di:di + a.shape[0], dj:dj + a.shape[1]]
    return out / (k * k)


def main():
    ap = argparse.ArgumentParser(description="Ejemplo de producto: alerta de heladas")
    ap.add_argument("--static", default=str(RAIZ / "data" / "static.npz"), help="ruta a static.npz (de Kaggle)")
    ap.add_argument("--horas", type=int, default=24, help="horas de pronóstico hacia adelante")
    ap.add_argument("--desde", help="fecha pasada YYYY-MM-DD (opcional)")
    ap.add_argument("--hasta", help="fecha pasada YYYY-MM-DD (opcional)")
    a = ap.parse_args()

    if not os.path.exists(a.static):
        raise SystemExit(f"No encuentro {a.static}. Baja la data de Kaggle a la carpeta data/ (ver README).")
    static = dict(np.load(a.static))
    if a.desde:
        X, times = get_gfs_forecast(start_date=a.desde, end_date=a.hasta or a.desde)
    else:
        X, times = get_gfs_forecast(forecast_hours=a.horas, cache_path=str(APP / "gfs_cache.npz"))
    Xw, times = make_windows(X, times)
    Y = predecir(Xw, static, times)
    assert Y.shape[1:] == (70, 35, 4), f"predecir() debe devolver (N, 70, 35, 4), devolvió {Y.shape}"

    tmin, hora_min, nivel = alerta_heladas(Y, times, static)
    os.makedirs(APP / "salidas", exist_ok=True)
    ruta = str(APP / "salidas" / "alerta_heladas.png")
    periodo = f"{a_hora_lima(times[0])} a {a_hora_lima(times[-1])} (hora de Lima)"
    guardar_mapa(tmin, nivel, static, f"Alerta de heladas · {periodo}", ruta)

    zona = nivel >= 0
    print(f"Periodo: {periodo}")
    print(f"Zona agrícola analizada ({ALT_MIN}-{ALT_MAX} msnm): {100 * zona.mean():.0f}% del territorio")
    for k in (3, 2, 1):
        print(f"  Riesgo {NIVELES[k]}: {100 * (nivel == k).sum() / max(zona.sum(), 1):.0f}% de la zona agrícola")
    if (nivel >= 1).any():
        i, j = np.unravel_index(np.where(zona, tmin, np.inf).argmin(), tmin.shape)
        print(f"Punto más frío de la zona agrícola: lat {static['wrf_lats'][i]:.2f}, lon {static['wrf_lons'][j]:.2f}, "
              f"{static['dem'][i, j]:.0f} m, {tmin[i, j]:.1f} °C el {a_hora_lima(hora_min[i, j])}")
    else:
        print("Sin riesgo de helada en la zona agrícola para este periodo.")
    print("Mapa guardado en", ruta)

if __name__ == "__main__":
    main()
