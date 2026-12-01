---
name: generar-supuesto
description: Genera supuestos prácticos (caso + 5-8 preguntas) para el ejercicio práctico, verificados y sometidos al alegante.
disable-model-invocation: true
arguments: [convocatoria, cantidad, temas]
argument-hint: <convocatoria> [nº de supuestos] [temas, p. ej. E03,E04,E05]
---
Convocatoria $convocatoria, $cantidad supuestos (vacío = 3), temas $temas (vacío = los de procedimiento, acto, recursos, órganos colegiados e interesado).

1. **redactor** en modo **supuesto** con esos parámetros.
2. **verificador** sobre `datos/preguntas/generadas/` (archivo de supuestos de la convocatoria $convocatoria), con especial atención al cómputo de fechas y plazos.
3. Dudosas → **verificador** con modelo **opus**, nivel "experto". Después **alegante** y, lo alegado, opus.
4. Resumen: supuestos creados, preguntas verificadas y rechazadas.
