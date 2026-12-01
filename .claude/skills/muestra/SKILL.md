---
name: muestra
description: Crea o evalúa la muestra semanal de preguntas verificadas que revisa el usuario para medir la tasa de error real.
disable-model-invocation: true
argument-hint: nueva [n] | evaluar <archivo.md> | historial
---
Ejecuta `python3 scripts/muestra.py` con estos argumentos: $ARGUMENTS (si están vacíos, `nueva --n 10`).
- Con `nueva`: dime qué archivo abrir y cómo marcarlo.
- Con `evaluar`: muestra la tasa de error; si supera el 5 %, resume los motivos y propón cómo endurecer el verificador.
