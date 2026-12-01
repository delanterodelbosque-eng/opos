"""Vigila el sumario diario del BOE y avisa de convocatorias nuevas en Cádiz (sin usar ningún modelo).

Uso:
  python3 scripts/vigilar_boe.py               # revisa desde la última fecha comprobada hasta hoy
  python3 scripts/vigilar_boe.py --desde 20261101
Resultado: informes/vigilancia/convocatorias.md (acumulado) y código de salida 3 si hay novedades relevantes
(útil para que una tarea programada te avise).
API: https://www.boe.es/datosabiertos/api/boe/sumario/AAAAMMDD
"""
from __future__ import annotations

import argparse
import datetime as dt
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

from comun import CONFIG, INFORMES, cargar_json, cargar_yaml, guardar_json, sin_tildes

DIR = INFORMES / "vigilancia"
ESTADO = DIR / "estado.json"
URL = "https://www.boe.es/datosabiertos/api/boe/sumario/{}"


def pedir(url: str, accept: str = "application/xml") -> bytes | None:
    req = urllib.request.Request(url, headers={"Accept": accept, "User-Agent": "oposiciones-cadiz/1.0"})
    for n in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:  # día sin BOE
                return None
            time.sleep(2 ** n)
        except urllib.error.URLError:
            time.sleep(2 ** n)
    raise RuntimeError(f"No se pudo consultar {url}")


def items_relevantes(xml: bytes, cfg: dict) -> list[dict]:
    raiz = ET.fromstring(xml)
    secciones = set(cfg.get("secciones", ["2B"]))
    deps = [sin_tildes(d) for d in cfg.get("departamentos", [])]
    org = cfg.get("organismos", {})
    res = []
    for sec in raiz.iter("seccion"):
        if sec.get("codigo") not in secciones and "oposiciones" not in sin_tildes(sec.get("nombre", "")):
            continue
        for dep in sec.iter("departamento"):
            if deps and not any(d in sin_tildes(dep.get("nombre", "")) for d in deps):
                continue
            for it in dep.iter("item"):
                titulo = (it.findtext("titulo") or "").strip()
                nivel = None
                for clave in ("prioridad_alta", "provincia", "otros"):
                    if any(sin_tildes(o) in sin_tildes(titulo) for o in org.get(clave, [])):
                        nivel = clave
                        break
                if nivel:
                    res.append({"id": (it.findtext("identificador") or "").strip(), "titulo": titulo, "nivel": nivel,
                                "url_html": (it.findtext("url_html") or "").strip(),
                                "url_xml": (it.findtext("url_xml") or "").strip()})
    return res


def es_plaza_relevante(item: dict, cfg: dict) -> bool:
    """Lee el texto del anuncio para ver si incluye plazas administrativas."""
    if not item.get("url_xml"):
        return False
    url = item["url_xml"] if item["url_xml"].startswith("http") else "https://www.boe.es" + item["url_xml"]
    try:
        xml = pedir(url)
    except RuntimeError:
        return False
    texto = sin_tildes(re.sub(r"<[^>]+>", " ", (xml or b"").decode("utf-8", "ignore")))
    return any(sin_tildes(p) in texto for p in cfg.get("plazas", []))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--desde", help="AAAAMMDD")
    a = ap.parse_args()
    cfg = cargar_yaml(CONFIG / "vigilancia.yaml") or {}
    estado = cargar_json(ESTADO, {}) or {}
    hoy = dt.date.today()
    if a.desde:
        inicio = dt.datetime.strptime(a.desde, "%Y%m%d").date()
    elif estado.get("ultima_fecha"):
        inicio = dt.datetime.strptime(estado["ultima_fecha"], "%Y%m%d").date() + dt.timedelta(days=1)
    else:
        inicio = hoy - dt.timedelta(days=cfg.get("dias_atras_primera_vez", 30))

    vistos = set(estado.get("vistos", []))
    nuevos, dia = [], inicio
    while dia <= hoy:
        f = dia.strftime("%Y%m%d")
        try:
            xml = pedir(URL.format(f))
        except RuntimeError as e:
            print(f"✗ {f}: {e}", file=sys.stderr)
            break
        if xml:
            for it in items_relevantes(xml, cfg):
                if it["id"] in vistos:
                    continue
                it["fecha"] = f
                it["plaza_administrativa"] = es_plaza_relevante(it, cfg)
                nuevos.append(it)
                vistos.add(it["id"])
        estado["ultima_fecha"] = f
        dia += dt.timedelta(days=1)
        time.sleep(0.3)

    DIR.mkdir(parents=True, exist_ok=True)
    estado["vistos"] = sorted(vistos)[-2000:]
    guardar_json(ESTADO, estado)
    if nuevos:
        ruta = DIR / "convocatorias.md"
        previo = ruta.read_text(encoding="utf-8") if ruta.exists() else "# Convocatorias detectadas en el BOE\n"
        lineas = []
        for it in sorted(nuevos, key=lambda x: (not x["plaza_administrativa"], x["nivel"] != "prioridad_alta")):
            marca = "🔴" if it["plaza_administrativa"] and it["nivel"] == "prioridad_alta" else ("🟠" if it["plaza_administrativa"] else "⚪")
            lineas.append(f"- {marca} {it['fecha']} · [{it['titulo']}]({it['url_html']})"
                          f"{' · **incluye plazas administrativas**' if it['plaza_administrativa'] else ''}")
        cab = previo.split("\n", 1)
        ruta.write_text(cab[0] + "\n\n" + "\n".join(lineas) + "\n" + (cab[1] if len(cab) > 1 else ""), encoding="utf-8")
    relevantes = [n for n in nuevos if n["plaza_administrativa"]]
    print(f"Revisado BOE {inicio:%Y%m%d}–{estado.get('ultima_fecha')}: {len(nuevos)} anuncios en Cádiz, "
          f"{len(relevantes)} con plazas administrativas.")
    for n in relevantes:
        print(f"  🔔 {n['fecha']} {n['titulo']}\n     {n['url_html']}")
    sys.exit(3 if relevantes else 0)


if __name__ == "__main__":
    main()
