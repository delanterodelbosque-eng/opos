"""Consulta el texto vigente de artículos descargados en fuentes/leyes/ (o fuentes/local/).

Uso:
  python3 scripts/consultar_articulo.py --listar
  python3 scripts/consultar_articulo.py ley39-2015 21
  python3 scripts/consultar_articulo.py ley39-2015 29-33 da2
  python3 scripts/consultar_articulo.py lbrl --buscar "junta de gobierno" [--max 10]
  python3 scripts/consultar_articulo.py lbrl --indice
  python3 scripts/consultar_articulo.py ley39-2015 21 --convocatoria dipucadiz_aux_44   # redacción que vale en esa convocatoria
"""
from __future__ import annotations

import argparse
import sys

from comun import carpeta_norma as carpeta_de
from comun import cargar_json, convocatorias, expandir_articulos, fecha_corte, leer_bloque, leyes_config, sin_tildes


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("norma", nargs="?")
    ap.add_argument("articulos", nargs="*")
    ap.add_argument("--listar", action="store_true")
    ap.add_argument("--indice", action="store_true")
    ap.add_argument("--buscar")
    ap.add_argument("--max", type=int, default=15)
    ap.add_argument("--convocatoria", help="muestra la redacción vigente en la fecha de corte de esa convocatoria")
    a = ap.parse_args()

    if a.listar or not a.norma:
        for l in leyes_config():
            c = carpeta_de(l["clave"])
            idx = cargar_json(c / "_indice.json", {}) if c else {}
            estado = f"{len(idx.get('bloques', []))} bloques, act. {idx.get('fecha_actualizacion', '?')}" if idx else "NO DESCARGADA"
            print(f"{l['clave']:<26} {estado:<38} {l['nombre']}")
        return

    carpeta = carpeta_de(a.norma)
    if not carpeta:
        sys.exit(f"'{a.norma}' no está descargada. Ejecuta: python3 scripts/boe_leyes.py descargar {a.norma}")
    idx = cargar_json(carpeta / "_indice.json", {})
    bloques = idx.get("bloques", [])

    if a.indice:
        for b in bloques:
            print(f"{b['id']:<12} {b['titulo']}")
        return

    if a.buscar:
        aguja, n = sin_tildes(a.buscar), 0
        for b in bloques:
            texto = (carpeta / b["archivo"]).read_text(encoding="utf-8")
            cuerpo = texto.split("---", 2)[-1]
            if aguja in sin_tildes(cuerpo):
                linea = next((l for l in cuerpo.splitlines() if aguja in sin_tildes(l)), "")
                print(f"[{b['id']}] {b['titulo']}\n    …{linea.strip()[:220]}…")
                n += 1
                if n >= a.max:
                    print(f"(máximo {a.max} resultados; usa --max)")
                    break
        if n == 0:
            print("Sin resultados.")
        return

    if not a.articulos:
        sys.exit("Indica artículos (p. ej. 21, 29-33, da2) o usa --buscar / --indice")
    encontrados = expandir_articulos(a.articulos, bloques)
    if not encontrados:
        sys.exit(f"No encuentro {a.articulos} en {a.norma}. Prueba --indice para ver los bloques.")
    corte = fecha_corte(convocatorias().get(a.convocatoria, {})) if a.convocatoria else None
    for b in encontrados:
        print((carpeta / b["archivo"]).read_text(encoding="utf-8").rstrip())
        if corte and corte in (b.get("versiones") or {}):
            texto, info = leer_bloque(a.norma, b, corte)
            print(f"\n>>> EN {a.convocatoria} RIGE OTRA REDACCIÓN (vigente a {corte}, versión {info.get('fecha_version')}):")
            print("    (el artículo no existía en esa fecha)" if info.get("no_existia") else texto)
        print()


if __name__ == "__main__":
    main()
