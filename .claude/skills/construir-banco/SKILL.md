---
name: construir-banco
description: Genera los datos de la app (preguntas verificadas, tarjetas de huecos y convocatorias con estrategia de respuesta).
disable-model-invocation: true
---
1. `python3 scripts/validar_config.py` y `python3 scripts/validar_preguntas.py`. Si hay errores, muéstralos y para.
2. `python3 scripts/construir_banco.py`.
3. Resume cuántas preguntas, tarjetas y artículos literales entran por convocatoria y tema.
4. Recuérdame cómo abrir la app: `cd app && python3 -m http.server 8000`.
