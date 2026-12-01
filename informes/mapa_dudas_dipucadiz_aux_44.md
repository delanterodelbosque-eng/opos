# Dudas del mapa propuesto · Auxiliar Administrativo C2, Diputación de Cádiz (44 plazas)

Mapa: `informes/mapa_propuesto_dipucadiz_aux_44.yaml` (estado «propuesto»). Lo demás ya está decidido y razonado en las notas y en el comentario de cambios de cada tema. Aquí solo quedan las decisiones que debe tomar una persona.

Pista general: los dos exámenes oficiales de Auxiliar de la Diputación (2023 y 2026, 102 preguntas con referencia) caben enteros en el mapa propuesto. Las preguntas «fuera de todo tema» de `mapa_evidencias.json` vienen de otras convocatorias: el C1 de la Diputación, ayuntamientos, UCA y SAS. Por eso el criterio ha sido el título del tema y no la frecuencia en esos otros exámenes.

---

**1. ¿Importas las bases de las 44 plazas (BOP Cádiz núm. 28, 11/02/2026, Anexo I) con `fuente_local.py` antes de dar el mapa por revisado?**
En `fuentes/local/bases/` solo están las bases del C1, así que los títulos del C2 no se han podido contrastar con el Anexo I. Hay tres títulos sospechosos:
- C05 dice «organización y competencias municipales», que se solapa con C07. En el C1, el tema equivalente es solo «principios constitucionales y regulación jurídica».
- C08 y E11 incluyen los dos «El interesado».
- E02 empieza con un «Funcionarios.» genérico.
Recomendación: **sí**. Hasta entonces, el mapa se queda en «propuesto».

**2. ¿Dejas fuera del C2 los bloques que solo aparecen en otras convocatorias mientras el Anexo I no los nombre?**
Son: transparencia (ley19-2013, ley1-2014-and, unas 49 preguntas), subvenciones (lgs, 19), responsabilidad patrimonial y potestad sancionadora (ley40 25-37, unas 17), abstención y recusación (ver duda 4), habilitados nacionales (rd128 salvo el art. 3), ordenanzas en general (lbrl 49, 9), otras entidades locales (lbrl 42-45, laula), servicios públicos locales (lbrl 84-87), acceso al empleo, carrera y permisos (trebep 16-20, 47bis-49, 55-61, 70, 78-84), consulta y participación en PRL (lprl 33-40) y tratamientos concretos de datos (lopdgdd 19-27).
Recomendación: **sí, fuera**. Ninguno encaja en un título del C2 y los exámenes de Auxiliar de la Diputación no los han preguntado. Si el Anexo I real los nombra, se añaden al tema que corresponda.

**3. ¿Mantienes la ejecución de los actos (ley39 97-105: ejecutoriedad y ejecución forzosa) en E05, «eficacia y validez»?**
Hay 12 preguntas en otras convocatorias, 5 de ellas del art. 100. La ejecutoriedad es parte de la eficacia del acto, pero el título no dice «ejecución».
Recomendación: **sí**, como está en la propuesta.

**4. ¿Añades abstención y recusación (ley40 23-24) a E04, «Fases del procedimiento… derechos del interesado»?**
Hay 7 preguntas en otras convocatorias. Son reglas sobre quién tramita el procedimiento, no una fase. Además, el art. 53 de la Ley 39/2015 no recoge la recusación entre los derechos del interesado.
Recomendación: **no**. Si el Anexo I dice «abstención y recusación», van a E04.

**5. ¿Dejas la violencia de género (lo1-2004, ley13-2007-and) fuera de C10, «Igualdad y no discriminación»?**
Hay 6 preguntas, casi todas de Algeciras. El título habla de igualdad, planes de igualdad y el Plan de la Diputación, no de violencia de género.
Recomendación: **fuera**, salvo que el Anexo I la nombre.

**6. ¿Incluyes los municipios de gran población (lbrl 121-127: Pleno, Alcalde, Junta de Gobierno) en C07, «El municipio. Organización»?**
Encaja en «Organización» y se pregunta en Cádiz, Algeciras y Jerez, pero no en los exámenes de la Diputación.
Recomendación: **sí**, limitado a 121-127, como está en la propuesta. Si el Anexo I dice solo «organización municipal» sin más, se puede quitar sin perder nada de los exámenes de la Diputación.

**7. ¿En E08 incluyes solo las prerrogativas y los efectos del contrato (lcsp 188-191) y dejas fuera la ejecución, la modificación y la resolución (192-217)?**
Hay unas 13 preguntas de 189-214 en otras convocatorias. El título resumido solo habla de «contratos administrativos… selección del contratista», y la Diputación pregunta sobre todo aptitud, adjudicación y disposiciones adicionales.
Recomendación: **sí**, 188-191 dentro y 192-217 fuera, salvo que el Anexo I hable de «efectos, cumplimiento y extinción».

**8. ¿Hace falta el Reglamento Orgánico de la propia Diputación como fuente local para E07?**
Hay 8 preguntas del `rom-cadiz`, pero es el reglamento del Ayuntamiento de Cádiz y no se aplica a la Diputación, así que no está en el mapa. El reglamento de la Diputación no está en `config/leyes.yaml`. E07 se cubre hoy con LBRL, TRRL, ROF y RD 128/2018, que es lo que preguntó la Diputación.
Recomendación: **no por ahora**. Solo se importaría si el Anexo I o algún examen de la Diputación lo citan.

**9. En E14, ¿se estudia LibreOffice y se deja fuera Microsoft Word/Excel?**
Los dos exámenes de la Diputación preguntan LibreOffice Calc y Writer, nunca Microsoft. Solo hay una pregunta de Word, de otra convocatoria. La propuesta incluye LibreOffice Writer, Calc e Impress, correo e internet e informática básica.
Recomendación: **sí, solo LibreOffice**, salvo que el Anexo I nombre Microsoft Office. En ese caso se añaden `ofimatica-word` y `ofimatica-excel`.
