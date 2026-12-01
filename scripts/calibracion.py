"""Calibración del verificador con exámenes oficiales: se le dan preguntas reales SIN la respuesta;
las resuelve desde la ley y se compara con la plantilla definitiva del tribunal.

Uso:
  python3 scripts/calibracion.py preparar [--n 40]   # crea informes/calibracion/ronda_<fecha>_ciega.json
  python3 scripts/calibracion.py evaluar informes/calibracion/ronda_<fecha>_respuestas.json
  python3 scripts/calibracion.py historial

El agente calibrando escribe sus respuestas como lista: [{"id": "C001", "respuesta": "b", "articulo": "ley39-2015 art. 30",
"seguridad": "alta|media|baja"}]
"""
from __future__ import annotations

import argparse
import os
import random
import sys
from pathlib import Path

from comun import INFORMES, cargar_json, cargar_preguntas, guardar_json, hoy, rel

DIR = INFORMES / "calibracion"
HIST = DIR / "historial.json"
# La clave (respuestas del tribunal) se guarda FUERA del proyecto para que el verificador no pueda verla.
CLAVES = Path(os.environ.get("OPOS_CLAVES") or Path.home() / ".oposiciones_cadiz" / "calibracion")
OBJETIVO = 0.95


def preparar(n: int) -> None:
    candidatas = [p for _, p in cargar_preguntas()
                  if p.get("origen") == "oficial" and p.get("estado") not in ("anulada", "obsoleta")
                  and (p.get("fuente") or {}).get("plantilla") == "definitiva" and p.get("correcta")]
    if not candidatas:
        sys.exit("No hay preguntas oficiales con plantilla definitiva. Procesa antes los exámenes.")
    elegidas = random.sample(candidatas, min(n, len(candidatas)))
    base = f"ronda_{hoy()}"
    # Ids anónimos (C001…) para que no se pueda localizar la pregunta original y su respuesta
    anon = {f"C{i:03d}": p for i, p in enumerate(elegidas, 1)}
    guardar_json(DIR / f"{base}_ciega.json",
                 [{"id": k, "enunciado": p["enunciado"], "opciones": p["opciones"]} for k, p in anon.items()])
    guardar_json(CLAVES / f"{base}_clave.json", {k: {"correcta": p["correcta"], "id": p["id"]} for k, p in anon.items()})
    print(f"{len(elegidas)} preguntas → {rel(DIR / (base + '_ciega.json'))}\n"
          f"El verificador debe escribir sus respuestas en {rel(DIR / (base + '_respuestas.json'))}")


def evaluar(ruta: Path) -> None:
    clave = cargar_json(CLAVES / Path(ruta).name.replace("_respuestas.json", "_clave.json"))
    if clave is None:
        sys.exit(f"No encuentro la clave de esa ronda en {CLAVES}.")
    respuestas = {r["id"]: r for r in cargar_json(ruta, [])}
    aciertos, fallos, sin = 0, [], []
    for pid, info in clave.items():
        correcta = info["correcta"]
        r = respuestas.get(pid)
        if not r or not r.get("respuesta"):
            sin.append(pid)
        elif r["respuesta"].lower() == correcta:
            aciertos += 1
        else:
            fallos.append((f"{pid} ({info['id']})", r["respuesta"], correcta, r.get("seguridad", "?"), r.get("articulo", "")))
    total = aciertos + len(fallos)
    tasa = aciertos / total if total else 0
    l = [f"# Calibración del verificador · {hoy()}", "", f"Aciertos: {aciertos}/{total} ({tasa:.1%}) · sin responder: {len(sin)}", ""]
    if fallos:
        l += ["| Pregunta | Verificador | Tribunal | Seguridad | Artículo usado |", "|---|---|---|---|---|"]
        l += [f"| {a} | {b} | {c} | {d} | {e} |" for a, b, c, d, e in fallos]
        altas = sum(1 for f in fallos if f[3] == "alta")
        l += ["", f"Fallos con seguridad **alta**: {altas}. Son los más peligrosos: el verificador se equivoca convencido."]
    salida = Path(str(ruta).replace("_respuestas.json", "_resultado.md"))
    salida.write_text("\n".join(l) + "\n", encoding="utf-8")
    hist = cargar_json(HIST, []) or []
    hist.append({"fecha": hoy(), "aciertos": aciertos, "total": total, "tasa": round(tasa, 3),
                 "fallos_seguridad_alta": sum(1 for f in fallos if f[3] == "alta")})
    guardar_json(HIST, hist)
    print(f"Acierto del verificador: {tasa:.1%} ({aciertos}/{total}) → {rel(salida)}")
    if tasa < OBJETIVO:
        print(f"⚠ Por debajo del {OBJETIVO:.0%}: revisa los fallos; puede faltar contexto (artículos, documentos locales) "
              "o haber erratas en la plantilla. Considera verificar con opus.")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("preparar"); p.add_argument("--n", type=int, default=40)
    e = sub.add_parser("evaluar"); e.add_argument("archivo")
    sub.add_parser("historial")
    a = ap.parse_args()
    if a.cmd == "preparar":
        preparar(a.n)
    elif a.cmd == "evaluar":
        evaluar(Path(a.archivo))
    else:
        for h in cargar_json(HIST, []) or []:
            print(f"{h['fecha']}: {h['tasa']:.1%} ({h['aciertos']}/{h['total']}), fallos seguros: {h['fallos_seguridad_alta']}")


if __name__ == "__main__":
    main()
