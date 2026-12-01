---
name: prueba-humo
description: Primera prueba con datos reales (BOE, un examen de la Diputación y el RGPD) antes de lanzar nada en masa; arregla lo que falle con un test.
disable-model-invocation: true
---
1. `python3 scripts/prueba_humo.py` y lee `informes/prueba_humo.md`.
2. Por cada paso ✗: reproduce el fallo con el mínimo texto real, **añade ese caso como test** en `tests/` (fixture `proy`) y arregla el script. Repite hasta que todo esté ✓.
3. Enseña al usuario la muestra del examen y el art. 21 descargado y pídele que los compare con el PDF y con boe.es (5 minutos). No marques la tarea F1.5 del ROADMAP hasta que diga que coinciden.
