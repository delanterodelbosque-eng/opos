"""Importa tests de cualquier procedencia (academias, libros, compañeros, tus apuntes) que dejes en fuentes/entrada/.

Uso:
  python3 scripts/importar.py analizar [archivo ...] [--fuente "Academia X"]   # crea borradores en datos/borradores/importados/
  python3 scripts/importar.py confirmar datos/borradores/importados/<archivo>.json  # pasa al banco las que estén listas
  python3 scripts/importar.py estado

Formatos: .pdf .txt .md (texto con preguntas numeradas), .docx (Word), .xlsx .csv (una fila por pregunta),
.json (lista de preguntas). Las imágenes (.jpg .png .webp .heic) se listan para que el agente importador las transcriba.
Claves admitidas: plantilla al final ("1 B 2 C…"), línea "Respuesta: b" tras cada pregunta, opción marcada con * o ✓.

Las preguntas importadas:
- llevan origen "importada", la fuente y privada=true (no se suben a git ni se comparten en retos);
- entran como 'pendiente': el verificador comprueba la clave contra la ley (las academias también se equivocan);
- se descartan si ya existen en el banco (mismo enunciado y respuesta).
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import shutil
import sys
from pathlib import Path

from comun import BORRADORES_DIR, FUENTES, PREGUNTAS_DIR, cargar_json, cargar_preguntas, guardar_json, hoy, rel, sin_tildes
from duplicados import jaccard, tejas
from parsear_examen import RE_PLANTILLA, limpiar, parsear_plantilla, parsear_preguntas, texto_pdf

ENTRADA = FUENTES / "entrada"
PROCESADOS = ENTRADA / "procesados"
DESTINO = PREGUNTAS_DIR / "importadas"
BORR = BORRADORES_DIR / "importados"
IMAGENES = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".gif"}
TEXTO = {".pdf", ".txt", ".md"}
UMBRAL_DUPLICADO = 0.8

ALIAS = {  # nombres de columna habituales en hojas de cálculo
    "enunciado": ["enunciado", "pregunta", "question", "texto"],
    "a": ["a", "opcion a", "opción a", "respuesta a", "op a"], "b": ["b", "opcion b", "opción b", "respuesta b", "op b"],
    "c": ["c", "opcion c", "opción c", "respuesta c", "op c"], "d": ["d", "opcion d", "opción d", "respuesta d", "op d"],
    "correcta": ["correcta", "respuesta correcta", "solucion", "solución", "clave", "respuesta", "answer"],
    "tema": ["tema", "bloque", "materia"], "explicacion": ["explicacion", "explicación", "justificacion", "justificación", "comentario"],
}


def slug(t: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", sin_tildes(t)).strip("-")[:40] or "importado"


# ---------------------------------------------------------------- lectores
def leer_texto(ruta: Path) -> list[dict]:
    texto = texto_pdf(ruta) if ruta.suffix.lower() == ".pdf" else ruta.read_text(encoding="utf-8", errors="replace")
    corte = None
    ms = list(RE_PLANTILLA.finditer(texto))
    if ms and ms[-1].start() > len(texto) * 0.5:
        corte = texto.rfind("\n", 0, ms[-1].start()) + 1
    crudas, _ = parsear_preguntas(limpiar((texto[:corte] if corte else texto).splitlines()))
    plantilla = parsear_plantilla(texto[corte:]) if corte else {}
    res = []
    for q in crudas:
        correcta = q.get("correcta_inline") or plantilla.get(("R" if q["reserva"] else "O", q["numero"]))
        res.append({"enunciado": q["enunciado"], "opciones": q["opciones"], "correcta": correcta, "numero": q["numero"]})
    return res


def leer_docx(ruta: Path) -> list[dict]:
    try:
        import docx
    except ImportError:
        sys.exit("Para Word instala python-docx: pip install -r scripts/requirements.txt")
    d = docx.Document(str(ruta))
    lineas = []
    for p in d.paragraphs:
        txt = p.text.strip()
        if not txt:
            continue
        negrita = p.runs and all(r.bold for r in p.runs if r.text.strip())
        # una opción en negrita suele ser la correcta en los tests de academia
        if negrita and re.match(r"^\(?[a-dA-D]\s*[\).\-]", txt):
            txt = "*" + txt
        lineas.append(txt)
    tmp = ruta.with_suffix(".txt.tmp")
    tmp.write_text("\n".join(lineas), encoding="utf-8")
    try:
        return leer_texto(tmp)
    finally:
        tmp.unlink(missing_ok=True)


def filas_tabla(ruta: Path) -> list[dict]:
    if ruta.suffix.lower() == ".csv":
        with open(ruta, encoding="utf-8-sig", newline="") as f:
            muestra = f.read(4096)
            f.seek(0)
            dialecto = csv.Sniffer().sniff(muestra, delimiters=";,\t") if muestra else csv.excel
            return list(csv.DictReader(f, dialect=dialecto))
    try:
        import openpyxl
    except ImportError:
        sys.exit("Para Excel instala openpyxl: pip install -r scripts/requirements.txt")
    hoja = openpyxl.load_workbook(ruta, read_only=True, data_only=True).active
    filas = list(hoja.iter_rows(values_only=True))
    if not filas:
        return []
    cab = [str(c or "").strip() for c in filas[0]]
    return [dict(zip(cab, ["" if v is None else str(v) for v in f])) for f in filas[1:]]


def leer_tabla(ruta: Path) -> list[dict]:
    filas = filas_tabla(ruta)
    if not filas:
        return []
    columnas = {sin_tildes(c).strip(): c for c in filas[0].keys()}
    mapa = {campo: next((columnas[a] for a in alias if a in columnas), None) for campo, alias in ALIAS.items()}
    if not mapa["enunciado"] or not mapa["a"]:
        sys.exit(f"{ruta.name}: no encuentro columnas de enunciado y opciones. Cabeceras: {list(filas[0].keys())}")
    res = []
    for f in filas:
        ops = {l: str(f.get(mapa[l]) or "").strip() for l in "abcd" if mapa[l] and str(f.get(mapa[l]) or "").strip()}
        enun = str(f.get(mapa["enunciado"]) or "").strip()
        if not enun or len(ops) < 3:
            continue
        corr = sin_tildes(str(f.get(mapa["correcta"]) or "")).strip().strip("()").lower()[:1] if mapa["correcta"] else None
        res.append({"enunciado": enun, "opciones": ops, "correcta": corr if corr in ops else None,
                    "tema_origen": str(f.get(mapa["tema"]) or "").strip() if mapa["tema"] else "",
                    "explicacion": str(f.get(mapa["explicacion"]) or "").strip() if mapa["explicacion"] else ""})
    return res


def leer_json(ruta: Path) -> list[dict]:
    datos = cargar_json(ruta, [])
    datos = datos.get("preguntas", datos) if isinstance(datos, dict) else datos
    res = []
    for d in datos if isinstance(datos, list) else []:
        ops = d.get("opciones") or {l: d[l] for l in "abcd" if d.get(l)}
        if isinstance(ops, list):
            ops = dict(zip("abcd", ops))
        enun = d.get("enunciado") or d.get("pregunta")
        if enun and len(ops) >= 3:
            corr = str(d.get("correcta") or d.get("respuesta") or "").lower()[:1]
            res.append({"enunciado": enun, "opciones": ops, "correcta": corr if corr in ops else None,
                        "explicacion": d.get("explicacion", ""), "tema_origen": d.get("tema", "")})
    return res


# ---------------------------------------------------------------- análisis
def analizar(rutas: list[Path], fuente: str | None) -> None:
    existentes = [(p, tejas(p)) for _, p in cargar_preguntas()]
    imagenes = []
    for ruta in rutas:
        ext = ruta.suffix.lower()
        if ext in IMAGENES:
            imagenes.append(ruta)
            continue
        lector = {".docx": leer_docx, ".xlsx": leer_tabla, ".xlsm": leer_tabla, ".csv": leer_tabla, ".json": leer_json}.get(ext)
        if not lector and ext not in TEXTO:
            print(f"  ✗ {ruta.name}: formato no soportado")
            continue
        crudas = (lector or leer_texto)(ruta)
        nombre = fuente or ruta.stem
        base = f"IMP-{slug(nombre)}-{slug(ruta.stem)[:12]}"
        salida, dups, sin_clave = [], 0, 0
        for i, q in enumerate(crudas, 1):
            p = {"id": f"{base}-{i:03d}", "origen": "importada", "privada": True,
                 "fuente": {"tipo": "importada", "nombre": nombre, "archivo": ruta.name, "numero": q.get("numero", i), "importado": hoy()},
                 "enunciado": q["enunciado"], "opciones": q["opciones"], "correcta": q.get("correcta"),
                 "referencias": [], "temas": {}, "estado": "pendiente"}
            if q.get("explicacion"):
                p["explicacion"] = q["explicacion"]
            if q.get("tema_origen"):
                p["fuente"]["tema_origen"] = q["tema_origen"]
            t = tejas(p)
            gemela = next((e for e, te in existentes if jaccard(t, te) >= UMBRAL_DUPLICADO), None)
            if gemela:
                p["duplicada_de"] = gemela["id"]
                dups += 1
            if not p["correcta"]:
                sin_clave += 1
            salida.append(p)
            existentes.append((p, t))
        destino = BORR / f"{ruta.stem}.json"
        guardar_json(destino, salida)
        print(f"  ✓ {ruta.name}: {len(salida)} preguntas · {dups} duplicadas · {sin_clave} sin clave → {rel(destino)}")
    if imagenes:
        print("\nImágenes para que las transcriba el agente importador:")
        for r in imagenes:
            print(f"  🖼 {rel(r)}")


def confirmar(borrador: Path) -> None:
    datos = cargar_json(borrador, []) or []
    listas = [p for p in datos if p.get("correcta") in (p.get("opciones") or {}) and not p.get("duplicada_de")]
    resto = [p for p in datos if p not in listas and not p.get("duplicada_de")]
    if not listas:
        sys.exit("Ninguna pregunta lista (todas sin clave o duplicadas).")
    destino = DESTINO / borrador.name
    previas = cargar_json(destino, []) or []
    ids = {p["id"] for p in previas}
    guardar_json(destino, previas + [p for p in listas if p["id"] not in ids])
    if resto:
        guardar_json(borrador.with_name(borrador.stem + "_sin_clave.json"), resto)
    borrador.unlink()
    for f in ENTRADA.glob(f"{borrador.stem}.*"):
        PROCESADOS.mkdir(parents=True, exist_ok=True)
        shutil.move(str(f), PROCESADOS / f.name)
    print(f"✓ {len(listas)} preguntas → {rel(destino)}" + (f" · {len(resto)} sin clave en {rel(borrador.with_name(borrador.stem + '_sin_clave.json'))}" if resto else ""))
    print("Siguiente: clasificador (temas y referencias) y verificador (comprueba la clave contra la ley).")


def estado() -> None:
    pendientes = sorted(p for p in ENTRADA.glob("*") if p.is_file() and p.name != "LEEME.md")
    borr = sorted(BORR.glob("*.json")) if BORR.exists() else []
    imp = [p for _, p in cargar_preguntas() if p.get("origen") == "importada"]
    print(f"En entrada: {len(pendientes)} archivos · borradores: {len(borr)} · importadas en el banco: {len(imp)}")
    for p in pendientes:
        print(f"  📥 {p.name}")
    for b in borr:
        print(f"  📝 {rel(b)}")
    if imp:
        from collections import Counter
        c = Counter(p.get("estado") for p in imp)
        print("  Estados: " + ", ".join(f"{k} {v}" for k, v in c.items()))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    an = sub.add_parser("analizar"); an.add_argument("archivos", nargs="*"); an.add_argument("--fuente")
    co = sub.add_parser("confirmar"); co.add_argument("borrador")
    sub.add_parser("estado")
    a = ap.parse_args()
    if a.cmd == "analizar":
        rutas = [Path(x) for x in a.archivos] or sorted(p for p in ENTRADA.glob("*") if p.is_file() and p.name != "LEEME.md")
        if not rutas:
            sys.exit(f"No hay archivos en {rel(ENTRADA)}")
        analizar(rutas, a.fuente)
    elif a.cmd == "confirmar":
        confirmar(Path(a.borrador))
    else:
        estado()


if __name__ == "__main__":
    main()
