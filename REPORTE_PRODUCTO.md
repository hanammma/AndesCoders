# Reporte del producto · Andes Coders

**Integrantes:** Lucia Gil, Johana Mamani, Ashley L. S., Xiome Maryorith Carbajal Quispe
**Producto:** Qasa, alerta de heladas para papa en Carhuaz y Recuay · [link de la web] · también corre en local (ver README)
**Video pitch:** [link]

---

## 1. ¿Qué modelo o arquitectura usaron?

Una red convolucional de *downscaling* que parte del starter y la mejoramos con un ensamble. Entra una ventana de 3 horas del GFS (t-2, t-1, t; 4 variables en la grilla de 17×13) más la hora del día. Un encoder convolucional procesa la grilla gruesa, `grid_sample` lleva esos rasgos a las coordenadas reales de la grilla WRF de 3 km (70×35) y un decoder los combina con el relieve (DEM normalizado) y un mapa estático aprendido. La red predice la **anomalía respecto de la climatología por hora** (normalizada por variable), y la pérdida es MSE sobre esa anomalía.

Validamos con un corte temporal: entrenamos hasta el 15 de junio y validamos en la segunda quincena de junio, nunca con un split aleatorio. Para la submission final reentrenamos con toda la data y promediamos 5 semillas.

| | |
|---|---|
| Arquitectura | CNN encoder (GFS 27 km) → `grid_sample` a 3 km → decoder con DEM y mapa estático; ensamble de 5 semillas |
| Parámetros / tamaño de los pesos | ~0,49 M parámetros por modelo; 9,4 MB los 5 pesos (10,8 MB en ONNX) |
| Score en el leaderboard público | 0.47326 (puesto 64 al 7 dic) |
| Score en tu validación local | 0.336 (un modelo, 2.ª quincena de junio) |
| Tiempo de inferencia (24 horas de pronóstico) y hardware | ~3 s en CPU (4 núcleos, PyTorch); ~4 s en el navegador (ONNX Runtime Web, WASM) |

Probamos además (misma validación, 12 épocas): ventana de 7 horas t-3…t+3 (0.334), decoder residual con dilataciones y pendiente del relieve (0.335). [Completar con el resultado de la fase 1 y del modelo final si cambia.]

Notebook reproducible: `train/submission_notebook.ipynb` (genera los pesos de `models/`).

## 2. ¿Para quién es y qué problema le resuelve?

Para el **agricultor de papa, oca y olluco de Carhuaz y Recuay**, con chacras entre 3 300 y 3 900 msnm, celular básico y WhatsApp. Cada tarde decide si esa noche riega, cubre el cultivo o prende fogatas, y a qué hora. Hoy lo decide mirando el cielo o con un pronóstico regional de 27 km que da una sola cifra para el fondo del valle y la puna.

Con Qasa recibe a las 5 p. m. un semáforo para **su** zona: "helada leve, mínima de 1,4 °C a las 6 a. m. en las chacras de 3 850 m cerca de Carhuaz", con qué hacer antes del anochecer. El impacto es real: en 2020 hubo 18 heladas en Áncash hasta agosto, con 149,7 ha de cultivos y 610 animales afectados, y Carhuaz fue la provincia más golpeada (6 heladas, 40,8 ha; COER Áncash vía Correo).

## 3. ¿Cuál es la propuesta de valor del producto?

Saber **a las 5 p. m., para tu chacra y no para la provincia**, si esta noche va a helar y a qué hora, con tiempo para regar y cubrir. Una helada de una noche puede quemar la campaña: Corpapa estimó caídas de 30 % a 40 % en la papa de la sierra por las heladas de 2024 (Gestión).

## 4. ¿Por qué tu producto es diferente a algo usual?

- **Resolución de 3 km que ve el relieve.** Una app de clima común usa el modelo global (27 km). En la noche del 1 al 2 de agosto de 2024, el GFS interpolado daba −3,5 °C para las chacras altas de Carhuaz; nuestro modelo, 1,4 °C. Corrige falsas alarmas y también detecta heladas en quebradas que el GFS no ve.
- **Habla de la chacra, no del pueblo.** Para cada pueblo busca la chacra de papa (3 300 a 3 900 m) más expuesta a ~8 km a la redonda.
- **Usa las 4 variables.** Si a la hora más fría el aire está seco y sin viento, avisa que es una helada por radiación, más fuerte en hondonadas.
- **Acción concreta, en español y quechua, por WhatsApp.**
- **No necesita servidor:** el modelo corre en el celular del usuario.

## 5. ¿Cómo usa el producto la salida de tu modelo?

1. **GFS:** el navegador baja de Open-Meteo el pronóstico GFS actual en la misma grilla de la competencia (17×13, 4 variables, por hora). Lo guarda en caché 1 hora.
2. **Modelo:** arma las ventanas de 3 horas y corre **el mismo ensamble de Kaggle**, exportado a ONNX (`app/exportar_onnx.py`; diferencia máxima con PyTorch: 6·10⁻⁵). Devuelve los mapas de 3 km de RH, T, U y V para cada hora de la noche (18:00 a 07:00 de Lima).
3. **Alerta:** por celda calcula la mínima de la noche, su hora y el nivel de helada (SENAMHI: leve 0 a 3 °C, moderada −3 a 0 °C, fuerte < −3 °C) dentro de la zona agrícola (2 500 a 4 100 m). Con RH y viento a esa hora marca la helada por radiación.
4. **Producto:** mapa interactivo, ficha por pueblo con la curva de la noche (modelo vs. GFS), tabla de 21 pueblos ordenada por riesgo, mensaje de WhatsApp tipo semáforo y textos en quechua.
5. **Respaldo:** si Open-Meteo no responde, muestra una noche real del test (1 al 2 de agosto de 2024).

El mismo flujo corre en Python con `app/ejemplo_producto.py` (GFS → `app/modelo.py` → mapa de riesgo).

## 6. Limitaciones y próximos pasos

- **Modelo:** el viento es lo más difícil (en validación, ~0,23 en U y ~0,16 en V, frente a ~0,50 en T). A 3 km el relieve sigue suavizado: una hondonada de 200 m no se ve. Entrenamos con febrero a junio y el test es julio y agosto, así que las noches más frías de la temporada seca están poco representadas.
- **Datos:** la "verdad" es el modelo WRF, no estaciones. Hace falta validar con estaciones de SENAMHI o de la Agencia Agraria de Carhuaz.
- **Producto:** las coordenadas de los pueblos son aproximadas y el quechua es un borrador que debe revisar un hablante de Áncash.
- **Con más tiempo:** envío automático por WhatsApp o SMS a las 5 p. m. a una lista de agricultores, audio en quechua para la radio local, umbrales por cultivo y etapa (la papa en floración es más sensible) y un tablero para la Agencia Agraria de la municipalidad.
