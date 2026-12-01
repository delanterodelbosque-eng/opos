"""Vigila páginas que el BOE no cubre: BOP de Cádiz, sede/tablón de Chiclana, página de procesos de la Diputación,
BOJA… Avisa de enlaces nuevos (listas de admitidos, fecha de examen, plantillas, bases) o de cambios en la página.
Sin modelos: descarga la página, compara con la vez anterior y filtra por palabras clave.

Uso:
  python3 scripts/vigilar_paginas.py              # revisa todas las páginas de config/vigilancia.yaml → paginas:
  python3 scripts/vigilar_paginas.py --probar     # muestra qué detecta en cada página sin guardar nada
Resultado: informes/vigilancia/paginas.md (acumulado) y código de salida 3 si hay novedades relevantes.
La primera vez solo memoriza lo que hay (no avisa de todo lo antiguo).
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import urljoin

from comun import CONFIG, INFORMES, cargar_json, cargar_yaml, guardar_json, sin_tildes

DIR = INFORMES / "vigilancia"
ESTADO = DIR / "paginas_estado.json"
PISTA_EXAMEN = re.compile(r"examen|cuestionario|plantilla|ejercicio|respuestas", re.I)


class _Enlaces(HTMLParser):
    def __init__(self, base):
        super().__init__()
        self.base, self.enlaces, self.texto, self._href, self._txt = base, [], [], None, []
        self._ignorar = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self._ignorar += 1
        if tag == "a":
            self._href = dict(attrs).get("href")
            self._txt = []

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self._ignorar = max(0, self._ignorar - 1)
        if tag == "a" and self._href:
            texto = " ".join("".join(self._txt).split())
            if not self._href.startswith(("#", "javascript:", "mailto:")):
                self.enlaces.append({"url": urljoin(self.base, self._href), "texto": texto})
            self._href = None

    def handle_data(self, data):
        if self._ignorar:
            return
        self.texto.append(data)
        if self._href is not None:
            self._txt.append(data)


def descomprimir(datos: bytes, codificacion: str | None) -> bytes:
    """Algunas sedes (dipucadiz.es) envían gzip aunque no se pida."""
    if (codificacion or "").lower() == "gzip" or datos[:2] == bytes([0x1F, 0x8B]):
        import gzip
        return gzip.decompress(datos)
    if (codificacion or "").lower() == "deflate":
        import zlib
        return zlib.decompress(datos)
    return datos


def leer(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (oposiciones-cadiz; uso personal)",
                                               "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return descomprimir(r.read(), r.headers.get("Content-Encoding"))


def analizar(pagina: dict, datos: bytes) -> tuple[list[dict], str]:
    """Enlaces (o elementos RSS) y huella del texto visible."""
    txt = datos.decode("utf-8", errors="replace")
    if pagina.get("tipo") == "rss" or txt.lstrip().startswith("<?xml"):
        raiz = ET.fromstring(datos)
        items = [{"url": (i.findtext("link") or "").strip(), "texto": (i.findtext("title") or "").strip()}
                 for i in raiz.iter("item")]
        return items, hashlib.sha256(txt.encode()).hexdigest()[:16]
    p = _Enlaces(pagina["url"])
    p.feed(txt)
    visible = " ".join(" ".join(p.texto).split())
    return p.enlaces, hashlib.sha256(visible.encode()).hexdigest()[:16]


def relevante(enlace: dict, pagina: dict, cfg: dict) -> bool:
    filtros = pagina.get("filtro") if "filtro" in pagina else cfg.get("plazas", [])
    if not filtros:
        return True
    texto = sin_tildes(f"{enlace['texto']} {enlace['url']}")
    return any(sin_tildes(f) in texto for f in filtros)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--probar", action="store_true")
    a = ap.parse_args()
    cfg = cargar_yaml(CONFIG / "vigilancia.yaml") or {}
    paginas = [p for p in cfg.get("paginas", []) if p.get("url")]
    pendientes = [p["nombre"] for p in cfg.get("paginas", []) if not p.get("url")]
    estado = cargar_json(ESTADO, {}) or {}
    novedades, errores = [], []
    for pag in paginas:
        try:
            enlaces, firma = analizar(pag, leer(pag["url"]))
        except Exception as e:  # noqa: BLE001
            errores.append(f"{pag['nombre']}: {e}")
            continue
        previo = estado.get(pag["url"])
        vistos = set((previo or {}).get("enlaces", []))
        nuevos = [e for e in enlaces if e["url"] not in vistos]
        if a.probar:
            rel = [e for e in enlaces if relevante(e, pag, cfg)]
            print(f"{pag['nombre']}: {len(enlaces)} enlaces, {len(rel)} relevantes")
            for e in rel[:10]:
                print(f"   · {e['texto'][:90]} → {e['url']}")
            continue
        if previo is not None:
            for e in nuevos:
                if relevante(e, pag, cfg):
                    novedades.append({**e, "pagina": pag["nombre"], "prioridad": pag.get("prioridad", "media"),
                                      "posible_examen": bool(PISTA_EXAMEN.search(e["texto"] + e["url"])) and e["url"].lower().endswith(".pdf")})
            if pag.get("tipo") == "cambios" and previo.get("firma") != firma:
                novedades.append({"url": pag["url"], "texto": "La página ha cambiado", "pagina": pag["nombre"],
                                  "prioridad": pag.get("prioridad", "media"), "posible_examen": False})
        estado[pag["url"]] = {"enlaces": sorted(vistos | {e["url"] for e in enlaces})[-3000:], "firma": firma,
                              "revisado": dt.datetime.now().isoformat(timespec="seconds")}
    if a.probar:
        return
    guardar_json(ESTADO, estado)
    if novedades:
        DIR.mkdir(parents=True, exist_ok=True)
        ruta = DIR / "paginas.md"
        previo = ruta.read_text(encoding="utf-8") if ruta.exists() else "# Novedades en webs oficiales\n"
        hoy = dt.date.today().isoformat()
        lineas = [f"- {'🔴' if n['prioridad'] == 'alta' else '🟠'} {hoy} · {n['pagina']}: [{n['texto'][:120] or n['url']}]({n['url']})"
                  + (" · **¿examen o plantilla? añádelo a fuentes/examenes_urls.yaml**" if n["posible_examen"] else "")
                  for n in novedades]
        cab = previo.split("\n", 1)
        ruta.write_text(cab[0] + "\n\n" + "\n".join(lineas) + "\n" + (cab[1] if len(cab) > 1 else ""), encoding="utf-8")
    print(f"Páginas revisadas: {len(paginas)} · novedades relevantes: {len(novedades)}")
    for n in novedades:
        print(f"  🔔 {n['pagina']}: {n['texto'][:100]}\n     {n['url']}")
    if pendientes:
        print(f"  (sin URL todavía: {', '.join(pendientes)} → tarea del investigador-web)")
    for e in errores:
        print(f"  ✗ {e}", file=sys.stderr)
    sys.exit(3 if novedades else 0)


if __name__ == "__main__":
    main()
