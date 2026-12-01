# Bandeja de entrada de tests

Deja aquí cualquier test que consigas y ejecuta `/importar` en Claude Code.

Formatos: PDF, Word (.docx), Excel (.xlsx) o CSV, texto (.txt, .md), JSON y fotos (.jpg, .png…).
Claves que se reconocen solas: plantilla al final («1 B 2 C…»), una línea «Respuesta: b» tras cada pregunta,
la opción marcada con * o ✓, o en negrita en Word. En Excel/CSV: columnas pregunta, a, b, c, d, correcta (y opcional tema, explicación).

Qué pasa después: se descartan duplicados, el clasificador asigna tema y artículo, y el verificador comprueba la clave contra la ley
(si la clave de la academia está mal, la corrige y la vuelve a verificar). Las importadas son privadas: no se suben a git ni salen en retos.
Los exámenes oficiales no van aquí: añádelos a `fuentes/examenes_urls.yaml` o a `fuentes/examenes/`.
