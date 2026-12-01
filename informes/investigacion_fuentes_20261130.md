# Investigacion de fuentes · 2026-11-30

## A) Fuentes locales importadas (`scripts/fuente_local.py`)

| Clave | Fuente | Bloques | Version | Notas |
|---|---|---|---|---|
| `plan-igualdad-dipucadiz` | III Plan estrategico para la igualdad de mujeres y hombres en la provincia de Cadiz 2023-2028 (Diputacion de Cadiz). PDF: https://www.dipucadiz.es/export/sites/default/igualdad/.galerias-ficheros/Programas/PlanEstrategico/Plan-estrategico-para-la-igualdad-de-mujeres-y-hombres-en-la-provincia-de-Cadiz-2023-2028.pdf | 8 apartados | 20230101 (aproximada: el PDF no trae fecha de aprobacion) | Se bajo con `curl --compressed` (dipucadiz.es sirve gzip). Es el plan vigente. Existe ademas el plan interno para la plantilla: https://www.dipucadiz.es/export/sites/default/igualdad/.galerias-ficheros/Legislacion/Plan-de-igualdad-de-oportunidades-y-protocolo-para-la-prevencion-y-sancion-de-la-violencia-por-razon-de-genero-de-la-Diputacion-Provincial-de-Cadiz.pdf . El temario dice "Plan Estrategico de Igualdad de Oportunidades entre mujeres y hombres de la Diputacion": se eligio el estrategico provincial; si se prefiere el interno, reimportar con esa URL. |
| `ofimatica-word` | 6 paginas de ayuda de Microsoft (es-es) | 114 | 20261130 | Atajos de Word, combinar correspondencia (cartas), tabla de contenido, numeros de pagina en encabezado/pie, saltos de seccion, insertar tabla. |
| `ofimatica-excel` | 10 paginas de ayuda de Microsoft (es-es) | 190 | 20261130 | Atajos de Excel, referencias relativas/absolutas/mixtas, informacion general de formulas, SI, SUMAR.SI, CONSULTAV, contar con condicion, filtros, tabla dinamica, formato condicional. |
| `ofimatica-correo-internet` | 4 paginas de ayuda de Microsoft (es-es) | 174 | 20261130 | Campo CCO en Outlook, procedimientos recomendados de Outlook, atajos de Outlook, atajos de Microsoft Edge. |

Las bases de la Diputacion no fijan version de Office ni mencionan LibreOffice, asi que se aplica el criterio por defecto (Microsoft 365 en espanol). Excepcion: el 2.o ejercicio de Chiclana (22/11/2025) es de LibreOffice; si ese tema importa, falta una fuente `ofimatica-libreoffice`.

