"""Descarga y trocea por bloques (artículos) las normas de config/leyes.yaml usando la
API de legislación consolidada del BOE, y detecta cambios entre ejecuciones.

Si una convocatoria fija la normativa a una fecha (`normativa:` en su YAML), también guarda en
fuentes/leyes/<norma>/versiones/<bloque>@<fecha>.md la redacción vigente en esa fecha cuando difiere de la actual
(incluidas reformas ya publicadas que entran en vigor antes del examen).

Uso:
  python3 scripts/boe_leyes.py descargar [clave ...]   # descarga completa (todas o las indicadas)
  python3 scripts/boe_leyes.py comprobar               # solo mira si alguna norma ha cambiado
  python3 scripts/boe_leyes.py actualizar              # comprueba y redescarga lo cambiado; marca 'revisar'

API: https://www.boe.es/datosabiertos/api/legislacion-consolidada
  /id/{id}/metadatos, /id/{id}/texto/indice, /id/{id}/texto/bloque/{id_bloque}
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

from comun import (INFORMES, LEYES_DIR, archivos_preguntas, cargar_json, cortes_normativos, expandir_articulos,
                   guardar_json, leyes_config)

BASE = "https://www.boe.es/datosabiertos/api/legislacion-consolidada"
PAUSA = 0.25  # segundos entre peticiones, para no saturar el servicio
HOY = dt.date.today().strftime("%Y%m%d")


# ------------------------------------------------------------------ HTTP
def pedir(url: str, intentos: int = 4) -> bytes:
    req = urllib.request.Request(url, headers={
        "Accept": "application/xml",
        "User-Agent": "oposiciones-cadiz/1.0 (uso personal de estudio)",
    })
    for n in range(intentos):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                datos = r.read()
            time.sleep(PAUSA)
            return datos
        except urllib.error.HTTPError as e:
            if e.code in (400, 404):
                raise
            espera = 2 ** n
        except (urllib.error.URLError, TimeoutError):
            espera = 2 ** n
        print(f"  reintento en {espera}s: {url}", file=sys.stderr)
        time.sleep(espera)
    raise RuntimeError(f"No se pudo descargar {url}")


def xml(url: str) -> ET.Element:
    return ET.fromstring(pedir(url))


def texto_tag(raiz: ET.Element, tag: str) -> str | None:
    el = next(raiz.iter(tag), None)
    return el.text.strip() if el is not None and el.text else None


# ------------------------------------------------------------------ HTML -> texto
class _Html2Txt(HTMLParser):
    BLOQUE = {"p", "div", "li", "tr", "h1", "h2", "h3", "h4", "h5", "br"}

    def __init__(self):
        super().__init__()
        self.partes, self.nota = [], 0

    def handle_starttag(self, tag, attrs):
        if tag == "blockquote":
            self.nota += 1
            self.partes.append("\n[Nota BOE] ")
        elif tag in self.BLOQUE:
            self.partes.append("\n")
        elif tag in ("td", "th"):
            self.partes.append(" | ")

    def handle_endtag(self, tag):
        if tag == "blockquote":
            self.nota -= 1
            self.partes.append("\n")
        elif tag in self.BLOQUE:
            self.partes.append("\n")

    def handle_data(self, data):
        self.partes.append(data)

    def texto(self):
        t = "".join(self.partes)
        t = re.sub(r"[ \t]+", " ", t)
        t = re.sub(r"\n\s*\n+", "\n\n", t)
        return t.strip()


def version_a_texto(version: ET.Element) -> str:
    # El HTML puede venir como elementos XML o como texto escapado.
    if len(version) == 0 and version.text and "<" in version.text:
        html = version.text
    else:
        html = "".join(ET.tostring(h, encoding="unicode") for h in version)
        if version.text and version.text.strip():
            html = version.text + html
    p = _Html2Txt()
    p.feed(html)
    return p.texto()


def inicio_version(v: ET.Element) -> str:
    return v.get("fecha_vigencia") or v.get("fecha_publicacion") or "0"


def version_en(bloque: ET.Element, fecha: str) -> ET.Element | None:
    """Redacción vigente en `fecha` (AAAAMMDD); None si el bloque aún no existía."""
    vigentes = [v for v in bloque.iter("version") if inicio_version(v) <= fecha]
    return vigentes[-1] if vigentes else None


def elegir_version(bloque: ET.Element) -> tuple[ET.Element, str | None]:
    """Última versión vigente hoy y, si existe, fecha de una versión futura ya publicada."""
    versiones = list(bloque.iter("version"))
    if not versiones:
        raise ValueError("bloque sin versiones")
    futuras = [inicio_version(v) for v in versiones if inicio_version(v) > HOY]
    vigente = version_en(bloque, HOY)
    return (vigente if vigente is not None else versiones[-1]), (futuras[-1] if futuras else None)


# ------------------------------------------------------------------ operaciones
def metadatos(boe_id: str) -> dict:
    r = xml(f"{BASE}/id/{boe_id}/metadatos")
    return {"titulo": texto_tag(r, "titulo") or "",
            "fecha_actualizacion": texto_tag(r, "fecha_actualizacion") or "",
            "estatus_derogacion": texto_tag(r, "estatus_derogacion") or "",
            "estado_consolidacion": texto_tag(r, "estado_consolidacion") or ""}


def indice(boe_id: str) -> list[dict]:
    r = xml(f"{BASE}/id/{boe_id}/texto/indice")
    res = []
    for b in r.iter("bloque"):
        bid = (b.findtext("id") or "").strip()
        if bid:
            res.append({"id": bid, "titulo": (b.findtext("titulo") or "").strip(),
                        "fecha_actualizacion": (b.findtext("fecha_actualizacion") or "").strip()})
    return res


def texto_completo(boe_id: str) -> dict[str, ET.Element]:
    """Toda la norma en una sola petición: {id_bloque: elemento <bloque>}. Vacío si falla."""
    try:
        r = xml(f"{BASE}/id/{boe_id}/texto")
    except Exception as e:  # noqa: BLE001
        print(f"  (texto completo no disponible, se descargará bloque a bloque: {e})", file=sys.stderr)
        return {}
    return {b.get("id"): b for b in r.iter("bloque") if b.get("id") and next(b.iter("version"), None) is not None}


def versiones_de_corte(ley: dict, b: dict, nodo: ET.Element, actual: ET.Element, hash_actual: str,
                       cortes: set[str]) -> dict:
    """Guarda en versiones/ la redacción vigente en cada fecha de corte de las convocatorias, si difiere de la actual."""
    res = {}
    for corte in sorted(cortes):
        v = version_en(nodo, corte)
        if v is None:
            res[corte] = {"no_existia": True}
            continue
        if v is actual:
            continue
        texto = version_a_texto(v)
        h = hashlib.sha256(texto.encode()).hexdigest()[:16]
        if h == hash_actual:
            continue
        carpeta = LEYES_DIR / ley["clave"] / "versiones"
        carpeta.mkdir(parents=True, exist_ok=True)
        nombre = f"{b['id']}@{corte}.md"
        (carpeta / nombre).write_text("\n".join([
            "---", f"norma: {ley['clave']}", f"bloque: {b['id']}", f"titulo: {b['titulo']}",
            f"vigente_en: {corte}", f"fecha_version: {v.get('fecha_publicacion', '')}",
            f"norma_modificadora: {v.get('id_norma', '')}", "---", ""]) + texto + "\n", encoding="utf-8")
        res[corte] = {"archivo": f"versiones/{nombre}", "hash": h, "fecha_version": v.get("fecha_publicacion", "")}
    return res


def descargar_bloque(ley: dict, b: dict, nodo: ET.Element | None = None, cortes: set[str] | None = None) -> dict:
    if nodo is None:
        r = xml(f"{BASE}/id/{ley['boe_id']}/texto/bloque/{b['id']}")
        nodo = next(r.iter("bloque"), r)
    version, futura = elegir_version(nodo)
    texto = version_a_texto(version)
    fecha_v = version.get("fecha_publicacion", "")
    cab = [
        "---",
        f"norma: {ley['clave']}",
        f"boe_id: {ley['boe_id']}",
        f"bloque: {b['id']}",
        f"titulo: {b['titulo']}",
        f"fecha_version: {fecha_v}",
        f"norma_modificadora: {version.get('id_norma', '')}",
    ]
    if futura:
        cab.append(f"version_futura_vigencia: {futura}  # ATENCIÓN: hay una redacción nueva que entrará en vigor")
    cab += [f"url: https://www.boe.es/buscar/act.php?id={ley['boe_id']}#{b['id']}", "---", ""]
    contenido = "\n".join(cab) + texto + "\n"
    carpeta = LEYES_DIR / ley["clave"]
    carpeta.mkdir(parents=True, exist_ok=True)
    (carpeta / f"{b['id']}.md").write_text(contenido, encoding="utf-8")
    h = hashlib.sha256(texto.encode()).hexdigest()[:16]
    res = {**b, "archivo": f"{b['id']}.md", "fecha_version": fecha_v, "hash": h, "version_futura": futura}
    otras = versiones_de_corte(ley, b, nodo, version, h, cortes or set())
    if otras:
        res["versiones"] = otras
    return res


def comprobar_titulo(ley: dict, meta: dict) -> bool:
    esperado = (ley.get("titulo_contiene") or "").lower()
    if esperado and esperado not in meta["titulo"].lower():
        print(f"  ✗ {ley['clave']}: el BOE devuelve «{meta['titulo'][:120]}», que no contiene "
              f"«{ley['titulo_contiene']}». Revisa el boe_id en config/leyes.yaml.", file=sys.stderr)
        return False
    return True


def descargar_ley(ley: dict, solo_cambiados: bool = False) -> dict:
    """Descarga la norma. Devuelve {'cambiados': [...], 'nuevos': [...], 'eliminados': [...]}."""
    carpeta = LEYES_DIR / ley["clave"]
    ruta_idx = carpeta / "_indice.json"
    previo = cargar_json(ruta_idx, {}) or {}
    previos = {b["id"]: b for b in previo.get("bloques", [])}
    cortes = set(cortes_normativos().values())
    if sorted(cortes) != previo.get("cortes", []):
        solo_cambiados = False  # hay fechas de corte nuevas: hay que mirar las versiones de todos los bloques

    meta = metadatos(ley["boe_id"])
    if not comprobar_titulo(ley, meta):
        return {"error": "titulo"}
    bloques = indice(ley["boe_id"])
    print(f"  {ley['clave']}: {len(bloques)} bloques · actualización BOE {meta['fecha_actualizacion']}")

    def sin_cambios(b):
        ant = previos.get(b["id"])
        return solo_cambiados and ant and ant.get("fecha_actualizacion") == b["fecha_actualizacion"] \
            and (carpeta / ant["archivo"]).exists()

    pendientes = [b for b in bloques if not sin_cambios(b)]
    # Muchos bloques: una sola petición con la norma entera (mucho más rápido); pocos: bloque a bloque
    completo = texto_completo(ley["boe_id"]) if len(pendientes) > 20 else {}
    resultado, cambios = [], {"cambiados": [], "nuevos": [], "eliminados": []}
    for i, b in enumerate(bloques, 1):
        ant = previos.get(b["id"])
        if sin_cambios(b):
            resultado.append(ant)
            continue
        nuevo = descargar_bloque(ley, b, completo.get(b["id"]), cortes)
        resultado.append(nuevo)
        if ant is None:
            if previos:
                cambios["nuevos"].append(nuevo)
        elif ant.get("hash") != nuevo["hash"]:
            cambios["cambiados"].append(nuevo)
        if not completo and i % 25 == 0:
            print(f"    {i}/{len(bloques)}")
    ids = {b["id"] for b in bloques}
    cambios["eliminados"] = [b for bid, b in previos.items() if bid not in ids]

    guardar_json(ruta_idx, {
        "clave": ley["clave"], "boe_id": ley["boe_id"], "nombre": ley.get("nombre"),
        "titulo_boe": meta["titulo"], "fecha_actualizacion": meta["fecha_actualizacion"],
        "estatus_derogacion": meta["estatus_derogacion"],
        "descargado": dt.datetime.now().isoformat(timespec="seconds"),
        "cortes": sorted(cortes),
        "bloques": resultado,
    })
    return cambios


def marcar_revisar(clave: str, bloques_afectados: list[dict]) -> list[str]:
    """Pone estado 'revisar' en preguntas cuya referencia apunta a bloques cambiados."""
    if not bloques_afectados:
        return []
    from comun import carpeta_norma
    carpeta = carpeta_norma(clave)
    idx = (cargar_json(carpeta / "_indice.json", {}) or {}) if carpeta else {}
    todos = idx.get("bloques", []) + list(bloques_afectados)  # incluye los eliminados para poder casarlos
    afectados = {b["id"] for b in bloques_afectados}
    marcadas = []
    for ruta in archivos_preguntas():
        datos = cargar_json(ruta, [])
        tocado = False
        for p in datos:
            for ref in p.get("referencias", []):
                if ref.get("norma") != clave:
                    continue
                ids = {b["id"] for b in expandir_articulos([str(ref.get("articulo", ""))], todos)}
                if ids & afectados and p.get("estado") in ("verificada", "pendiente"):
                    p["estado"] = "revisar"
                    p.setdefault("notas", "")
                    p["notas"] = (p["notas"] + f" [{HOY}] Cambio normativo en {clave} art. "
                                  f"{ref.get('articulo')}: revisar.").strip()
                    marcadas.append(p.get("id", "?"))
                    tocado = True
                    break
        if tocado:
            guardar_json(ruta, datos)
    return marcadas


def informe(cambios_por_ley: dict, marcadas: dict) -> None:
    INFORMES.mkdir(exist_ok=True)
    ruta = INFORMES / f"cambios_normativos_{HOY}.md"
    lineas = [f"# Cambios normativos detectados ({HOY})", ""]
    for clave, c in cambios_por_ley.items():
        if not any(c.get(k) for k in ("cambiados", "nuevos", "eliminados")):
            continue
        lineas.append(f"## {clave}")
        for k in ("cambiados", "nuevos", "eliminados"):
            for b in c.get(k, []):
                lineas.append(f"- **{k}**: {b.get('titulo', b['id'])} (versión {b.get('fecha_version', '?')})")
        if marcadas.get(clave):
            lineas.append(f"- Preguntas marcadas `revisar`: {', '.join(marcadas[clave])}")
        lineas.append("")
    if len(lineas) == 2:
        lineas.append("Sin cambios.")
    ruta.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    print(f"Informe: {ruta.relative_to(INFORMES.parent)}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("accion", choices=["descargar", "comprobar", "actualizar"])
    ap.add_argument("claves", nargs="*", help="claves de config/leyes.yaml (por defecto, todas)")
    a = ap.parse_args()

    leyes = [l for l in leyes_config() if l.get("boe_id")]
    if a.claves:
        leyes = [l for l in leyes if l["clave"] in a.claves]
        if not leyes:
            sys.exit("Ninguna clave coincide con config/leyes.yaml")

    cortes = cortes_normativos()
    if cortes:
        print("Fechas de corte de la normativa: " + ", ".join(f"{c} → {f}" for c, f in cortes.items()))
    if a.accion == "comprobar":
        for ley in leyes:
            previo = cargar_json(LEYES_DIR / ley["clave"] / "_indice.json", {}) or {}
            try:
                meta = metadatos(ley["boe_id"])
            except Exception as e:  # noqa: BLE001
                print(f"  ✗ {ley['clave']}: {e}")
                continue
            ok = comprobar_titulo(ley, meta)
            estado = ("sin descargar" if not previo else
                      "SIN CAMBIOS" if previo.get("fecha_actualizacion") == meta["fecha_actualizacion"]
                      else f"CAMBIADA ({previo.get('fecha_actualizacion')} → {meta['fecha_actualizacion']})")
            print(f"  {'✓' if ok else '✗'} {ley['clave']}: {estado}")
        return

    cambios, marcadas, errores = {}, {}, []
    for ley in leyes:
        previo = cargar_json(LEYES_DIR / ley["clave"] / "_indice.json", {}) or {}
        if a.accion == "actualizar" and previo:
            try:
                meta = metadatos(ley["boe_id"])
            except Exception as e:  # noqa: BLE001
                errores.append(f"{ley['clave']}: {e}")
                continue
            if previo.get("fecha_actualizacion") == meta["fecha_actualizacion"] \
                    and previo.get("cortes", []) == sorted(set(cortes.values())):
                print(f"  {ley['clave']}: sin cambios")
                continue
        try:
            c = descargar_ley(ley, solo_cambiados=(a.accion == "actualizar"))
        except Exception as e:  # noqa: BLE001
            errores.append(f"{ley['clave']}: {e}")
            continue
        if c.get("error"):
            errores.append(f"{ley['clave']}: identificador dudoso")
            continue
        cambios[ley["clave"]] = c
        marcadas[ley["clave"]] = marcar_revisar(ley["clave"], c["cambiados"] + c["eliminados"])

    informe(cambios, marcadas)
    total = sum(len(v) for v in marcadas.values())
    print(f"Preguntas marcadas 'revisar': {total}")
    if errores:
        print("Errores:\n  " + "\n  ".join(errores), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
