"""Preguntas afectadas por la fecha de la normativa de cada convocatoria.

Muchas bases fijan la normativa «vigente a la fecha de publicación de la convocatoria» o «del examen»
(`normativa:` en config/convocatorias/<id>.yaml). Si un artículo tenía otra redacción en esa fecha (o la tendrá,
si hay una reforma publicada que entra en vigor antes del examen), una pregunta verificada con el texto de hoy
puede tener otra respuesta para el tribunal.

Uso:
  python3 scripts/versiones.py                 # informe: informes/versiones_normativa.md
  python3 scripts/versiones.py --marcar        # además pasa a 'revisar' las afectadas no comprobadas aún
El verificador las resuelve y anota en su lote "version_convocatoria": {"<conv>": "<AAAAMMDD>"}.
Si la respuesta cambia en esa fecha, quita la convocatoria de sus temas (lote de clasificación) y, si merece la pena,
el redactor crea una versión de la pregunta para esa redacción.
"""
from __future__ import annotations

import argparse

from comun import INFORMES, bloques_de_referencia, cargar_preguntas, cortes_normativos, hoy


def afectadas() -> list[dict]:
    cortes = cortes_normativos()
    res = []
    for _, p in cargar_preguntas():
        if p.get("estado") not in ("verificada", "pendiente", "revisar"):
            continue
        for conv, corte in cortes.items():
            if conv not in (p.get("temas") or {}) or (p.get("versiones_comprobadas") or {}).get(conv) == corte:
                continue
            distintos = [f"{r['norma']}:{b['id']}" for r in p.get("referencias", []) if isinstance(r, dict)
                         for b in bloques_de_referencia(r) if corte in (b.get("versiones") or {})]
            if distintos:
                res.append({"id": p["id"], "conv": conv, "corte": corte, "bloques": distintos, "estado": p.get("estado")})
    return res


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--marcar", action="store_true")
    a = ap.parse_args()
    cortes = cortes_normativos()
    lista = afectadas()
    lineas = [f"# Normativa por convocatoria ({hoy()})", ""]
    if not cortes:
        lineas.append("Ninguna convocatoria fija la normativa a una fecha distinta de hoy (`normativa:` en su YAML).")
    for conv, corte in cortes.items():
        suyas = [x for x in lista if x["conv"] == conv]
        lineas += [f"## {conv} · normativa a {corte[:4]}-{corte[4:6]}-{corte[6:]}", f"{len(suyas)} preguntas con artículos de redacción distinta.", ""]
        lineas += [f"- {x['id']} ({x['estado']}): {', '.join(x['bloques'])}" for x in suyas[:300]]
        lineas.append("")
    INFORMES.mkdir(exist_ok=True)
    (INFORMES / "versiones_normativa.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")
    print(f"{len(lista)} preguntas afectadas por fechas de corte → informes/versiones_normativa.md")
    if a.marcar and lista:
        from marcar import aplicar
        lote = [{"id": x["id"], "estado": "revisar",
                 "motivo": f"En {x['conv']} rige la redacción a {x['corte']} de {', '.join(x['bloques'])}: comprobar la respuesta con esa versión"}
                for x in lista if x["estado"] == "verificada"]
        hechos, errores = aplicar(lote)
        print(f"Marcadas 'revisar': {len(hechos)}" + (f" · errores: {errores}" if errores else ""))


if __name__ == "__main__":
    main()
