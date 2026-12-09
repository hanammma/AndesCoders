# Reporte del producto · Andes Coders

**Integrantes:** Lucia Gil, Johana Mamani, Ashley Lobaton, Xiome Carbajal
**Producto:** Qasa, alerta de heladas para la Cordillera Blanca (Áncash), creada por Andes Coders · https://qasa-ac.vercel.app · también corre en local (ver README)
**Video pitch:** https://youtu.be/I2Xco7gdvNw

---

## 1. ¿Qué modelo o arquitectura usaron?

Una red convolucional de *downscaling* que **corrige un punto de partida físico** en lugar de predecir desde cero:

1. **Punto de partida:** el GFS de esa misma hora llevado a la grilla de 3 km por interpolación bilineal, más el sesgo medio WRF−GFS de esa hora y ese píxel (calculado en el entrenamiento). Así, si el GFS dice "noche más seca", el punto de partida ya es más seco. Esto importa porque el test es julio-agosto (época seca) y el entrenamiento es febrero-junio.
2. **Corrección:**
   - **Entrada:** la red mira 7 horas del GFS (t−3 … t+3; 4 variables en la grilla de 17×13) y la hora del día.
   - **Encoder:** procesa la grilla gruesa.
   - **Paso a 3 km:** `grid_sample` lleva sus rasgos a las coordenadas reales de la grilla WRF (70×35).
   - **Decoder residual:** combina esos rasgos con el relieve (DEM) y predice cuánto corregir.
3. **Ensamble:** se promedian varias semillas de cada familia.
4. **Mezclas finales (los 2 envíos seleccionados en Kaggle):**
   - 50 % v4 + 25 % v3 + 25 % v1;
   - 30 % v4 + 10 % v3 + 20 % v1 + 20 % fut + 20 % skip.

   Las familias son: v4 (lo descrito arriba, horas t−3…t+3, 10 semillas), v3 (horas t−2…t, 5 semillas), v1 (CNN del starter sobre la climatología, 10 semillas), fut (v3 con horas futuras, 3 semillas) y skip (v3 que recibe también el GFS interpolado al final de la red, 3 semillas). Mezclar modelos que se equivocan distinto mejora el resultado.

Validamos con un corte temporal tipo "mes siguiente" (entrenamos hasta mayo y evaluamos junio), nunca con un split aleatorio. Probamos variantes en GPU (ancho de la red, decoder residual, ventana de horas, épocas) y nos quedamos con la mejor.

| | |
|---|---|
| Arquitectura | Punto de partida GFS→3 km + sesgo por hora; CNN encoder → `grid_sample` a 3 km → decoder residual con DEM; ensamble de semillas. Envíos finales: mezclas de 3 y 5 familias (ver punto 4) |
| Parámetros / tamaño de los pesos | ~1,25 M parámetros por modelo (5 MB); 10 semillas en Kaggle. La web usa 5 semillas en un solo ONNX de 26 MB, con la normalización y el promedio dentro del grafo |
| Score en el leaderboard público | **0.49897** y **0.49875** (los 2 envíos finales, mezclas). El v4 solo, que corre en la web, saca 0.49368 |
| Score en tu validación local | ~0.375 en junio con un modelo (el v1 del starter daba ~0.336) |
| Tiempo de inferencia y hardware | ~10 s para toda la noche (14 horas) en el navegador (ONNX Runtime Web, WASM, en un worker); la primera vez un poco más porque descarga el modelo |

Notebook reproducible: `train/submission_notebook.ipynb` genera los 2 envíos finales (`submission.csv` y `submission_2.csv`) y los compara con los archivos enviados a Kaggle. Usa los pesos de `models/` o, con `ENTRENAR = True`, vuelve a entrenar (scripts en `train/mezcla/`; el v4 con `train/notebook_v4_kaggle.ipynb`). La web corre el v4, exportado a ONNX con `app/exportar_onnx_v4.py` y verificado contra PyTorch.

## 2. ¿Para quién es y qué problema le resuelve?

Qasa es para **las familias que viven de la tierra y de los animales en la Cordillera Blanca, y para quienes las protegen**. Cubre 21 pueblos de 13 provincias de Áncash.

- **Agricultores** de papa, oca, olluco, maíz y haba, con chacras entre 3 300 y 3 900 m. Cada tarde deciden si esa noche riegan, cubren o aporcan, y a qué hora.
- **Pastores** de alpacas, llamas y ovinos en la puna (3 800 a 4 700 m). Deciden si guardan a las crías bajo techo.
- **Municipalidades** (COE distrital, Defensa Civil, Agencia Agraria, bomberos), que deben avisar a tiempo a las comunidades, entregar abrigo y atender a quien pide apoyo después de una helada.

**El problema:**
- Hoy el aviso llega tarde, en castellano y con una sola cifra para toda la provincia: un pronóstico de 27 km mete en el mismo bloque el fondo del valle, la ladera y la puna.
- La municipalidad se entera de los daños días después y no sabe dónde están exactamente las familias afectadas.

**El impacto es real:** en 2020 hubo 18 heladas en Áncash hasta agosto, con 149,7 ha de cultivos y 610 animales afectados. Carhuaz fue la provincia más golpeada (6 heladas, 40,8 ha; COER Áncash vía Correo).

