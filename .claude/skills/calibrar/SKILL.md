---
name: calibrar
description: Mide la fiabilidad del verificador haciéndole resolver a ciegas preguntas de exámenes oficiales.
disable-model-invocation: true
argument-hint: [nº de preguntas, por defecto 40]
---
1. `python3 scripts/calibracion.py preparar --n N`, con N = $ARGUMENTS (40 si está vacío). La clave se guarda fuera del proyecto.
2. Delega en el agente **calibrando** con el archivo `_ciega.json` creado (tiene bloqueado el acceso a exámenes y preguntas, así que la prueba es limpia).
3. `python3 scripts/calibracion.py evaluar informes/calibracion/ronda_<fecha>_respuestas.json`.
4. Muéstrame el % de acierto, los fallos con seguridad alta y qué contexto le faltó. Si baja del 95 %, propón cambios concretos (guía de estilo, documentos locales que faltan, usar opus).
