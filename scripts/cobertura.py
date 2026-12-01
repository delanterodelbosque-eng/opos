"""Cobertura del temario y orden recomendado de generación.

Para cada tema: cuántos artículos del mapa tienen al menos una pregunta verificada, ponderado por
lo que caen en los exámenes oficiales (frecuencia), y qué tema conviene trabajar antes.

Uso: python3 scripts/cobertura.py [convocatoria] [--json]
Informes: informes/cobertura_<conv>.md, informes/frecuencias.md
"""
from __future__ import annotations

import argparse
import json
from collections import Counter, defaultdict

from comun import (INFORMES, articulos_de_tema, bloques_de_referencia, cargar_preguntas, codigos_tema,
                   convocatorias, guardar_json, hoy, mapa_temario, peso_tema)


def frecuencias(preguntas) -> Counter:
    """(norma, id_bloque) -> nº de apariciones en exámenes oficiales (no anuladas)."""
    c = Counter()
    for _, p in preguntas:
        if p.get("origen") != "oficial" or p.get("estado") == "anulada":
            continue
        for r in p.get("referencias", []):
            for b in bloques_de_referencia(r):
                c[(r["norma"], b["id"])] += 1
    return c


def cubiertos(preguntas) -> Counter:
    c = Counter()
    for _, p in preguntas:
        if p.get("estado") != "verificada":
            continue
        for r in p.get("referencias", []):
            for b in bloques_de_referencia(r):
                c[(r["norma"], b["id"])] += 1
    return c


def analizar(conv_id: str, conv: dict, preguntas, frec: Counter, cub: Counter) -> list[dict]:
    filas = []
    for tema in sorted(codigos_tema(conv) or []):
        arts = articulos_de_tema(conv_id, tema)
        n = len(arts)
        con = [x for x in arts if cub[(x[0], x[1]["id"])] > 0]
        peso_frec = {(nm, b["id"]): 1 + frec[(nm, b["id"])] for nm, b in arts}
        total_pond = sum(peso_frec.values()) or 1
        pond = sum(peso_frec[(nm, b["id"])] for nm, b in con) / total_pond
        frec_tema = sum(frec[(nm, b["id"])] for nm, b in arts)
        verif = sum(1 for _, p in preguntas if p.get("estado") == "verificada" and tema in (p.get("temas") or {}).get(conv_id, []))
        faltan = sorted(((frec[(nm, b["id"])], nm, b) for nm, b in arts if cub[(nm, b["id"])] == 0),
                        key=lambda x: -x[0])[:5]
        peso = peso_tema(conv, tema)
        filas.append({
            "tema": tema, "articulos": n, "cubiertos": len(con),
            "cobertura": round(len(con) / n, 3) if n else None,
            "cobertura_ponderada": round(pond, 3) if n else None,
            "frecuencia_examenes": frec_tema, "verificadas": verif, "peso_ejercicios": peso,
            "prioridad": round(peso * (1 - (pond if n else 0)) * (1 + frec_tema / 10), 3),
            "faltan_frecuentes": [f"{nm} {b['titulo'][:60]} ({f})" for f, nm, b in faltan],
            "sin_leyes": n == 0,
        })
    return filas


def informe_md(conv_id: str, conv: dict, filas: list[dict]) -> str:
    estado_mapa = (mapa_temario(conv_id) or {}).get("estado", "sin mapa")
    l = [f"# Cobertura · {conv_id} ({hoy()})", "",
         f"Mapa del temario: **{estado_mapa}**. Cobertura = artículos del tema con ≥1 pregunta verificada; "
         "ponderada = pesando cada artículo por lo que cae en exámenes oficiales.", "",
         "| Tema | Peso | Art. | Cubiertos | Cobertura | Ponderada | Caídas en exámenes | Verificadas | Prioridad |",
         "|---|---|---|---|---|---|---|---|---|"]
    for f in filas:
        pct = lambda x: "—" if x is None else f"{x:.0%}"  # noqa: E731
        l.append(f"| {f['tema']} | {f['peso_ejercicios']} | {f['articulos']} | {f['cubiertos']} | {pct(f['cobertura'])} | "
                 f"{pct(f['cobertura_ponderada'])} | {f['frecuencia_examenes']} | {f['verificadas']} | {f['prioridad']} |")
    orden = sorted([f for f in filas if not f["sin_leyes"]], key=lambda f: -f["prioridad"])
    l += ["", "## Orden recomendado de generación", ""]
    for i, f in enumerate(orden[:10], 1):
        extra = f" — faltan: {'; '.join(f['faltan_frecuentes'][:3])}" if f["faltan_frecuentes"] else ""
        l.append(f"{i}. **{f['tema']}** (prioridad {f['prioridad']}){extra}")
    sin = [f["tema"] for f in filas if f["sin_leyes"]]
    if sin:
        l += ["", f"Temas sin artículos descargados o sin normas en el mapa: {', '.join(sin)}"]
    return "\n".join(l) + "\n"


def informe_frecuencias(frec: Counter) -> str:
    por_norma = defaultdict(int)
    for (nm, _), n in frec.items():
        por_norma[nm] += n
    l = [f"# Frecuencias en exámenes oficiales ({hoy()})", "", "## Por norma", ""]
    l += [f"- {nm}: {n}" for nm, n in sorted(por_norma.items(), key=lambda x: -x[1])]
    l += ["", "## Artículos que más caen", "", "| Norma | Bloque | Veces |", "|---|---|---|"]
    l += [f"| {nm} | {b} | {n} |" for (nm, b), n in frec.most_common(60)]
    return "\n".join(l) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("convocatoria", nargs="?")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    preguntas = cargar_preguntas()
    frec, cub = frecuencias(preguntas), cubiertos(preguntas)
    INFORMES.mkdir(exist_ok=True)
    (INFORMES / "frecuencias.md").write_text(informe_frecuencias(frec), encoding="utf-8")
    convs = convocatorias()
    ids = [a.convocatoria] if a.convocatoria else [c for c in convs if codigos_tema(convs[c])]
    res = {}
    for cid in ids:
        filas = analizar(cid, convs[cid], preguntas, frec, cub)
        res[cid] = filas
        (INFORMES / f"cobertura_{cid}.md").write_text(informe_md(cid, convs[cid], filas), encoding="utf-8")
        guardar_json(INFORMES / f"cobertura_{cid}.json", filas)
        orden = [f["tema"] for f in sorted(filas, key=lambda f: -f["prioridad"]) if not f["sin_leyes"]][:5]
        print(f"{cid}: informe en informes/cobertura_{cid}.md · prioridad: {', '.join(orden) or '(descarga antes las leyes)'}")
    if a.json:
        print(json.dumps(res, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
