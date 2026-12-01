"""Primera prueba con datos reales (con red): descarga UNA ley y UN examen y comprueba que todo se entiende
antes de lanzar nada en masa. Los programas se han probado con textos de ejemplo; esto valida el BOE y los PDF de verdad.

Uso:  python3 scripts/prueba_humo.py
Resultado: informes/prueba_humo.md con ✓/✗ por paso y lo que tienes que mirar tú a mano (5 minutos).
"""
from __future__ import annotations

import datetime as dt
import tempfile
import traceback
from pathlib import Path

from comun import FUENTES, INFORMES, cargar_yaml, expandir_articulos, leyes_config, rel

resultados: list[tuple[str, bool, str]] = []


def paso(nombre):
    def deco(f):
        def envoltorio(*a):
            try:
                detalle = f(*a) or ""
                resultados.append((nombre, True, detalle))
            except Exception as e:  # noqa: BLE001
                resultados.append((nombre, False, f"{e}\n{traceback.format_exc(limit=2)}"))
        return envoltorio
    return deco


@paso("API del BOE: metadatos de la Ley 39/2015")
def boe_metadatos():
    from boe_leyes import metadatos
    m = metadatos("BOE-A-2015-10565")
    assert "Procedimiento Administrativo Común" in m["titulo"], m["titulo"]
    return f"{m['titulo'][:80]} · actualizada {m['fecha_actualizacion']}"


@paso("Descarga y troceo de la Ley 39/2015")
def boe_ley():
    import boe_leyes
    from comun import indice_norma
    ley = next(l for l in leyes_config() if l["clave"] == "ley39-2015")
    boe_leyes.descargar_ley(ley)
    indice_norma.cache_clear()
    bloques = indice_norma("ley39-2015")["bloques"]
    assert len(bloques) > 120, f"solo {len(bloques)} bloques"
    a21 = expandir_articulos(["21"], bloques)
    assert a21, "no encuentro el artículo 21 por su título"
    texto = (FUENTES / "leyes" / "ley39-2015" / a21[0]["archivo"]).read_text(encoding="utf-8")
    assert "resolver" in texto.lower(), "el art. 21 no habla de la obligación de resolver"
    from comun import clave_articulo_desde_titulo
    con_numero = sum(1 for b in bloques if clave_articulo_desde_titulo(b.get("titulo", "")))
    rangos = expandir_articulos(["29-33"], bloques)
    assert len(rangos) == 5, f"el rango 29-33 da {len(rangos)} bloques"
    return f"{len(bloques)} bloques · art. 21 y rango 29-33 correctos · {con_numero} títulos reconocidos"


@paso("Sumario del BOE (vigilancia)")
def boe_sumario():
    from vigilar_boe import URL, items_relevantes, pedir
    cfg = cargar_yaml(Path(__file__).resolve().parent.parent / "config" / "vigilancia.yaml") or {}
    dia = dt.date.today()
    for _ in range(7):
        xml = pedir(URL.format(dia.strftime("%Y%m%d")))
        if xml:
            return f"{dia}: {len(items_relevantes(xml, cfg))} anuncios de Cádiz/Andalucía"
        dia -= dt.timedelta(days=1)
    raise RuntimeError("ningún sumario en los últimos 7 días")


@paso("Examen oficial: descarga, texto y parser")
def examen():
    from parsear_examen import RE_PLANTILLA, limpiar, parsear_plantilla, parsear_preguntas, texto_pdf
    from descargar_examenes import bajar
    lista = (cargar_yaml(FUENTES / "examenes_urls.yaml") or {}).get("examenes", [])
    ex = next(e for e in lista if "examen" in e.get("tipo", ""))
    with tempfile.TemporaryDirectory() as tmp:
        ruta = Path(tmp) / ex["archivo"]
        ruta.write_bytes(bajar(ex["url"]))
        texto = texto_pdf(ruta)
    assert len(texto) > 2000, "PDF sin texto (¿escaneado?)"
    ms = list(RE_PLANTILLA.finditer(texto))
    corte = texto.rfind("\n", 0, ms[-1].start()) + 1 if ms and ms[-1].start() > len(texto) * 0.5 else None
    preg, incid = parsear_preguntas(limpiar((texto[:corte] if corte else texto).splitlines()))
    plantilla = parsear_plantilla(texto[corte:]) if corte else {}
    ordinarias = sum(not p["reserva"] for p in preg)
    assert ordinarias >= 40, f"solo {ordinarias} preguntas ordinarias detectadas"
    muestra = "\n".join(f"   {p['numero']}. {p['enunciado'][:70]}… → {sorted(p['opciones'])}" for p in preg[:: max(1, len(preg) // 4)][:4])
    return (f"{ex['archivo']}: {ordinarias} ordinarias + {len(preg) - ordinarias} reserva · plantilla {len(plantilla)} · "
            f"{len(incid)} incidencias\n{muestra}")


@paso("Fuente local: RGPD desde EUR-Lex")
def rgpd():
    from fuente_local import importar
    r = importar("rgpd", None, None, None)
    assert r["bloques"] >= 99, f"solo {r['bloques']} artículos"
    return f"{r['bloques']} bloques"


def main():
    boe_metadatos(); boe_ley(); boe_sumario(); examen(); rgpd()  # noqa: E702
    ok = sum(1 for _, b, _ in resultados if b)
    lineas = [f"# Prueba de humo ({dt.date.today()})", "", f"**{ok}/{len(resultados)} pasos correctos**", ""]
    for nombre, bien, detalle in resultados:
        lineas += [f"## {'✓' if bien else '✗'} {nombre}", "```", detalle.strip(), "```", ""]
    lineas += ["## Revisa tú (5 minutos)",
               "1. Abre `fuentes/leyes/ley39-2015/a21.md` y compáralo con el art. 21 en boe.es: mismo texto, sin cortes ni notas mezcladas.",
               "2. Mira 3 preguntas de la muestra del examen contra el PDF: enunciado y opciones completos.",
               "3. Si algo falla, pide a Claude Code: «arregla el parser con este caso» pegando el fragmento (añadirá un test)."]
    INFORMES.mkdir(exist_ok=True)
    (INFORMES / "prueba_humo.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")
    for nombre, bien, detalle in resultados:
        print(f"{'✓' if bien else '✗'} {nombre}: {detalle.splitlines()[0] if detalle else ''}")
    print(f"\nInforme: {rel(INFORMES / 'prueba_humo.md')}")
    raise SystemExit(0 if ok == len(resultados) else 1)


if __name__ == "__main__":
    main()
