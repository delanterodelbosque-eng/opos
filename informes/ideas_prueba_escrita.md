# Preparar la prueba escrita dentro de la app: propuestas

Fecha: 2026-12-01. Solo propuestas, nada programado. Convocatoria de referencia: `config/convocatorias/dipucadiz_admin.yaml`.

## 0. Qué dicen las bases (y qué no)

Del texto oficial de la Diputación (`fuentes/local/bases/dipucadiz_admin_bases.txt`, base séptima, 2.2 y 2.3):

- Ejercicio 2: desarrollar por escrito dos temas al azar, uno de Materias Comunes y otro de Específicas. 60 minutos en total, sin textos ni móvil.
- Cada tema se puntúa de 0 a 10 y hace falta un 5 en cada uno. Después se lee en público ante el tribunal.
- Si el aspirante no contesta alguno de los dos temas, se suspende la lectura y la nota es 0.
- Ejercicio 3 (supuesto práctico): 60 minutos, sin textos legales. «Los criterios y sistema de puntuación serán comunicados por el Tribunal antes de la realización del ejercicio». Se valora «la preparación y correcta aplicación de los conocimientos teóricos a la resolución de los problemas prácticos».
- Las bases NO detallan criterios de corrección del ejercicio 2 (estructura, ortografía, citas). Lo que sigue sobre criterios no sale de la Diputación.

Consecuencias de diseño:

