---
name: actualizar-fuentes
description: Vigila el BOE, descarga exámenes oficiales y leyes, detecta cambios normativos y busca fuentes nuevas con el investigador-web.
disable-model-invocation: true
argument-hint: [foco opcional]
---
1. `python3 scripts/vigilar_boe.py` y `python3 scripts/vigilar_paginas.py` (código 3 = novedades: destácalas; en las webs, sobre todo fechas de examen y PDFs de exámenes o plantillas).
2. `python3 scripts/descargar_examenes.py` y anota los fallos.
3. `python3 scripts/boe_leyes.py actualizar` (la primera vez descarga todo; después solo lo cambiado y marca `revisar`), `python3 scripts/fuente_local.py actualizar` y `python3 scripts/versiones.py --marcar` (preguntas afectadas por la fecha de la normativa de cada convocatoria).
3b. `python3 scripts/cambios_leyes.py` (novedades normativas para estudiar).
4. Delega en **investigador-web**: convocatorias nuevas, exámenes, contexto local y tabla de confusiones. Foco del usuario: $ARGUMENTS
5. `python3 scripts/validar_config.py`.
6. Resumen: convocatorias nuevas, novedades en webs oficiales, fuentes nuevas, descargas fallidas (para bajar a mano), cambios normativos, preguntas marcadas `revisar` y URLs de vigilancia que el usuario debe confirmar.
