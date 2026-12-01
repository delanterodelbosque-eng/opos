---
name: procesar-examenes
description: Convierte en preguntas los exámenes oficiales descargados que aún no se han procesado (parser + extractor + clasificador).
disable-model-invocation: true
argument-hint: [archivo.pdf | todos]
---
1. En `fuentes/registro.json`, lista los exámenes con `procesado: false` (o solo $ARGUMENTS). Empareja cada examen con su plantilla definitiva (o provisional).
2. Delega en **extractor** (uno por examen, en paralelo hasta 4): ejecuta el parser, corrige incidencias y guarda en `datos/preguntas/oficiales/`.
3. Delega en **clasificador** sobre los archivos nuevos.
4. `python3 scripts/descargar_examenes.py --procesado <archivos completados>`.
5. `python3 scripts/cobertura.py` (actualiza frecuencias) y `python3 scripts/estadisticas.py`. Muestra el resumen y las incidencias.
