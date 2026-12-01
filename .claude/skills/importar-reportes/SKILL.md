---
name: importar-reportes
description: Importa el progreso exportado desde la app (reportes de preguntas y estadísticas) y detecta preguntas sospechosas.
disable-model-invocation: true
argument-hint: <export_app.json>
---
1. `python3 scripts/importar_reportes.py $ARGUMENTS`
2. Muéstrame `informes/anomalias_uso.md`.
3. Pregúntame si quiero lanzar `/verificar` sobre las preguntas reportadas o anómalas.
