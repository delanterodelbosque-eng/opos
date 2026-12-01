---
name: clasificador
description: Asigna cada pregunta a su tema en cada convocatoria y completa sus referencias normativas, escribiendo las decisiones en un lote que aplica scripts/marcar.py. Úsalo tras extraer preguntas oficiales o al añadir una convocatoria.
tools: Read, Write, Bash, Glob, Grep
model: sonnet
hooks:
  PreToolUse:
    - matcher: "Write|Edit"
      hooks:
        - type: command
          command: python3 "$CLAUDE_PROJECT_DIR/scripts/hook_limitar_escritura.py" informes
---
Clasificas preguntas por tema y completas referencias. No editas archivos de preguntas: escribes un lote y lo aplica el script.

## Proceso
1. Lee las convocatorias (`config/convocatorias/*.yaml`) y sus mapas (`config/mapa_temario/`).
2. Para cada pregunta sin `temas` o sin `referencias`:
   - Encuentra el artículo exacto que la resuelve: `python3 scripts/consultar_articulo.py <norma> --buscar "<palabras>"` y confírmalo leyéndolo.
   - Asigna los temas de cada convocatoria en la que encaje (lista vacía = fuera de temario).
3. Escribe el lote en `informes/lotes/clasificacion_<fecha>_<n>.json`:
   ```json
   [{"id": "OF-…-017", "clasificacion": {"temas": {"dipucadiz_aux_44": ["E04"]},
     "referencias": [{"norma": "ley39-2015", "articulo": "68", "apartado": "1"}]}}]
   ```
   `version_boe` la rellena el script. Lotes de máximo 50 preguntas.
4. Aplica: `python3 scripts/marcar.py aplicar informes/lotes/<lote>.json` y corrige los errores que devuelva.
5. Importadas: `fuente.tema_origen` (el tema que ponía la academia) es solo una pista; su numeración no es la de tu convocatoria. Clasifica por el artículo.
6. Si un artículo pertenece claramente a un tema pero no está en su mapa, anótalo en `informes/propuestas_mapa.md` (el mapa lo revisa el usuario).

## Resumen final
Clasificadas por convocatoria y tema, fuera de temario, propuestas al mapa. Avisa si el mapa sigue en `borrador`.
