"""Fuentes locales, vigilancia de webs, costes, novedades normativas, análisis de progreso y tipos de ejercicio."""
import datetime as dt
import json

import pytest

from conftest import pregunta

REGLAMENTO = """REGLAMENTO ORGÁNICO MUNICIPAL
Índice
Artículo 1. Objeto.
Artículo 2. Órganos.
TÍTULO I
Artículo 1. Objeto.
El presente reglamento regula la organización municipal.
Artículo 2. Órganos.
Son órganos necesarios el Alcalde, los Tenientes de Alcalde y el Pleno.
Artículo 3. Sesiones.
El Pleno celebra sesión ordinaria como mínimo cada mes.
Disposición adicional primera. Igualdad.
Se usará lenguaje inclusivo.
"""

AYUDA = """<html><body><nav>menú</nav><h1>Métodos abreviados de Word</h1><p>Intro.</p>
<h2>Guardar un documento</h2><p>Presione Ctrl+G para guardar.</p>
<h2>Deshacer</h2><p>Presione Ctrl+Z para deshacer la última acción.</p></body></html>"""


def test_fuente_local_por_articulos_y_cambios(proy, tmp_path):
    fl = proy.mod("fuente_local")
    bloques = {b["id"]: b for b in fl.trocear(REGLAMENTO)}
    assert {"a1", "a2", "a3", "daprimer"} <= set(bloques)
    assert "Pleno" in bloques["a2"]["texto"]                    # se queda con el texto, no con la línea del índice
    origen = tmp_path / "rom.txt"
    origen.write_text(REGLAMENTO, encoding="utf-8")
    cfg = proy.raiz / "config" / "leyes.yaml"
    cfg.write_text(cfg.read_text(encoding="utf-8") + "\n  - clave: rom-chiclana\n    tipo: local\n    nombre: ROM\n    boe_id: null\n", encoding="utf-8")
    fl.importar("rom-chiclana", origen, None, "20260101")
    proy.escribir_preguntas("g.json", [pregunta(referencias=[{"norma": "rom-chiclana", "articulo": "3"}])])
    proy.mod("marcar").aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "ok"}}])
    origen.write_text(REGLAMENTO.replace("cada mes", "cada dos meses"), encoding="utf-8")
    proy.mod("comun").indice_norma.cache_clear()
    r = fl.importar("rom-chiclana", origen, None, "20260601")
    assert [c["id"] for c in r["cambiados"]] == ["a3"] and r["marcadas"] == ["GEN-T-E03-001"]


def test_fuente_local_por_apartados_desde_html(proy):
    bloques = proy.mod("fuente_local").trocear(proy.mod("fuente_local").a_texto(AYUDA.encode(), ".html"))
    titulos = [b["titulo"] for b in bloques]
    assert any("Guardar" in t for t in titulos) and all("menú" not in b["texto"] for b in bloques)
    assert next(b for b in bloques if "Deshacer" in b["titulo"])["texto"].startswith("Presione Ctrl+Z")


def test_vigilar_paginas_solo_avisa_de_lo_nuevo(proy, tmp_path, monkeypatch, capsys):
    web = tmp_path / "procesos.html"
    web.write_text('<a href="bases.pdf">Bases Auxiliar Administrativo</a><a href="x.pdf">Arquitecto</a>', encoding="utf-8")
    cfg = proy.raiz / "config" / "vigilancia.yaml"
    # Solo la página de prueba: sin red en los tests, aunque el archivo real tenga URL oficiales
    original = cfg.read_text(encoding="utf-8")
    cabeza = original.split("\npaginas:", 1)[0]
    cfg.write_text(cabeza + f"""
paginas:
  - nombre: Diputación de Cádiz · procesos selectivos en trámite
    url: {web.as_uri()}
    tipo: enlaces
    prioridad: alta
    filtro: ["auxiliar", "administrativ"]
""", encoding="utf-8")
    vp = proy.mod("vigilar_paginas")
    monkeypatch.setattr("sys.argv", ["vigilar_paginas.py"])
    with pytest.raises(SystemExit) as e:
        vp.main()
    assert e.value.code == 0                                       # primera vez: solo memoriza
    web.write_text(web.read_text(encoding="utf-8") + '<a href="examen-aux.pdf">Examen y plantilla Auxiliar Administrativo</a>', encoding="utf-8")
    with pytest.raises(SystemExit) as e:
        vp.main()
    assert e.value.code == 3
    informe = (proy.raiz / "informes/vigilancia/paginas.md").read_text(encoding="utf-8")
    assert "examen-aux.pdf" in informe and "examenes_urls.yaml" in informe and "Arquitecto" not in informe


def test_costes_y_presupuesto(proy):
    c = proy.mod("costes")
    c.registrar("/generar-tema dipucadiz_aux_44 E04 20", 3.0, 15)
    c.registrar("/verificar", 1.0, 5)
    assert c.coste_por_verificada() == pytest.approx(0.2)
    c.registrar("/actualizar-fuentes", 100.0, 0)
    assert c.estado_presupuesto()[2] == "superado"
    assert "Proyección" in c.informe()


