"""Normativa por fecha de corte: versión vigente en la fecha que fijan las bases y preguntas afectadas."""
import json
import xml.etree.ElementTree as ET

from conftest import pregunta

BLOQUE = """<bloque id="a30" titulo="Artículo 30">
  <version id_norma="BOE-A-2015-10565" fecha_publicacion="20151002" fecha_vigencia="20161002"><p>Plazo de diez días.</p></version>
  <version id_norma="BOE-A-2026-99999" fecha_publicacion="20261115" fecha_vigencia="20270301"><p>Plazo de quince días.</p></version>
</bloque>"""


def _fijar_corte(proy, conv="dipucadiz_aux_44", fecha="2027-06-01"):
    ruta = proy.raiz / "config" / "convocatorias" / f"{conv}.yaml"
    texto = ruta.read_text(encoding="utf-8")
    texto = texto.replace("criterio: vigente_examen", "criterio: fecha\n  fecha: " + fecha, 1)
    ruta.write_text(texto, encoding="utf-8")


def test_version_en_fecha_futura_y_anterior(proy):
    _fijar_corte(proy)
    bl = proy.mod("boe_leyes")
    assert proy.mod("comun").cortes_normativos() == {"dipucadiz_aux_44": "20270601"}
    nodo = ET.fromstring(BLOQUE)
    ley = {"clave": "ley39-2015", "boe_id": "BOE-A-2015-10565"}
    r = bl.descargar_bloque(ley, {"id": "a30", "titulo": "Artículo 30"}, nodo, {"20270601", "20100101"})
    actual = (proy.raiz / "fuentes/leyes/ley39-2015/a30.md").read_text(encoding="utf-8")
    assert "diez días" in actual and r["version_futura"] == "20270301"
    assert r["versiones"]["20100101"] == {"no_existia": True}
    futura = proy.raiz / "fuentes/leyes/ley39-2015" / r["versiones"]["20270601"]["archivo"]
    assert "quince días" in futura.read_text(encoding="utf-8")


def test_preguntas_afectadas_y_texto_por_convocatoria(proy):
    proy.instalar_ley()
    _fijar_corte(proy)
    idx_ruta = proy.raiz / "fuentes/leyes/ley39-2015/_indice.json"
    idx = json.loads(idx_ruta.read_text(encoding="utf-8"))
    (proy.raiz / "fuentes/leyes/ley39-2015/versiones").mkdir()
    (proy.raiz / "fuentes/leyes/ley39-2015/versiones/a30@20270601.md").write_text(
        "---\nnorma: ley39-2015\n---\nPlazo de quince días.\n", encoding="utf-8")
    for b in idx["bloques"]:
        if b["id"] == "a30":
            b["versiones"] = {"20270601": {"archivo": "versiones/a30@20270601.md", "hash": "x", "fecha_version": "20261115"}}
    idx_ruta.write_text(json.dumps(idx), encoding="utf-8")
    proy.escribir_preguntas("g.json", [pregunta()])
    m = proy.mod("marcar")
    m.aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "ok"}}])
    v = proy.mod("versiones")
    assert [x["bloques"] for x in v.afectadas()] == [["ley39-2015:a30"]]
    # el verificador la comprueba con esa redacción y deja constancia: deja de salir
    m.aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "igual en 2027",
                                                         "version_convocatoria": {"dipucadiz_aux_44": "20270601"}}}])
    assert v.afectadas() == []
    salida = proy.raiz / "app" / "datos"
    proy.mod("construir_banco").construir(salida)
    arts = json.loads((salida / "articulos.json").read_text(encoding="utf-8"))["articulos"]
    assert "quince" in arts["ley39-2015:a30"]["por_convocatoria"]["dipucadiz_aux_44"]["texto"]
    convs = json.loads((salida / "convocatorias.json").read_text(encoding="utf-8"))["convocatorias"]
    assert convs["dipucadiz_aux_44"]["fecha_corte"] == "20270601"


def test_articulos_particionados(proy):
    proy.instalar_ley()
    proy.escribir_preguntas("g.json", [pregunta()])
    proy.mod("marcar").aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "ok"}}])
    salida = proy.raiz / "app" / "datos"
    proy.mod("construir_banco").construir(salida, particionar=True)
    indice = json.loads((salida / "articulos.json").read_text(encoding="utf-8"))
    assert indice["particion"] and indice["normas"] == {"ley39-2015": 1}
    assert indice["nombres"]["ley39-2015"].startswith("Ley 39/2015")   # nombre de la norma sin cargar sus artículos
    parte = json.loads((salida / "articulos" / "ley39-2015.json").read_text(encoding="utf-8"))
    assert "ley39-2015:a30" in parte["articulos"]
