# Arquitectura

Dos mitades que solo se tocan por unos pocos JSON:

1. **Fábrica de preguntas** (Python + agentes de Claude Code): consigue fuentes, crea y verifica preguntas.
2. **App de estudio** (`app/`, web estática sin dependencias): las usa y devuelve progreso y reportes.

```
                 ┌─────────────── FUENTES (verdad) ───────────────┐
 BOE API ───────►│ fuentes/leyes/<norma>/<bloque>.md  (por artículo)│
                 │   + versiones/<bloque>@<fecha>.md (fecha bases) │
 EUR-Lex, sede, ►│ fuentes/local/<clave>/ (RGPD, planes, ofimática)│
 ayuda oficial   │                                                 │
 BOP / webs ────►│ fuentes/examenes/*.pdf  + registro.json         │
 tú (bandeja) ──►│ fuentes/entrada/  (tests de academias, fotos…)  │
                 └───────────┬──────────────────────┬─────────────┘
                             │                      │
        parsear_examen.py + extractor       importar.py + importador
                             │                      │
                             ▼                      ▼
   redactor ──────►  datos/preguntas/{oficiales,generadas,importadas}/*.json   ◄── hook_validar (cada escritura)
   (desde la ley)            │  estado: pendiente
                             ▼
             clasificador ─► lote ─► marcar.py   (temas + referencias)
             verificador ──► lote ─► marcar.py   (verificada / rechazada / escalar / corregir)
             verificador opus (escaladas, corregidas) · alegante (ataca las verificadas)
                             │  estado: verificada + huella (pregunta + texto legal)
                             ▼
                    construir_banco.py
                             │
   app/datos/banco.json  tarjetas.json  articulos.json  convocatorias.json   │  privado.json (solo local)
                             ▼
                          APP (navegador) ── exportar progreso ──► fuentes/progreso/
                                                                     │
                       importar_reportes.py (reportes → 'revisar')   │  entrenador (plan semanal)
```

## Vigilancia y mantenimiento (sin modelos)
- Diario: `vigilar_boe.py` (sumario del BOE) y `vigilar_paginas.py` (BOP, Diputación, Chiclana, BOJA) → `informes/vigilancia/` + aviso ntfy.
- Semanal (`semanal.py`): leyes (`boe_leyes.py actualizar`), fuentes locales, `versiones.py --marcar`, agente investigador y verificación (vía `lanzar.py`, con presupuesto), banco, costes.
- `cambios_leyes.py`: novedades normativas → informe y tarjeta en la app.

## Principios
- **Lo mecánico lo hace el código**. Los agentes deciden; los scripts escriben (`marcar.py aplica lotes`). Así no hay errores de copia y cada decisión queda en `informes/lotes/`.
- **Una sola fuente de verdad**: el texto consolidado del BOE (o documento oficial en `fuentes/local/`). Ni academias ni memoria del modelo.
- **Independencia**: quien redacta no verifica; el verificador no ve el razonamiento del redactor; el calibrando no puede leer exámenes ni preguntas (hook que bloquea lecturas).
- **Permisos mínimos**: cada agente solo puede escribir en sus carpetas (hook `hook_limitar_escritura.py` en su cabecera).
- **Huella**: al verificar se guarda un hash de la pregunta y de los artículos. Si cambia la ley o la pregunta, se detecta y se reverifica.
- **Privacidad del material de terceros**: lo importado va a `datos/preguntas/importadas/` y `app/datos/privado.json`, ignorados por git y fuera de los retos de la liga.

