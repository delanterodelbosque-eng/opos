"""Resumen del banco de preguntas.

Uso:
  python3 scripts/estadisticas.py               # tabla por convocatoria y tema
  python3 scripts/estadisticas.py --pendientes  # archivos con preguntas 'pendiente' o 'revisar'
"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict

from comun import RAIZ, cargar_preguntas, codigos_tema, convocatorias

ORDEN = ["verificada", "pendiente", "revisar", "rechazada", "anulada", "obsoleta"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pendientes", action="store_true")
    a = ap.parse_args()
    preguntas = cargar_preguntas()

    if a.pendientes:
        c = Counter(str(r.relative_to(RAIZ)) for r, p in preguntas if p.get("estado") in ("pendiente", "revisar"))
        for archivo, n in sorted(c.items()):
            print(f"{n:>5}  {archivo}")
        if not c:
            print("No hay preguntas pendientes ni por revisar.")
        return

    print(f"Total: {len(preguntas)} preguntas")
    glob = Counter(p.get("estado") for _, p in preguntas)
    orig = Counter(p.get("origen") for _, p in preguntas)
    print("Por estado: " + ", ".join(f"{e} {glob[e]}" for e in ORDEN if glob[e]))
    print("Por origen: " + ", ".join(f"{k} {v}" for k, v in orig.items()))

    for cid, conv in convocatorias().items():
        tabla = defaultdict(Counter)
        for _, p in preguntas:
            for t in (p.get("temas") or {}).get(cid, []):
                tabla[t][p.get("estado")] += 1
        codigos = sorted(codigos_tema(conv) or tabla.keys())
        print(f"\n## {cid} — {conv.get('organismo', '')} · {conv.get('plaza', '')}")
        if not codigos:
            print("(temario pendiente y sin preguntas)")
            continue
        print(f"{'Tema':<6} " + " ".join(f"{e[:9]:>9}" for e in ORDEN))
        for t in codigos:
            fila = tabla.get(t, Counter())
            marca = "  ← menos de 20 verificadas" if fila["verificada"] < 20 else ""
            print(f"{t:<6} " + " ".join(f"{fila[e]:>9}" for e in ORDEN) + marca)


if __name__ == "__main__":
    main()
