"""Tareas programadas, iguales en Windows, macOS y Linux.

Uso:
  python3 scripts/semanal.py --diario     # cada día: BOE + webs oficiales (BOP, Chiclana, Diputación). Sin modelos, gratis.
  python3 scripts/semanal.py              # cada semana: lo diario + leyes + fuentes locales + versiones + agente investigador
                                          # (con presupuesto) + verificación de lo marcado + banco + estado
Avisos al móvil: instala la app ntfy, suscríbete a un tema con nombre difícil de adivinar y define NTFY_TOPIC.
"""
from __future__ import annotations

import argparse
import datetime as dt
import os
import subprocess
import sys
import urllib.request

from comun import INFORMES, RAIZ

PY = sys.executable


def avisar(texto: str) -> None:
    tema = os.environ.get("NTFY_TOPIC")
    if not tema:
        return
    try:
        urllib.request.urlopen(urllib.request.Request(f"https://ntfy.sh/{tema}", data=texto.encode("utf-8")), timeout=20)
    except Exception as e:  # noqa: BLE001
        print(f"  (no se pudo avisar por ntfy: {e})")


def paso(nombre: str, *args: str) -> int:
    print(f"\n── {nombre}")
    r = subprocess.run([PY, *args], cwd=RAIZ)
    return r.returncode


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--diario", action="store_true")
    ap.add_argument("--sin-agentes", action="store_true", help="no lanza tareas con modelos")
    a = ap.parse_args()
    print(f"== {dt.datetime.now():%Y-%m-%d %H:%M} ==")
    if paso("Vigilancia del BOE", "scripts/vigilar_boe.py") == 3:
        avisar("🔔 Convocatorias nuevas de administrativo en Cádiz (BOE): informes/vigilancia/convocatorias.md")
    if paso("Vigilancia de webs oficiales", "scripts/vigilar_paginas.py") == 3:
        avisar("🔔 Novedades en BOP / Diputación / Chiclana: informes/vigilancia/paginas.md")
    if a.diario:
        return
    paso("Leyes del BOE", "scripts/boe_leyes.py", "actualizar")
    paso("Fuentes locales", "scripts/fuente_local.py", "actualizar")
    paso("Normativa por fecha de convocatoria", "scripts/versiones.py", "--marcar")
    if not a.sin_agentes:
        paso("Agente investigador", "scripts/lanzar.py", "/actualizar-fuentes", "--max-turns", "60")
        paso("Verificación de lo marcado", "scripts/lanzar.py", "/verificar pendientes", "--max-turns", "80")
    paso("Datos de la app", "scripts/construir_banco.py")
    paso("Costes", "scripts/costes.py")
    with open(INFORMES / "estado_semanal.txt", "w", encoding="utf-8") as f:
        subprocess.run([PY, "scripts/estadisticas.py"], cwd=RAIZ, stdout=f)
    avisar("✅ Actualización semanal de oposiciones terminada: informes/estado_semanal.txt")


if __name__ == "__main__":
    main()
