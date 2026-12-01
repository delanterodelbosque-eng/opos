"""Valida el formato de las preguntas de datos/preguntas/ (ver schemas/pregunta.schema.json).

Uso:
  python3 scripts/validar_preguntas.py                 # todos los archivos
  python3 scripts/validar_preguntas.py archivo.json    # solo ese archivo (ids únicos contra todos)
Sale con código 1 si hay errores.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from comun import (ESTADOS, ORIGENES, RAIZ, archivos_preguntas, claves_normas, codigos_tema,
                   convocatorias, huella, token_valido)

LETRAS = "abcd"
RE_FECHA = re.compile(r"^\d{8}$")
CAMPOS_FUENTE = ("organismo", "plaza", "anio", "ejercicio", "numero")


def validar_pregunta(p: dict, normas: set, convs: dict) -> tuple[list[str], list[str]]:
    err, avi = [], []
    pid = p.get("id")
    if not pid or not isinstance(pid, str):
        err.append("falta 'id'")
    origen = p.get("origen")
    if origen not in ORIGENES:
        err.append(f"'origen' debe ser {sorted(ORIGENES)}")
    estado = p.get("estado")
    if estado not in ESTADOS:
        err.append(f"'estado' inválido: {estado!r}")

    enun = p.get("enunciado")
    # Las oficiales se copian literales y alguna es muy corta (p. ej. «WYSIWYG:»)
    if not isinstance(enun, str) or len(enun.strip()) < (3 if origen == "oficial" else 10):
        err.append("'enunciado' vacío o demasiado corto")

    ops = p.get("opciones")
    if not isinstance(ops, dict) or not 3 <= len(ops) <= 4:
        err.append("'opciones' debe ser un objeto con 3 o 4 claves (a, b, c[, d])")
    else:
        claves = sorted(ops)
        if claves != list(LETRAS[:len(ops)]):
            err.append(f"claves de 'opciones' deben ser consecutivas desde 'a': {claves}")
        textos = [str(v).strip().lower() for v in ops.values()]
        if any(not t for t in textos):
            err.append("hay opciones vacías")
        if len(set(textos)) != len(textos):
            # Una oficial anulada o rechazada puede conservar la errata del tribunal (la app no las muestra)
            (avi if estado in ("anulada", "rechazada") else err).append("hay opciones repetidas")
        if p.get("correcta") not in ops and estado != "anulada":
            err.append(f"'correcta' ({p.get('correcta')!r}) no es una de las opciones")
        if origen == "generada":
            comodines = sum(bool(re.search(r"\b(todas|ninguna) (de )?las (respuestas )?anteriores\b", t)) for t in textos)
            if comodines > 1:
                avi.append("más de una opción comodín ('todas/ninguna de las anteriores')")

    refs = p.get("referencias", [])
    if not isinstance(refs, list):
        err.append("'referencias' debe ser una lista")
        refs = []
    for r in refs:
        if not isinstance(r, dict) or not r.get("norma"):
            err.append("referencia sin 'norma'")
            continue
        if r["norma"] not in normas:
            err.append(f"norma desconocida {r['norma']!r} (ver config/leyes.yaml)")
        if not r.get("articulo") and r["norma"] not in ("plan-igualdad-dipucadiz",):
            avi.append(f"referencia a {r['norma']} sin 'articulo'")
        elif r.get("articulo") and not token_valido(str(r["articulo"])):
            err.append(f"artículo no reconocible {r['articulo']!r} (usa 21, 7bis, da2…)")
        if r.get("version_boe") and not RE_FECHA.match(str(r["version_boe"])):
            err.append(f"'version_boe' debe ser AAAAMMDD: {r['version_boe']!r}")

    if origen == "generada":
        if not refs:
            err.append("las preguntas generadas necesitan 'referencias'")
        if not p.get("explicacion"):
            err.append("las preguntas generadas necesitan 'explicacion'")
        if not (p.get("generacion") or {}).get("fecha"):
            avi.append("falta 'generacion' (agente, modelo, fecha)")
    if origen == "importada":
        if not (p.get("fuente") or {}).get("nombre"):
            err.append("las importadas necesitan 'fuente.nombre' (de dónde salen)")
        if p.get("privada") is None:
            avi.append("importada sin 'privada' (se tratará como privada)")
    if origen == "oficial":
        f = p.get("fuente") or {}
        falta = [c for c in CAMPOS_FUENTE if f.get(c) in (None, "")]
        if falta:
            err.append(f"'fuente' incompleta: faltan {falta}")
        if f.get("plantilla") not in ("definitiva", "provisional"):
            err.append("'fuente.plantilla' debe ser 'definitiva' o 'provisional'")

    if estado == "verificada":
        v = p.get("verificacion") or {}
        if v.get("resultado") != "verificada":
            err.append("estado 'verificada' sin 'verificacion.resultado' = 'verificada' (usa scripts/marcar.py)")
        if not refs:
            err.append("una pregunta verificada necesita 'referencias'")
        if v.get("huella") and v["huella"] != huella(p):
            err.append("pregunta verificada modificada (o su artículo cambió) después de verificar: "
                       "pon estado 'revisar' con scripts/marcar.py estado <id> revisar --motivo '...'")
    if estado == "rechazada" and not (p.get("verificacion") or {}).get("motivo"):
        err.append("estado 'rechazada' sin 'verificacion.motivo'")

    temas = p.get("temas", {})
    if not isinstance(temas, dict):
        err.append("'temas' debe ser un objeto {convocatoria: [códigos]}")
    else:
        for conv, cods in temas.items():
            if conv not in convs:
                err.append(f"convocatoria desconocida en 'temas': {conv!r}")
                continue
            validos = codigos_tema(convs[conv])
            if validos is not None:
                malos = [c for c in cods if c not in validos]
                if malos:
                    err.append(f"temas inexistentes en {conv}: {malos}")
            if isinstance(ops, dict) and origen == "generada":
                ej = (convs[conv].get("ejercicios") or [{}])[0]
                if ej.get("opciones") and ej["opciones"] != len(ops):
                    avi.append(f"{conv} usa {ej['opciones']} opciones y la pregunta tiene {len(ops)}")
    eo = p.get("explicacion_opciones")
    if eo is not None:
        if not isinstance(eo, dict) or (isinstance(ops, dict) and set(eo) - set(ops)):
            err.append("'explicacion_opciones' debe ser {letra: texto} con letras de 'opciones'")
    elif origen == "generada" and isinstance(ops, dict):
        avi.append("falta 'explicacion_opciones' (por qué falla cada distractor)")
    caso = p.get("caso")
    if caso is not None:
        if not isinstance(caso, dict) or not caso.get("id") or len(str(caso.get("texto", ""))) < 80:
            err.append("'caso' debe tener 'id' y un 'texto' de al menos 80 caracteres")
    d = p.get("dificultad")
    if d is not None and d not in (1, 2, 3):
        err.append("'dificultad' debe ser 1, 2 o 3")
    return err, avi


def validar_archivo(ruta: Path, ids_otros: dict[str, Path], normas=None, convs=None):
    normas = normas if normas is not None else claves_normas()
    convs = convs if convs is not None else convocatorias()
    errores, avisos = [], []
    try:
        datos = json.loads(ruta.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        return [f"{ruta.name}: JSON inválido ({e})"], []
    if not isinstance(datos, list):
        return [f"{ruta.name}: el archivo debe contener una lista de preguntas"], []
    vistos = {}
    for i, p in enumerate(datos):
        etiqueta = f"{ruta.name}[{i}] {p.get('id', '?') if isinstance(p, dict) else ''}"
        if not isinstance(p, dict):
            errores.append(f"{etiqueta}: no es un objeto")
            continue
        e, a = validar_pregunta(p, normas, convs)
        errores += [f"{etiqueta}: {x}" for x in e]
        avisos += [f"{etiqueta}: {x}" for x in a]
        pid = p.get("id")
        if pid in vistos:
            errores.append(f"{etiqueta}: id duplicado en el mismo archivo")
        elif pid in ids_otros:
            errores.append(f"{etiqueta}: id ya usado en {ids_otros[pid].name}")
        vistos[pid] = ruta
    casos = {}
    for p in datos:
        c = p.get("caso") if isinstance(p, dict) else None
        if isinstance(c, dict) and c.get("id"):
            if c["id"] in casos and casos[c["id"]] != c.get("texto"):
                errores.append(f"{ruta.name}: el caso {c['id']} tiene textos distintos en sus preguntas")
            casos.setdefault(c["id"], c.get("texto"))
    return errores, avisos


def ids_de(rutas: list[Path]) -> dict[str, Path]:
    res = {}
    for r in rutas:
        try:
            for p in json.loads(r.read_text(encoding="utf-8")):
                if isinstance(p, dict) and p.get("id"):
                    res.setdefault(p["id"], r)
        except (json.JSONDecodeError, OSError, TypeError):
            continue
    return res


def main():
    normas, convs = claves_normas(), convocatorias()
    todas = archivos_preguntas()
    objetivo = [Path(a).resolve() for a in sys.argv[1:]] or todas
    total_err, total_avi, n = [], [], 0
    acumulados: dict[str, Path] = {}
    for ruta in objetivo:
        if sys.argv[1:]:
            otros = ids_de([r for r in todas if r.resolve() != ruta])
        else:
            otros = acumulados
        e, a = validar_archivo(ruta, otros, normas, convs)
        total_err += e
        total_avi += a
        if not sys.argv[1:]:
            acumulados.update({k: ruta for k in ids_de([ruta])})
        n += 1
    for x in total_avi:
        print(f"AVISO  {x}")
    for x in total_err:
        print(f"ERROR  {x}")
    print(f"\n{n} archivo(s) · {len(total_err)} errores · {len(total_avi)} avisos")
    sys.exit(1 if total_err else 0)


if __name__ == "__main__":
    sys.path.insert(0, str(RAIZ / "scripts"))
    main()
