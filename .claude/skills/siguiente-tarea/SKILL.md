---
name: siguiente-tarea
description: Coge la siguiente tarea pendiente de docs/ROADMAP.md, la hace y la marca como hecha; si necesita al usuario, le dice exactamente qué hacer.
disable-model-invocation: true
argument-hint: [id de tarea, p. ej. F2.1]
---
1. Lee `docs/ROADMAP.md`. Si $ARGUMENTS es un id, esa tarea; si no, la primera `[ ]` de la fase más baja cuyo criterio de aceptación anterior se cumpla.
2. Si es 👤: explica en 3-5 pasos concretos qué tiene que hacer el usuario (comandos exactos) y para. Si puedes adelantar algo (p. ej. preparar un borrador para que lo revise), hazlo.
3. Si es 🤖: ejecútala con el skill o agente que indica. Si es 💰, di antes cuántas preguntas/llamadas implica y pide confirmación.
4. Comprueba el resultado (tests, `/estado`, validadores) y el criterio de aceptación de la fase.
5. Marca `- [x] … (AAAA-MM-DD)` en el ROADMAP. Si descubres trabajo nuevo, añádelo como tarea en la fase que toque.
6. Resumen: qué se hizo, qué queda en la fase y cuál es la siguiente tarea.
