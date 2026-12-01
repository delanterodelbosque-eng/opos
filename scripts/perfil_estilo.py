"""Perfil de estilo de los tribunales y comparación con las preguntas generadas.

Mide en los exámenes oficiales (por organismo) y en las generadas: posición de la correcta,
si la correcta suele ser la opción más larga, comodines, preguntas en negativo, longitudes y
citas de artículo. Si las generadas se desvían, se notan "artificiales" y el redactor debe corregirlo.

Uso: python3 scripts/perfil_estilo.py
Salida: informes/perfil_estilo.json (lo lee el redactor) e informes/perfil_estilo.md (desviaciones)
"""
from __future__ import annotations

import re
import statistics
from collections import Counter, defaultdict

from comun import INFORMES, cargar_preguntas, guardar_json, hoy, sin_tildes

RE_COMODIN = re.compile(r"\b(todas|ninguna) (de )?las (respuestas |opciones )?anteriores\b|\b[a-d]\) y [a-d]\)", re.I)
RE_NEGATIVA = re.compile(r"\b(incorrect[ao]s?|no es|no son|no se|falsa|no corresponde|excepto|salvo)\b", re.I)
UMBRAL_PP = 0.10  # desviación tolerada (10 puntos porcentuales)


def perfil(preguntas: list[dict]) -> dict:
    validas = [p for p in preguntas if isinstance(p.get("opciones"), dict) and p.get("correcta") in (p.get("opciones") or {})]
    n = len(validas)
    if not n:
        return {"n": 0}
    pos = Counter(p["correcta"] for p in validas)
    mas_larga = sum(1 for p in validas
                    if len(p["opciones"][p["correcta"]]) > max(len(v) for k, v in p["opciones"].items() if k != p["correcta"]))
    return {
        "n": n,
        "posicion_correcta": {l: round(pos[l] / n, 3) for l in "abcd"},
        "correcta_mas_larga": round(mas_larga / n, 3),
        "comodines": round(sum(1 for p in validas if any(RE_COMODIN.search(sin_tildes(v)) for v in p["opciones"].values())) / n, 3),
        "negativas": round(sum(1 for p in validas if RE_NEGATIVA.search(sin_tildes(p.get("enunciado", "")))) / n, 3),
        "cita_articulo": round(sum(1 for p in validas if re.search(r"\bart(iculo|\.)", sin_tildes(p.get("enunciado", "")))) / n, 3),
        "long_enunciado_mediana": int(statistics.median(len(p.get("enunciado", "")) for p in validas)),
        "long_opcion_mediana": int(statistics.median(len(v) for p in validas for v in p["opciones"].values())),
    }


def desviaciones(gen: dict, ref: dict) -> list[str]:
    if not gen.get("n") or not ref.get("n"):
        return []
    res = []
    for clave, nombre in (("correcta_mas_larga", "la correcta es la opción más larga"), ("comodines", "uso de comodines"),
                          ("negativas", "preguntas en negativo"), ("cita_articulo", "enunciados que citan el artículo")):
        d = gen[clave] - ref[clave]
        if abs(d) > UMBRAL_PP:
            res.append(f"{nombre}: {gen[clave]:.0%} en generadas frente a {ref[clave]:.0%} en exámenes reales")
    for l in "abcd":
        d = gen["posicion_correcta"][l] - ref["posicion_correcta"][l]
        if abs(d) > UMBRAL_PP:
            res.append(f"la correcta está en '{l}' el {gen['posicion_correcta'][l]:.0%} de las veces (real: {ref['posicion_correcta'][l]:.0%})")
    for clave, nombre in (("long_enunciado_mediana", "longitud del enunciado"), ("long_opcion_mediana", "longitud de las opciones")):
        if ref[clave] and abs(gen[clave] - ref[clave]) / ref[clave] > 0.35:
            res.append(f"{nombre}: mediana {gen[clave]} caracteres frente a {ref[clave]} en exámenes reales")
    return res


def main():
    preguntas = [p for _, p in cargar_preguntas() if p.get("estado") not in ("anulada", "rechazada")]
    oficiales = [p for p in preguntas if p.get("origen") == "oficial"]
    por_org = defaultdict(list)
    for p in oficiales:
        por_org[(p.get("fuente") or {}).get("organismo") or "desconocido"].append(p)
    gen_por_conv = defaultdict(list)
    for p in preguntas:
        if p.get("origen") == "generada":
            for c in (p.get("temas") or {}):
                gen_por_conv[c].append(p)

    datos = {"fecha": hoy(), "oficiales_todas": perfil(oficiales),
             "por_organismo": {o: perfil(ps) for o, ps in por_org.items()},
             "generadas_por_convocatoria": {c: perfil(ps) for c, ps in gen_por_conv.items()}}
    guardar_json(INFORMES / "perfil_estilo.json", datos)

    ref = datos["oficiales_todas"]
    l = [f"# Perfil de estilo ({hoy()})", "",
         f"Referencia: {ref.get('n', 0)} preguntas oficiales. Desviación tolerada: {UMBRAL_PP:.0%}.", ""]
    if ref.get("n"):
        l += ["## Cómo preguntan los tribunales", "", "| Organismo | n | Correcta más larga | Comodines | Negativas | Cita artículo | Posición a/b/c/d |",
              "|---|---|---|---|---|---|---|"]
        for o, pf in sorted(datos["por_organismo"].items(), key=lambda x: -x[1]["n"]):
            pc = pf["posicion_correcta"]
            l.append(f"| {o} | {pf['n']} | {pf['correcta_mas_larga']:.0%} | {pf['comodines']:.0%} | {pf['negativas']:.0%} | "
                     f"{pf['cita_articulo']:.0%} | {pc['a']:.0%}/{pc['b']:.0%}/{pc['c']:.0%}/{pc['d']:.0%} |")
    total_desv = 0
    for c, pf in datos["generadas_por_convocatoria"].items():
        d = desviaciones(pf, ref)
        total_desv += len(d)
        l += ["", f"## Generadas · {c} ({pf.get('n', 0)})", ""] + ([f"- ⚠ {x}" for x in d] or ["- Sin desviaciones relevantes."])
    (INFORMES / "perfil_estilo.md").write_text("\n".join(l) + "\n", encoding="utf-8")
    print(f"Perfil con {ref.get('n', 0)} oficiales · {total_desv} desviaciones en generadas → informes/perfil_estilo.md")


if __name__ == "__main__":
    main()
