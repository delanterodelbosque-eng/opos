"""Novedades normativas para estudiar: artículos modificados en los últimos meses y reformas ya publicadas que
entrarán en vigor (antes del examen pueden caer), con cuántas preguntas del banco les afectan.

Uso:  python3 scripts/cambios_leyes.py [--dias 120]
Salida: informes/novedades_normativas.md. construir_banco.py las incluye en la app (tarjeta «Novedades»).
"""
from __future__ import annotations

import argparse
import datetime as dt
from collections import Counter

from comun import INFORMES, bloques_de_referencia, cargar_preguntas, indice_norma, leyes_config


def novedades(dias: int = 120) -> list[dict]:
    limite = (dt.date.today() - dt.timedelta(days=dias)).strftime("%Y%m%d")
    usos = Counter(f"{r['norma']}:{b['id']}" for _, p in cargar_preguntas() if p.get("estado") == "verificada"
                   for r in p.get("referencias", []) if isinstance(r, dict) for b in bloques_de_referencia(r))
    res = []
    for ley in leyes_config():
        idx = indice_norma(ley["clave"])
        if idx.get("tipo") == "local":  # las fuentes locales avisan de cambios al reimportarlas (fuente_local.py)
            continue
        for b in idx.get("bloques", []):
            fv, futura = str(b.get("fecha_version") or ""), b.get("version_futura")
            if (fv[:4].isdigit() and fv >= limite) or futura:
                res.append({"norma": ley["clave"], "norma_nombre": ley.get("nombre", ley["clave"]), "bloque": b["id"],
                            "titulo": b.get("titulo", ""), "fecha": fv, "entra_en_vigor": futura,
                            "preguntas": usos[f"{ley['clave']}:{b['id']}"]})
    return sorted(res, key=lambda x: (x["entra_en_vigor"] or x["fecha"]), reverse=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dias", type=int, default=120)
    a = ap.parse_args()
    lista = novedades(a.dias)
    f = lambda d: f"{d[6:8]}/{d[4:6]}/{d[:4]}" if d and len(d) >= 8 else "?"  # noqa: E731
    l = [f"# Novedades normativas (últimos {a.dias} días y reformas pendientes de entrar en vigor)", ""]
    if not lista:
        l.append("Sin cambios en las normas del temario.")
    for n in lista:
        cuando = f"**entra en vigor el {f(n['entra_en_vigor'])}**" if n["entra_en_vigor"] else f"modificado el {f(n['fecha'])}"
        l.append(f"- {n['norma_nombre']} · {n['titulo']} — {cuando} · {n['preguntas']} preguntas del banco")
    INFORMES.mkdir(exist_ok=True)
    (INFORMES / "novedades_normativas.md").write_text("\n".join(l) + "\n", encoding="utf-8")
    print("\n".join(l[:25]))


if __name__ == "__main__":
    main()
