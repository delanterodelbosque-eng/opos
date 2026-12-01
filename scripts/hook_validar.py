"""Hook PostToolUse de Claude Code: valida justo después de escribir
- un archivo de preguntas (datos/preguntas/**.json) → formato, ids únicos y huella de las verificadas
- un archivo de configuración (config/**.yaml) → coherencia de leyes, convocatorias y mapas
- código de la app (app/**.js) → sintaxis con `node --check` (un paréntesis de más deja la app en blanco)
- un script de Python (scripts/, tests/, app/) → compila
Si hay errores los devuelve a Claude (stderr + código 2) para que los corrija."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

try:
    entrada = json.load(sys.stdin)
    ruta = Path((entrada.get("tool_input") or {}).get("file_path", "")).resolve()
except Exception:  # noqa: BLE001  (entrada inesperada: no bloquear)
    sys.exit(0)

from comun import CONFIG, PREGUNTAS_DIR, RAIZ, archivos_preguntas  # noqa: E402


def salir(titulo, errores):
    if errores:
        print(titulo, file=sys.stderr)
        for e in errores[:40]:
            print(f"- {e}", file=sys.stderr)
        if len(errores) > 40:
            print(f"- … y {len(errores) - 40} más", file=sys.stderr)
        sys.exit(2)
    sys.exit(0)


def dentro(*carpetas):
    return any((RAIZ / c).resolve() in ruta.parents for c in carpetas)


if not ruta.exists():
    sys.exit(0)

if ruta.suffix == ".json" and PREGUNTAS_DIR.resolve() in ruta.parents:
    from validar_preguntas import ids_de, validar_archivo  # noqa: E402
    otros = ids_de([r for r in archivos_preguntas() if r.resolve() != ruta])
    errores, _ = validar_archivo(ruta, otros)
    salir(f"El archivo {ruta.name} no cumple schemas/pregunta.schema.json. Corrige:", errores)

if ruta.suffix in (".yaml", ".yml") and CONFIG.resolve() in ruta.parents:
    from validar_config import validar  # noqa: E402
    errores, _ = validar()
    salir("La configuración tiene errores. Corrige:", errores)

if ruta.suffix in (".js", ".mjs") and dentro("app") and shutil.which("node"):
    r = subprocess.run(["node", "--check", str(ruta)], capture_output=True, text=True, timeout=30)
    salir(f"{ruta.name} tiene un error de sintaxis (la app no arrancaría):", [r.stderr.strip()] if r.returncode else [])

if ruta.suffix == ".py" and dentro("scripts", "tests", "app"):
    try:
        compile(ruta.read_text(encoding="utf-8"), str(ruta), "exec")  # sin escribir .pyc
    except SyntaxError as e:
        salir(f"{ruta.name} no compila:", [f"línea {e.lineno}: {e.msg}"])

sys.exit(0)
