# Dudas del mapa propuesto · dipucadiz_admin (Administrativo C1)

Acompaña a `informes/mapa_propuesto_dipucadiz_admin.yaml`. El resto del mapa ya está decidido con dos criterios: el título literal del Anexo I y lo que han preguntado los tribunales (`informes/mapa_evidencias.json`). Aquí quedan solo las decisiones que conviene que tome una persona. En el YAML, lo que depende de una duda ya aparece incluido según mi recomendación y va marcado «duda Dn» en la nota.

Contestar «sí» o «no» a cada una basta para cerrar el mapa.

---

**D1. ¿Quitamos el Reglamento Orgánico del Ayuntamiento de Cádiz (`rom-cadiz`) de esta convocatoria?** E13 y C08 tienen 8 preguntas clasificadas con ese reglamento.
Recomiendo **sí, quitarlo**. Es la norma de otra entidad, el Ayuntamiento de Cádiz, y esas preguntas vienen de exámenes de ese ayuntamiento. La Diputación tiene su propio Reglamento Orgánico, que no está en `fuentes/`. Si E13 y E20 lo necesitan (E20 cita «El reglamento orgánico»), habría que importarlo con `/fuente-local` desde la sede de la Diputación. Mientras tanto, E13 queda cubierto con LBRL, ROF y Ley 40/2015.

**D2. ¿Incluimos la parte del TREBEP que el temario no nombra: deberes (52-54) y acceso al empleo (55-62) en E16, y pérdida de la condición de funcionario (63-68, que incluye la jubilación) en E17?**
Recomiendo **sí**. Ningún epígrafe nombra estos artículos, pero E16 empieza por «La función pública», que da cabida a los deberes y al acceso. Los tribunales lo preguntan mucho: hay 16 preguntas de 52-62 clasificadas en E16 y 4 de 63-67 (jubilación, renuncia y pérdida) clasificadas en E17. La pérdida va mejor en E17, junto a las situaciones administrativas y la separación disciplinaria. Si se dejan fuera, estas preguntas no tendrían tema.

**D3. ¿Incluimos en C08 («Competencias») los servicios públicos locales y la intervención en la actividad de los ciudadanos (LBRL 84-87)?**
Recomiendo **sí**. Según el art. 85.1 LBRL, los servicios públicos locales son los que se prestan «en el ámbito de sus competencias», así que son la forma de ejercerlas. Hay 8 preguntas (arts. 84, 85, 85 bis y 86) que hoy no tienen tema en ningún sitio.

**D4. ¿C07 («La Provincia. Organización…») incluye las competencias de la Diputación (LBRL 36-38 y LAULA 11-15)?**
Recomiendo **sí**. El epígrafe abre con «La Provincia» como enunciado general, y las competencias provinciales (asistencia a municipios) son lo propio de la Diputación que convoca. En contra: C08 nombra expresamente «Competencias» y C07 no. Si la respuesta es «no», hay que quitar esas dos líneas de C07, y entonces las competencias provinciales se quedan sin tema.

**D5. ¿C12 (igualdad, «Discriminación y relaciones desiguales») incluye el concepto de violencia de género (LO 1/2004 art. 1; Ley andaluza 13/2007 arts. 1-4)?**
Recomiendo **sí, pero solo el concepto y los tipos**. La LO 1/2004 la define como «manifestación de la discriminación […] y las relaciones de poder», que es justo lo que nombra el epígrafe. En C12 hay 4 preguntas de concepto. Los derechos de las víctimas (Ley 13/2007 arts. 26-27, 2 preguntas) se quedan fuera porque el epígrafe no los menciona.

**D6. ¿C11 incluye los servicios de prevención y la consulta y participación de los trabajadores (LPRL 30-40: recursos preventivos, delegados de prevención)?**
Recomiendo **sí**. El epígrafe empieza nombrando la Ley de Prevención en general y después concreta. Los delegados de prevención (art. 35) han salido 2 veces y los recursos preventivos (art. 32 bis) 1 vez, todas clasificadas en C11. Si la respuesta es «no», C11 queda en LPRL 1-4 y 14-29.

**D7. ¿Ampliamos E14 a la preparación y adjudicación de contratos (contrato menor art. 118, perfil del contratante art. 63, procedimiento abierto simplificado art. 159, valor estimado arts. 101-102, modificación y resolución arts. 189-214)?**
Recomiendo **no**. El epígrafe se limita a régimen jurídico, delimitación, principios y aplicación a las entidades locales, y eso ya queda cubierto con LCSP 1-37 y las disposiciones adicionales 2ª y 3ª. Esas preguntas, unas 47 citas de artículos, vienen sobre todo de exámenes de otras convocatorias con un temario de contratación más amplio. Contra mi recomendación: son la mayor parte de lo que queda sin tema. Si se prefiere cubrirlas, el bloque más preguntado (115-120 y 156-159) podría ir en E14.

**D8. ¿E23 («Los tributos locales») incluye el detalle de cada impuesto municipal (TRLRHL 60-110: IBI, IAE, IVTM, ICIO, plusvalía)?**
Recomiendo **sí**. «Los tributos locales» incluye los impuestos, y se han preguntado (IBI, arts. 60 y 75). Advierto que es el bloque más grande del mapa, unos 50 artículos muy técnicos. Si la respuesta es «no», E23 se queda en TRLRHL 2-59 y 131-134.

**D9. En ofimática (E27), ¿preparamos Microsoft Office y LibreOffice, o solo uno?**
Recomiendo **las dos** hasta saber qué usa el tribunal. Las bases no dicen nada (lo he comprobado en el texto del PDF) y las preguntas oficiales que tenemos son sobre todo de LibreOffice Calc, Writer e Impress, con alguna de Word. Si se averigua el paquete que usa la Diputación, se quita el otro.

**D10. ¿Añadimos el Reglamento de Bienes de las Entidades Locales de Andalucía (Decreto 18/2006) a `config/leyes.yaml`?**
Recomiendo **sí**. E15 dice «Bienes de las Entidades Locales de Andalucía», y ese reglamento es el desarrollo andaluz directo de la Ley 7/1999. Hoy lo cubre el reglamento estatal (RBEL), que en Andalucía solo se aplica de forma supletoria. Se publicó en el BOJA y no en el BOE, así que entraría por `/fuente-local`. Mientras no esté, E15 se apoya en la Ley 7/1999, la LBRL y el RBEL.
