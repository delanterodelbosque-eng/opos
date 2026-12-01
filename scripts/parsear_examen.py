"""Parser determinista de exámenes tipo test: convierte el texto de un PDF oficial en un borrador
de preguntas JSON y lo cruza con la plantilla de respuestas. El agente extractor solo revisa
lo que el parser marca como dudoso.

Uso:
  python3 scripts/parsear_examen.py fuentes/examenes/<examen>.pdf [--plantilla <plantilla>.pdf]
         [--prefijo OF-DIPU-AUX-2026-E1-A] [--tipo-plantilla definitiva|provisional] [--modelo A]
Salida: datos/borradores/<examen>.json y un resumen de incidencias.
Si el PDF contiene examen y plantilla juntos, no hace falta --plantilla.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

from comun import BORRADORES_DIR, REGISTRO, cargar_json, guardar_json, rel

RUIDO = [
    r"^=+ PÁGINA \d+ =+$", r"Código Seguro De Verificación", r"Url De Verificación", r"Firmado Por",
    r"^Observaciones\b", r"Página \d+ de \d+", r"^Plaza de España, s/n", r"verifirma", r"^Estado Fecha y hora",
    r"^\s*\d+\s*$",  # números de página sueltos
]
RE_RUIDO = re.compile("|".join(RUIDO), re.I)
RE_PREG = re.compile(r"^\s*(\d{1,3})\s*([\.\-\)ºª]+|\s)\s*[-–.]?\s*(\S.*)$")
RE_OPC = re.compile(r"^\s*(\*|✓|✔)?\s*\(?([a-dA-D])\s*[\)\.\-]\s*(.*)$")
# Claves en línea de tests de academias: "Respuesta: b", "Solución: C", "Correcta: (a)"
RE_CLAVE_INLINE = re.compile(r"^\s*(respuesta(\s+correcta)?|soluci[oó]n|correcta|clave)\s*[:.\-]?\s*\(?([a-dA-D])\)?(\W|$)", re.I)
RE_MARCA_FINAL = re.compile(r"\s*(\(correcta\)|\*|✓|✔)\s*$", re.I)
RE_RESERVA = re.compile(r"reserva", re.I)


def es_cabecera_reserva(linea: str) -> bool:
    l = linea.strip()
    if not RE_RESERVA.search(l) or len(l) > 80 or RE_OPC.match(l) or RE_CLAVE_INLINE.match(l):
        return False
    return l.upper() == l or re.match(r"^(preguntas?\s+(de\s+)?)?reserva\b", l, re.I) is not None
RE_PLANTILLA = re.compile(r"\bplantilla\b|respuestas\s+correctas", re.I)
RE_PAR = re.compile(r"\b(\d{1,3})\s*[\.\-:)]?\s*(?:[-–]\s*)?\b([A-Da-d]|ANULADA|Anulada|anulada)\b")


def texto_pdf(ruta: Path) -> str:
    if ruta.suffix.lower() == ".txt":
        return ruta.read_text(encoding="utf-8")
    script = Path(__file__).with_name("pdf_a_texto.py")
    out = subprocess.run([sys.executable, str(script), str(ruta)], capture_output=True, text=True)
    if out.returncode != 0:
        sys.exit(out.stderr)
    return out.stdout


def limpiar(lineas: list[str]) -> list[str]:
    return [l.rstrip() for l in lineas if l.strip() and not RE_RUIDO.search(l)]


def unir(a: str, b: str) -> str:
    if a.endswith("-") and b[:1].islower():  # palabra cortada a final de línea
        return a[:-1] + b
    return f"{a} {b}".strip()


def parsear_preguntas(lineas: list[str]) -> tuple[list[dict], list[str]]:
    preguntas, incid = [], []
    actual, campo, reserva, esperados = None, None, False, {1}

    def cerrar():
        if actual:
            preguntas.append(actual)

    for linea in lineas:
        if es_cabecera_reserva(linea) and not RE_PREG.match(linea):
            reserva = True
            esperados = {1} | esperados  # la reserva puede renumerarse desde 1 o continuar
            continue
        k = RE_CLAVE_INLINE.match(linea)
        if actual and k:
            actual["correcta_inline"] = k.group(3).lower()
            campo = None
            continue
        m = RE_PREG.match(linea)
        if m:
            num, sep, resto = int(m.group(1)), m.group(2), m.group(3).strip()
            separador_claro = sep.strip() != "" or resto[:1].isupper() or resto[:1] in "¿¡"
            reinicio = num == 1 and actual is not None and len(actual["opciones"]) >= 3  # otro bloque numerado desde 1
            if (num in esperados or reinicio) and separador_claro:
                cerrar()
                actual = {"numero": num, "reserva": reserva, "enunciado": resto, "opciones": {}}
                campo, esperados = "enunciado", {num + 1}
                continue
        o = RE_OPC.match(linea)
        if actual and o:
            letra = o.group(2).lower()
            siguiente = "abcd"[len(actual["opciones"])] if len(actual["opciones"]) < 4 else None
            if letra == siguiente:
                texto = o.group(3).strip()
                if o.group(1) or RE_MARCA_FINAL.search(texto):  # opción marcada como correcta en el propio test
                    actual["correcta_inline"] = letra
                    texto = RE_MARCA_FINAL.sub("", texto).strip()
                actual["opciones"][letra] = texto
                campo = letra
                continue
        if actual and campo:
            if campo == "enunciado":
                actual["enunciado"] = unir(actual["enunciado"], linea.strip())
            else:
                actual["opciones"][campo] = unir(actual["opciones"][campo], linea.strip())
    cerrar()
    for p in preguntas:
        if len(p["opciones"]) not in (3, 4):
            incid.append(f"pregunta {'R' if p['reserva'] else ''}{p['numero']}: {len(p['opciones'])} opciones detectadas")
    return preguntas, incid


def parsear_plantilla(texto: str) -> dict:
    """Devuelve {('O'|'R', nº): 'a'|...|'ANULADA'} a partir de la sección de plantilla."""
    pos = [m.start() for m in RE_PLANTILLA.finditer(texto)]
    zona = texto[pos[-1]:] if pos else texto
    res, bloque = {}, "O"
    for linea in zona.splitlines():
        if RE_RESERVA.search(linea):
            bloque = "R"
        for num, letra in RE_PAR.findall(linea):
            clave = (bloque, int(num))
            if clave not in res:
                res[clave] = letra.upper() if letra.lower() == "anulada" else letra.lower()
    return res


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("examen")
    ap.add_argument("--plantilla")
    ap.add_argument("--prefijo")
    ap.add_argument("--tipo-plantilla", default="definitiva", choices=["definitiva", "provisional"])
    ap.add_argument("--modelo", default="")
    a = ap.parse_args()

    ruta = Path(a.examen)
    texto = texto_pdf(ruta)
    corte = None
    if not a.plantilla:  # examen y plantilla en el mismo PDF: separar
        ms = list(RE_PLANTILLA.finditer(texto))
        if ms and ms[-1].start() > len(texto) * 0.5:
            corte = texto.rfind("\n", 0, ms[-1].start()) + 1  # inicio de la línea de la cabecera
    cuerpo = (texto[:corte] if corte else texto).splitlines()
    # Los edictos llevan texto antes del cuestionario: empezar tras una línea "EXAMEN" o "CUESTIONARIO" si existe
    inicio = next((i for i, l in enumerate(cuerpo)
                   if re.match(r"^\s*(EXAMEN|CUESTIONARIO|PREGUNTAS ORDINARIAS)\b[^a-z]*$", l.strip())), None)
    if inicio is not None:
        cuerpo = cuerpo[inicio + 1:]
    preguntas, incid = parsear_preguntas(limpiar(cuerpo))
    plantilla = parsear_plantilla(texto_pdf(Path(a.plantilla)) if a.plantilla else (texto[corte:] if corte else ""))

    reg = next((f for f in (cargar_json(REGISTRO, {}) or {}).get("fuentes", []) if f["archivo"] == ruta.name), {})
    prefijo = a.prefijo or "OF-" + re.sub(r"[^A-Za-z0-9]+", "-", ruta.stem).upper()
    salida = []
    for p in preguntas:
        clave = ("R" if p["reserva"] else "O", p["numero"])
        resp = plantilla.get(clave)
        sufijo = f"{'R' if p['reserva'] else ''}{p['numero']:03d}"
        q = {
            "id": f"{prefijo}-{sufijo}",
            "origen": "oficial",
            "fuente": {"organismo": reg.get("organismo"), "plaza": reg.get("plaza"), "anio": reg.get("anio"),
                       "ejercicio": reg.get("ejercicio"), "modelo": a.modelo, "numero": p["numero"],
                       "reserva": p["reserva"], "url": reg.get("url"), "archivo": ruta.name,
                       "plantilla": a.tipo_plantilla},
            "enunciado": p["enunciado"], "opciones": p["opciones"], "correcta": None,
            "referencias": [], "temas": {}, "estado": "pendiente",
        }
        if resp == "ANULADA":
            q["estado"] = "anulada"
            q["notas"] = "Anulada por el tribunal según la plantilla."
        elif resp in p["opciones"]:
            q["correcta"] = resp
        else:
            incid.append(f"pregunta {sufijo}: sin respuesta en la plantilla ({resp!r})")
        salida.append(q)

    ordinarias = sum(not p["reserva"] for p in preguntas)
    if ordinarias and plantilla and ordinarias != sum(1 for k in plantilla if k[0] == "O"):
        incid.append(f"{ordinarias} preguntas ordinarias y {sum(1 for k in plantilla if k[0] == 'O')} respuestas en la plantilla")
    destino = BORRADORES_DIR / f"{ruta.stem}.json"
    guardar_json(destino, salida)
    print(f"{len(preguntas)} preguntas ({ordinarias} ordinarias) · plantilla con {len(plantilla)} respuestas → {rel(destino)}")
    for i in incid:
        print(f"  ⚠ {i}")
    if not preguntas:
        print("  ⚠ No se detectaron preguntas: revisa el texto (¿PDF escaneado o formato distinto?)")
        sys.exit(1)


if __name__ == "__main__":
    main()
