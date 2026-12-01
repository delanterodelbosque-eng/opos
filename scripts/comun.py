"""Utilidades comunes: rutas, configuración, preguntas, artículos y huellas."""
from __future__ import annotations

import datetime as dt
import functools
import hashlib
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

try:
    import yaml
except ImportError:  # pragma: no cover
    sys.exit("Falta PyYAML. Instala dependencias: pip install -r scripts/requirements.txt")

# OPOS_RAIZ permite ejecutar los scripts sobre una copia del proyecto (tests).
RAIZ = Path(os.environ.get("OPOS_RAIZ") or Path(__file__).resolve().parent.parent)
CONFIG = RAIZ / "config"
FUENTES = RAIZ / "fuentes"
LEYES_DIR = FUENTES / "leyes"
LOCAL_DIR = FUENTES / "local"
EXAMENES_DIR = FUENTES / "examenes"
REGISTRO = FUENTES / "registro.json"
DATOS = RAIZ / "datos"
PREGUNTAS_DIR = DATOS / "preguntas"
BORRADORES_DIR = DATOS / "borradores"
TARJETAS_DIR = DATOS / "tarjetas"
INFORMES = RAIZ / "informes"
APP_DATOS = RAIZ / "app" / "datos"

ESTADOS = {"pendiente", "verificada", "rechazada", "revisar", "anulada", "obsoleta"}
ORIGENES = {"oficial", "generada", "importada"}

ORDINALES = {
    1: "primera", 2: "segunda", 3: "tercera", 4: "cuarta", 5: "quinta", 6: "sexta",
    7: "séptima", 8: "octava", 9: "novena", 10: "décima", 11: "undécima",
    12: "duodécima", 13: "decimotercera", 14: "decimocuarta", 15: "decimoquinta",
    16: "decimosexta", 17: "decimoséptima", 18: "decimoctava", 19: "decimonovena",
    20: "vigésima",
}
TIPOS_DISP = {"da": "adicional", "dt": "transitoria", "df": "final", "dd": "derogatoria"}


def hoy() -> str:
    return dt.date.today().isoformat()