## 3. ¿Cuál es la propuesta de valor del producto?

**Saber a las 5 p. m., para tu chacra o tu pasto y no para la provincia, si esta noche va a helar, a qué hora y qué hacer, en tu idioma.** Y que la municipalidad vea al momento qué está pasando en cada comunidad.

- Para la familia: tiempo para regar, cubrir y guardar a las crías. Una helada de una noche puede quemar la campaña: Corpapa estimó caídas de 30 % a 40 % en la papa de la sierra por las heladas de 2024 (Gestión).
- Para la municipalidad: una alerta bilingüe lista para los grupos de WhatsApp, más los reportes con foto y ubicación exacta para llegar a quien lo necesita.

## 4. ¿Por qué tu producto es diferente a algo usual?

- **Ve el relieve.**
  - Una app de clima común usa el modelo global de 27 km; Qasa baja a 3 km.
  - En la noche del 1 al 2 de agosto de 2024, el GFS daba −3,5 °C para las chacras altas de Carhuaz y Qasa marcó 1,2 °C (helada leve).
  - Corrige falsas alarmas y detecta heladas en quebradas que el GFS no ve.
- **Habla de la chacra y del pasto, no del pueblo.** Para cada pueblo busca, a unos 8 km a la redonda, la celda más fría a la altura del cultivo (agricultor) o de la puna (pastor).
- **Usa las 4 variables.** Si a la hora más fría el aire está seco y sin viento, avisa que es una helada por radiación, más fuerte en el suelo y en las hondonadas.
- **Bilingüe de verdad.** Toda la web, los PDF y las alertas de WhatsApp están en castellano y runasimi (quechua de Áncash). También hay un botón para escuchar el aviso.
- **Cierra el ciclo con la comunidad.**
  - Agricultores y pastores reportan sin cuenta lo que ven: helada, daño, animales, granizo, nevada, señales que anuncian frío o pedir apoyo. Pueden adjuntar foto y ubicación, y funciona sin señal.
  - Los vecinos ven y confirman esos reportes; la foto y el nombre solo se muestran con permiso.
  - La municipalidad los atiende desde un panel con mapa y botón "Cómo llegar" en Google Maps, y ve el resumen por distrito: qué se daña y en qué meses.
- **No necesita servidor de IA:** el mismo modelo de Kaggle corre en el celular o la laptop del usuario.

## 5. ¿Cómo usa el producto la salida de tu modelo?

1. **GFS:** el navegador baja de Open-Meteo el pronóstico GFS actual en la misma grilla de la competencia (17×13, 4 variables, por hora) y lo guarda en caché 1 hora.
2. **Modelo:** arma las ventanas t−3…t+3 y corre **el v4 de Kaggle**, la familia principal de nuestras mezclas, exportado a ONNX (5 semillas). En el navegador corre solo el v4 para que sea liviano (26 MB, unos 10 s). Corre en un worker, así la pantalla no se congela. Devuelve los mapas de 3 km de RH, T, U y V para cada hora de la noche (18:00 a 07:00 de Lima).
3. **Alerta:** por celda calcula la mínima de la noche, su hora y el nivel de helada (SENAMHI: leve 0 a 3 °C, moderada −3 a 0 °C, fuerte < −3 °C). Con la humedad y el viento de esa hora marca la helada por radiación.
4. **Producto:**
   - **Agricultor y pastor:** semáforo de su zona, curva de la noche (Qasa 3 km vs. GFS 27 km), consejos por nivel, PDF y alerta de WhatsApp.
   - **Municipalidad:** tabla de 21 pueblos ordenada por riesgo, con acciones del COE, y alerta bilingüe para todos los pueblos.
5. **Validación con la comunidad:** cada reporte guarda lo que Qasa pronosticó para ese pueblo esa noche. Así se compara el pronóstico con lo que pasó en la chacra, y el panel muestra cuántos reportes de helada coincidieron con la alerta.
6. **Respaldo:** si Open-Meteo no responde, muestra una noche real del test (1 al 2 de agosto de 2024).

El mismo flujo corre en Python con `app/ejemplo_producto.py` (GFS → `app/modelo.py` → mapa de riesgo).

## 6. Limitaciones y próximos pasos

- **Modelo:**
  - El viento es lo más difícil de predecir.
  - A 3 km el relieve sigue suavizado: una hondonada de 200 m no se ve.
  - Entrenamos con febrero a junio y el test es julio-agosto, así que las noches más frías de la época seca están poco representadas. El punto de partida GFS + sesgo lo compensa en parte.
- **Datos:** la "verdad" es el modelo WRF, no estaciones. Falta validar con estaciones del SENAMHI y con los reportes de la comunidad, que ya se guardan con el pronóstico de esa noche.
- **Producto:** las coordenadas de los pueblos son aproximadas y el runasimi debe revisarlo un hablante de Áncash.
- **Con más tiempo:**
  - envío automático por WhatsApp o SMS a las 5 p. m.;
  - audio en quechua para la radio local;
  - umbrales por cultivo y etapa (la papa en floración es más sensible);
  - más pueblos;
  - usar los reportes validados para ajustar el modelo.
