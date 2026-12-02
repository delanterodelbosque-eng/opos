"""Genera los datos de la app (carpeta app/datos/ o la indicada con --salida):
  banco.json          preguntas verificadas (con explicaciones, caso y bloques del BOE que las sustentan)
  tarjetas.json       tarjetas de huecos literales del BOE
  articulos.json      texto literal de cada artículo citado (para mostrarlo al fallar)
  convocatorias.json  fichas + estrategia de respuesta por ejercicio + nº de preguntas por tema
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import re
from collections import Counter, defaultdict
from pathlib import Path

from comun import (APP_DATOS, DATOS, TARJETAS_DIR, bloques_de_referencia, cargar_json, cargar_preguntas, carpeta_norma,
                   convocatorias, cortes_normativos, fecha_corte, guardar_json, leer_bloque, leyes_config,
                   herencias, heredar_temas)
from estrategia import estrategia

CAMPOS = ("id", "origen", "enunciado", "opciones", "correcta", "explicacion", "explicacion_opciones",
          "referencias", "temas", "dificultad", "fuente", "caso")


def _norm(t) -> str:
    return re.sub(r"[^0-9a-záéíóúüñ]", "", str(t or "").lower())


def huella_texto(p: dict) -> str:
    """Igual enunciado, mismas opciones (en cualquier orden) y misma respuesta = misma pregunta."""
    ops = p.get("opciones") or {}
    return "|".join([_norm(p.get("enunciado")), *sorted(_norm(v) for v in ops.values()), _norm(ops.get(p.get("correcta")))])


def texto_bloque(norma: str, bloque: dict) -> str:
    return leer_bloque(norma, bloque)[0]


LIMITE_ARTICULOS = 1_500_000  # bytes: por encima, un archivo por norma y la app los carga al necesitarlos


def escribir_articulos(salida: Path, articulos: dict, ahora: str, particionar: bool | None = None,
                       destacados: set | None = None) -> None:
    import json
    carpeta = salida / "articulos"
    if particionar is None:
        particionar = len(json.dumps(articulos, ensure_ascii=False).encode()) > LIMITE_ARTICULOS
    for viejo in carpeta.glob("*.json") if carpeta.exists() else []:
        viejo.unlink()
    # Nombre de cada norma para la app (grimorio, duelo) sin tener que cargar sus artículos
    nombres = {a["norma"]: a.get("norma_nombre", a["norma"]) for a in articulos.values()}
    if not particionar:
        guardar_json(salida / "articulos.json", {"generado": ahora, "articulos": articulos, "nombres": nombres})
        return
    por_norma = defaultdict(dict)
    for clave, art in articulos.items():
        por_norma[art["norma"]][clave] = art
    for norma, arts in por_norma.items():
        guardar_json(carpeta / f"{norma}.json", {"generado": ahora, "articulos": arts})
    # En el índice van los artículos con tarjetas (píldora del día sin cargar nada más), hasta 300
    resumen = {k: articulos[k] for k in sorted(destacados or set()) if k in articulos}
    resumen = dict(list(resumen.items())[:300])
    guardar_json(salida / "articulos.json", {"generado": ahora, "particion": True, "articulos": resumen,
                                             "normas": {n: len(a) for n, a in por_norma.items()}, "nombres": nombres})


def construir(salida: Path, particionar: bool | None = None) -> dict:
    todas = [p for _, p in cargar_preguntas() if p.get("estado") == "verificada"]
    es_privada = lambda p: p.get("origen") == "importada" and p.get("privada", True) is not False  # noqa: E731
    preguntas = [p for p in todas if not es_privada(p)]
    privadas = [p for p in todas if es_privada(p)]
    banco, articulos, banco_privado = [], {}, []
    nombres = {l["clave"]: l["nombre"] for l in leyes_config()}
    cortes = cortes_normativos()

    def registrar(norma, b):
        clave = f"{norma}:{b['id']}"
        if clave not in articulos:
            idx = cargar_json(carpeta_norma(norma) / "_indice.json", {}) if carpeta_norma(norma) else {}
            articulos[clave] = {"norma": norma, "norma_nombre": nombres.get(norma, norma), "titulo": b.get("titulo", ""),
                                "texto": texto_bloque(norma, b), "version": b.get("fecha_version"),
                                "url": f"https://www.boe.es/buscar/act.php?id={idx.get('boe_id', '')}#{b['id']}"
                                if idx.get("boe_id") else None}
            # Redacción que vale en convocatorias con fecha de corte distinta (la app muestra la de tu convocatoria)
            for conv_id, corte in cortes.items():
                texto, info = leer_bloque(norma, b, corte)
                if info.get("corte"):
                    articulos[clave].setdefault("por_convocatoria", {})[conv_id] = {
                        "texto": texto, "version": info.get("fecha_version"), "no_existia": bool(info.get("no_existia"))}
        return clave

    # Los tribunales repiten preguntas entre exámenes (y a veces dentro del mismo, como reserva):
    # se publica una sola, la más reciente, y se anota en qué otros exámenes cayó.
    preguntas.sort(key=lambda p: -int((p.get("fuente") or {}).get("anio") or 0))
    vistas: dict[str, dict] = {}
    repetidas = 0

    ids_privadas = {p["id"] for p in privadas}
    for p in preguntas + privadas:
        q = {k: p[k] for k in CAMPOS if k in p}
        privada = p["id"] in ids_privadas
        if not privada:
            clave_rep = huella_texto(p)
            if clave_rep in vistas:
                kept = vistas[clave_rep]
                f = p.get("fuente") or {}
                kept.setdefault("tambien_en", []).append({"organismo": f.get("organismo"), "anio": f.get("anio"), "id": p["id"]})
                # La repetida puede estar clasificada en temas que la otra no tenía
                for conv, ts in (p.get("temas") or {}).items():
                    actuales = kept.setdefault("temas", {}).setdefault(conv, [])
                    actuales += [t for t in ts if t not in actuales]
                repetidas += 1
                continue
            vistas[clave_rep] = q
        if "fuente" in q:
            q["fuente"] = {k: q["fuente"].get(k) for k in ("organismo", "plaza", "anio", "ejercicio", "reserva", "nombre", "tipo")}
        q["bloques"] = [registrar(r["norma"], b) for r in p.get("referencias", []) for b in bloques_de_referencia(r)]
        (banco_privado if privada else banco).append(q)

    # Cuántos exámenes oficiales distintos han preguntado por cada artículo (lo que más cae, primero)
    examenes_art: dict[str, set] = defaultdict(set)
    for p in preguntas:
        if p.get("origen") != "oficial":
            continue
        f = p.get("fuente") or {}
        examen = (f.get("organismo"), f.get("plaza"), f.get("anio"), f.get("ejercicio"))
        for r in p.get("referencias", []):
            for b in bloques_de_referencia(r):
                examenes_art[f"{r['norma']}:{b['id']}"].add(examen)
    for clave, exs in examenes_art.items():
        if clave in articulos:
            articulos[clave]["examenes"] = len(exs)
            articulos[clave]["ultimo_examen"] = max((e[2] or 0 for e in exs), default=0) or None

    tarjetas = []
    if TARJETAS_DIR.exists():
        for ruta in sorted(TARJETAS_DIR.glob("*.json")):
            for t in cargar_json(ruta, []) or []:
                idx = (cargar_json(carpeta_norma(t["norma"]) / "_indice.json", {}) or {}) if carpeta_norma(t["norma"]) else {}
                b = next((x for x in idx.get("bloques", []) if x["id"] == t["bloque"]), None)
                if b:
                    t["bloques"] = [registrar(t["norma"], b)]
                tarjetas.append(t)

    convs = convocatorias()
    # Convocatorias «generales» (hereda_de): sus temas son los de la convocatoria madre
    hijas = herencias()
    for q in banco + banco_privado + tarjetas:
        heredar_temas(q, hijas)
    por_tema = defaultdict(Counter)
    for q in banco + banco_privado:
        for c, ts in (q.get("temas") or {}).items():
            for t in ts:
                por_tema[c][t] += 1
    for cid, c in convs.items():
        c["preguntas_por_tema"] = dict(por_tema[cid])
        c["fecha_corte"] = fecha_corte(c)
        for ej in c.get("ejercicios", []):
            if ej.get("tipo") in ("test", "practico"):
                ej["estrategia"] = estrategia(ej)

    version = hashlib.sha256("|".join(sorted(q["id"] for q in banco)).encode()).hexdigest()[:10]
    ahora = dt.datetime.now().isoformat(timespec="seconds")
    guardar_json(salida / "banco.json", {"generado": ahora, "version": version, "total": len(banco), "preguntas": banco})
    guardar_json(salida / "tarjetas.json", {"generado": ahora, "total": len(tarjetas), "tarjetas": tarjetas})
    # Esqueletos de tema para la prueba escrita (generar_esqueletos.py); las convocatorias hijas usan los de la madre
    esqueletos = {}
    for cid in convs:
        ruta = DATOS / "esqueletos" / f"{hijas.get(cid, cid)}.json"
        if ruta.exists():
            esqueletos[cid] = cargar_json(ruta, {})
    guardar_json(salida / "esqueletos.json", {"generado": ahora, "convocatorias": esqueletos})
    escribir_articulos(salida, articulos, ahora, particionar, {b for t in tarjetas for b in t.get("bloques", [])})
    from cambios_leyes import novedades
    guardar_json(salida / "convocatorias.json", {"generado": ahora, "convocatorias": convs, "novedades": novedades(120)[:30]})
    # Banco privado (tests de academias, etc.): nunca se sube a git; la app lo carga si existe o se importa en Ajustes
    ruta_priv = salida / "privado.json"
    if banco_privado:
        guardar_json(ruta_priv, {"generado": ahora, "total": len(banco_privado), "preguntas": banco_privado})
    elif ruta_priv.exists():
        ruta_priv.unlink()
    return {"preguntas": len(banco), "repetidas": repetidas, "privadas": len(banco_privado), "tarjetas": len(tarjetas), "articulos": len(articulos), "version": version,
            "por_conv": {c: sum(v.values()) for c, v in por_tema.items()}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--salida", default=str(APP_DATOS))
    ap.add_argument("--particionar", action="store_true", help="un archivo de artículos por norma (automático si son muchos)")
    a = ap.parse_args()
    r = construir(Path(a.salida), True if a.particionar else None)
    print(f"banco.json: {r['preguntas']} preguntas verificadas ({r['repetidas']} repetidas fusionadas; +{r['privadas']} privadas en privado.json) · tarjetas.json: {r['tarjetas']} · "
          f"articulos.json: {r['articulos']} artículos · versión {r['version']}")
    for c, n in sorted(r["por_conv"].items()):
        print(f"  {c}: {n}")


if __name__ == "__main__":
    main()
