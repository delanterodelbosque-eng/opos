"""Extrae el texto de un PDF (página a página) para que el extractor lo procese.

Uso: python3 scripts/pdf_a_texto.py fuentes/examenes/archivo.pdf [--salida archivo.txt]
Usa pdfplumber; si no está instalado, intenta con 'pdftotext -layout' (poppler).
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def con_pdfplumber(ruta: Path) -> list[str]:
    import pdfplumber
    paginas = []
    with pdfplumber.open(ruta) as pdf:
        for p in pdf.pages:
            paginas.append(p.extract_text() or "")
    return paginas


def con_pdftotext(ruta: Path) -> list[str]:
    if not shutil.which("pdftotext"):
        sys.exit("Instala pdfplumber (pip install pdfplumber) o poppler (pdftotext).")
    out = subprocess.run(["pdftotext", "-layout", str(ruta), "-"], capture_output=True, text=True, check=True)
    return out.stdout.split("\f")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("--salida")
    a = ap.parse_args()
    ruta = Path(a.pdf)
    try:
        paginas = con_pdfplumber(ruta)
    except ImportError:
        paginas = con_pdftotext(ruta)

    texto = "\n".join(f"\n===== PÁGINA {i} =====\n{t}" for i, t in enumerate(paginas, 1))
    if sum(len(t.strip()) for t in paginas) < 200:
        print("AVISO: casi no hay texto; probablemente es un PDF escaneado (haría falta OCR).", file=sys.stderr)
    if a.salida:
        Path(a.salida).write_text(texto, encoding="utf-8")
        print(f"{len(paginas)} páginas → {a.salida}")
    else:
        print(texto)


if __name__ == "__main__":
    main()
