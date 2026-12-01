# Oposiciones C1/C2 Cádiz — banco de preguntas y app de estudio

Proyecto para Claude Code: agentes que buscan exámenes oficiales, descargan las leyes del BOE troceadas por artículo, extraen y redactan preguntas, las verifican en dos niveles, las atacan como haría un opositor que alega y alimentan una app de estudio. Todo lo mecánico lo hacen scripts (sin coste de modelo y sin errores de copia).

Qué hacer y en qué orden: **`docs/ROADMAP.md`** (o simplemente `/siguiente-tarea` en Claude Code). Diseño en `docs/ARQUITECTURA.md`, decisiones en `docs/DECISIONES.md`.

## Puesta en marcha (una vez)
1. Python 3.10+ y dependencias: `pip install -r scripts/requirements.txt`
2. `git init`, `git config core.hooksPath .githooks` (valida y pasa los tests antes de cada commit) y primer commit.
3. Abre la carpeta con `claude` y acepta confiar en ella (activa hooks y permisos del proyecto).
4. Windows: si `python3` no existe, cámbialo por `python` en `.claude/settings.json`, en las cabeceras de `.claude/agents/*.md` y en los `SKILL.md`.
5. Comprueba que todo funciona: `python3 -m pytest -q tests` y `/probar-app` (para el E2E: `pip install playwright && playwright install chromium`).
6. Opcional: repo **privado** en GitHub; `.github/workflows/ci.yml` pasa los tests en cada push.

## Primeros pasos
1. `/actualizar-fuentes` → vigila el BOE, descarga exámenes y las 21 normas (cada norma entera en una sola petición al BOE). Lo que no se pueda descargar te lo lista para bajarlo a mano.
2. **Revisa tú** `config/mapa_temario/dipucadiz_aux_44.yaml` contra el Anexo I (pon `estado: revisado`) y la penalización en `config/convocatorias/` (`verificado_contra_bases: true`).
3. `/procesar-examenes` → exámenes oficiales a preguntas (parser + extractor + clasificador).
4. `/calibrar` → mide cuánto acierta el verificador en preguntas reales. Objetivo ≥ 95 %.
5. `/calidad` → te dice qué temas generar primero (los específicos valen doble en la Diputación).
6. `/generar-tema dipucadiz_aux_44 E04 30` → redactor → verificador (sonnet) → dudas a opus → alegante → opus.
7. `/generar-huecos` → miles de tarjetas literales del BOE (plazos, órganos, mayorías) gratis.
8. `/construir-banco` y abre la app: `cd app && python3 -m http.server 8000` (ver `app/README.md`). Sin banco propio arranca con una demo.
9. Cada semana: `/muestra` (revisas 10 preguntas tú) y `scripts/semanal.sh` / `semanal.ps1` programado.

## Comandos
| Comando | Qué hace |
|---|---|
| `/actualizar-fuentes [foco]` | Vigilancia BOE, exámenes, leyes, cambios normativos, fuentes nuevas |
| `/procesar-examenes [archivo]` | Parser + extractor + clasificador sobre PDFs nuevos |
| `/generar-tema <conv> <tema> [n]` | Redacta, verifica en dos niveles y somete a alegaciones |
| `/verificar [archivo]` | Verifica pendientes y `revisar` |
| `/calibrar [n]` | Fiabilidad del verificador con exámenes reales a ciegas |
| `/realismo [n]` | ¿Se distinguen las generadas de las reales? Perfil de estilo + juez a ciegas |
| `/generar-supuesto <conv> [n] [temas]` | Supuestos prácticos (caso + preguntas) para el ejercicio práctico |
| `/muestra [nueva\|evaluar archivo\|historial]` | Tu control semanal de calidad |
| `/calidad` | Config, formato, duplicados, cobertura y orden recomendado |
| `/generar-huecos [conv]` | Tarjetas de huecos desde el BOE |
| `/plan-estudio <conv> <fecha> [h/día] [export]` | Calendario hasta el examen |
| `/prueba-humo` | Primera prueba con el BOE, un examen y el RGPD reales |
| `/fuente-local <clave> [archivo\|url]` | RGPD, planes, ordenanzas, ayuda oficial de ofimática → fuente verificable |
| `/importar [archivo] [--fuente X]` | Tests que consigas (PDF, Word, Excel/CSV, texto, fotos) → banco privado verificado |
| `/importar-reportes <export>` | Reportes y estadísticas de la app → preguntas a revisar |
| `/informe-semanal [export]` | Entrenador: análisis de tu progreso y plan de la semana |
| `/nueva-convocatoria <id> [bases]` | Alta de un ayuntamiento o plaza nueva desde sus bases |
| `/siguiente-tarea [id]`, `/probar-app` | Avanzar por el ROADMAP · tests + navegador con capturas |
| `/consultar-articulo <norma> <art>` | Texto vigente (`--buscar`, `--indice`, `--listar`) |
| `/estado`, `/construir-banco`, `/ideas-app` | Resumen, datos de la app, ideas |

