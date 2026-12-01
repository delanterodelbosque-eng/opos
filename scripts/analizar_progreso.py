"""Números del progreso exportado de la app para el entrenador (sin modelos): constancia, acierto y RITMO por tema,
errores repetidos, blancos y dudas, y evolución de los simulacros.

Uso:  python3 scripts/analizar_progreso.py fuentes/progreso/progreso-AAAA-MM-DD.json [--convocatoria dipucadiz_aux_44]
Salida: informes/progreso_<fecha>.md y .json
Ritmo: segundos por pregunta frente a los que da el examen (minutos × 60 / preguntas del ejercicio 1).
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import statistics
from collections import Counter, defaultdict
from pathlib import Path

from comun import INFORMES, cargar_json, convocatorias, guardar_json

DIA = 86_400_000


def analizar(export: dict, conv: dict | None, ahora_ms: int | None = None) -> dict:
    estado = export.get("estado") or {}
    intentos = [i for i in estado.get("intentos", []) if not i.get("tarjeta")]
    ahora_ms = ahora_ms or int(dt.datetime.now().timestamp() * 1000)
    ej = next((e for e in (conv or {}).get("ejercicios", []) if e.get("tipo") == "test" and e.get("preguntas")), None)
    ritmo = (ej["minutos"] * 60 / ej["preguntas"]) if ej and ej.get("minutos") else None
    dias = {dt.date.fromtimestamp(i["t"] / 1000) for i in intentos}
    hoy = dt.date.fromtimestamp(ahora_ms / 1000)
    racha, d = 0, hoy
    while d in dias:
        racha, d = racha + 1, d - dt.timedelta(days=1)
    por_tema = defaultdict(list)
    for i in intentos:
        for t in i.get("temas") or ["(sin tema)"]:
            por_tema[t].append(i)
    temas = {}
    for t, lista in sorted(por_tema.items()):
        resp = [i for i in lista if i.get("ok") is not None]
        recientes = [i for i in resp if ahora_ms - i["t"] < 30 * DIA]
        tiempos = [i["ms"] / 1000 for i in lista if i.get("ms") and 1000 < i["ms"] < 600_000]
        temas[t] = {
            "intentos": len(lista),
            "acierto": round(sum(i["ok"] for i in resp) / len(resp), 3) if resp else None,
            "acierto_30d": round(sum(i["ok"] for i in recientes) / len(recientes), 3) if recientes else None,
            "blancos": round(sum(i.get("ok") is None for i in lista) / len(lista), 3),
            "segundos_mediana": round(statistics.median(tiempos), 1) if tiempos else None,
            "lento": bool(ritmo and tiempos and statistics.median(tiempos) > ritmo),
            "dudas_acertadas": sum(1 for i in resp if i.get("dudo") and i["ok"]),
            "dudas_falladas": sum(1 for i in resp if i.get("dudo") and not i["ok"]),
        }
    fallos = Counter(i["id"] for i in intentos if i.get("ok") is False)
    sims = sorted(estado.get("simulacros", []), key=lambda s: s["t"])
    return {
        "fecha": hoy.isoformat(), "respuestas": len(intentos), "fiable": len(intentos) >= 200,
        "constancia": {"dias_activos_14": sum(1 for x in dias if (hoy - x).days < 14),
                       "dias_activos_28": sum(1 for x in dias if (hoy - x).days < 28), "racha": racha},
        "ritmo_examen_s": round(ritmo, 1) if ritmo else None,
        "temas": temas,
        "falladas_repetidas": [{"id": k, "fallos": v} for k, v in fallos.most_common(25) if v >= 2],
        "simulacros": [{"fecha": dt.date.fromtimestamp(s["t"] / 1000).isoformat(), "nota": s.get("nota"),
                        "aprobado": s.get("aprobado"), "gano_arriesgando": s.get("ganoArriesgando")} for s in sims[-10:]],
    }


def a_markdown(r: dict) -> str:
    pct = lambda x: "—" if x is None else f"{x * 100:.0f} %"  # noqa: E731
    c = r["constancia"]
    l = [f"# Progreso ({r['fecha']})", "",
         f"{r['respuestas']} respuestas{'' if r['fiable'] else ' · **pocos datos: conclusiones provisionales**'} · "
         f"días activos 14/28: {c['dias_activos_14']}/{c['dias_activos_28']} · racha {c['racha']}",
         f"Ritmo del examen: {r['ritmo_examen_s'] or '?'} s por pregunta", "",
         "| Tema | Intentos | Acierto | 30 días | Blancos | s/preg. | Dudas ✓/✗ |", "|---|---|---|---|---|---|---|"]
    for t, d in r["temas"].items():
        lento = " 🐢" if d["lento"] else ""
        l.append(f"| {t} | {d['intentos']} | {pct(d['acierto'])} | {pct(d['acierto_30d'])} | {pct(d['blancos'])} | "
                 f"{d['segundos_mediana'] or '—'}{lento} | {d['dudas_acertadas']}/{d['dudas_falladas']} |")
    if r["falladas_repetidas"]:
        l += ["", "Falladas 2+ veces: " + ", ".join(f"{x['id']} ({x['fallos']})" for x in r["falladas_repetidas"])]
    if r["simulacros"]:
        l += ["", "Simulacros: " + " · ".join(f"{s['fecha']} {s['nota']}" for s in r["simulacros"])]
    return "\n".join(l) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("export")
    ap.add_argument("--convocatoria")
    a = ap.parse_args()
    export = cargar_json(Path(a.export), {}) or {}
    conv_id = a.convocatoria or ((export.get("estado") or {}).get("perfil") or {}).get("convocatoria")
    r = analizar(export, convocatorias().get(conv_id))
    INFORMES.mkdir(exist_ok=True)
    guardar_json(INFORMES / f"progreso_{r['fecha']}.json", r)
    md = a_markdown(r)
    (INFORMES / f"progreso_{r['fecha']}.md").write_text(md, encoding="utf-8")
    print(md)


if __name__ == "__main__":
    main()
