---
name: reference-bases-c1-zona
description: Donde estan las bases de Administrativo C1 (Chiclana PI, Jerez, Cadiz, Diputacion) ya leidas y lo que sigue sin localizarse (2026-12-01)
metadata:
  type: reference
---

Informe completo en informes/bases_c1_zona.md (2026-12-01). No repetir busquedas.

- Chiclana: solo hay bases de Admin PI 50 plazas (BOP 95, 23/05/2023: https://www.chiclana.es/fileadmin/user_upload/personal/5._BOP_95_DE_23-05-2023.pdf); sin Admin libre. Los PDF de BOP de Chiclana (95 y 110) tienen texto ilegible (fuente propia, sin OCR instalado): se leyeron renderizando con pypdfium2 a PNG y mirando la imagen (Read). Sin tesseract/pdftoppm/fitz en la maquina; si hay pypdfium2, pdfplumber, pdfminer.
- Jerez: bases en el BOP completo (varias plazas, 2 columnas: usar pdfplumber con crop mitad izq/der). Admin libre 2022 (7 plazas, BOP 77 25/04/2025) = 3 ejercicios con desarrollo y supuesto con textos legales; Admin PI 14 plazas (BOP 182 21/09/2022) en https://www.jerez.es/ofertas-de-empleo-publico/procesos-selectivos-en-tramite/oep-2019-2020-2021-promocion-interna/administrativo-promocion-interna-oep-2020-2021
- Cadiz capital: 6 Admin (BOP 175 13/09/2023), 16 Admin (BOP 205 28/10/2025, base 4.1.8, Anexo VIII); paginas institucional.cadiz.es/16-plazas-de-administrativosas-oep-2023-2024-y-2025-oposici%C3%B3n
- San Fernando, Puerto Real, Conil, Medina, Vejer, El Puerto: ningun Admin libre; solo anuncios BOE de PI/estabilizacion 1-8 plazas sin leer. Los resumenes del buscador a veces mienten (p. ej. dijo 7 Admin en BOE-A-2025-17678, que son TAG/tecnicos): verificar siempre en el documento.
