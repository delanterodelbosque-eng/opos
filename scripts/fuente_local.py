"""Convierte un documento oficial que NO está en el BOE en una fuente verificable igual que una ley:
trocea por artículos (o por apartados si no tiene artículos) en fuentes/local/<clave>/ con _indice.json y hash,
para que el clasificador, el verificador, la huella y la app lo traten como cualquier norma.

Sirve para: RGPD (EUR-Lex), Plan de Igualdad de la Diputación, ordenanzas y reglamentos municipales,
y la documentación oficial de ofimática (ayuda de Microsoft o LibreOffice) para los temas de ofimática.

Uso:
  python3 scripts/fuente_local.py importar <clave> <archivo.pdf|.html|.md|.txt> [--url URL] [--version AAAAMMDD]
  python3 scripts/fuente_local.py importar <clave> --url https://…        # descarga literal (no resumida)
  python3 scripts/fuente_local.py actualizar          # vuelve a descargar las que tienen url y marca 'revisar' si cambian
  python3 scripts/fuente_local.py listar

La clave debe existir en config/leyes.yaml (con `tipo: local`). Las referencias de las preguntas usan
"articulo": "5" si el documento tiene artículos, o el id del apartado ("s012") si no (ver --indice en consultar_articulo).
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

from comun import LOCAL_DIR, cargar_json, guardar_json, leyes_config, rel, sin_tildes

RE_ARTICULO = re.compile(r"^\s*(?:Art[ií]culo\s+|Art\.\s*)(\d+)\s*(bis|ter|quater)?\s*[\.\-–:º]?\s*(.*)$", re.I)
RE_DISPOSICION = re.compile(r"^\s*Disposici[oó]n\s+(adicional|transitoria|final|derogatoria)\s+(\w+)\s*[\.\-–:]?\s*(.*)$", re.I)
RE_TITULO_MD = re.compile(r"^\s*#{1,4}\s+(.+)$")
RE_NUMERADO = re.compile(r"^\s*(\d{1,2}(?:\.\d{1,2}){0,2})\.?\s+([A-ZÁÉÍÓÚÑ¿][^.]{2,90})$")
CORTO = {"adicional": "da", "transitoria": "dt", "final": "df", "derogatoria": "dd"}


class _Html(HTMLParser):
    """HTML → texto conservando los encabezados como '# título' para trocear por apartados."""
    TITULOS = {"h1", "h2", "h3", "h4"}
    BLOQUE = {"p", "div", "li", "tr", "br", "section", "article", "table"}
    IGNORAR = {"script", "style", "nav", "header", "footer", "noscript"}

    def __init__(self):
        super().__init__()
        self.partes, self.ignorar = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in self.IGNORAR:
            self.ignorar += 1
        elif tag in self.TITULOS:
            self.partes.append("\n# ")
        elif tag in self.BLOQUE:
            self.partes.append("\n")
        elif tag in ("td", "th"):
            self.partes.append(" | ")

    def handle_endtag(self, tag):
        if tag in self.IGNORAR:
            self.ignorar = max(0, self.ignorar - 1)
        elif tag in self.TITULOS or tag in self.BLOQUE:
            self.partes.append("\n")

    def handle_data(self, data):
        if not self.ignorar:
            self.partes.append(data)

    def texto(self) -> str:
        t = re.sub(r"[ \t]+", " ", "".join(self.partes))
        return re.sub(r"\n\s*\n+", "\n\n", t).strip()


def a_texto(datos: bytes, extension: str, ruta: Path | None = None) -> str:
    if extension == ".pdf":
        from parsear_examen import texto_pdf
        if ruta is None:
            raise ValueError("PDF sin ruta")
        return texto_pdf(ruta)
    txt = datos.decode("utf-8", errors="replace")
    if extension in (".html", ".htm") or txt.lstrip()[:15].lower().startswith(("<!doctype", "<html")):
        p = _Html()
        p.feed(txt)
        return p.texto()
    return txt


def trocear(texto: str) -> list[dict]:
    """[{id, titulo, texto}] por artículos/disposiciones si los hay (≥ 3), si no por encabezados."""
    lineas = texto.splitlines()
    n_art = sum(1 for l in lineas if RE_ARTICULO.match(l))
    bloques, actual = [], None
    usados: dict[str, int] = {}

    def abrir(bid, titulo):
        nonlocal actual
        if bid in usados:  # ids repetidos (índices al principio del documento): el texto bueno es el último
            usados[bid] += 1
            bid = f"{bid}_{usados[bid]}"
        else:
            usados[bid] = 1
        actual = {"id": bid, "titulo": titulo.strip()[:160], "lineas": []}
        bloques.append(actual)

    if n_art >= 3:
        abrir("pr", "Preámbulo y disposiciones iniciales")
        for l in lineas:
            m, d = RE_ARTICULO.match(l), RE_DISPOSICION.match(l)
            if m:
                num, suf, resto = m.group(1), (m.group(2) or "").lower(), m.group(3)
                # «Artículo 2. Título. Texto…» en una sola línea (BOJA) o «Artículo 1. Texto que sigue en la
                # línea siguiente» (reglamentos sin epígrafes): el título es la primera frase y el texto no se pierde
                tit, sep, cuerpo = resto.partition(". ")
                abrir(f"a{num}{suf}", f"Artículo {num}{(' ' + suf) if suf else ''}. {tit}".rstrip(". ") + ".")
                if sep and cuerpo.strip():
                    actual["lineas"].append(cuerpo.strip())
                elif not sep and resto.strip() and not resto.rstrip().endswith("."):
                    actual["lineas"].append(resto.strip())
            elif d:
                abrir(f"{CORTO[d.group(1).lower()]}{d.group(2).lower()[:6]}", l.strip())
            else:
                actual["lineas"].append(l)
    else:
        n = 0
        abrir("s000", "Introducción")
        for l in lineas:
            m = RE_TITULO_MD.match(l) or RE_NUMERADO.match(l)
            if m:
                n += 1
                titulo = m.group(1) if m.re is RE_TITULO_MD else f"{m.group(1)} {m.group(2)}"
                abrir(f"s{n:03d}", f"Apartado {n}. {titulo}")
            else:
                actual["lineas"].append(l)
    res = []
    for b in bloques:
        cuerpo = "\n".join(b["lineas"]).strip()
        if cuerpo or not b["id"].startswith(("pr", "s000")):
            res.append({"id": b["id"], "titulo": b["titulo"], "texto": cuerpo})
    # Índices iniciales: si un id se repite, quedarse con la aparición con más texto
    mejores: dict[str, dict] = {}
    for b in res:
        base = b["id"].split("_")[0]
        if base not in mejores or len(b["texto"]) > len(mejores[base]["texto"]):
            mejores[base] = {**b, "id": base}
    return [mejores[k] for k in dict.fromkeys(b["id"].split("_")[0] for b in res)]


def descargar(url: str) -> tuple[bytes, str]:
    req = urllib.request.Request(url, headers={"User-Agent": "oposiciones-cadiz/1.0 (uso personal de estudio)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        datos, tipo = r.read(), r.headers.get("Content-Type", "")
    ext = ".pdf" if "pdf" in tipo or url.lower().endswith(".pdf") else ".html" if "html" in tipo else Path(url).suffix or ".txt"
    return datos, ext


def importar(clave: str, archivo: Path | None, url: str | None, version: str | None) -> dict:
    ley = next((l for l in leyes_config() if l["clave"] == clave), None)
    if not ley:
        sys.exit(f"'{clave}' no está en config/leyes.yaml: añádela con tipo: local")
    carpeta = LOCAL_DIR / clave
    carpeta.mkdir(parents=True, exist_ok=True)
    if archivo:
        datos, ext = archivo.read_bytes(), archivo.suffix.lower()
        origen = archivo
    else:
        url = url or ley.get("url")
        if not url:
            sys.exit("Indica un archivo o --url (o pon 'url' en config/leyes.yaml)")
        datos, ext = descargar(url)
        origen = carpeta / f"_original{ext}"
        origen.write_bytes(datos)
    texto = a_texto(datos, ext, origen)
    bloques = trocear(texto)
    if not bloques:
        sys.exit("No se ha podido extraer texto (¿PDF escaneado?)")
    previo = cargar_json(carpeta / "_indice.json", {}) or {}
    previos = {b["id"]: b for b in previo.get("bloques", [])}
    fecha = version or dt.date.today().strftime("%Y%m%d")
    for viejo in carpeta.glob("*.md"):
        viejo.unlink()
    indice, cambiados = [], []
    for b in bloques:
        h = hashlib.sha256(b["texto"].encode()).hexdigest()[:16]
        ant = previos.get(b["id"])
        fv = ant["fecha_version"] if ant and ant.get("hash") == h else fecha
        if ant and ant.get("hash") != h:
            cambiados.append({"id": b["id"], "titulo": b["titulo"], "fecha_version": fv})
        (carpeta / f"{b['id']}.md").write_text("\n".join([
            "---", f"norma: {clave}", f"bloque: {b['id']}", f"titulo: {b['titulo']}", f"fecha_version: {fv}",
            f"fuente: {url or rel(archivo) if archivo else url}", "---", "", b["texto"], ""]), encoding="utf-8")
        indice.append({"id": b["id"], "titulo": b["titulo"], "archivo": f"{b['id']}.md", "fecha_version": fv,
                       "fecha_actualizacion": fv, "hash": h})
    eliminados = [b for bid, b in previos.items() if bid not in {x["id"] for x in indice}]
    guardar_json(carpeta / "_indice.json", {
        "clave": clave, "nombre": ley.get("nombre"), "tipo": "local", "url": url or ley.get("url"),
        "autoridad": ley.get("autoridad"), "fecha_actualizacion": fecha,
        "descargado": dt.datetime.now().isoformat(timespec="seconds"), "bloques": indice})
    marcadas = []
    if previos and (cambiados or eliminados):
        from boe_leyes import marcar_revisar
        marcadas = marcar_revisar(clave, cambiados + eliminados)
    print(f"✓ {clave}: {len(indice)} bloques ({'artículos' if any(b['id'].startswith('a') for b in indice) else 'apartados'})"
          f" · {len(cambiados)} cambiados · {len(eliminados)} eliminados · {len(marcadas)} preguntas a revisar → {rel(carpeta)}")
    return {"bloques": len(indice), "cambiados": cambiados, "marcadas": marcadas}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    im = sub.add_parser("importar")
    im.add_argument("clave")
    im.add_argument("archivo", nargs="?")
    im.add_argument("--url")
    im.add_argument("--version", help="AAAAMMDD de la versión del documento (por defecto, hoy)")
    sub.add_parser("actualizar")
    sub.add_parser("listar")
    a = ap.parse_args()
    if a.cmd == "importar":
        importar(a.clave, Path(a.archivo) if a.archivo else None, a.url, a.version)
    elif a.cmd == "actualizar":
        for l in leyes_config():
            if l.get("tipo") == "local" and l.get("url") and l.get("actualizable", True):
                try:
                    importar(l["clave"], None, l["url"], None)
                except Exception as e:  # noqa: BLE001
                    print(f"  ✗ {l['clave']}: {e}")
    else:
        for l in leyes_config():
            if l.get("tipo") == "local" or not l.get("boe_id"):
                idx = cargar_json(LOCAL_DIR / l["clave"] / "_indice.json", {}) or {}
                estado = f"{len(idx.get('bloques', []))} bloques ({idx.get('fecha_actualizacion')})" if idx else "SIN IMPORTAR"
                print(f"{l['clave']:<28} {estado:<26} {l.get('url') or l.get('nota', '')}")


if __name__ == "__main__":
    main()
