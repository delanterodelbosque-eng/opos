"""Aplica decisiones de los agentes a las preguntas de forma segura (los agentes deciden, el script escribe).

Uso:
  python3 scripts/marcar.py aplicar informes/lotes/<lote>.json
  python3 scripts/marcar.py verificacion <id> <resultado> --motivo "..." [--texto "ley39-2015 art. 30"]
  python3 scripts/marcar.py estado <id> <estado> --motivo "..."

Formato de un lote (lista JSON). Cada elemento tiene "id" y UNA de estas acciones:
  {"id": "...", "verificacion": {"resultado": "verificada|rechazada|obsoleta|escalar",
                                 "motivo": "...", "texto_comprobado": "..."}}
  {"id": "...", "clasificacion": {"temas": {"conv": ["E05"]},
                                  "referencias": [{"norma": "ley39-2015", "articulo": "30", "apartado": "2"}]}}
  {"id": "...", "alegacion": {"motivo": "...", "opcion_alternativa": "c"}}
  {"id": "...", "estado": "revisar", "motivo": "..."}
Solo se tocan los campos de cada acción; enunciado, opciones y correcta nunca se modifican.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from comun import (ESTADOS, anadir_nota, bloques_de_referencia, cargar_json, claves_normas,
                   guardar_json, hoy, huella, indice_por_id, rel)

RESULTADOS = {"verificada": "verificada", "rechazada": "rechazada", "obsoleta": "obsoleta", "escalar": "revisar",
              "corregir": "pendiente"}


class ErrorLote(Exception):
    pass


def completar_versiones(refs: list[dict]) -> None:
    """Rellena version_boe con la fecha del bloque descargado si falta."""
    for r in refs:
        if not r.get("version_boe"):
            bloques = bloques_de_referencia(r)
            if bloques and bloques[0].get("fecha_version"):
                r["version_boe"] = bloques[0]["fecha_version"]


def accion_verificacion(p: dict, v: dict) -> str:
    res = v.get("resultado")
    if res not in RESULTADOS:
        raise ErrorLote(f"resultado inválido {res!r} (usa {sorted(RESULTADOS)})")
    if not v.get("motivo") and res != "verificada":
        raise ErrorLote("falta 'motivo'")
    if res == "verificada":
        if not p.get("referencias"):
            raise ErrorLote("no se puede verificar una pregunta sin referencias")
        completar_versiones(p["referencias"])
    if res == "corregir":
        # Solo para importadas: la clave de la academia está mal y la pregunta es buena.
        # Se corrige y vuelve a 'pendiente' para que otra verificación independiente la confirme.
        nueva = v.get("correcta")
        if p.get("origen") != "importada":
            raise ErrorLote("solo se puede corregir la clave de preguntas importadas")
        if nueva not in (p.get("opciones") or {}) or nueva == p.get("correcta"):
            raise ErrorLote("'corregir' necesita 'correcta' con una letra distinta de la actual")
        p.setdefault("correcta_original", p.get("correcta"))
        p["correcta"] = nueva
    p["estado"] = RESULTADOS[res]
    p["verificacion"] = {
        "fecha": hoy(), "resultado": res, "motivo": v.get("motivo", ""),
        "texto_comprobado": v.get("texto_comprobado", ""),
        "nivel": v.get("nivel", "normal"),
    }
    # El verificador puede aportar explicaciones a preguntas que no las tienen (p. ej. oficiales).
    # No cambian la huella: no alteran lo que se pregunta ni la respuesta.
    if v.get("explicacion") and not p.get("explicacion"):
        p["explicacion"] = v["explicacion"]
    if isinstance(v.get("explicacion_opciones"), dict) and not p.get("explicacion_opciones"):
        p["explicacion_opciones"] = {k: s for k, s in v["explicacion_opciones"].items() if k in (p.get("opciones") or {})}
    # Comprobada también con la redacción vigente en la fecha de corte de una convocatoria (scripts/versiones.py)
    if isinstance(v.get("version_convocatoria"), dict):
        p.setdefault("versiones_comprobadas", {}).update({str(k): str(f) for k, f in v["version_convocatoria"].items()})
    if res == "verificada":
        p["verificacion"]["huella"] = huella(p)
    return f"{p['id']}: {res}"


def accion_clasificacion(p: dict, c: dict, normas: set) -> str:
    if "temas" in c:
        if not isinstance(c["temas"], dict):
            raise ErrorLote("'temas' debe ser {convocatoria: [códigos]}")
        p.setdefault("temas", {}).update(c["temas"])
    if "referencias" in c:
        refs = c["referencias"]
        if not isinstance(refs, list) or any(r.get("norma") not in normas for r in refs):
            raise ErrorLote("referencias inválidas o norma desconocida")
        completar_versiones(refs)
        if p.get("estado") == "verificada" and refs != p.get("referencias"):
            p["estado"] = "revisar"
            anadir_nota(p, "Referencias cambiadas tras verificar: reverificar.")
        p["referencias"] = refs
    if c.get("nota"):
        anadir_nota(p, c["nota"])
    return f"{p['id']}: clasificada"


def accion_alegacion(p: dict, a: dict) -> str:
    if not a.get("motivo"):
        raise ErrorLote("falta 'motivo' en la alegación")
    p.setdefault("alegaciones", []).append({"fecha": hoy(), **a})
    if p.get("estado") == "verificada":
        p["estado"] = "revisar"
    anadir_nota(p, f"Alegación: {a['motivo']}")
    return f"{p['id']}: alegación registrada → revisar"


def accion_estado(p: dict, estado: str, motivo: str) -> str:
    if estado not in ESTADOS - {"verificada"}:
        raise ErrorLote("usa la acción 'verificacion' para verificar; estado no válido")
    if not motivo:
        raise ErrorLote("falta 'motivo'")
    p["estado"] = estado
    anadir_nota(p, motivo)
    return f"{p['id']}: {estado}"


def aplicar(lote: list[dict]) -> tuple[list[str], list[str]]:
    indice, normas = indice_por_id(), claves_normas()
    archivos: dict[Path, list] = {}
    hechos, errores = [], []
    for item in lote:
        pid = item.get("id")
        if pid not in indice:
            errores.append(f"{pid}: id no encontrado")
            continue
        ruta, pos = indice[pid]
        datos = archivos.setdefault(ruta, cargar_json(ruta, []))
        p = datos[pos]
        try:
            if "verificacion" in item:
                # Las explicaciones se aceptan dentro de 'verificacion' o al nivel de la decisión
                extra = {k: item[k] for k in ("explicacion", "explicacion_opciones") if k in item}
                hechos.append(accion_verificacion(p, {**extra, **item["verificacion"]}))
            elif "clasificacion" in item:
                hechos.append(accion_clasificacion(p, item["clasificacion"], normas))
            elif "alegacion" in item:
                hechos.append(accion_alegacion(p, item["alegacion"]))
            elif "estado" in item:
                hechos.append(accion_estado(p, item["estado"], item.get("motivo", "")))
            else:
                raise ErrorLote("sin acción reconocida")
        except ErrorLote as e:
            errores.append(f"{pid}: {e}")
    for ruta, datos in archivos.items():
        guardar_json(ruta, datos)
    return hechos, errores


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    a1 = sub.add_parser("aplicar"); a1.add_argument("lote")
    a2 = sub.add_parser("verificacion"); a2.add_argument("id"); a2.add_argument("resultado")
    a2.add_argument("--motivo", default=""); a2.add_argument("--texto", default="")
    a2.add_argument("--nivel", default="normal")
    a3 = sub.add_parser("estado"); a3.add_argument("id"); a3.add_argument("estado"); a3.add_argument("--motivo", default="")
    a = ap.parse_args()

    if a.cmd == "aplicar":
        lote = cargar_json(Path(a.lote))
        if not isinstance(lote, list):
            sys.exit("El lote debe ser una lista JSON")
    elif a.cmd == "verificacion":
        lote = [{"id": a.id, "verificacion": {"resultado": a.resultado, "motivo": a.motivo,
                                               "texto_comprobado": a.texto, "nivel": a.nivel}}]
    else:
        lote = [{"id": a.id, "estado": a.estado, "motivo": a.motivo}]

    hechos, errores = aplicar(lote)
    for h in hechos:
        print(f"✓ {h}")
    for e in errores:
        print(f"✗ {e}", file=sys.stderr)
    print(f"{len(hechos)} aplicadas · {len(errores)} errores" + (f" · lote {rel(Path(a.lote))}" if a.cmd == "aplicar" else ""))
    sys.exit(1 if errores else 0)


if __name__ == "__main__":
    main()
