# Qasa · Alerta de heladas para la Cordillera Blanca
<img width="1897" height="907" alt="image" src="https://github.com/user-attachments/assets/0826fd5c-5162-4daf-a534-7dd379323372" />


**Creado por Andes Coders** · Hackathon IA PUCP 2026

> *Qasa* significa "helada" en quechua.

Qasa avisa **a las 5 p. m., para tu chacra y no para la provincia**, si esta noche va a helar, a qué hora hará más frío y qué hacer antes de que oscurezca. El aviso está en castellano y en runasimi, y se comparte por WhatsApp.

Un modelo de inteligencia artificial convierte el pronóstico global del clima (GFS, celdas de 27 km) en un mapa de **3 km** de temperatura, humedad y viento. Ese mapa sí distingue el fondo del valle, la ladera y la puna. Además, Qasa reúne a la comunidad: agricultores y pastores reportan lo que ven y la municipalidad lo atiende desde un panel.

- **Web:** https://qasa-ac.vercel.app
- **Video pitch:** https://youtu.be/I2Xco7gdvNw?si=5619zYE1KiHiNvVW
- **Reporte del producto:** [`REPORTE_PRODUCTO.md`](REPORTE_PRODUCTO.md)

---

## El problema

En los Andes de Áncash, una sola noche de helada puede quemar la campaña de papa, oca y olluco, y debilitar a las crías de alpaca. En 2020, Carhuaz fue la provincia más golpeada: 6 heladas y 40,8 ha de cultivo afectadas (COER Áncash). Por las heladas de 2024, Corpapa estimó caídas de 30 % a 40 % en la papa de la sierra.

Hoy el agricultor decide mirando el cielo o con un pronóstico de 27 km. Ese pronóstico da **una sola cifra** para un bloque que va del valle a la puna. Por ejemplo, en la noche del 1 al 2 de agosto de 2024 el GFS daba −3,5 °C para las chacras altas de Carhuaz. Qasa marcó 1,2 °C: helada leve, no fuerte.

## Para quién es

| Usuario | Qué recibe en Qasa |
|---|---|
| **Agricultor** | Semáforo de su pueblo para esta noche, la hora más fría, la curva hora por hora y qué hacer en la tarde, en la madrugada y en la mañana. Puede escucharlo en voz alta, descargarlo en PDF y reenviarlo por WhatsApp. |
| **Pastor** | Lo mismo, con la zona de pastos altos (3 800 a 4 700 m) y consejos para alpacas, llamas y crías. |
| **Municipalidad** | Tabla de los 21 pueblos ordenada por riesgo y filtrable por provincia, con las acciones del COE distrital. Un solo botón arma la alerta de WhatsApp bilingüe para los grupos de las comunidades. |
| **Bomberos, Defensa Civil, Agencia Agraria** | Panel con los reportes de la comunidad, mapa con enlace directo a Google Maps ("Cómo llegar"), estados de atención y resumen por distrito. |

## Qué hace Qasa (funciones)

**Pronóstico**
- **Mapa de riesgo de 3 km** para la noche (6 p. m. a 7 a. m.) en 21 pueblos de 13 provincias de Áncash.
- **Por pueblo, la chacra más expuesta.** En agricultor busca, a unos 8 km a la redonda, la celda de chacra de papa (3 300 a 3 900 m) que más frío tendrá; en pastor busca la de puna (3 800 a 4 700 m).
- **Niveles del SENAMHI:** leve (0 a 3 °C), moderada (−3 a 0 °C) y fuerte (menos de −3 °C).
- **Curva de la noche** comparando Qasa 3 km con el GFS 27 km.
- **Aviso de helada por radiación:** si el aire está seco y sin viento, la helada en el suelo puede ser más fuerte que la cifra.
- **Asistente de consejos** según el nivel, el cultivo o el ganado.
- **Noche de ejemplo** (1 al 2 de agosto de 2024, del test de Kaggle) por si no hay internet o para la demostración.