def sin_tildes(t: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", str(t).lower()) if unicodedata.category(c) != "Mn")


# ---------------------------------------------------------------- archivos
def cargar_yaml(ruta: Path):
    with open(ruta, encoding="utf-8") as f:
        return yaml.safe_load(f)


def cargar_json(ruta: Path, defecto=None):
    if not Path(ruta).exists():
        return defecto
    with open(ruta, encoding="utf-8") as f:
        return json.load(f)


def guardar_json(ruta: Path, datos) -> None:
    ruta = Path(ruta)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    tmp = ruta.with_suffix(ruta.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, indent=2, default=str)  # fechas de los YAML → "AAAA-MM-DD"
        f.write("\n")
    tmp.replace(ruta)


def rel(ruta: Path) -> str:
    try:
        return str(Path(ruta).resolve().relative_to(RAIZ.resolve()))
    except ValueError:
        return str(ruta)


# ---------------------------------------------------------------- configuración
def leyes_config() -> list[dict]:
    return (cargar_yaml(CONFIG / "leyes.yaml") or {}).get("leyes", [])


def claves_normas() -> set[str]:
    return {l["clave"] for l in leyes_config()}


def _convocatorias_crudas() -> dict[str, dict]:
    res = {}
    for ruta in sorted((CONFIG / "convocatorias").glob("*.yaml")):
        if ruta.name.startswith("_"):
            continue
        datos = cargar_yaml(ruta) or {}
        res[datos.get("id", ruta.stem)] = datos
    return res


def convocatorias() -> dict[str, dict]:
    """Fichas de convocatoria. Una convocatoria «general» (sin bases propias) puede declarar
    `hereda_de: <id>`: toma de ella el temario, los bloques, el mapa de artículos y la clasificación
    de las preguntas, salvo lo que defina ella misma."""
    res = _convocatorias_crudas()
    for cid, c in res.items():
        padre = res.get(c.get("hereda_de") or "")
        if padre:
            for clave in ("temas", "bloques"):
                if clave not in c and clave in padre:
                    c[clave] = padre[clave]
    return res


def herencias() -> dict[str, str]:
    """{convocatoria hija: convocatoria de la que hereda la clasificación}."""
    return {cid: c["hereda_de"] for cid, c in _convocatorias_crudas().items() if c.get("hereda_de")}


def heredar_temas(item: dict, hijas: dict[str, str] | None = None) -> dict:
    """Copia en las convocatorias hijas los temas que el ítem tiene en la madre (sin pisar los propios)."""
    temas = item.get("temas")
    if not temas:
        return item
    for hija, madre in (herencias() if hijas is None else hijas).items():
        if madre in temas and hija not in temas:
            temas[hija] = list(temas[madre])
    return item


def mapa_temario(conv_id: str) -> dict | None:
    ruta = CONFIG / "mapa_temario" / f"{conv_id}.yaml"
    if ruta.exists():
        return cargar_yaml(ruta)
    madre = herencias().get(conv_id)
    return mapa_temario(madre) if madre else None


def codigos_tema(conv: dict) -> set[str] | None:
    """Códigos de tema de una convocatoria, o None si el temario está pendiente."""
    temas = conv.get("temas")
    if not isinstance(temas, dict):
        return None
    codigos = set()
    for valor in temas.values():
        if isinstance(valor, dict):
            codigos.update(valor.keys())
    return codigos


def peso_tema(conv: dict, tema: str) -> int:
    """Nº de ejercicios tipo test en los que entra el tema (los específicos pueden valer doble)."""
    temas = conv.get("temas") if isinstance(conv.get("temas"), dict) else {}
    grupo = next((g for g, v in temas.items() if isinstance(v, dict) and tema in v), None)
    peso = 0
    for ej in conv.get("ejercicios", []):
        if ej.get("tipo") != "test":
            continue
        alcance = ej.get("temas", "todos")
        if alcance == "todos" or alcance == grupo or (isinstance(alcance, list) and tema in alcance):
            peso += 1
    return max(peso, 1)


# ---------------------------------------------------------------- preguntas
def archivos_preguntas() -> list[Path]:
    if not PREGUNTAS_DIR.exists():
        return []
    return sorted(p for p in PREGUNTAS_DIR.rglob("*.json") if not p.name.endswith(".tmp"))


def cargar_preguntas() -> list[tuple[Path, dict]]:
    res = []
    for ruta in archivos_preguntas():
        datos = cargar_json(ruta, [])
        if isinstance(datos, list):
            res.extend((ruta, p) for p in datos if isinstance(p, dict))
    return res


def indice_por_id() -> dict[str, tuple[Path, int]]:
    res = {}
    for ruta in archivos_preguntas():
        for i, p in enumerate(cargar_json(ruta, []) or []):
            if isinstance(p, dict) and p.get("id"):
                res[p["id"]] = (ruta, i)
    return res


def anadir_nota(p: dict, texto: str) -> None:
    p["notas"] = (str(p.get("notas") or "") + f" [{hoy()}] {texto}").strip()


# ---------------------------------------------------------------- leyes y artículos
def carpeta_norma(norma: str) -> Path | None:
    for base in (LEYES_DIR, LOCAL_DIR):
        if (base / norma / "_indice.json").exists():
            return base / norma
    return None


@functools.lru_cache(maxsize=None)
def indice_norma(norma: str) -> dict:
    """Índice de una norma descargada (en caché durante la ejecución; no modificar el resultado)."""
    c = carpeta_norma(norma)
    return (cargar_json(c / "_indice.json", {}) or {}) if c else {}


_RE_ART = re.compile(r"^(\d+)\s*(bis|ter|quater|quinquies|sexies)?$", re.I)
_SUFIJOS = ["", "bis", "ter", "quater", "quinquies", "sexies"]


def parsear_articulo(token: str) -> tuple[int, int] | None:
    """'21' -> (21, 0); '7bis' -> (7, 1). None si no es un artículo numerado."""
    m = _RE_ART.match(str(token).strip().replace(" ", ""))
    if not m:
        return None
    return int(m.group(1)), _SUFIJOS.index((m.group(2) or "").lower())


_NUMEROS = {"un": 1, "uno": 1, "una": 1, "primero": 1, "único": 1, "unico": 1, "dos": 2, "tres": 3, "cuatro": 4,
            "cinco": 5, "seis": 6, "siete": 7, "ocho": 8, "nueve": 9, "diez": 10, "once": 11, "doce": 12, "trece": 13,
            "catorce": 14, "quince": 15, "dieciséis": 16, "dieciseis": 16, "diecisiete": 17, "dieciocho": 18,
            "diecinueve": 19, "veinte": 20, "veintiuno": 21, "veintiún": 21, "veintidós": 22, "veintidos": 22,
            "veintitrés": 23, "veintitres": 23, "veinticuatro": 24, "veinticinco": 25, "veintiséis": 26,
            "veintiseis": 26, "veintisiete": 27, "veintiocho": 28, "veintinueve": 29, "treinta": 30, "cuarenta": 40,
            "cincuenta": 50, "sesenta": 60, "setenta": 70, "ochenta": 80, "noventa": 90, "cien": 100, "ciento": 100,
            "doscientos": 200, "trescientos": 300, "cuatrocientos": 400, "quinientos": 500, "seiscientos": 600,
            "setecientos": 700, "ochocientos": 800, "novecientos": 900}


def numero_en_letras(texto: str) -> int | None:
    """'doscientos siete' -> 207 (la LOREG y otras normas numeran así sus artículos)."""
    palabras = [p for p in texto.lower().replace("-", " ").split() if p != "y"]
    if not palabras or any(p not in _NUMEROS for p in palabras):
        return None
    return sum(_NUMEROS[p] for p in palabras)


def clave_articulo_desde_titulo(titulo: str) -> tuple[int, int] | None:
    # «Artículo 13», «Art. 13», «Art 13» (TRRL), «Artículo 13 bis»
    m = re.match(r"^\s*Art(?:ículo|iculo|\.)?\s*(\d+)\s*(bis|ter|quater|quinquies|sexies)?\b", titulo, re.I)
    if m:
        return int(m.group(1)), _SUFIJOS.index((m.group(2) or "").lower())
    # «Artículo doscientos siete», «Artículo cuarenta y dos bis» (LOREG)
    m = re.match(r"^\s*Art(?:ículo|iculo)\s+([a-záéíóúñ ]+?)(?:\s+(bis|ter|quater|quinquies|sexies))?\s*\.?\s*$", titulo, re.I)
    if m:
        n = numero_en_letras(m.group(1))
        if n:
            return n, _SUFIJOS.index((m.group(2) or "").lower())
    return None


def titulo_disposicion(token: str) -> str | None:
    """'da2' -> 'disposición adicional segunda'; 'da' -> 'disposición adicional única'."""
    m = re.match(r"^(da|dt|df|dd)(\d*)$", str(token).strip().lower())
    if not m:
        return None
    tipo = TIPOS_DISP[m.group(1)]
    num = m.group(2)
    ordinal = ORDINALES.get(int(num), num) if num else "única"
    return f"disposición {tipo} {ordinal}"


def token_valido(token: str) -> bool:
    t = str(token).strip()
    if "-" in t:
        a, b = t.split("-", 1)
        return bool(parsear_articulo(a) and parsear_articulo(b))
    # «preambulo»: algunos tribunales preguntan literalmente por la exposición de motivos
    return bool(parsear_articulo(t) or titulo_disposicion(t) or re.match(r"^[a-z]{1,4}\d*$", t) or t == "preambulo")


def expandir_articulos(tokens: list[str], bloques: list[dict]) -> list[dict]:
    """Bloques del índice que corresponden a tokens como '13', '13-33', '7bis', 'da2'."""
    por_num = []
    for b in bloques:
        clave = clave_articulo_desde_titulo(b.get("titulo", ""))
        if clave:
            por_num.append((clave, b))
    res, vistos = [], set()

    def anadir(b):
        if b["id"] not in vistos:
            vistos.add(b["id"])
            res.append(b)

    for tok in tokens:
        tok = str(tok).strip()
        disp = titulo_disposicion(tok)
        if disp:
            for b in bloques:
                if sin_tildes(b.get("titulo", "")).startswith(sin_tildes(disp)):
                    anadir(b)
            continue
        if "-" in tok:
            ini, fin = (parsear_articulo(x) for x in tok.split("-", 1))
            if ini and fin:
                for clave, b in por_num:
                    if ini <= clave <= fin:
                        anadir(b)
            continue
        clave = parsear_articulo(tok)
        if clave:
            for c, b in por_num:
                if c == clave:
                    anadir(b)
            continue
        for b in bloques:  # id de bloque literal (p. ej. 'pr', 'a21')
            if b["id"] == tok:
                anadir(b)
    return res


# ---------------------------------------------------------------- normativa aplicable por convocatoria
CRITERIOS_NORMATIVA = {"vigente_hoy", "vigente_publicacion", "vigente_examen", "fecha"}


def fecha_corte(conv: dict) -> str | None:
    """Fecha (AAAAMMDD) cuya redacción de las leyes vale en esta convocatoria, o None = la vigente hoy.
    Muchas bases dicen «normativa vigente a la fecha de publicación de la convocatoria» o «del examen»."""
    n = conv.get("normativa") or {}
    crit = n.get("criterio") or "vigente_hoy"
    fecha = {"fecha": n.get("fecha"), "vigente_publicacion": n.get("fecha_publicacion"),
             "vigente_examen": n.get("fecha_examen")}.get(crit)
    return str(fecha).replace("-", "")[:8] if fecha else None


def cortes_normativos() -> dict[str, str]:
    """{convocatoria: AAAAMMDD} de las convocatorias que fijan una fecha distinta de hoy."""
    res = {}
    for cid, c in convocatorias().items():
        f = fecha_corte(c)
        if f and f != hoy().replace("-", ""):
            res[cid] = f
    return res


def leer_bloque(norma: str, bloque: dict, corte: str | None = None) -> tuple[str, dict]:
    """Texto de un bloque (sin cabecera) y sus datos de versión. Con `corte`, la redacción vigente en esa fecha
    si difiere de la actual (descargada por boe_leyes.py en versiones/)."""
    c = carpeta_norma(norma)
    if not c:
        return "", {}
    info = {"fecha_version": bloque.get("fecha_version"), "corte": None}
    archivo = bloque["archivo"]
    alt = (bloque.get("versiones") or {}).get(corte) if corte else None
    if alt:
        if alt.get("no_existia"):
            return "", {"no_existia": True, "corte": corte}
        archivo, info = alt["archivo"], {"fecha_version": alt.get("fecha_version"), "corte": corte}
    ruta = c / archivo
    if not ruta.exists():
        return "", info
    contenido = ruta.read_text(encoding="utf-8")
    return (contenido.split("---", 2)[-1].strip() if contenido.startswith("---") else contenido.strip()), info


def bloques_de_referencia(ref: dict) -> list[dict]:
    idx = indice_norma(ref.get("norma", ""))
    if not idx or not ref.get("articulo"):
        return []
    return expandir_articulos([str(ref["articulo"])], idx.get("bloques", []))


def articulos_de_tema(conv_id: str, tema: str) -> list[tuple[str, dict]]:
    """[(norma, bloque)] de un tema según el mapa del temario (solo normas descargadas)."""
    mapa = mapa_temario(conv_id) or {}
    info = (mapa.get("temas") or {}).get(tema) or {}
    res = []
    for n in info.get("normas") or []:
        idx = indice_norma(n.get("norma", ""))
        for b in expandir_articulos([str(a) for a in n.get("articulos") or []], idx.get("bloques", [])):
            res.append((n["norma"], b))
    return res


# ---------------------------------------------------------------- huella
def huella(p: dict) -> str:
    """Resumen del contenido de la pregunta y de los artículos que la sustentan.
    Si cambia la pregunta o la ley, cambia la huella y hay que reverificar."""
    contenido = {
        "e": p.get("enunciado"), "o": p.get("opciones"), "c": p.get("correcta"),
        "r": [[r.get("norma"), str(r.get("articulo", "")), str(r.get("apartado", ""))]
              for r in p.get("referencias", []) if isinstance(r, dict)],
    }
    leyes = []
    for r in p.get("referencias", []):
        if isinstance(r, dict):
            leyes += [b.get("hash", "?") for b in bloques_de_referencia(r)]
    texto = json.dumps([contenido, leyes], ensure_ascii=False, sort_keys=True)
    return hashlib.sha256(texto.encode()).hexdigest()[:16]
