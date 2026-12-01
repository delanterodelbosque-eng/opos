---
name: informe-semanal
description: Informe semanal de estudio a partir del progreso exportado de la app (entrenador) y procesado de reportes de preguntas.
disable-model-invocation: true
argument-hint: [archivo de progreso]
---
1. Export más reciente: $ARGUMENTS o el último `fuentes/progreso/progreso-*.json`. Si no hay, explica: App → Ajustes → Tu progreso → Exportar (o Copiar progreso y pegarlo en un archivo) y déjalo en `fuentes/progreso/`.
2. `python3 scripts/importar_reportes.py <export>` (reportes → `revisar`; estadísticas → anomalías).
3. **entrenador** con ese export.
4. Si hay preguntas en `revisar` por reportes o anomalías → **verificador** (modelo opus, nivel experto) sobre ellas y `python3 scripts/construir_banco.py`.
5. Muestra el resumen del entrenador y el plan de la semana.
