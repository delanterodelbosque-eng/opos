# Banco de preguntas · oposiciones C1/C2 de administración local en Cádiz

Objetivo: preguntas tipo test realistas, ceñidas al temario y verificadas contra la ley vigente, para Auxiliar (C2) y Administrativo (C1) de la Diputación de Cádiz y ayuntamientos de la provincia (prioridad: Chiclana), y una app para estudiarlas. Todo en español.

**Qué hacer ahora:** `docs/ROADMAP.md` (o `/siguiente-tarea`). Diseño: `docs/ARQUITECTURA.md`. Por qué es así: `docs/DECISIONES.md`.

## Reglas de oro (todos los agentes)
1. **Fuente de verdad**: solo `fuentes/leyes/` (BOE consolidado), `fuentes/local/` (documentos oficiales importados con `fuente_local.py`: EUR-Lex, sede de la Diputación o del ayuntamiento, ayuda oficial del fabricante para ofimática) o una plantilla **definitiva**. Nunca academias, foros ni memoria del modelo.
1b. **Fecha de la normativa**: vale la redacción que digan las bases de cada convocatoria (`normativa:` en su YAML). `boe_leyes.py` guarda esa versión y `versiones.py` marca las preguntas afectadas.
2. **Material de terceros** (academias, libros): solo entra por `/importar`, al banco privado (`datos/preguntas/importadas/`, `privada: true`), con su clave verificada contra la ley. Nunca se copia a `generadas/`, no se imita al redactar, no se publica ni sale en retos.
3. **Lo mecánico lo hace el código**: leyes con `scripts/boe_leyes.py`; exámenes con `scripts/parsear_examen.py`; tests de terceros con `scripts/importar.py`; cambios de estado, verificación y clasificación con `scripts/marcar.py`. Nadie edita a mano `fuentes/leyes/` ni los campos `estado`/`verificacion`.
4. **Toda pregunta lleva referencia**: norma (clave de `config/leyes.yaml`) + artículo + apartado si procede.
5. **Estados**: `pendiente` → `verificada` | `rechazada`; además `revisar`, `anulada`, `obsoleta`. La app solo muestra `verificada`.
6. **Independencia**: el verificador y el alegante no ven el razonamiento del redactor.
7. **Configurable**: opciones, tiempo y penalización salen de `config/convocatorias/`.
8. Lo que no se pueda comprobar se marca e informa; nunca se inventa.

## Mapa del proyecto
- `config/` leyes, convocatorias, mapas tema→artículos, vigilancia del BOE
- `fuentes/` exámenes (PDF), leyes por artículo, documentos locales, `registro.json`, `entrada/` (bandeja de tests para importar), `progreso/` (exports de la app)
- `datos/preguntas/{oficiales,generadas,importadas}/` preguntas · `datos/borradores/` salida de parser e importador · `datos/tarjetas/` huecos del BOE
- `informes/` salidas de agentes y scripts (`lotes/` = decisiones para `marcar.py`, `capturas/` = E2E)
- `scripts/` código determinista (convenciones en `scripts/CLAUDE.md`) · `tests/` pytest · `app/` la aplicación (convenciones en `app/CLAUDE.md`)
- Formato de pregunta: `schemas/pregunta.schema.json`. Guía de estilo: skill `guia-estilo`.

## Flujo
Primero: `/prueba-humo` (datos reales antes de nada)
Fuentes: `/actualizar-fuentes` → `/procesar-examenes` → `/fuente-local` (lo que no está en el BOE) → `/importar` (tests que consigas)
Banco: `/calidad` (orden) → `/generar-tema` · `/generar-supuesto` · `/generar-huecos` → `/construir-banco`
Control: `/calibrar`, `/realismo`, `/muestra`, `/verificar`, `/estado`
Estudio: `/plan-estudio`, `/informe-semanal` (entrenador + reportes de la app)
Desarrollo: `/siguiente-tarea`, `/probar-app`, `/ideas-app`, `/nueva-convocatoria`

## Cómo trabajar
- Tareas largas sin supervisión y pilotos: `python3 scripts/lanzar.py "/skill …"` (registra coste y respeta `config/presupuesto.yaml`). Informe: `python3 scripts/costes.py`.
- Programado: `python3 scripts/semanal.py --diario` (vigilancia, gratis) y `python3 scripts/semanal.py` (semanal).
- La app se desarrolla en esta conversación principal; agentes solo para trabajo repetitivo, independiente o con permisos restringidos.
- Tras cambiar scripts: `python3 -m pytest -q tests`. Tras cambiar la app: `/probar-app`. El hook valida al guardar (preguntas, config, sintaxis de .js y .py).
- Python 3.10+, `pip install -r scripts/requirements.txt`. En Windows usar `python` si `python3` no existe.
