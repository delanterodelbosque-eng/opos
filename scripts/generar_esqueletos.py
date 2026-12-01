"""Genera el «esqueleto» de cada tema para preparar la prueba escrita (Scriptorium de la app), sin modelo.

Por tema sale solo de fuentes ya verificadas:
  - epigrafes:  el título literal del Anexo I partido en apartados (lo que el tribunal espera ver tratado)
  - normas:     normas y artículos del mapa tema → artículos (config/mapa_temario)
  - calientes:  los artículos del tema que más han caído en exámenes oficiales (lo que más rinde citar)
  - datos:      plazos, mayorías y órganos del texto literal (tarjetas de huecos ya generadas desde el BOE)

Uso: python3 scripts/generar_esqueletos.py [convocatoria]
Salida: datos/esqueletos/<convocatoria>.json (construir_banco.py lo lleva a la app)
"""
from __future__ import annotations

import argparse
import re
import sys
from collections import Counter, defaultdict

from comun import (DATOS, articulos_de_tema, bloques_de_referencia, cargar_json, cargar_preguntas, codigos_tema,
                   convocatorias, guardar_json, herencias, leyes_config, mapa_temario, rel)

ESQUELETOS_DIR = DATOS / "esqueletos"
MAX_CALIENTES = 6
MAX_DATOS = 8


def epigrafes(titulo: str) -> list[str]:
    """«El acto administrativo: concepto. Clases. Elementos.» → ["El acto administrativo: concepto", "Clases", "Elementos"].
    No corta en abreviaturas ni en números de norma («Ley 39/2015, de 1 de octubre.»)."""
    partes = re.split(r"(?<!\bart)(?<!\bnúm)(?<!\bapdo)\.\s+(?=[A-ZÁÉÍÓÚÑ¿])", (titulo or "").strip())
    return [p.strip().rstrip(".").strip() for p in partes if len(p.strip().rstrip(".")) >= 3]


def nombre_norma(clave: str, leyes: dict) -> str:
    """Nombre corto para citar: «Ley 39/2015», «Real Decreto 500/1990», «Constitución Española»."""
    nombre = (leyes.get(clave) or {}).get("nombre") or clave
    return nombre.split(",")[0].split(" · ")[0].strip()


def etiqueta_articulo(titulo: str) -> str:
    """«Artículo 21. Obligación de resolver.» → «art. 21»; «Art 52» → «art. 52»."""
    m = re.match(r"^\s*Art(?:ículo|iculo|\.)?\s*(\d+\s*(?:bis|ter|quater)?)", titulo or "", re.I)
    return f"art. {m.group(1)}" if m else (titulo or "").split(".")[0]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("convocatoria", nargs="?")
    a = ap.parse_args()
    convs = convocatorias()
    hijas = herencias()
    ids = [a.convocatoria] if a.convocatoria else [c for c in convs if mapa_temario(c) and c not in hijas]
    if a.convocatoria and a.convocatoria not in convs:
        print(f"No existe la convocatoria {a.convocatoria}", file=sys.stderr)
        return 1
    leyes = {l["clave"]: l for l in leyes_config()}

    # Exámenes oficiales distintos por artículo (norma:bloque)
    examenes: dict[str, set] = defaultdict(set)
    for _, p in cargar_preguntas():
        if p.get("origen") != "oficial" or p.get("estado") != "verificada":
            continue
        f = p.get("fuente") or {}
        ex = (f.get("organismo"), f.get("plaza"), f.get("anio"), f.get("ejercicio"))
        for r in p.get("referencias", []):
            for b in bloques_de_referencia(r):
                examenes[f"{r['norma']}:{b['id']}"].add(ex)

    for cid in ids:
        conv = convs[cid]
        mapa = mapa_temario(cid) or {}
        tarjetas = cargar_json(DATOS / "tarjetas" / f"{cid}.json", []) or []
        datos_por_tema: dict[str, list] = defaultdict(list)
        for t in tarjetas:
            if t.get("tipo") not in ("plazo", "mayoria", "porcentaje"):
                continue
            for tema in (t.get("temas") or {}).get(cid, []):
                datos_por_tema[tema].append(t)
        titulos = {}
        for grupo in (conv.get("temas") or {}).values():
            if isinstance(grupo, dict):
                titulos.update(grupo)
        res = {}
        for tema in sorted(codigos_tema(conv) or []):
            entrada = (mapa.get("temas") or {}).get(tema) or {}
            normas = [{"norma": n["norma"], "nombre": nombre_norma(n["norma"], leyes),
                       "articulos": n.get("articulos") or [], "nota": n.get("nota") or ""}
                      for n in entrada.get("normas", [])]
            arts = articulos_de_tema(cid, tema)
            cuenta = Counter({(norma, b["id"]): len(examenes.get(f"{norma}:{b['id']}", ())) for norma, b in arts})
            titulo_bloque = {(norma, b["id"]): b.get("titulo", "") for norma, b in arts}
            calientes = [{"norma": norma, "nombre": nombre_norma(norma, leyes), "bloque": bid,
                          "etiqueta": etiqueta_articulo(titulo_bloque[(norma, bid)]), "examenes": n}
                         for (norma, bid), n in cuenta.most_common(MAX_CALIENTES) if n > 0]
            vistos, datos = set(), []
            for t in datos_por_tema.get(tema, []):
                clave = (t["norma"], t["bloque"], t["respuesta"].lower())
                if clave in vistos:
                    continue
                vistos.add(clave)
                datos.append({"frase": t["frase"], "respuesta": t["respuesta"], "norma": t["norma"],
                               "nombre": nombre_norma(t["norma"], leyes), "articulo": t.get("articulo", ""),
                               "examenes": len(examenes.get(f"{t['norma']}:{t['bloque']}", ()))})
            datos.sort(key=lambda d: -d["examenes"])
            res[tema] = {"titulo": titulos.get(tema, ""), "epigrafes": epigrafes(titulos.get(tema, "")),
                         "normas": normas, "calientes": calientes, "datos": datos[:MAX_DATOS],
                         "mapa_estado": entrada.get("estado") or mapa.get("estado")}
        destino = ESQUELETOS_DIR / f"{cid}.json"
        guardar_json(destino, res)
        con_datos = sum(1 for e in res.values() if e["calientes"] or e["datos"])
        print(f"{cid}: {len(res)} temas ({con_datos} con artículos calientes o datos) → {rel(destino)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
