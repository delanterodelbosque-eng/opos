---
name: generar-huecos
description: Genera tarjetas de huecos (plazos, órganos, mayorías) directamente del texto del BOE, sin coste de modelo.
disable-model-invocation: true
argument-hint: [convocatoria]
---
1. `python3 scripts/generar_huecos.py $ARGUMENTS`
2. Enséñame 5 tarjetas al azar del resultado para comprobar que se leen bien.
3. `python3 scripts/construir_banco.py` para llevarlas a la app.
