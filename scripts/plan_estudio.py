"""Plan de estudio semanal hasta la fecha del examen, repartiendo las horas por peso del tema
(entra en 1 o 2 ejercicios), lo que cae en exámenes y, si lo das, tu progreso en la app.

Uso:
  python3 scripts/plan_estudio.py <convocatoria> --examen 2027-05-15 [--horas-dia 4] [--dias-semana 5]
                                  [--progreso export_app.json]
Salida: informes/plan_estudio_<convocatoria>.md
"""
from __future__ import annotations

import argparse
import datetime as dt
import math
from collections import defaultdict
from pathlib import Path

from comun import INFORMES, cargar_json, cargar_preguntas, codigos_tema, convocatorias, peso_tema
from cobertura import frecuencias

SEMANAS_REPASO = 6  # últimas semanas: repaso general y simulacros


def debilidad_por_tema(export: dict, conv_id: str) -> dict[str, float]:
    """1.0 = sin datos; >1 si fallas más de lo normal."""
    temas_de = {p["id"]: (p.get("temas") or {}).get(conv_id, []) for _, p in cargar_preguntas()}
    acc = defaultdict(lambda: [0, 0])
    for e in export.get("estadisticas", []):
        for t in temas_de.get(e["id"], []):
            acc[t][0] += int(e.get("aciertos", 0))
            acc[t][1] += int(e.get("aciertos", 0)) + int(e.get("fallos", 0))
    return {t: 1 + (1 - a / n) for t, (a, n) in acc.items() if n >= 10}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("convocatoria")
    ap.add_argument("--examen", required=True, help="AAAA-MM-DD")
    ap.add_argument("--horas-dia", type=float, default=4)
    ap.add_argument("--dias-semana", type=int, default=5)
    ap.add_argument("--progreso")
    a = ap.parse_args()

    conv = convocatorias()[a.convocatoria]
    temas = sorted(codigos_tema(conv) or [])
    if not temas:
        raise SystemExit("La convocatoria no tiene temario definido.")
    titulos = {k: v for g in (conv.get("temas") or {}).values() if isinstance(g, dict) for k, v in g.items()}
    hoy = dt.date.today()
    examen = dt.date.fromisoformat(a.examen)
    semanas = max(math.floor((examen - hoy).days / 7), 1)
    semanas_temario = max(semanas - SEMANAS_REPASO, max(1, semanas // 2))
    horas_semana = a.horas_dia * a.dias_semana

    frec = frecuencias(cargar_preguntas())
    frec_tema = defaultdict(int)
    from comun import articulos_de_tema  # import local para no cargar índices si no hace falta
    for t in temas:
        for nm, b in articulos_de_tema(a.convocatoria, t):
            frec_tema[t] += frec[(nm, b["id"])]
    debil = debilidad_por_tema(cargar_json(Path(a.progreso), {}) or {}, a.convocatoria) if a.progreso else {}
    pesos = {t: peso_tema(conv, t) * (1 + frec_tema[t] / 20) * debil.get(t, 1.0) for t in temas}
    total = sum(pesos.values())
    horas_tema = {t: round(pesos[t] / total * semanas_temario * horas_semana * 0.8, 1) for t in temas}

    # Orden: primero los de más peso (los específicos entran en dos ejercicios), alternando bloques
    orden = sorted(temas, key=lambda t: -pesos[t])
    plan, semana, restante = defaultdict(list), 1, horas_semana * 0.8
    for t in orden:
        h = horas_tema[t]
        while h > 0.05:
            uso = min(h, restante)
            plan[semana].append((t, round(uso, 1)))
            h -= uso
            restante -= uso
            if restante <= 0.05:
                semana, restante = semana + 1, horas_semana * 0.8

    l = [f"# Plan de estudio · {a.convocatoria}", "",
         f"Del {hoy} al examen ({examen}): {semanas} semanas · {horas_semana:g} h/semana. "
         f"80 % temario nuevo y 20 % repaso de falladas cada semana; últimas {min(SEMANAS_REPASO, semanas)} semanas: "
         "repaso general y 2 simulacros por semana.", "",
         "| Semana | Desde | Temas (horas) |", "|---|---|---|"]
    for s in sorted(plan):
        inicio = hoy + dt.timedelta(weeks=s - 1)
        l.append(f"| {s} | {inicio} | " + "; ".join(f"{t} ({h:g} h)" for t, h in plan[s]) + " + repaso |")
    ultima = max(plan) if plan else 0
    for s in range(ultima + 1, semanas + 1):
        l.append(f"| {s} | {hoy + dt.timedelta(weeks=s - 1)} | Repaso general + 2 simulacros completos |")
    if ultima > semanas:
        l += ["", f"⚠ El temario no cabe en el tiempo disponible ({ultima} semanas necesarias). Aumenta horas o prioriza."]
    l += ["", "## Horas por tema", "", "| Tema | Horas | Peso | Caídas en exámenes | Título |", "|---|---|---|---|---|"]
    l += [f"| {t} | {horas_tema[t]:g} | {peso_tema(conv, t)} | {frec_tema[t]} | {titulos.get(t, '')[:70]} |" for t in orden]
    if debil:
        l += ["", "Ajustado con tu progreso en la app (más horas donde más fallas)."]
    INFORMES.mkdir(exist_ok=True)
    ruta = INFORMES / f"plan_estudio_{a.convocatoria}.md"
    ruta.write_text("\n".join(l) + "\n", encoding="utf-8")
    print(f"Plan de {semanas} semanas → {ruta.relative_to(INFORMES.parent)}")


if __name__ == "__main__":
    main()
