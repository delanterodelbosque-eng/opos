"""Detecta preguntas casi duplicadas (misma pregunta con otra redacción).

Uso: python3 scripts/duplicados.py [--umbral 0.6] [--todos]
Por defecto compara solo preguntas que comparten norma+artículo o tema (rápido);
--todos compara todas con todas. Informe: informes/duplicados.md
"""
from __future__ import annotations

import argparse
import itertools
import re
from collections import defaultdict
from difflib import SequenceMatcher

from comun import INFORMES, cargar_preguntas, hoy, rel, sin_tildes

VACIAS = set("el la los las de del a al en y o u que se por para con un una su sus es son lo le les como "
             "segun según cual cuales siguiente siguientes articulo ley indique señale senale respuesta correcta".split())


def normalizar(t: str) -> list[str]:
    t = re.sub(r"[^a-z0-9ñ ]", " ", sin_tildes(t))
    return [w for w in t.split() if w not in VACIAS]


def tejas(p: dict) -> set:
    palabras = normalizar(p.get("enunciado", "") + " " + str((p.get("opciones") or {}).get(p.get("correcta"), "")))
    return {" ".join(palabras[i:i + 3]) for i in range(max(len(palabras) - 2, 1))}


def jaccard(a: set, b: set) -> float:
    return len(a & b) / len(a | b) if a and b else 0.0


def grupos(preguntas):
    g = defaultdict(list)
    for i, (_, p) in enumerate(preguntas):
        claves = {f"{r.get('norma')}:{r.get('articulo')}" for r in p.get("referencias", []) if isinstance(r, dict)}
        claves |= {f"tema:{c}:{t}" for c, ts in (p.get("temas") or {}).items() for t in ts}
        for k in claves or {"sin-clasificar"}:
            g[k].append(i)
    return g


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--umbral", type=float, default=0.6)
    ap.add_argument("--todos", action="store_true")
    a = ap.parse_args()

    preguntas = [(r, p) for r, p in cargar_preguntas() if p.get("estado") not in ("rechazada", "anulada")]
    sh = [tejas(p) for _, p in preguntas]
    pares = set()
    if a.todos:
        pares = set(itertools.combinations(range(len(preguntas)), 2))
    else:
        for idxs in grupos(preguntas).values():
            pares |= set(itertools.combinations(sorted(idxs), 2))

    hallados = []
    for i, j in pares:
        jac = jaccard(sh[i], sh[j])
        if jac < a.umbral * 0.6:
            continue
        pi, pj = preguntas[i][1], preguntas[j][1]
        ratio = SequenceMatcher(None, sin_tildes(pi.get("enunciado", "")), sin_tildes(pj.get("enunciado", ""))).ratio()
        misma_resp = (pi.get("opciones") or {}).get(pi.get("correcta")) == (pj.get("opciones") or {}).get(pj.get("correcta"))
        puntuacion = max(jac, ratio) + (0.1 if misma_resp else 0)
        if puntuacion >= a.umbral:
            hallados.append((puntuacion, preguntas[i], preguntas[j]))

    hallados.sort(key=lambda x: -x[0])
    INFORMES.mkdir(exist_ok=True)
    lineas = [f"# Posibles duplicados ({hoy()})", "",
              f"{len(hallados)} pares con similitud ≥ {a.umbral}. Si dos preguntas evalúan lo mismo con la misma trampa, "
              "rechaza la generada (o la de peor calidad) con `marcar.py estado <id> rechazada --motivo 'duplicada de …'`.", ""]
    for s, (ri, pi), (rj, pj) in hallados:
        lineas += [f"## {s:.2f} · {pi['id']} ↔ {pj['id']}",
                   f"- {pi['id']} ({pi.get('origen')}, {rel(ri)}): {pi.get('enunciado')}",
                   f"- {pj['id']} ({pj.get('origen')}, {rel(rj)}): {pj.get('enunciado')}", ""]
    (INFORMES / "duplicados.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")
    print(f"{len(preguntas)} preguntas · {len(pares)} comparaciones · {len(hallados)} posibles duplicados → informes/duplicados.md")


if __name__ == "__main__":
    main()