def test_novedades_normativas(proy):
    hoy = dt.date.today().strftime("%Y%m%d")
    proy.instalar_ley()
    idx_ruta = proy.raiz / "fuentes/leyes/ley39-2015/_indice.json"
    idx = json.loads(idx_ruta.read_text(encoding="utf-8"))
    idx["bloques"][1]["fecha_version"] = hoy                    # a30 modificado hoy
    idx["bloques"][3]["version_futura"] = "20990101"            # a47 con reforma pendiente
    idx_ruta.write_text(json.dumps(idx), encoding="utf-8")
    n = {x["bloque"]: x for x in proy.mod("cambios_leyes").novedades(30)}
    assert set(n) == {"a30", "a47"} and n["a47"]["entra_en_vigor"] == "20990101"


def test_analizar_progreso():
    import sys
    from pathlib import Path
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
    from analizar_progreso import analizar
    ahora = int(dt.datetime(2026, 12, 10, 12).timestamp() * 1000)
    dia = 86_400_000
    intentos = [{"id": f"P{i % 5}", "t": ahora - (i % 3) * dia, "ok": i % 4 != 0, "ms": 90_000 if i % 2 else 40_000,
                 "temas": ["E03"], "dudo": i % 7 == 0} for i in range(40)]
    conv = {"ejercicios": [{"tipo": "test", "preguntas": 50, "minutos": 60}]}
    r = analizar({"estado": {"intentos": intentos, "simulacros": []}}, conv, ahora)
    assert r["ritmo_examen_s"] == 72.0 and r["constancia"]["racha"] == 3
    assert r["temas"]["E03"]["acierto"] == 0.75 and r["temas"]["E03"]["lento"] is False
    assert r["falladas_repetidas"] and not r["fiable"]


def test_tipos_de_ejercicio(proy):
    ruta = proy.raiz / "config/convocatorias/chiclana_aux.yaml"
    ruta.write_text(ruta.read_text(encoding="utf-8").replace("    tipo: test", "    tipo: psicotecnico", 1), encoding="utf-8")
    err, avi = proy.mod("validar_config").validar()
    assert not err and any("psicotecnico" in a for a in avi)
    ruta.write_text(ruta.read_text(encoding="utf-8").replace("tipo: psicotecnico", "tipo: rarisimo", 1), encoding="utf-8")
    err, _ = proy.mod("validar_config").validar()
    assert any("rarisimo" in e for e in err)


def test_vigilancia_descomprime_gzip(proy):
    import gzip
    vp = proy.mod("vigilar_paginas")
    html = "<a href='/x.pdf'>Auxiliar Administrativo</a>".encode()
    assert vp.descomprimir(gzip.compress(html), "gzip") == html
    assert vp.descomprimir(gzip.compress(html), None) == html  # gzip sin cabecera
    assert vp.descomprimir(html, None) == html


def test_fuente_local_titulo_y_texto_en_la_misma_linea(proy):
    fl = proy.mod("fuente_local")
    texto = ("Artículo 1. Regulación. Los bienes se rigen por esta ley y por las demás normas aplicables.\n"
             "Artículo 2. Clasificación de los bienes. Los bienes se clasifican en dominio público y patrimoniales.\n"
             "Artículo 3. El Diputado perderá su condición por las siguientes\n"
             "causas: renuncia y fallecimiento.\n")
    b = {x["id"]: x for x in fl.trocear(texto)}
    assert b["a2"]["titulo"] == "Artículo 2. Clasificación de los bienes."
    assert "dominio público y patrimoniales" in b["a2"]["texto"]
    assert b["a3"]["texto"].startswith("El Diputado perderá") and "renuncia" in b["a3"]["texto"]


def test_fuente_local_art_sin_espacio(proy):
    fl = proy.mod("fuente_local")
    texto = "Art. 1. Objeto del reglamento.\nTexto uno.\nArt.120.\n1. El Pleno debatirá la moción.\nArt.121.\n1. El Presidente podrá plantear la cuestión.\n"
    ids = [b["id"] for b in fl.trocear(texto)]
    assert "a120" in ids and "a121" in ids


def test_esqueletos_epigrafes_y_herencia(proy):
    ge = proy.mod("generar_esqueletos")
    assert ge.epigrafes("El acto administrativo: concepto. Clases. Elementos. La Ley 39/2015, de 1 de octubre.") == [
        "El acto administrativo: concepto", "Clases", "Elementos", "La Ley 39/2015, de 1 de octubre"]
    assert ge.etiqueta_articulo("Artículo 21. Obligación de resolver.") == "art. 21"
    assert ge.etiqueta_articulo("Art 52") == "art. 52"
    comun = proy.mod("comun")
    item = {"temas": {"madre": ["E04"]}}
    comun.heredar_temas(item, {"hija": "madre"})
    assert item["temas"]["hija"] == ["E04"]
    item = {"temas": {"madre": ["E04"], "hija": ["E05"]}}
    comun.heredar_temas(item, {"hija": "madre"})
    assert item["temas"]["hija"] == ["E05"]       # no pisa lo propio
