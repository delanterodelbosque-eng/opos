---
name: plan-estudio
description: Genera un plan de estudio semanal hasta la fecha del examen según el peso de cada tema y, opcionalmente, tu progreso en la app.
disable-model-invocation: true
argument-hint: <convocatoria> <AAAA-MM-DD> [horas/día] [export_app.json]
arguments: [convocatoria, fecha, horas, progreso]
---
1. Ejecuta `python3 scripts/plan_estudio.py $convocatoria --examen $fecha` añadiendo `--horas-dia $horas` si se indicó y `--progreso $progreso` si se indicó.
2. Muéstrame el plan de las próximas 4 semanas y los temas con más horas, explicando por qué (peso en ejercicios, frecuencia, fallos).
