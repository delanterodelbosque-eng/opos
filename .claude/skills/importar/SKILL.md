---
name: importar
description: "Importa al banco privado los tests que el usuario deja en fuentes/entrada/ (PDF, Word, Excel/CSV, texto, fotos), los clasifica por tema y verifica la clave contra la ley."
disable-model-invocation: true
argument-hint: "[archivo | todos] [--fuente 'Academia X']"
---
1. `python3 scripts/importar.py estado`. Si la bandeja está vacía, explica al usuario dónde dejar los archivos (`fuentes/entrada/LEEME.md`) y para.
2. **importador**: analiza $ARGUMENTS (o todos), transcribe fotos, revisa y confirma los borradores.
3. **clasificador** sobre `datos/preguntas/importadas/` (solo las que no tengan `temas`).
4. **verificador** (sonnet) sobre las importadas pendientes. Las `escalar` y las que se hayan corregido (`corregir`, vuelven a pendiente) → **verificador** con modelo **opus**, nivel "experto": una clave corregida necesita dos verificaciones independientes.
5. `python3 scripts/duplicados.py` y `python3 scripts/validar_preguntas.py`.
6. `python3 scripts/construir_banco.py` (las importadas van a `app/datos/privado.json`, nunca a `banco.json`).
7. Resumen: importadas, duplicadas, verificadas, rechazadas, **claves corregidas por fuente** (% de error de cada academia) y temas que han ganado preguntas.
   Recuerda al usuario que `privado.json` no se sube a git y que en el móvil se carga desde Ajustes → Banco privado.