**Comunidad (reportes)**
- **Reportar sin cuenta.** Se puede marcar varias cosas a la vez (helada, daño en cultivo, animales, granizo, nevada, señales que anuncian frío, pedir apoyo) y agregar foto, ubicación y descripción. Si no hay señal, el reporte se guarda y se envía cuando vuelve.
- **Los vecinos ven lo que se reporta en su distrito.** Ven la foto y el primer nombre solo si quien reporta lo permite, y pueden confirmar con "Yo también lo vi". El celular y la ubicación exacta nunca son públicos.
- **Panel municipal** con código de activación por municipalidad. Tiene mapa de reportes, filtro por tipo, cambio de estado (nuevo, en atención, atendido), nota pública para los vecinos y botones para llamar, escribir por WhatsApp o ir con Google Maps.
- **"Lo que dice la comunidad":** tabla por distrito y tipo de reporte, qué se daña más y en qué meses se reporta.
- **Validación del modelo:** cada reporte guarda lo que Qasa pronosticó para ese pueblo esa noche, para comparar el pronóstico con lo que pasó en la chacra.

**Acceso**
- **Bilingüe:** toda la web, los PDF y los mensajes de WhatsApp en castellano y runasimi (quechua de Áncash).
- **Pensado para el celular:** funciona en pantallas de 360 px, tiene modo oscuro, textos grandes y botón Escuchar.

## Valor agregado

1. **Ve el relieve.** 3 km en lugar de 27 km: corrige falsas alarmas del pronóstico global y detecta heladas en quebradas que el GFS no ve.
2. **Habla de la chacra, no del pueblo.** Busca la altura donde está el cultivo o el ganado.
3. **Dice qué hacer, a tiempo.** El aviso llega a las 5 p. m. con acciones concretas: regar ligero, cubrir, aporcar, guardar las crías.
4. **En el idioma de la gente.** Alertas en castellano y runasimi, listas para los grupos de WhatsApp de las comunidades.
5. **El modelo corre en el celular.** No hay servidor de IA que pagar ni que se caiga: el mismo modelo de Kaggle corre en el navegador.
6. **Cierra el ciclo con la comunidad.** El agricultor reporta, el vecino confirma, la municipalidad atiende y responde, y cada reporte sirve para validar el pronóstico.
7. **Cuida los datos.** No pide correo ni contraseña, la foto y el nombre se comparten solo con permiso, y el celular solo lo ve la municipalidad.

## Cómo funciona

```text
Open-Meteo (GFS 17×13, 4 variables, por hora)
        │  se descarga en el navegador; caché de 1 hora
        ▼
Modelo Qasa (ONNX Runtime Web, en un worker para no congelar la pantalla)
        │  mapa 70×35 de 3 km: humedad, temperatura y viento, cada hora de la noche
        ▼
Alerta por celda: mínima, hora más fría, nivel SENAMHI, helada por radiación
        ▼
Web (agricultor · pastor · municipalidad) + WhatsApp + PDF + panel de reportes (Supabase)
```

### El modelo

- **Arquitectura:**
  - Parte del GFS de la hora *t* llevado a 3 km, más el sesgo medio WRF−GFS por hora y por píxel.
  - Una red convolucional con decoder residual corrige ese punto de partida mirando el GFS de *t−3* a *t+3* y el relieve (DEM).
  - La versión de la web promedia 5 semillas, exportadas a ONNX (26 MB). La normalización y el promedio van dentro del grafo.
- **Validación:** corte temporal (se entrena hasta mediados de junio y se valida en la 2.ª quincena), nunca con un split aleatorio.
- **Envíos finales en Kaggle (los 2 seleccionados):** la mezcla 50 % v4 + 25 % v3 + 25 % v1, con **0,49897** en el público, y la mezcla 30 % v4 + 10 % v3 + 20 % v1 + 20 % fut + 20 % skip, con **0,49875**. Las dos se reproducen con `train/submission_notebook.ipynb`, que las compara con los archivos enviados. La web corre el v4, que es la familia principal de ambas y saca **0,49368** solo.
- **Datos:** solo la data oficial de la competencia. Los reportes de la comunidad no se usan para entrenar; sirven para validar.
- **Velocidad:** unos 10 s para toda la noche en el navegador; la primera vez un poco más, porque descarga el modelo.

## Estructura del repositorio

