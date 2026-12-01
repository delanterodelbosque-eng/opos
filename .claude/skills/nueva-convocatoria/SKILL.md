---
name: nueva-convocatoria
description: "Da de alta una convocatoria nueva (ayuntamiento o Diputación, C1 o C2) a partir de sus bases: YAML, temario, mapa de artículos, leyes que falten y prioridades."
disable-model-invocation: true
argument-hint: "<id, p. ej. chiclana_aux> [url o pdf de las bases]"
---
1. Consigue las bases: la URL/PDF de $ARGUMENTS o **investigador-web** (BOP de Cádiz, BOE, sede del ayuntamiento). Guarda el PDF en `fuentes/local/`.
2. Copia `config/convocatorias/_plantilla.yaml` a `config/convocatorias/<id>.yaml` y rellena **solo lo que digan las bases**: plazas, ejercicios, nº de preguntas y opciones, tiempo, puntuación y penalización, temario literal y bloques. Lo dudoso → `VERIFICAR` y `verificado_contra_bases: false`.
   - `normativa:` qué redacción de las leyes vale (busca «normativa vigente» en las bases) con la cita literal.
   - Ejercicios que no sean test (ortografía, psicotécnico, ofimática práctica, desarrollo, oral, idioma): ponlos con su `tipo`; `validar_config.py` avisará de que la app no los prepara y debes crear una tarea en la fase 9 del ROADMAP con qué haría falta.
3. Normas del temario que no estén en `config/leyes.yaml` → añádelas (con `boe_id` si lo encuentras) y `python3 scripts/boe_leyes.py <clave>`.
4. Borrador de `config/mapa_temario/<id>.yaml` (`estado: borrador`): reutiliza los mapas existentes para temas equivalentes.
5. `python3 scripts/validar_config.py`, `python3 scripts/cobertura.py` y **clasificador** sobre las preguntas existentes para asignarles también los temas de la nueva convocatoria.
6. Resumen: qué temas ya tienen preguntas (por coincidir con otras convocatorias), cuáles faltan, qué tiene que revisar el usuario (mapa, puntuación) y una tarea nueva en `docs/ROADMAP.md`.
