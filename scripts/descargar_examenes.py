"""Descarga los PDFs de fuentes/examenes_urls.yaml a fuentes/examenes/ y actualiza fuentes/registro.json.

Uso:
  python3 scripts/descargar_examenes.py            # descarga lo que falte
  python3 scripts/descargar_examenes.py --forzar   # vuelve a descargarlo todo
  python3 scripts/descargar_examenes.py --procesado <archivo.pdf> ...   # tras procesarlos

Los PDFs bajados a mano a fuentes/examenes/ con el nombre indicado en el YAML también se registran.
"""
from __future__ import annotations

import argparse
import datetime as dt
import gzip
import hashlib
import sys
import time
import urllib.request

from comun import EXAMENES_DIR, FUENTES, REGISTRO, cargar_json, cargar_yaml, guardar_json


def sha256(ruta) -> str:
    h = hashlib.sha256()
    with open(ruta, "rb") as f:
        for trozo in iter(lambda: f.read(1 << 16), b""):
            h.update(trozo)
    return h.hexdigest()


def bajar(url: str) -> bytes:
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (oposiciones-cadiz; uso personal de estudio)",
        "Accept": "application/pdf,*/*",
    })
    with urllib.request.urlopen(req, timeout=90) as r:
        return descomprimir(r.read())


def descomprimir(datos: bytes) -> bytes:
    """www.dipucadiz.es envía el cuerpo comprimido en gzip aunque no se pida."""
    if datos[:2] == bytes([0x1F, 0x8B]):
        return gzip.decompress(datos)
    return datos


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--forzar", action="store_true")
    ap.add_argument("--procesado", nargs="+", metavar="ARCHIVO", help="marca exámenes como procesados y sale")
    a = ap.parse_args()

    if a.procesado:
        registro = cargar_json(REGISTRO, {"fuentes": []})
        hechos = 0
        for f in registro["fuentes"]:
            if f["archivo"] in a.procesado:
                f["procesado"], hechos = True, hechos + 1
        guardar_json(REGISTRO, registro)
        print(f"{hechos} examen(es) marcados como procesados")
        return

    lista = (cargar_yaml(FUENTES / "examenes_urls.yaml") or {}).get("examenes", [])
    registro = cargar_json(REGISTRO, {"fuentes": []})
    por_archivo = {f["archivo"]: f for f in registro["fuentes"]}
    EXAMENES_DIR.mkdir(parents=True, exist_ok=True)

    ok, fallos, existentes = [], [], []
    for e in lista:
        destino = EXAMENES_DIR / e["archivo"]
        origen = "auto"
        if destino.exists() and not a.forzar:
            existentes.append(e["archivo"])
            origen = por_archivo.get(e["archivo"], {}).get("origen", "manual")
        else:
            try:
                datos = bajar(e["url"])
                if not datos.startswith(b"%PDF"):
                    raise ValueError("la respuesta no es un PDF (¿página de error o bloqueo?)")
                destino.write_bytes(datos)
                ok.append(e["archivo"])
                time.sleep(0.5)
            except Exception as err:  # noqa: BLE001
                fallos.append((e["archivo"], e["url"], str(err)))
                continue
        previo = por_archivo.get(e["archivo"], {})
        entrada = {
            **{k: e.get(k) for k in ("archivo", "url", "organismo", "plaza", "anio", "ejercicio", "tipo", "nota")},
            "sha256": sha256(destino),
            "bytes": destino.stat().st_size,
            "descargado": previo.get("descargado") if previo and not a.forzar else dt.datetime.now().isoformat(timespec="seconds"),
            "origen": origen,
            "procesado": previo.get("procesado", False),
        }
        if previo and previo.get("sha256") and previo["sha256"] != entrada["sha256"]:
            entrada["procesado"] = False
            entrada["nota_cambio"] = "El PDF ha cambiado desde la última descarga: reprocesar."
        por_archivo[e["archivo"]] = entrada

    registro["fuentes"] = sorted(por_archivo.values(), key=lambda f: f["archivo"])
    registro["actualizado"] = dt.datetime.now().isoformat(timespec="seconds")
    guardar_json(REGISTRO, registro)

    print(f"Descargados: {len(ok)} · Ya existían: {len(existentes)} · Fallidos: {len(fallos)}")
    for archivo in ok:
        print(f"  ✓ {archivo}")
    if fallos:
        print("\nDescarga manual necesaria (guárdalos en fuentes/examenes/ con este nombre):")
        for archivo, url, err in fallos:
            print(f"  ✗ {archivo}\n    {url}\n    motivo: {err}")
        sys.exit(1)


if __name__ == "__main__":
    main()
