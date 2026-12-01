"""Hook PreToolUse para agentes: bloquea escrituras fuera de las carpetas permitidas.
Uso en la cabecera de un agente:
  command: python3 "$CLAUDE_PROJECT_DIR/scripts/hook_limitar_escritura.py" informes ideas
"""
import json
import os
import sys
from pathlib import Path

permitidas = sys.argv[1:]
try:
    entrada = json.load(sys.stdin)
    destino = (entrada.get("tool_input") or {}).get("file_path") or (entrada.get("tool_input") or {}).get("notebook_path")
except Exception:  # noqa: BLE001
    sys.exit(0)
if not destino:
    sys.exit(0)

raiz = Path(os.environ.get("CLAUDE_PROJECT_DIR") or entrada.get("cwd") or ".").resolve()
ruta = Path(destino)
ruta = (ruta if ruta.is_absolute() else raiz / ruta).resolve()
for carpeta in permitidas:
    base = (raiz / carpeta).resolve()
    if ruta == base or base in ruta.parents:
        sys.exit(0)
print(f"Este agente solo puede escribir en: {', '.join(permitidas)}. "
      f"Para cambiar preguntas usa python3 scripts/marcar.py con un lote en informes/lotes/.", file=sys.stderr)
sys.exit(2)
