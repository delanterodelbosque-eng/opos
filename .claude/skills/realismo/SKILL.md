---
name: realismo
description: Mide si las preguntas generadas se distinguen de las reales (perfil de estilo + juez a ciegas) y propone reglas para la guía de estilo.
disable-model-invocation: true
argument-hint: [nº por tipo, por defecto 20]
---
1. `python3 scripts/perfil_estilo.py` y muéstrame las desviaciones de `informes/perfil_estilo.md`.
2. `python3 scripts/realismo.py preparar --n N`, con N = $ARGUMENTS (20 si está vacío).
3. Delega en **juez-realismo** con el archivo `_mezcla.json` creado.
4. `python3 scripts/realismo.py evaluar informes/realismo/ronda_<fecha>_respuestas.json`.
5. Resume: % de detección (ideal ≈ 50 %), las pistas más repetidas y propón reglas concretas para `.claude/skills/guia-estilo/SKILL.md`. No las apliques sin mi visto bueno.
