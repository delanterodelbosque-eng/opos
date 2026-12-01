"""Cuándo conviene arriesgar en un test con penalización.

Valor esperado de contestar al azar entre las opciones que quedan tras descartar k:
  E = acierto / (n - k) + error * (n - k - 1) / (n - k)      (error es negativo)
Uso: python3 scripts/estrategia.py [convocatoria]
"""
from __future__ import annotations

import sys

from comun import convocatorias


def valor_esperado(acierto: float, error: float, opciones: int, descartadas: int = 0) -> float:
    restantes = opciones - descartadas
    if restantes < 1:
        raise ValueError("no quedan opciones")
    return acierto / restantes + error * (restantes - 1) / restantes


def estrategia(ej: dict) -> dict | None:
    punt = ej.get("puntuacion") or {}
    acierto, error, n = punt.get("acierto"), punt.get("error"), ej.get("opciones")
    if acierto is None or error is None or not n:
        return None
    ev = {f"descartando_{k}": round(valor_esperado(acierto, error, n, k), 4) for k in range(n - 1)}
    minimo = next((k for k in range(n - 1) if valor_esperado(acierto, error, n, k) > 0), None)
    if minimo == 0:
        rec = "Contesta siempre: incluso al azar sumas de media."
    elif minimo is None:
        rec = "Solo contesta si estás seguro."
    else:
        rec = f"Contesta si puedes descartar al menos {minimo} opción{'es' if minimo > 1 else ''}; si no, deja en blanco."
    return {"valor_esperado": ev, "descartes_minimos": minimo, "recomendacion": rec}


def main():
    convs = convocatorias()
    ids = sys.argv[1:] or list(convs)
    for cid in ids:
        for ej in convs[cid].get("ejercicios", []):
            if ej.get("tipo") != "test":
                continue
            e = estrategia(ej)
            if not e:
                print(f"{cid} ej.{ej['id']}: puntuación sin definir en la ficha")
                continue
            evs = ", ".join(f"{k.replace('descartando_', 'descartando ')}: {v:+.4f}" for k, v in e["valor_esperado"].items())
            print(f"{cid} ej.{ej['id']}: {evs}\n   → {e['recomendacion']}")


if __name__ == "__main__":
    main()