Paginas Microsoft importadas (todas bajo https://support.microsoft.com/es-es/ ; texto literal con `Fuente: url (fecha)` al pie de cada pagina):
- Word: office/metodos-abreviados-de-teclado-de-word-95ef89dd-7142-4b50-afb2-f762f663ceb2 · word/use-mail-merge-to-personalize-letters · office/insertar-una-tabla-de-contenido-882e8564-0edb-435e-84b5-1d8552ccf0c0 · office/agregar-numeros-de-pagina-a-un-encabezado-o-pie-de-pagina-en-word-46d6dfe5-f99b-40d8-8809-be4808a291f4 · office/usar-saltos-de-seccion-...-4cdfa638-3ea9-434a-8034-bf1e4274c450 · office/insertar-una-tabla-a138f745-73ef-4879-b99a-2f3d38be612a
- Excel: accessibility/excel/keyboard-shortcuts-in-excel · excel/switch-between-relative-absolute-and-mixed-references · office/informacion-general-sobre-formulas-en-excel-ecfdc708-9162-49e8-b993-c311f47ca173 · excel/functions/if-function · excel/functions/sumif-function · excel/functions/vlookup-function · excel/count-numbers-or-dates-based-on-a-condition-in-excel · office/filtrar-los-datos-de-una-tabla-o-un-rango-01832226-31b5-4568-8806-38c37dcc180e · office/crear-una-tabla-dinamica-para-analizar-datos-de-una-hoja-de-calculo-a9a84538-bfe9-40a9-a8e9-f99134456576 · excel/use-conditional-formatting-to-highlight-information-in-excel
- Correo/Internet: outlook/mail/show-hide-and-view-the-bcc-blind-carbon-copy-field-in-outlook-for-windows · outlook/best-practices-for-outlook · office/metodos-abreviados-de-teclado-para-outlook-3cdeb221-7ae5-4c1d-8c1d-9e63216c1efd · microsoft-edge/metodos-abreviados-de-teclado-en-microsoft-edge-50d3edab-30d9-c7e4-21ce-37fe2713cfad

Advertencias de calidad:
- Las paginas en espanol de atajos de Excel y de Edge pueden llevar restos de traduccion automatica o filas desalineadas (en la de Edge, segun la comparacion con la version inglesa, Ctrl+D aparecia como "recargar" cuando guarda favorito). Las preguntas sobre atajos deben cotejarse con la tabla de la propia fuente y descartarse si la fila esta desalineada.
- Los atajos de Word/Outlook en espanol dependen del idioma (Ctrl+N = Negrita, Ctrl+A = Abrir, Ctrl+U = Nuevo).
- No cubierto: protocolos de correo (SMTP/POP3/IMAP), conceptos de Internet y redes, graficos y formato de celdas de Excel, estilos de Word, combinar correspondencia de correo y etiquetas. Candidatos oficiales: INCIBE (seguridad del correo) y las ayudas de Microsoft de graficos y estilos.

Acciones para el usuario en `config/leyes.yaml` (no editado por mi): poner `url:` en `plan-igualdad-dipucadiz` (la URL de arriba). Las tres ofimaticas son compendios de varias paginas y siguen con `url: null` y `actualizable: false`.

## B) Examenes nuevos (6 PDF en `fuentes/examenes/`, 88 en total)

| Organismo | Ano | Plaza | Ejercicio | Archivo | Plantilla |
|---|---|---|---|---|---|
| Ayto. San Fernando | 2023 (examen 25/11/2023) | Auxiliar Administrativo, 12 plazas, oposicion libre | 1.o, modelos A y B (50 preg. + reservas) | `sanfernando_aux12_2023_ej1_examen+plantilla-prov.pdf` | provisional |
| Ayto. San Fernando | 2023-24 | idem | 1.o | `sanfernando_aux12_2023_ej1_plantilla-def+alegaciones.pdf` (anuncio 22/01/2024, anexos con plantillas A y B definitivas; preguntas ANULADAS: 13 y 39 en A, 12, 38 y 44 en B) | **definitiva** |
| Ayto. Algeciras | 2026 (marzo) | Auxiliar Administrativo, 12 plazas, oposicion libre | 1.o teorico, modelos 1, 2 y 3 (100 preg. + reservas) | `algeciras_aux12_2026_ej1_examen+plantilla-prov.pdf` | provisional (no se localizo definitiva; la resolucion de reclamaciones del 07/05/2026 no cambia respuestas) |
| Ayto. Cadiz | 2024 (examen 13/01/2024) | Administrativo (C1), 6 plazas, OEP 2021-2022 | 1.o (125 preg. + 10 reserva, 135 min) | `cadiz_admin6_2024_ej1_examen.pdf` | - |
| Ayto. Cadiz | 2024 | idem | 1.o | `cadiz_admin6_2024_ej1_plantilla-prov.pdf` | provisional |
| Ayto. Cadiz | 2024 | idem | 1.o | `cadiz_admin6_2024_ej1_plantilla-def+alegaciones.pdf` (resolucion 22/01/2024: solo se anula la pregunta 8, sustituida por la reserva 126) | **definitiva** (por resolucion) |

Los 6 se descargaron sin fallos con `scripts/descargar_examenes.py` y tienen texto extraible. Falta ejecutar `scripts/parsear_examen.py` sobre ellos. Cadiz 6 Admin es el segundo C1 de Cadiz capital en el banco (antes solo el de 16 plazas de 2026).

### Descartados (mencionados, no anadidos)
- **Escaneados sin texto**: Arcos de la Frontera, 2 plazas Auxiliar Administrativo (estabilizacion, ejercicios de enero de 2026; solo la plantilla definitiva tiene texto, con las preguntas 13 y 31 impugnadas); Arcos, Administrativo interino Gestion Tributaria (dic. 2023); Arcos, plantilla de la bolsa Aux Admin 2024 (imagen; el examen ya esta en el YAML sin plantilla, y el edicto de alegaciones de 11/10/2024 en texto anula la pregunta 1 y corrige la 9 a "b"); Cadiz 6 Admin, 2.o ejercicio (caso practico en imagen); San Roque, plantillas abreviadas Aux Admin (Anexos III y XXIX) y Administrativo (XXI-XXIII), imagen y sin examen publicado.
- **Plantilla sin cuestionario publicado**: Algeciras 6 plazas Aux Admin discapacidad (plantillas 1.o 08/10/2025 y 2.o practico 02/12/2025), Algeciras 1 plaza Administrativo promocion interna (plantilla 18/02/2025), Ayto. Sevilla Aux Admin 38 plazas y Administrativo C1 estabilizacion, San Fernando 3 Aux promocion interna (el anuncio de 07/03/2024 sin fichero en la web).
- **Sin examen tipo test accesible**: Chiclana 50 Administrativos promocion interna (solo hoja de respuestas en blanco; el resto de Chiclana ya estaba cubierto), Jerez Auxiliar Administrativo promocion interna OEP 2020-2021 (examen 26/03/2026; la web solo publica criterios y notas), Diputacion consolidacion (baterias sin clave, orientativas).
- **Ajenos al objetivo o inaccesibles**: UCA nuevos (escala Gestion A2, tecnicos auxiliares, conserjeria; unico C1 nuevo: Administrativo-Informatica, plazas especializadas), Motril (Granada) administrativo 2026 (el PDF responde 410), Sanlucar la Mayor (Sevilla), Arcos Auxiliar Informatica, convocatorias de Policia Local.
- **Sin material localizado** (los buscadores indexan mal los municipios pequenos): El Puerto de Santa Maria, La Linea, Sanlucar de Barrameda, Puerto Real, Rota (5 plazas Aux Admin, BOE 06/03/2026), Conil, Barbate, Los Barrios, Medina Sidonia, Vejer, Ubrique, Villamartin, Mancomunidad de la Bahia de Cadiz, IEDT/SPRESA.

### Convocatorias proximas o en curso
- Ayuntamiento de Cadiz: 3 plazas Auxiliar Administrativo (BOP n.o 165 de 27/08/2026): examen pendiente.
- San Roque: 5 plazas Administrativo turno libre, 29 Administrativo promocion interna y 2 Administrativo de bibliotecas (BOP n.o 206 de 26/10/2026).
- Diputacion: 44 plazas Auxiliar Administrativo (BOJA 29/05/2026): examen pendiente.
- Jerez: OEP 2025 con 8 plazas Auxiliar Administrativo (funcionario) y 40 laborales; Administrativo OEP 2022 sin examen aun.

## Notas tecnicas
- La URL de San Fernando usa doble barra (`//Ficheros/RRHH/`); se mantuvo tal cual y descarga bien.
- `fuente_local.py importar` con archivo local; el plan lleva `--url` y `--version 20230101`; las ofimaticas `--version 20261130`.
