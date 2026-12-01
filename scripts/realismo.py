"""Prueba de realismo ("test de Turing" del tribunal): se mezclan preguntas oficiales y generadas,
anónimas y barajadas, y el agente juez-realismo intenta adivinar cuáles son generadas.
Si acierta mucho más del 50 %, las generadas tienen rasgos que las delatan; sus pistas dicen cuáles.

Uso:
  python3 scripts/realismo.py preparar [--n 20]     # n oficiales + n generadas
  python3 scripts/realismo.py evaluar informes/realismo/ronda_<fecha>_respuestas.json
  python3 scripts/realismo.py historial
Respuestas del juez: [{"id": "R001", "origen_estimado": "oficial|generada", "confianza": "alta|media|baja", "pista": "..."}]
"""
from __future__ import annotations

import argparse
import os
import random
import sys
from collections import Counter
from pathlib import Path

from comun import INFORMES, cargar_json, cargar_preguntas, guardar_json, hoy, rel

DIR = INFORMES / "realismo"
HIST = DIR / "historial.json"
CLAVES = Path(os.environ.get("OPOS_CLAVES") or Path.home() / ".oposiciones_cadiz" / "calibracion")


def preparar(n: int) -> None:
    pregs = [p for _, p in cargar_preguntas() if p.get("estado") not in ("anulada", "rechazada", "obsoleta")]
    of = [p for p in pregs if p.get("origen") == "oficial"]
    gen = [p for p in pregs if p.get("origen") == "generada" and not p.get("caso")]
    k = min(n, len(of), len(gen))
    if k < 5:
        sys.exit("Hacen falta al menos 5 preguntas oficiales y 5 generadas.")
    mezcla = [(p, "oficial") for p in random.sample(of, k)] + [(p, "generada") for p in random.sample(gen, k)]
    random.shuffle(mezcla)
    anon = {f"R{i:03d}": par for i, par in enumerate(mezcla, 1)}
    base = f"ronda_{hoy()}"
    guardar_json(DIR / f"{base}_mezcla.json",
                 [{"id": a, "enunciado": p["enunciado"], "opciones": p["opciones"]} for a, (p, _) in anon.items()])
    guardar_json(CLAVES / f"realismo_{base}_clave.json", {a: {"origen": o, "id": p["id"]} for a, (p, o) in anon.items()})
    print(f"{2 * k} preguntas mezcladas → {rel(DIR / (base + '_mezcla.json'))}")


def evaluar(ruta: Path) -> None:
    clave = cargar_json(CLAVES / ("realismo_" + Path(ruta).name.replace("_respuestas.json", "_clave.json")))
    if clave is None:
        sys.exit("No encuentro la clave de esa ronda.")
    resp = {r["id"]: r for r in cargar_json(ruta, [])}
    aciertos, delatadas = 0, []
    for a, info in clave.items():
        r = resp.get(a) or {}
        if r.get("origen_estimado") == info["origen"]:
            aciertos += 1
            if info["origen"] == "generada":
                delatadas.append((info["id"], r.get("confianza", "?"), r.get("pista", "")))
    tasa = aciertos / len(clave)
    pistas = Counter(p for _, _, p in delatadas if p)
    l = [f"# Prueba de realismo · {hoy()}", "",
         f"El juez distinguió el origen en {aciertos}/{len(clave)} ({tasa:.0%}). Ideal ≈ 50 % (indistinguibles); > 65 % = las generadas se notan.", ""]
    if delatadas:
        l += ["## Generadas detectadas y por qué", ""] + [f"- {i} ({c}): {p}" for i, c, p in delatadas]
        l += ["", "Convierte las pistas repetidas en reglas de `.claude/skills/guia-estilo/SKILL.md`."]
    salida = Path(str(ruta).replace("_respuestas.json", "_resultado.md"))
    salida.write_text("\n".join(l) + "\n", encoding="utf-8")
    hist = cargar_json(HIST, []) or []
    hist.append({"fecha": hoy(), "tasa_deteccion": round(tasa, 3), "n": len(clave)})
    guardar_json(HIST, hist)
    print(f"Detección: {tasa:.0%} → {rel(salida)}" + ("  ⚠ las generadas se distinguen" if tasa > 0.65 else "  ✓"))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("preparar"); p.add_argument("--n", type=int, default=20)
    e = sub.add_parser("evaluar"); e.add_argument("archivo")
    sub.add_parser("historial")
    a = ap.parse_args()
    if a.cmd == "preparar":
        preparar(a.n)
    elif a.cmd == "evaluar":
        evaluar(Path(a.archivo))
    else:
        for h in cargar_json(HIST, []) or []:
            print(f"{h['fecha']}: detección {h['tasa_deteccion']:.0%} (n={h['n']})")


if __name__ == "__main__":
    main()
