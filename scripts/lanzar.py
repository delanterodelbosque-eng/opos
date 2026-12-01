"""Lanza una tarea de Claude Code sin supervisión (claude -p), registra su coste y cuántas preguntas verificadas
ha añadido, y respeta el presupuesto mensual (config/presupuesto.yaml).

Uso:
  python3 scripts/lanzar.py "/generar-tema dipucadiz_aux_44 E04 20"     # piloto: mide el coste por pregunta
  python3 scripts/lanzar.py "/actualizar-fuentes" --max-turns 60
  python3 scripts/lanzar.py "/verificar" --forzar                        # aunque se haya superado el presupuesto
Permisos: modo acceptEdits y solo las herramientas de HERRAMIENTAS (cámbialas con OPOS_HERRAMIENTAS).
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys

from comun import cargar_preguntas
from costes import estado_presupuesto, registrar

HERRAMIENTAS = os.environ.get("OPOS_HERRAMIENTAS",
                              "Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Agent,Skill,"
                              "Bash(python3 scripts/*),Bash(python scripts/*)")


def verificadas() -> int:
    return sum(1 for _, p in cargar_preguntas() if p.get("estado") == "verificada")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("prompt")
    ap.add_argument("--max-turns", type=int, default=80)
    ap.add_argument("--forzar", action="store_true")
    a = ap.parse_args()
    gastado, limite, est = estado_presupuesto()
    if est == "superado" and not a.forzar:
        sys.exit(f"Presupuesto del mes superado ({gastado:.2f} de {limite:.0f} $). Usa --forzar o sube mensual_usd.")
    if est == "aviso":
        print(f"⚠ Llevas {gastado:.2f} de {limite:.0f} $ este mes.")
    claude = shutil.which("claude")
    if not claude:
        sys.exit("No encuentro el comando 'claude' (instala Claude Code e inicia sesión).")
    antes = verificadas()
    cmd = [claude, "-p", a.prompt, "--output-format", "json", "--max-turns", str(a.max_turns),
           "--permission-mode", "acceptEdits", "--allowedTools", HERRAMIENTAS]
    r = subprocess.run(cmd, capture_output=True, text=True)
    try:
        salida = json.loads(r.stdout or "{}")
    except json.JSONDecodeError:
        salida = {}
    nuevas = verificadas() - antes
    uso = salida.get("usage") or {}
    e = registrar(a.prompt, salida.get("total_cost_usd"), nuevas, turnos=salida.get("num_turns"),
                  tokens_entrada=uso.get("input_tokens"), tokens_salida=uso.get("output_tokens"),
                  error=bool(salida.get("is_error")) or r.returncode != 0)
    print(salida.get("result", r.stdout[-2000:] or r.stderr[-2000:]))
    coste = e["coste_usd"]
    print(f"\nCoste: {coste if coste is not None else '?'} $ · verificadas nuevas: {nuevas}"
          + (f" · {coste / nuevas:.3f} $ por pregunta" if coste and nuevas else ""))
    sys.exit(r.returncode)


if __name__ == "__main__":
    main()
