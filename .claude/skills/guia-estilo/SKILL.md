---
name: guia-estilo
description: Guía de estilo y criterios de calidad de las preguntas tipo test (cómo redactan los tribunales, cómo construir distractores, qué hace inválida una pregunta). La usan el redactor, el verificador y el alegante.
user-invocable: false
---
# Guía de estilo de preguntas

## Cómo preguntan los tribunales de Cádiz
- Enunciado breve y unívoco. Fórmulas habituales: «Según el artículo X de la Ley…», «De conformidad con…», «¿Cuál de las siguientes…?», «Señale la respuesta incorrecta».
- 4 opciones (3 en algunos ayuntamientos, p. ej. Jerez): mira `opciones` en la ficha de la convocatoria.
- Aparecen en exámenes reales, con moderación: «Todas las anteriores son correctas», «Ninguna de las anteriores», «a) y b) son correctas». Máximo una opción comodín por pregunta.
- Mezcla: ≈40 % literal directo (nivel 1), 40 % relación entre artículos o excepción (nivel 2), 20 % supuesto práctico breve (nivel 3).

## Distractores
- Construidos con confusiones reales (ver `informes/confusiones.md` si existe): plazos (10/15/20 días, 1/3 meses, hábiles/naturales), órganos (Pleno/Alcalde/Junta de Gobierno Local/Presidente), mayorías (simple/absoluta/2/3), sujetos, excepciones, verbos clave («podrá»/«deberá»), redacciones de leyes derogadas (Ley 30/1992).
- Mismo formato y longitud parecida que la correcta (la correcta no debe ser la más larga ni la más precisa siempre).
- Nunca un distractor que también sea correcto según el texto legal, ni uno absurdo.

## Una pregunta es inválida si…
- Más de una opción es defendible con el texto legal (es lo que motiva las alegaciones).
- Depende de una interpretación, doctrina o jurisprudencia no incluida en las fuentes.
- Tiene doble negación o términos con dos lecturas («no es incorrecto», «salvo que no…»).
- Pregunta por un dato que la ley no dice o que ha cambiado (comprobar la fecha de versión del artículo).
- Está fuera del tema asignado.
- Copia una pregunta oficial cambiando dos palabras.

## Explicaciones (obligatorias en generadas)
- `explicacion`: por qué la correcta lo es, citando el artículo y apartado.
- `explicacion_opciones`: para cada opción incorrecta, una frase que diga exactamente qué cambia respecto a la ley («Son quince días, no diez: art. 82.2»). Es lo que verá el opositor cuando marque esa opción.

## Realismo (medido, no intuido)
- `informes/perfil_estilo.json` dice cómo pregunta cada tribunal (posición de la correcta, longitud, comodines, negativas). Las generadas deben parecerse; `/calidad` avisa de las desviaciones.
- `informes/realismo/` recoge las pistas con las que el juez distingue preguntas generadas. Cada pista repetida es una regla nueva para esta guía.
- Pistas típicas de pregunta artificial: opciones demasiado simétricas, la correcta más matizada que las demás, vocabulario que no usa la ley, enunciados largos y explicativos, distractores absurdos.