## Agentes (`.claude/agents/`)
| Agente | Papel | Modelo | Puede escribir en |
|---|---|---|---|
| investigador-web | Convocatorias, exámenes, contexto local, confusiones | sonnet | fuentes, informes, config/convocatorias |
| extractor | Revisa el borrador del parser | sonnet | datos/preguntas/oficiales, borradores, informes |
| importador | Tests de terceros y fotos → borradores limpios | sonnet | datos/borradores/importados, informes |
| clasificador | Temas y referencias (vía `marcar.py`) | sonnet | informes |
| redactor | Preguntas nuevas desde el texto legal | opus | datos/preguntas/generadas, informes |
| verificador | Verificación independiente (sonnet; opus para dudas vía comando) | sonnet | informes (lotes) |
| calibrando | Examen a ciegas del verificador, sin acceso a exámenes ni preguntas | sonnet | informes/calibracion |
| alegante | Ataca preguntas verificadas como un opositor | sonnet | informes/lotes |
| juez-realismo | Distingue a ciegas oficiales de generadas y explica qué las delata | sonnet | informes/realismo |
| entrenador | Analiza tu progreso exportado y planifica la semana | sonnet | informes |
| ideador | Ideas para la app (no programa) | sonnet | ideas |
| revisor-app | Control de calidad de la app | sonnet | — |

Las carpetas permitidas se imponen con un hook en la cabecera de cada agente (`scripts/hook_limitar_escritura.py`), así el verificador y el alegante no pueden tocar las preguntas: deciden en un lote y `scripts/marcar.py` lo aplica.

## Importar tests que consigas
1. Deja los archivos en `fuentes/entrada/`: PDF, Word, Excel/CSV, texto o **fotos** de un test en papel.
2. `/importar --fuente "Academia X"`. Se reconocen solas las claves en plantilla final («1 B 2 C…»), «Respuesta: b» tras cada pregunta, opción con * o ✓, opción en negrita en Word y columnas de Excel (pregunta, a, b, c, d, correcta).
3. Se descartan las que ya tienes, el clasificador les asigna tema y artículo y el verificador comprueba la clave **contra la ley**: si la academia se equivoca, la corrige (y lo confirma un segundo verificador). Al final ves el % de error de cada academia.
4. Son **privadas**: van a `app/datos/privado.json`, que no se sube a git ni se publica ni sale en retos. En el móvil se cargan desde Ajustes → Banco privado.

## Garantías de calidad
- **Huella**: al verificar se guarda un resumen de la pregunta y del texto legal. Si cambia cualquiera de los dos, la validación lo detecta y hay que reverificar. Si la ley cambia en el BOE, `boe_leyes.py` marca `revisar` solo las preguntas afectadas.
- **Calibración** contra exámenes reales: ids anónimos, clave fuera del proyecto (`~/.oposiciones_cadiz/`) y un agente que tiene bloqueado leer exámenes y preguntas.
- **Alegante** + verificador experto para las dudosas.
- **Muestra semanal** revisada por ti, con historial de tasa de error.
- **Duplicados** y **cobertura ponderada** por lo que cae en examen.
- **Realismo medido**: perfil de estilo de cada tribunal (posición de la correcta, longitudes, comodines, negativas) y prueba a ciegas con el juez; un tercio de cada lote son «preguntas espejo» del mismo artículo que una oficial.
- **Explicación por opción**: cada pregunta dice por qué falla cada distractor; la app lo muestra junto al artículo literal.
- **Bucle con la app**: reportes y estadísticas de uso vuelven al verificador.

## App de estudio
Test, simulacros con la puntuación real, repaso espaciado, tarjetas literales, RPG por ramas, misiones, liga y retos con amigos, recordatorios y calendario. Detalle en `app/README.md`. Tests: `cd app && node --test tests/*.test.mjs`.

## Tareas programadas
- Diaria (gratis, sin modelos): `python3 scripts/semanal.py --diario` → BOE y webs oficiales (BOP, Diputación, Chiclana, BOJA).
- Semanal: `python3 scripts/semanal.py` → lo diario + leyes + fuentes locales + normativa por fecha + agente investigador y verificación (con presupuesto) + banco + costes.
- macOS/Linux (`crontab -e`): `30 8 * * * cd /ruta/oposiciones-cadiz && ./scripts/semanal.sh --diario >> informes/semanal.log 2>&1` y `0 7 * * 1 cd /ruta/oposiciones-cadiz && ./scripts/semanal.sh >> informes/semanal.log 2>&1`
- Windows: dos tareas en el Programador con `powershell.exe -ExecutionPolicy Bypass -File C:\ruta\oposiciones-cadiz\scripts\semanal.ps1` (añade `--diario` en la diaria).
- Avisos al móvil: app **ntfy**, suscríbete a un tema con nombre difícil de adivinar y define `NTFY_TOPIC`.
- Costes: `python3 scripts/costes.py` (gasto por mes y tarea, coste por pregunta verificada y proyección para completar el banco). Límite en `config/presupuesto.yaml`.

## Desarrollo
- La app se programa desde la conversación principal de Claude Code (`app/CLAUDE.md` tiene las convenciones que se cargan solas). Agentes de apoyo: **ideador** (qué hacer), **revisor-app** (revisión) y el script E2E (`/probar-app`).
- El hook comprueba al guardar la sintaxis de cada `.js` y `.py`, el formato de las preguntas y la configuración.
- CI en GitHub Actions (`.github/workflows/ci.yml`); publicación manual de la app con `deploy-app.yml` (nunca incluye `privado.json`).

## Scripts útiles sin modelos
`versiones.py` (normativa a la fecha de las bases) · `cambios_leyes.py` (novedades) · `vigilar_paginas.py --probar` · `analizar_progreso.py <export>` · `costes.py` · `lanzar.py "/skill"` · `prueba_humo.py`.

## Pendiente de completar
- Temario literal del Anexo I (`dipucadiz_aux_44.yaml` tiene títulos resumidos) y mapa revisado por ti.
- Chiclana: temario y puntuación (sus bases).
- RGPD y Plan de Igualdad de la Diputación en `fuentes/local/` (no están en el BOE).
- Identificadores BOE con `id_comprobado: false`: se comprueban solos en la primera descarga.