```text
├── qasa-web/               ← el producto: Next.js 15 + React 19 + Tailwind 4
│   ├── app/                ← páginas: inicio, agricultor, pastor, municipalidad, reportar, panel, empezar
│   ├── components/         ← mapa (Leaflet), asistente, vecinos, resumen de la comunidad, idioma…
│   ├── lib/                ← motor del modelo (motor.js), mensajes de WhatsApp, consejos, datos (Supabase)
│   ├── public/modelo.onnx  ← el modelo que corre en el navegador
│   └── supabase/           ← esquema SQL: tablas, vistas públicas, permisos (RLS) y fotos
├── train/                  ← submission_notebook.ipynb (envío final) + notebooks v1 a v5 y scripts de la mezcla (train/mezcla/)
├── models/                 ← pesos en PyTorch de las 5 familias (models/ y models/mezcla/)
├── app/                    ← Python: descarga del GFS, modelo, exportación a ONNX, ejemplo de punta a punta
├── entregas/               ← notebook final y archivos enviados a Kaggle, capturas
├── REPORTE_PRODUCTO.md     ← reporte del producto (6 preguntas)
└── GUION_VIDEO.md          ← guion del video pitch
```

## Cómo ejecutarlo

### La web (producto)

Necesitas Node.js 18 o más.

```bash
cd qasa-web
npm install
npm run dev
```

Abre http://localhost:3000. Sin más configuración, los reportes se guardan en el propio navegador (modo local).

Para usar la base de datos compartida:
1. Crea un proyecto en Supabase.
2. Corre `qasa-web/supabase/esquema.sql` en el SQL Editor.
3. Crea `qasa-web/.env.local` con:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_publica
```

Los códigos de activación de las municipalidades no están en el repositorio: se cargan aparte en la base de datos.

### Entrenar el modelo

```bash
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

1. Baja la data oficial a `data/` (`kaggle competitions download -c hackathon-ia-pucp-2026`).
2. Corre `train/submission_notebook.ipynb` desde la raíz del repositorio. Con `ENTRENAR = False` carga los pesos de `models/` y arma los 2 envíos finales (`submission.csv` y `submission_2.csv`) en unos 10 minutos en CPU; con `ENTRENAR = True` vuelve a entrenar.
3. El v4 se entrena con `train/notebook_v4_kaggle.ipynb` (GPU T4) y sus pesos quedan en `models/`.
4. Para llevarlos a la web: `python app/exportar_onnx_v4.py`, que genera `qasa-web/public/modelo.onnx` y lo verifica contra PyTorch.

### Ejemplo en Python

```bash
python app/ejemplo_producto.py
```

Hace el mismo flujo que la web (GFS → modelo → mapa de riesgo) y guarda la imagen en `app/salidas/`.

## Limitaciones y próximos pasos

- **El viento es lo más difícil de predecir**, y lo decimos. A 3 km, una hondonada de 200 m todavía no se ve.
- **La "verdad" del entrenamiento es el modelo WRF**, no estaciones. Falta validar con estaciones del SENAMHI y con los reportes de la comunidad.
- **Los textos en runasimi** deben revisarlos hablantes de Áncash.
- **Con más tiempo:**
  - envío automático por WhatsApp o SMS a las 5 p. m.;
  - audio en quechua para la radio local;
  - umbrales por cultivo y etapa;
  - ajustar el modelo con los reportes validados.

## Equipo · Andes Coders

Estudiantes de la PUCP en la Hackathon IA PUCP 2026. Somos un equipo versátil que une la ingeniería industrial y las telecomunicaciones para innovar frente a las heladas.

- **Lucia Gil**
- **Johana Mamani**
- **Ashley Lobaton**
- **Xiome Carbajal**

## Referencia

Carhuancho, C., Villanueva, E., Yarlequé, C., Principe, R. E., & Castromonte, M. (2025). *Generating high-resolution climate data in the Andes using artificial intelligence: A lightweight alternative to the WRF model.* Artificial Intelligence in Geosciences, 6, 100143. https://doi.org/10.1016/j.aiig.2025.100143

Datos del clima: Open-Meteo (GFS). Mapas: © OpenStreetMap, © OpenTopoMap.
