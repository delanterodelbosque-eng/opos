---
name: reference-fuentes-examenes
description: Donde estan los examenes/plantillas oficiales de Cadiz (Jerez, Chiclana, Cadiz capital, Diputacion, UCA, Algeciras, San Fernando, SAS) y trampas tecnicas al descargar
metadata:
  type: reference
---

Busquedas hechas el 2026-11-30 (dos rondas). No repetir; solo mirar novedades.

**Como encontrar los PDF**: las paginas de proceso listan todos los ficheros; extraer con curl --compressed + regex de `href=...pdf`. Los buscadores indexan mal los municipios pequenos: mejor ir a la pagina de empleo de cada web.
- Jerez: https://www.jerez.es/ofertas-de-empleo-publico/procesos-selectivos-en-tramite/{auxiliar-administrativo-2020-ol, administrativo-2019, oep-2019-2020-2021-promocion-interna/{administrativo-...,auxiliar-administrativo-promocion-interna-oep-2020-2021}}; Aux PI 2026 solo publica criterios/notas (sin examen). OEP 2022 administrativo y OEP 2025 pendientes.
- Chiclana: https://www.chiclana.es/areas-municipales/comercio-y-empleo/personal/convocatorias-funcionarios (+ /historico). Cubierto entero; 50 Admin PI solo tiene hoja en blanco. Plantillas A/B de Aux 13 plazas son IMAGEN.
- Cadiz capital: paginas tipo https://institucional.cadiz.es/seis-plazas-de-administrativoa-oep-2021-2022 ; ficheros en /sites/default/files/tablon/archivos/. 6 Admin 2024 ya incorporado (2.o ejercicio escaneado). Pendiente: 3 Aux (BOP 27/08/2026).
- Diputacion: procesos en tramite https://www.dipucadiz.es/funcion_publica_y_recursos_humanos/oferta-empleo-publico/Procesos-selectivos-en-tramite-00001 ; finalizados .../procesos-finalizados/ofertas-de-empleo-publico/Auxiliar-Administrativo-a-Oposicion-libre. Consolidacion = baterias sin clave. 44 Aux: aun solo bases.
- San Fernando: https://www.sanfernando.es/ayto/RRHH/ListadoDocumentos.asp?txtCategoriaID=3 (ficheros en /tramites//Ficheros/RRHH/<id>/). 12 Aux 2023 incorporado; 3 Aux PI 2024 sin fichero.
- Algeciras: paginas https://www.algeciras.es/es/temas/desarrollo-economico/{oferta-de-empleo-publico-2024, oferta-empleo-publico-2023, seleccion-personal}/ ; 12 Aux 2026 incorporado (solo plantilla prov); las plantillas de 6 Aux discap, 1 Admin PI y 7 Aux 2.o ej. no traen cuestionario.
- UCA PTGAS: https://personal.uca.es/examenes-de-convocatorias/ (solo se cogieron Aux C2 y Admin PI C1; el resto es A2/tecnicos).
- Arcos: https://arcosdelafrontera.es/empleo-publico/ ; casi todo escaneado (sin texto). San Roque: transparencia.sanroque.es seleccion-personal, plantillas abreviadas en imagen. Sevilla (sevilla.org): solo plantillas.
- SAS OEP 2025: .../convocatorias-oep-2025/cuadro-de-evolucion/{auxiliar-administrativoa, administrativoa}.
- Sin material localizable (2026-11): El Puerto, La Linea, Sanlucar de B., Puerto Real, Rota, Conil, Barbate, Los Barrios, Medina, Vejer, Ubrique, Villamartin, Mancomunidad Bahia, IEDT/SPRESA.

**Trampas tecnicas**: www.dipucadiz.es envia gzip aunque no se pida; para fuente_local usar `curl --compressed` a un archivo y luego importar el archivo. motril.es devuelve 410. Los PDF de Arcos y San Roque tienen texto de sello de firma invertido (no es contenido). Ofimatica: support.microsoft.com se baja bien con curl --compressed -A Mozilla; extraer solo `<main>`.

**Fuentes locales importadas (2026-12-01)**: LibreOffice help.libreoffice.org/latest/es/text (HTML estatico, se baja con curl; menus dinamicos, sacar enlaces de .../guide/main.html; funciones de Calc estan en las paginas de categoria scalc/01/04060106,04060181,04060184,04060105,04060109). TUE: BOE doc.php?id=DOUE-Z-2010-70005 (version 2010, no la de 2016). ROM Cadiz: institucional.cadiz.es/sites/default/files/areamunicipal/documentos/Reglamento%20Org%C3%A1nico%20Municipal.pdf (enlazado desde transparencia.cadiz.es/normativa-resoluciones/). Informatica: guia glosario INCIBE 2017 (pdf); no define hardware ni IMAP. En Windows usar `python -I -X utf8` (PYTHONUTF8 se ignora con -I).

**Importado 2026-12-01 (2.a tanda)**: rom-dipucadiz (dipucadiz.es/export/sites/default/secretaria_general/.galerias-de-ficheros/legislacion/Reglamento-organico-DPCA-2023.pdf, se baja bien con curl --compressed), rbel-and (BOJA https://www.juntadeandalucia.es/boja/2006/31/d1.pdf; para trocear: `pdftotext -enc UTF-8` sin -layout, insertar salto antes de "Artículo N." y cortar el texto de otra disposición al final; -layout con 2 columnas rompe el troceo). Bases 44 Aux: misma URL de dipucadiz_aux_44.yaml baja bien (Decreto 4/02/2026, 25 pags). En scripts propios NO usar `python -I` (pierde el path de scripts/); usar PYTHONUTF8=1.