1. Un tema en blanco o muy flojo hunde todo el ejercicio. Cuenta más no tener ningún agujero que pulir un tema. Hay 12 temas comunes y 28 específicos, y salen al azar.
2. 30 minutos por tema, de memoria, a mano y leído en voz alta. Hay que entrenar en ese formato.
3. Criterios de otras administraciones, solo como referencia (no son de Cádiz, no los he leído enteros, solo los extractos del buscador). Aparecen expresión y presentación (hasta 1 punto), descuentos por faltas de ortografía (0,25 por falta leve), conclusión que relacione los apartados y máximos deducibles por errores:
   - [Comunidad de Madrid, criterios de valoración del 2.º ejercicio](https://www.comunidad.madrid/sites/default/files/aud/empleo/2313-2023_criterios_valoracion_2_ejercicio_sin_firma.pdf)
   - [Región de Murcia, Anexo VI](https://sede.carm.es/documentos/1895/Anexo%20VI%20Criterios%20de%20valoraci%C3%B3n.pdf)

   Propuesta: una sección `criterios_escrito:` en el YAML de cada convocatoria, con una plantilla por defecto marcada «orientativa, no de las bases». Cuando salga una convocatoria real, se rellena con lo que digan sus bases.

## 1. Evidencia que sostiene el diseño (todas con enlace; las cifras de fuentes secundarias van marcadas)

| Principio | Fuente | Qué se puede afirmar |
|---|---|---|
| Recuperación (free recall) mejor que releer | [Roediger y Karpicke 2006](https://pubmed.ncbi.nlm.nih.gov/16507066/) | Con examen diferido (2 días, 1 semana) recuerda más quien se autoexaminó que quien releyó. Releer da más confianza y menos retención. |
| Recuperación vs elaborar mientras se mira el texto | [Karpicke y Blunt 2011, Science](https://pubmed.ncbi.nlm.nih.gov/21252317/) | Recuperar superó a hacer mapas conceptuales con el texto delante, incluso en preguntas de inferencia y cuando la prueba final era un mapa. |
| Efecto de la prueba, tamaño | [Rowland 2014, meta-análisis](https://pubmed.ncbi.nlm.nih.gov/25150680/) y [Adesope et al. 2017](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Rethinking-the-Use-of-Tests-A/99900601154801842) | Beneficio de moderado a alto frente a releer. Las g de 0,50 y 0,70 salen de una reseña secundaria: verifícalas antes de citarlas. Adesope: el feedback no siempre aumenta el efecto. |
| Utilidad de las técnicas | [Dunlosky et al. 2013](https://scholars.duke.edu/publication/954654) | Alta: práctica de recuperación y práctica espaciada. Moderada: interrogación elaborativa, autoexplicación, intercalado. Baja: releer y subrayar. |
| Intercalado | [Kornell y Bjork 2008](https://pubmed.ncbi.nlm.nih.gov/18578849/) | Mezclar categorías ayuda a discriminarlas aunque «parezca» peor. Parte del efecto es del intercalado y parte del espaciado. |
| Ejemplos resueltos y desvanecimiento | [Atkinson, Renkl y Merrill 2003](https://asu.elsevierpure.com/en/publications/transitioning-from-studying-examples-to-solving-problems-effects-/) y [Sweller et al. 2019](https://cris.maastrichtuniversity.nl/en/publications/cognitive-architecture-and-instructional-design-20years-later/) | Pasar de ejemplo completo a incompleto y a problema propio, con avisos que piden nombrar el principio, mejoró la transferencia cercana. En la lejana no fue fiable. El ejemplo resuelto sirve al empezar. Con más nivel, resolver gana. |
| Rúbricas formativas | [Panadero y Jönsson 2013](https://deustoteka.deusto.es/bitstreams/250f3dd0-ef57-4a29-b4f6-fb5cf82a94c9/download) | Pueden mejorar rendimiento y autorregulación (transparencia, menos ansiedad, reflexión), pero la evidencia no es uniforme. |
| Autoevaluación | [Panadero, Brown y Strijbos 2016](https://link.springer.com/content/pdf/10.1007%2Fs10648-015-9350-2.pdf) | La autoevaluación entrenada mejora el uso de estrategias de autorregulación. El efecto depende del contexto, y la mayoría de meta-análisis son de primaria y secundaria. |
| Feedback | [Hattie y Timperley 2007](https://findanexpert.unimelb.edu.au/scholarlywork/334554-the-power-of-feedback) | Funciona mejor el feedback sobre la tarea y sobre cómo mejorarla que el elogio. Las cifras de resumen de terceros requieren verificación. |
| Escritura | [Graham, Harris y Santangelo 2015](https://www.readingrockets.org/resources/resource-library/research-based-writing-practices-and-and-common-core-meta-analysis-and-meta) | Evidencia sobre todo de K-8. Se usa solo como apoyo débil: planificar antes de escribir y usar estrategias explícitas de estructura. |

Límites de la evidencia que hay que decir claro:

- Casi nada se ha probado con opositores adultos ni con temas jurídicos de 30 minutos.
- Nada demuestra que la corrección por palabras clave prediga la nota de un tribunal. Por eso se presenta como lista de comprobación de cobertura, nunca como «tu nota es 6,3».
- «Transfer-appropriate processing» (practicar como se examina) es un principio sensato, pero no he verificado una fuente con enlace. Lo trato como hipótesis razonable.

## 2. Datos base comunes (un único script que alimenta todas las ideas)

Propuesta: `scripts/generar_esqueletos.py` → `datos/esqueletos/<convocatoria>.json`, derivado solo de fuentes oficiales y del banco ya verificado.

Por tema (`C01`...`E28`):

- `epigrafes`: el texto literal del Anexo I partido en frases (ya está en el YAML; p. ej. E04 da 7 u 8 epígrafes). Son los «apartados» de cualquier tema.
- `normas_articulos`: de `config/mapa_temario/<conv>.yaml`. Hoy está en estado `propuesto`, pendiente de revisión humana. Es dependencia: sin revisión, las comprobaciones de artículo darían falsos avisos.
- `terminos_clave`: nombres de instituciones, órganos y figuras extraídos de las rúbricas de los artículos en `fuentes/leyes/` (BOE consolidado) y del propio epígrafe.
- `datos_duros`: plazos, mayorías, cuantías y órganos extraídos del texto legal con expresiones regulares (por ejemplo `(\d+) (días|meses|años)( hábiles| naturales)?`), cruzados con las tarjetas de huecos ya verificadas (`datos/tarjetas/dipucadiz_admin.json`).
- `articulos_calientes`: los artículos con más preguntas en el banco y en los exámenes oficiales (`informes/frecuencias.md`). Es lo que más rinde saber citar.
- `confusiones`: pares de datos que se mezclan (de `informes/confusiones.md`), para avisar «¿plazo de X o de Y?».
- `plantilla_tipo`: la estructura recomendada según el tipo de tema (institución/órgano, procedimiento, régimen jurídico, hacienda, empleo, ofimática). Es una clasificación de 7 categorías a mano, una sola vez.

Notas honestas:

- Los sinónimos fallan en la coincidencia por palabras. Se normaliza (minúsculas, sin tildes, raíz corta de 5-6 letras) y siempre se permite «sí lo puse, con otras palabras». El algoritmo propone y la persona decide.
- Un modelo de lenguaje redactando «temas modelo» es contenido nuevo: solo valdría con cita por frase, verificado contra la ley y marcado `estado` como el resto. No lo doy por hecho (ver idea 5).

## 3. Ideas, ordenadas por impacto/esfuerzo

### Idea 1. «Esqueleto de memoria» (recuperación del índice del tema)

Cómo funciona en pantalla (móvil, 5 minutos por la mañana):

1. La app enseña solo el título del tema y un temporizador (por defecto 4 min).
2. La persona escribe de memoria el índice: apartados, normas y artículos que citaría, datos duros (plazos, órganos). Un cuadro de texto libre o una lista por líneas.
3. Al terminar o al acabarse el tiempo, aparece la lista de epígrafes del Anexo I con marcas automáticas «detectado / no detectado» (por palabras clave), que la persona corrige con un toque.
4. Se muestra una columna con lo omitido: epígrafes, artículos y datos duros que faltaron. Esa lista son los «agujeros».
5. Cada tema es una tarjeta FSRS: «recuerdo del esqueleto» (de 0 a 4 según % cubierto). Así reaparece espaciada, mezclada con los demás temas, también en la mazmorra y en la sesión diaria.
6. Cada agujero genera automáticamente una tarjeta de huecos o un enlace a la tarjeta ya existente.

Datos que necesita: `epigrafes`, `terminos_clave`, `normas_articulos`, `datos_duros` (sección 2). Nuevo campo de estado: `escritos.esqueletos[tema] = {fecha, cobertura, agujeros[], fsrs}` (compatible con `fusionarDefecto()`).

¿Generable desde el BOE? Sí, casi todo. Lo único manual: revisar el mapa tema→artículos y la clasificación de las 7 plantillas.

Evidencia: recuperación libre (Roediger y Karpicke 2006; Karpicke y Blunt 2011), repetición espaciada y recuperación (Dunlosky 2013). Si se hiciera con el índice a la vista, sería un mapa conceptual con texto delante, que rinde menos.

Progreso: % de temas con esqueleto ≥ 80 % a los 7 días; mapa de calor de 40 temas (rojo = nunca hecho o hundido); curva de cobertura media; tiempo hasta rellenar el esqueleto.

Esfuerzo: S-M. Impacto: alto. Encaje: reutiliza FSRS, sesión y textos de temas. Es el MVP.

### Idea 2. «Tema a contrarreloj» con corrector determinista

Cómo funciona:

1. Modo «examen»: la app saca dos temas al azar, uno de comunes y otro de específicos, como en las bases. Opciones: 60 minutos para los dos, o 30 por tema.
2. Tres formatos: (a) teclado en pantalla con contador de tiempo y palabras; (b) papel: la persona escribe a mano, como el día real, y luego transcribe o marca con la lista de comprobación (como el simulacro en papel que ya existe en `papel.js`); (c) lectura en voz alta con cronómetro, para el ensayo de la lectura pública.
3. Al terminar, el corrector determinista da una lista de comprobación, no una nota:
   - cobertura de epígrafes (% detectado);
   - artículos citados que están en el mapa del tema y artículos citados que NO están (aviso, no error: pueden ser válidos);
   - datos duros acertados (plazo cerca del concepto) y discordantes;
   - estructura: ¿hay introducción, apartados y conclusión? (detección por marcadores y longitud de párrafos);
   - tiempo y ritmo (palabras por minuto), longitud frente a lo que cabe en un folio y medio a mano;
   - alertas de ortografía básicas (diccionario ligero) solo si hay criterio configurado.
4. Se guarda el texto en `localStorage`. Los textos viejos no se muestran para releer: sirven de comparación y para detectar errores repetidos.
5. Los fallos entran como tarjetas de huecos (error → tarjeta) y se reprograman en FSRS.

Datos que necesita: los de la sección 2 y un `criterios_escrito:` configurable por convocatoria (pesos orientativos: contenido, estructura, citas, expresión). Nada de la ley sale de fuera.

Evidencia: recuperación con feedback (Rowland 2014; Hattie y Timperley 2007: feedback sobre la tarea y cómo mejorar). Práctica con tiempo y formato real: principio de procesamiento apropiado a la transferencia (sin enlace verificado). Cuidado: la coincidencia de palabras clave no es calidad. Un «relleno» con palabras clave puntúa alto. Por eso el resultado es un checklist y se contrasta con la autoevaluación de la idea 3.

Progreso: cobertura media por tema y por bloque; omisiones repetidas; ritmo de escritura; tiempo medio para completar el esquema; nº de temas escritos completos / 40 (con fecha de cada intento).

Esfuerzo: M. Impacto: alto. Encaje: nueva vista `escrito.js`, reutiliza el cronómetro del simulacro y el modelo de datos del papel.

### Idea 3. Rúbrica con autoevaluación calibrada

Cómo funciona: tras escribir (idea 2) o una vez por semana, la persona se puntúa con una rúbrica de 5 criterios con descriptores concretos en 3 niveles. Ejemplo: «Contenido legal exacto: 0 = varios errores de plazo/órgano; 1 = datos básicos correctos; 2 = datos y artículos clave correctos». Los criterios sugeridos son contenido y exactitud, estructura, citas normativas, claridad y expresión, y ajuste al tiempo. Antes de ver el checklist automático, la persona se pone nota. Después la app compara: «Te diste 7. El checklist detecta 62 % de cobertura y 2 plazos erróneos. Tiendes a sobrevalorarte 1,3 puntos».

Datos: lista de criterios y descriptores en el YAML (configurables por convocatoria); historial `autoeval[] = {tema, nota_propia, cobertura_auto, fecha}`. No necesita BOE.

Evidencia: [Panadero y Jönsson 2013](https://deustoteka.deusto.es/bitstreams/250f3dd0-ef57-4a29-b4f6-fb5cf82a94c9/download) y [Panadero, Brown y Strijbos 2016](https://link.springer.com/content/pdf/10.1007%2Fs10648-015-9350-2.pdf) (autoevaluación y rúbrica con descriptores). Además, quien relee se siente más seguro y recuerda menos (Roediger y Karpicke 2006): la calibración corrige esa ilusión. Es el mismo principio que la app ya aplica en «errores seguros» del test.

Progreso: sesgo medio (nota propia menos checklist) y error absoluto, en una gráfica que debe converger hacia 0.

Esfuerzo: S. Impacto: medio-alto. Encaje: como paso final de la idea 2 y de la idea 4. Aviso: si la rúbrica nunca se contrasta con una persona real (tutor, compañero, tribunal en una convocatoria anterior), la calibración se calibra contra el propio checklist, no contra la nota real. Conviene permitir pegar la nota real cuando un preparador corrija un tema.

### Idea 4. Supuesto práctico escrito, a partir de los supuestos tipo test que ya existen

Cómo funciona:

1. La app muestra el enunciado de un supuesto (de los supuestos tipo test del banco), pero sin las opciones, con 15-20 minutos y un cuadro de texto: «Redacta tu resolución: cuestiones jurídicas, norma y artículo aplicable, plazo, órgano y propuesta».
2. Antes de escribir hay un minuto de plan obligatorio: lista de 3-5 cuestiones a resolver (autoexplicación breve).
3. Tras escribir se revela la clave: la resolución de referencia como lista de pasos (cuestión → norma y artículo → plazo/órgano → conclusión), construida a partir de las preguntas verificadas del supuesto y sus referencias (norma + artículo + apartado).
4. Comprobación determinista: ¿citó los artículos de referencia del supuesto? ¿Aparecen los plazos y órganos de la clave? ¿Siguió la secuencia cuestión → norma → aplicación → conclusión?
5. Autoevaluación con la rúbrica de la idea 3, adaptada (identificación del problema, norma aplicable, aplicación al caso, conclusión).
6. Desvanecimiento: primero ejemplo resuelto completo; luego resolución con pasos dados a medias; luego en blanco (ver idea 5 para el mismo mecanismo).

Datos: los supuestos ya existentes en el banco con `referencia`. Hay que mirar cuántos supuestos verificados con 4+ preguntas hay por tema (informes de cobertura). Si hay pocos, esta idea queda limitada por banco, no por código. La clave de referencia sale de preguntas verificadas, así que no hace falta inventar contenido.

Evidencia: ejemplos resueltos → ejercicios incompletos → problemas propios (Atkinson, Renkl y Merrill 2003; Sweller et al. 2019). Autoexplicación (Dunlosky 2013, utilidad moderada). Las bases piden «correcta aplicación de los conocimientos teóricos a los problemas prácticos» y exigen resolver sin textos legales, así que citar de memoria cuenta.

Progreso: % de cuestiones de la clave identificadas por supuesto; evolución del primer intento al tercero con el mismo tipo de supuesto; supuestos resueltos por bloque.

Esfuerzo: M. Impacto: medio-alto para el ejercicio 3, que hoy no se entrena. Encaje: reutiliza `juego.js`/supuestos.

### Idea 5. Tema modelo con desvanecimiento (esqueleto estructurado, luego huecos, luego en blanco)

Cómo funciona: para cada tema hay una escalera de 4 peldaños que la persona sube cuando la cobertura de la idea 1 supera un umbral:

1. Esqueleto completo: epígrafes + artículos + extractos LITERALES de la ley (los selecciona el script, no un modelo de lenguaje). Se estudia con una pregunta de autoexplicación por apartado («¿qué diferencia este plazo del de X?»).
2. Esqueleto con los datos duros tapados (cloze de plazos, órganos y artículos).
3. Solo los epígrafes del Anexo I.
4. Hoja en blanco (idea 2).

El peldaño 1 no es un tema escrito en prosa por la app: esto evita mandar al opositor a memorizar un texto ajeno o a copiar el estilo de una academia. Una redacción modelo en prosa solo se admitiría si cada frase lleva cita y pasa `/verificar`, y siempre seguida de una recuperación sin mirar.

Datos: los de la sección 2 y selección de extractos literales (el BOE consolidado ya está por artículo).

Evidencia: [Atkinson, Renkl y Merrill 2003](https://asu.elsevierpure.com/en/publications/transitioning-from-studying-examples-to-solving-problems-effects-/) (desvanecimiento + avisos de principio), [Sweller et al. 2019](https://cris.maastrichtuniversity.nl/en/publications/cognitive-architecture-and-instructional-design-20years-later/). Aviso: el ejemplo resuelto funciona al empezar y pierde valor con la experiencia, de modo que el peldaño 1 se usa una vez o dos, no como lectura repetida.

Progreso: peldaño máximo alcanzado por tema; nº de temas en peldaño 4 con cobertura ≥ 80 %.

Esfuerzo: M-L. Impacto: medio. Encaje: depende de las ideas 1 y 2. No empezar por aquí.

### Idea 6. Plan y simulacro escrito completo (intercalado, espaciado, errores a tarjetas)

Cómo funciona:

- Una vez por semana, «simulacro del ejercicio 2»: dos temas al azar (uno común, uno específico), 60 minutos, formato papel opcional y lectura en voz alta después. El sorteo está ponderado hacia los temas con peor cobertura y los más fallados en el test.
- Programación de esqueletos con espaciado (FSRS), intercalando bloques y temas de comunes y específicos. Se cuela en el plan de estudio de la mañana como bloque fijo de 10-15 minutos.
- Regla «nunca un tema en blanco»: ejercicio de «tema mínimo» (8-10 líneas con definición, norma, estructura y una cifra clave) que se pide en cualquier tema donde la cobertura sea baja. Cubre el caso de la nota 0 por no contestar un tema.
- Los errores y omisiones (de ideas 1, 2 y 4) se convierten en tarjetas y en `errores seguros`.
- Ensayo de lectura pública: cronómetro de lectura y ritmo; registro de si se llegó al final en el tiempo.

Datos: plan existente, FSRS, `escritos[]` e historial. Sin datos nuevos del BOE.

Evidencia: espaciado e intercalado (Dunlosky 2013; Kornell y Bjork 2008: parte del efecto es del intercalado). Para escritos concretos nadie ha medido el intervalo óptimo: es un ajuste razonable, no una cifra probada.

Progreso: temas con esqueleto recuperado en los últimos 21 días (cobertura de los 40 temas); nº de simulacros semanales; tendencia de cobertura y de tiempo.

Esfuerzo: M. Impacto: medio-alto cuando hay convocatoria. Encaje: `plan-estudio`, `recordatorios`, `mazmorra`.

## 4. Orden por impacto/esfuerzo

| Pos. | Idea | Impacto | Esfuerzo | Nota |
|---|---|---|---|---|
| 1 | 1. Esqueleto de memoria | Alto | S-M | Base de todo. MVP |
| 2 | 3. Rúbrica y autoevaluación calibrada | Medio-alto | S | Se monta sobre la 1 y la 2 |
| 3 | 2. Tema a contrarreloj con checklist | Alto | M | Núcleo del ejercicio 2 |
| 4 | 4. Supuesto práctico escrito | Medio-alto | M | Depende del banco de supuestos |
| 5 | 6. Plan y simulacro escrito completo | Medio-alto | M | Integra todo con el plan |
| 6 | 5. Tema modelo con desvanecimiento | Medio | M-L | Solo tras tener datos y uso |

## 5. Recomendación: por dónde empezar (MVP)

1. Script `generar_esqueletos.py` con epígrafes (literales del Anexo I), mapa de artículos revisado y términos clave. Antes, revisar el mapa tema→artículos de `dipucadiz_admin` (hoy `propuesto`).
2. Vista «Esqueleto» (idea 1) con una tarjeta FSRS por tema y solo para el temario general del C1 (comunes + específicos que casi cualquier convocatoria de C1 de la provincia comparte). Es válido aunque aún no haya convocatoria.
3. Añadir el paso de rúbrica corta (idea 3, 3 criterios) para empezar a medir sesgo.
4. Después, el modo «tema a contrarreloj» (idea 2) solo con teclado, checklist y alerta de «tema mínimo».
5. Medir 3-4 semanas: ¿se usa por las mañanas?, ¿sube la cobertura con el intervalo?, ¿baja el sesgo de autoevaluación? Decidir si merece la idea 4 o la 6.

Mejor criterio de éxito real: cuando pase una convocatoria, comparar la nota real con el checklist de la app y ajustar pesos. Sin ese dato, la app no sabe si lo que mide predice el aprobado.

## 6. Qué NO hacer, según la evidencia

- No usar releer, subrayar ni resumir con el texto delante como actividad principal. Dunlosky 2013 las valora como de baja utilidad, y releer da más confianza que retención ([Roediger y Karpicke 2006](https://pubmed.ncbi.nlm.nih.gov/16507066/)).
- No hacer «mapas conceptuales con el apunte abierto» como sustituto de recordar: rinden menos que la recuperación ([Karpicke y Blunt 2011](https://pubmed.ncbi.nlm.nih.gov/21252317/)).
- No copiar esquemas ni temarios de academias ni imitar su estilo: viola la regla 2 del proyecto, y además el aprendizaje sale de generar el esquema, no de leerlo hecho.
- No dar una «nota» numérica por palabras clave como si fuera la del tribunal. Es falsa precisión (nadie ha validado esa correspondencia). Se da cobertura y avisos.
- No premiar con XP o rachas por palabras escritas o tiempo en pantalla: incentiva rellenar y no mejora el recuerdo. Premiar recuperación espaciada (esqueletos a su hora) y cierre de agujeros.
- No escribir solo a teclado si el examen es a mano y se lee en público. Al menos un simulacro semanal en papel y en voz alta.
- No cargar temas modelo en prosa sin cita por frase y sin verificar. El contenido legal de la app sale solo de `fuentes/`.
- No «empapar» un solo tema con muchos repasos seguidos (agrupar) ni dejar los 40 temas para el final. El espaciado y el intercalado superan al agrupado ([Kornell y Bjork 2008](https://pubmed.ncbi.nlm.nih.gov/18578849/)), aunque se sienta peor.
- No presentar los tamaños del efecto como garantía de aprobado. Los estudios son de laboratorio y alumnado en general.

## 7. Dudas abiertas

- ¿Cuántos supuestos verificados con clave utilizable hay por tema? Condiciona la idea 4 (revisar `informes/cobertura_*.md`).
- ¿La revisión del mapa tema→artículos está al día? Es prerrequisito de las ideas 1, 2 y 4.
- Hay que verificar con el texto original las cifras de efecto (g de Rowland y Adesope) antes de ponerlas en la app.
- No he encontrado bases de ayuntamientos de Cádiz (Chiclana incluida) con criterios de corrección del ejercicio escrito. Cuando salga la convocatoria, ese texto sustituye a la plantilla orientativa.
