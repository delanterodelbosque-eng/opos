"""Cuánto cuesta el banco: gasto por mes y tarea, coste por pregunta verificada y proyección hasta completarlo.

Uso:
  python3 scripts/costes.py                                  # informe → informes/costes.md
  python3 scripts/costes.py registrar --tarea generar-tema --usd 2.40 [--verificadas 18]
        (para sesiones interactivas: el coste lo da /cost en Claude Code)
Las tareas lanzadas con scripts/lanzar.py se registran solas en informes/costes.jsonl.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
from collections import Counter, defaultdict

from comun import CONFIG, INFORMES, cargar_preguntas, cargar_yaml, convocatorias

REGISTRO = INFORMES / "costes.jsonl"
TAREAS_GENERACION = ("generar-tema", "generar-supuesto", "verificar", "importar")


def presupuesto() -> dict:
    return cargar_yaml(CONFIG / "presupuesto.yaml") or {}


def entradas() -> list[dict]:
    if not REGISTRO.exists():
        return []
    res = []
    for linea in REGISTRO.read_text(encoding="utf-8").splitlines():
        try:
            e = json.loads(linea)
        except json.JSONDecodeError:
            continue
        if isinstance(e, dict) and e.get("fecha"):
            res.append(e)
    return res


def registrar(tarea: str, usd: float | None, verificadas: int | None = None, **extra) -> dict:
    e = {"fecha": dt.date.today().isoformat(), "tarea": tarea, "coste_usd": usd, "verificadas_nuevas": verificadas, **extra}
    INFORMES.mkdir(exist_ok=True)
    with open(REGISTRO, "a", encoding="utf-8") as f:
        f.write(json.dumps(e, ensure_ascii=False) + "\n")
    return e


def gasto_mes(mes: str | None = None) -> float:
    mes = mes or dt.date.today().strftime("%Y-%m")
    return sum(e.get("coste_usd") or 0 for e in entradas() if e["fecha"].startswith(mes))


def estado_presupuesto() -> tuple[float, float, str]:
    """(gastado este mes, límite, 'ok' | 'aviso' | 'superado')."""
    p = presupuesto()
    limite = float(p.get("mensual_usd") or 0)
    gastado = gasto_mes()
    if not limite:
        return gastado, 0, "ok"
    if gastado >= limite:
        return gastado, limite, "superado"
    return gastado, limite, "aviso" if gastado >= limite * float(p.get("aviso", 0.8)) else "ok"


def coste_por_verificada() -> float | None:
    gen = [e for e in entradas() if str(e.get("tarea", "")).lstrip("/").split()[0] in TAREAS_GENERACION]
    usd = sum(e.get("coste_usd") or 0 for e in gen)
    ver = sum(e.get("verificadas_nuevas") or 0 for e in gen)
    return usd / ver if ver else None


def faltan_por_tema() -> dict[str, int]:
    p = presupuesto()
    conv_id = p.get("convocatoria_principal")
    conv = convocatorias().get(conv_id) or {}
    obj = p.get("objetivo_verificadas") or {}
    temas = conv.get("temas") or {}
    if not isinstance(temas, dict):
        return {}
    hechas = Counter(t for _, q in cargar_preguntas() if q.get("estado") == "verificada"
                     for t in (q.get("temas") or {}).get(conv_id, []))
    res = {}
    for grupo, codigos in temas.items():
        if not isinstance(codigos, dict):
            continue
        for cod in codigos:
            res[cod] = max(0, int(obj.get(grupo, 40)) - hechas[cod])
    return res


def informe() -> str:
    es = entradas()
    por_mes, por_tarea = defaultdict(float), defaultdict(float)
    for e in es:
        por_mes[e["fecha"][:7]] += e.get("coste_usd") or 0
        por_tarea[str(e.get("tarea", "?")).lstrip("/").split()[0]] += e.get("coste_usd") or 0
    gastado, limite, est = estado_presupuesto()
    cpv = coste_por_verificada()
    faltan = faltan_por_tema()
    total_faltan = sum(faltan.values())
    l = ["# Costes", "", f"Este mes: **{gastado:.2f} $**" + (f" de {limite:.0f} $ ({est})" if limite else ""), ""]
    l += ["## Por mes", *[f"- {m}: {v:.2f} $" for m, v in sorted(por_mes.items())], ""]
    l += ["## Por tarea", *[f"- {t}: {v:.2f} $" for t, v in sorted(por_tarea.items(), key=lambda x: -x[1])], ""]
    l += ["## Banco", f"- Coste por pregunta verificada: {f'{cpv:.3f} $' if cpv else 'sin datos (haz un piloto con lanzar.py)'}",
          f"- Preguntas que faltan para el objetivo: {total_faltan}"]
    if cpv and total_faltan:
        l.append(f"- **Proyección para completar el banco: {cpv * total_faltan:.0f} $** "
                 f"(≈ {cpv * total_faltan / limite:.1f} meses de presupuesto)" if limite else f"- Proyección: {cpv * total_faltan:.0f} $")
    l += ["", "Temas con más preguntas pendientes: " + ", ".join(f"{k} ({v})" for k, v in sorted(faltan.items(), key=lambda x: -x[1])[:8])]
    return "\n".join(l) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd")
    r = sub.add_parser("registrar")
    r.add_argument("--tarea", required=True)
    r.add_argument("--usd", type=float, required=True)
    r.add_argument("--verificadas", type=int)
    a = ap.parse_args()
    if a.cmd == "registrar":
        print(registrar(a.tarea, a.usd, a.verificadas))
        return
    texto = informe()
    INFORMES.mkdir(exist_ok=True)
    (INFORMES / "costes.md").write_text(texto, encoding="utf-8")
    print(texto)


if __name__ == "__main__":
    main()
