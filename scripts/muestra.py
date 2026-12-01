"""Muestreo semanal para que revises tú preguntas verificadas y midas la tasa de error real.

Uso:
  python3 scripts/muestra.py nueva [--n 10]        # crea informes/muestras/muestra_<fecha>.md
  python3 scripts/muestra.py evaluar <archivo.md>  # lee tus marcas, pasa a 'revisar' las erróneas
  python3 scripts/muestra.py historial
En el .md marca con [x] «Correcta» o «Errónea» en cada pregunta (y escribe el motivo si es errónea).
"""
from __future__ import annotations

import argparse
import random
import re
import sys
from pathlib import Path

from comun import INFORMES, cargar_json, cargar_preguntas, guardar_json, hoy, rel
from marcar import aplicar

DIR = INFORMES / "muestras"
HIST = DIR / "historial.json"
UMBRAL = 0.05  # más de 1 error de cada 20 → endurecer el verificador


def nueva(n: int) -> Path:
    verif = [p for _, p in cargar_preguntas() if p.get("estado") == "verificada"]
    ya = {i for m in (cargar_json(HIST, []) or []) for i in m.get("ids", [])}
    candidatas = [p for p in verif if p["id"] not in ya] or verif
    if not candidatas:
        sys.exit("No hay preguntas verificadas todavía.")
    elegidas = random.sample(candidatas, min(n, len(candidatas)))
    l = [f"# Muestra de control · {hoy()}", "",
         "Revisa cada pregunta con el artículo citado (`/consultar-articulo`). Marca una opción con [x].", ""]
    for p in elegidas:
        l += [f"## {p['id']}", "", p["enunciado"], ""]
        l += [f"- {k}) {v}{'  ← marcada como correcta' if k == p.get('correcta') else ''}" for k, v in p["opciones"].items()]
        refs = ", ".join(f"{r['norma']} art. {r.get('articulo', '?')}" for r in p.get("referencias", []))
        l += ["", f"Referencias: {refs}", f"Explicación: {p.get('explicacion', '—')}", "",
              "- [ ] Correcta", "- [ ] Errónea — motivo: ", ""]
    DIR.mkdir(parents=True, exist_ok=True)
    ruta = DIR / f"muestra_{hoy()}.md"
    ruta.write_text("\n".join(l), encoding="utf-8")
    return ruta


def evaluar(ruta: Path) -> None:
    texto = ruta.read_text(encoding="utf-8")
    bloques = re.split(r"^## ", texto, flags=re.M)[1:]
    ok, mal, sin = [], [], []
    for b in bloques:
        pid = b.splitlines()[0].strip()
        if re.search(r"- \[[xX]\] Errónea", b):
            motivo = re.search(r"- \[[xX]\] Errónea — motivo:(.*)", b).group(1).strip() or "sin motivo"
            mal.append((pid, motivo))
        elif re.search(r"- \[[xX]\] Correcta", b):
            ok.append(pid)
        else:
            sin.append(pid)
    if mal:
        hechos, errores = aplicar([{"id": i, "estado": "revisar", "motivo": f"Muestra de control: {m}"} for i, m in mal])
        for e in errores:
            print(f"✗ {e}")
    revisadas = len(ok) + len(mal)
    tasa = len(mal) / revisadas if revisadas else 0
    hist = cargar_json(HIST, []) or []
    hist.append({"fecha": hoy(), "archivo": rel(ruta), "revisadas": revisadas, "erroneas": len(mal),
                 "tasa_error": round(tasa, 3), "ids": ok + [i for i, _ in mal]})
    guardar_json(HIST, hist)
    print(f"Revisadas {revisadas} · erróneas {len(mal)} ({tasa:.0%}) · sin marcar {len(sin)}")
    if tasa > UMBRAL:
        print("⚠ Tasa de error por encima del 5 %: revisa los motivos y endurece el verificador "
              "(usa /calibrar y ajusta .claude/skills/guia-estilo).")


def historial() -> None:
    hist = cargar_json(HIST, []) or []
    tot = sum(h["revisadas"] for h in hist)
    err = sum(h["erroneas"] for h in hist)
    for h in hist:
        print(f"{h['fecha']}: {h['erroneas']}/{h['revisadas']} ({h['tasa_error']:.0%})")
    print(f"Acumulado: {err}/{tot} ({(err / tot if tot else 0):.1%})")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    n = sub.add_parser("nueva"); n.add_argument("--n", type=int, default=10)
    e = sub.add_parser("evaluar"); e.add_argument("archivo")
    sub.add_parser("historial")
    a = ap.parse_args()
    if a.cmd == "nueva":
        print(f"Muestra creada: {rel(nueva(a.n))}")
    elif a.cmd == "evaluar":
        evaluar(Path(a.archivo))
    else:
        historial()


if __name__ == "__main__":
    main()
