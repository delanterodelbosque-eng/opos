---
name: generar-tema
description: Genera preguntas nuevas de un tema (redactor), las verifica en dos niveles (verificador sonnet y opus para dudas) y las somete al alegante.
disable-model-invocation: true
arguments: [convocatoria, tema, cantidad]
argument-hint: <convocatoria> <tema> [cantidad]
---
Convocatoria `$convocatoria`, tema `$tema`, cantidad `$cantidad` (vacía = 30).

1. Comprueba que existen la ficha, el tema en el mapa y los artículos descargados (o la fuente local, en ofimática). Si el mapa del tema está en `borrador`, avísame y espera confirmación.
   `python3 scripts/costes.py`: si el presupuesto del mes está superado, para y avísame. Si aún no hay «coste por pregunta verificada», propón primero un piloto de 20 con `python3 scripts/lanzar.py "/generar-tema $convocatoria $tema 20"` para medirlo.
2. **redactor** con esos parámetros.
3. **verificador** sobre el archivo de `datos/preguntas/generadas/` de la convocatoria $convocatoria y el tema $tema (solo preguntas `pendiente`). No le pases nada del razonamiento del redactor.
4. Preguntas con resultado `escalar` o con alegaciones → **verificador** con modelo **opus** e indicación de nivel "experto".
5. **alegante** sobre las recién verificadas. Las que alegue → **verificador** con modelo **opus**, nivel "experto", pasándole el motivo de la alegación.
6. Si hay rechazadas, **redactor** una sola vez con los motivos (crea preguntas nuevas) y repite 3-5 solo para esas.
7. `python3 scripts/duplicados.py` y `python3 scripts/cobertura.py $convocatoria`.
8. Resumen: creadas, verificadas, rechazadas, escaladas, alegadas, duplicados y artículos sin cubrir. Si esta sesión no la lanzó `lanzar.py`, recuérdame registrar el coste que diga `/cost`: `python3 scripts/costes.py registrar --tarea generar-tema --usd <coste> --verificadas <n>`.
