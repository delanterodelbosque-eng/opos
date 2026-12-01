"""Importa lo que exporta la app: reportes de preguntas y estadísticas de uso.

Uso: python3 scripts/importar_reportes.py <export_app.json>
Formato esperado (lo genera la app con «Exportar progreso»):
{
  "exportado": "2026-12-01T10:00:00",
  "reportes": [{"id": "...", "motivo": "...", "fecha": "..."}],
  "estadisticas": [{"id": "...", "vistas": 7, "aciertos": 1, "fallos": 5, "blancos": 1, "tiempo_medio_s": 41,
                    "respuestas": {"a": 1, "b": 5, "c": 1}}]
}
- Reportes → la pregunta pasa a 'revisar' con el motivo.
- Estadísticas → se acumulan en datos/estadisticas_uso.json y se detectan anomalías
  (preguntas que casi nadie acierta o un distractor que se elige más que la correcta).
"""
from __future__ import annotations

import sys
from pathlib import Path

from comun import DATOS, INFORMES, cargar_json, guardar_json, hoy, indice_por_id
from marcar import aplicar

USO = DATOS / "estadisticas_uso.json"
MIN_VISTAS = 5


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    export = cargar_json(Path(sys.argv[1]), {}) or {}
    indice = indice_por_id()

    reportes = [r for r in export.get("reportes", []) if r.get("id") in indice]
    if reportes:
        hechos, errores = aplicar([{"id": r["id"], "estado": "revisar",
                                    "motivo": f"Reporte desde la app: {r.get('motivo', 'sin motivo')}"} for r in reportes])
        print(f"Reportes: {len(hechos)} preguntas pasan a 'revisar'" + (f" ({len(errores)} errores)" if errores else ""))

    uso = cargar_json(USO, {}) or {}
    for e in export.get("estadisticas", []):
        acc = uso.setdefault(e["id"], {"vistas": 0, "aciertos": 0, "fallos": 0, "blancos": 0, "respuestas": {}})
        for k in ("vistas", "aciertos", "fallos", "blancos"):
            acc[k] += int(e.get(k, 0))
        for letra, n in (e.get("respuestas") or {}).items():
            acc["respuestas"][letra] = acc["respuestas"].get(letra, 0) + int(n)
    guardar_json(USO, uso)

    anomalias = []
    for pid, acc in uso.items():
        if pid not in indice or acc["vistas"] < MIN_VISTAS:
            continue
        ruta, pos = indice[pid]
        p = cargar_json(ruta)[pos]
        contestadas = acc["aciertos"] + acc["fallos"]
        tasa = acc["aciertos"] / contestadas if contestadas else 0
        resp = acc["respuestas"]
        top = max(resp, key=resp.get) if resp else None
        if contestadas and tasa < 0.15:
            anomalias.append((pid, f"solo {tasa:.0%} de aciertos en {contestadas} intentos"))
        elif top and top != p.get("correcta") and resp[top] > resp.get(p.get("correcta"), 0):
            anomalias.append((pid, f"la opción {top} se elige más que la correcta ({p.get('correcta')})"))
    INFORMES.mkdir(exist_ok=True)
    l = [f"# Anomalías de uso ({hoy()})", "",
         "Preguntas a revisar a mano: pueden ser difíciles de verdad o estar mal planteadas.", ""]
    l += [f"- {pid}: {m}" for pid, m in anomalias] or ["Ninguna."]
    (INFORMES / "anomalias_uso.md").write_text("\n".join(l) + "\n", encoding="utf-8")
    print(f"Estadísticas acumuladas de {len(uso)} preguntas · {len(anomalias)} anomalías → informes/anomalias_uso.md")


if __name__ == "__main__":
    main()