## Contratos de datos
| Archivo | Quién lo escribe | Quién lo lee | Formato |
|---|---|---|---|
| `config/leyes.yaml` | tú / investigador-web | boe_leyes.py, validadores | clave → id BOE, título, temas |
| `config/convocatorias/*.yaml` | tú / investigador-web | todo | ejercicios, puntuación, temas, bloques (`_plantilla.yaml`) |
| `config/mapa_temario/*.yaml` | tú (revisado) | cobertura, redactor, clasificador | tema → norma → artículos |
| `fuentes/leyes/<norma>/_indice.json` + `<bloque>.md` | boe_leyes.py | consultar_articulo, verificador, construir_banco | frontmatter + texto literal |
| `datos/preguntas/**.json` | extractor, redactor, importar.py (+ marcar.py) | todo | `schemas/pregunta.schema.json` |
| `informes/lotes/*.json` | clasificador, verificador, alegante | marcar.py | `[{"id", "verificacion"|"clasificacion"|"alegacion"|"estado"}]` |
| `app/datos/*.json` | construir_banco.py | app | ver `scripts/construir_banco.py`; con banco grande, `articulos/<norma>.json` (carga perezosa) |
| `informes/costes.jsonl` | lanzar.py, costes.py | costes.py | una línea JSON por ejecución |
| `config/presupuesto.yaml` | tú | lanzar.py, costes.py | límite mensual y objetivo por tema |
| export de la app (`progreso-*.json`) | app | importar_reportes.py, plan_estudio.py, entrenador | `js/estado.js → exportar()` |

### Pregunta (resumen; el esquema manda)
`id` (OF-/GEN-/IMP-…), `origen` (oficial|generada|importada), `enunciado`, `opciones {a,b,c,d}`, `correcta`, `explicacion`, `explicacion_opciones`, `referencias [{norma, articulo, apartado, version_boe}]`, `temas {convocatoria: [códigos]}`, `dificultad 1-3`, `estado`, `verificacion {resultado, motivo, huella…}`, `fuente` (oficiales e importadas), `caso` (supuestos), `privada` (importadas).

### Estados
`pendiente` → `verificada` | `rechazada`; `revisar` (escalada, reportada o ley cambiada), `anulada` (por el tribunal), `obsoleta` (ley derogada). Solo `verificada` llega a la app.

## App
- ES modules sin build; `index.html` carga `js/app.js`. Rutas por hash `#inicio`, `#sesion/…`.
- Lógica pura y testeada (`fsrs`, `puntuacion`, `maestria`, `rpg`, `misiones`, `liga`, `recordatorios`, `sesion`, `estado`) separada de las vistas (`vistas.js`, `juego.js`, `ui.js`).
- Estado en `localStorage` (`opos-cadiz-v1`) con try/catch; banco privado en otra clave (`opos-cadiz-privado`) que nunca se exporta.
- Pruebas: `node --test` (lógica) y `app/tests/e2e.py` (navegador real, capturas).

## Agentes
| Agente | Entrada | Salida | Modelo |
|---|---|---|---|
| investigador-web | web, BOE, BOP | `fuentes/`, `config/convocatorias/`, `informes/` | sonnet |
| extractor | PDF + borrador del parser | `datos/preguntas/oficiales/` | sonnet |
| importador | `fuentes/entrada/` | `datos/borradores/importados/` → `importar.py confirmar` | sonnet |
| clasificador | preguntas sin temas | lote → marcar.py | sonnet |
| redactor | ley + mapa + perfil de estilo | `datos/preguntas/generadas/` | opus |
| verificador | preguntas + ley | lote → marcar.py | sonnet (opus si escala) |
| alegante | verificadas | lote de alegaciones | sonnet |
| calibrando | examen anonimizado | respuestas a ciegas | sonnet |
| juez-realismo | mezcla anónima | estimación de origen | sonnet |
| entrenador | export de la app + plan | `informes/entrenador_<fecha>.md` | sonnet |
| ideador | app + ideas | `ideas/` | sonnet |
| revisor-app | código + capturas E2E | informe | sonnet |

El desarrollo de la app se hace en la conversación principal (necesita todo el contexto y la iteración rápida); los agentes son para trabajo repetitivo, independiente o con permisos restringidos.
