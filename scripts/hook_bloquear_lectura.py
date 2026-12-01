"""Hook PreToolUse para la calibración: impide que el agente lea o busque en rutas donde podría
encontrar las respuestas (p. ej. datos/). Uso: hook_bloquear_lectura.py datos fuentes/examenes"""
import json
import sys

prohibidas = [p.strip("/") for p in sys.argv[1:]]
try:
    entrada = json.load(sys.stdin)
    valores = json.dumps(entrada.get("tool_input") or {}, ensure_ascii=False)
except Exception:  # noqa: BLE001
    sys.exit(0)
for p in prohibidas:
    if p in valores:
        print(f"Durante la calibración no puedes acceder a '{p}': resuelve solo con fuentes/leyes y fuentes/local.",
              file=sys.stderr)
        sys.exit(2)
sys.exit(0)
