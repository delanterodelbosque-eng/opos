import json

from conftest import pregunta

META = ('<response><data><metadatos><titulo>Ley 39/2015, de 1 de octubre, del Procedimiento Administrativo Común de las '
        'Administraciones Públicas.</titulo><fecha_actualizacion>{F}</fecha_actualizacion></metadatos></data></response>')
IDX = ('<response><data>'
       '<bloque><id>a29</id><titulo>Artículo 29. Plazos.</titulo><fecha_actualizacion>20151002</fecha_actualizacion></bloque>'
       '<bloque><id>a30</id><titulo>Artículo 30. Cómputo de plazos.</titulo><fecha_actualizacion>{A}</fecha_actualizacion></bloque>'
       '</data></response>')


def _bloque(bid, texto, futura=False):
    extra = ('<version id_norma="BOE-A-2099-1" fecha_publicacion="20990101" fecha_vigencia="20990101"><p>Futuro</p></version>'
             if futura else "")
    return (f'<response><data><bloque id="{bid}" tipo="precepto" titulo="t"><version id_norma="BOE-A-2015-10565" '
            f'fecha_publicacion="20151002" fecha_vigencia="20161002"><p class="parrafo">{texto}</p>'
            f'<blockquote><p>Nota</p></blockquote></version>{extra}</bloque></data></response>').encode()


def test_boe_descarga_y_cambios(proy):
    b = proy.mod("boe_leyes")
    estado = {"F": "20200101T000000Z", "A": "20151002", "T": "2. Plazos hábiles, excluidos sábados."}

    def falso(url, intentos=4):
        if url.endswith("/metadatos"):
            return META.replace("{F}", estado["F"]).encode()
        if url.endswith("/texto/indice"):
            return IDX.replace("{A}", estado["A"]).encode()
        bid = url.rsplit("/", 1)[1]
        return _bloque(bid, estado["T"] if bid == "a30" else "Texto a29", futura=(bid == "a29"))

    b.pedir = falso
    ley = {"clave": "ley39-2015", "boe_id": "BOE-A-2015-10565", "titulo_contiene": "Procedimiento Administrativo Común"}
    b.descargar_ley(ley)
    a30 = (proy.raiz / "fuentes/leyes/ley39-2015/a30.md").read_text(encoding="utf-8")
    assert "fecha_version: 20151002" in a30 and "[Nota BOE]" in a30
    assert "version_futura_vigencia" in (proy.raiz / "fuentes/leyes/ley39-2015/a29.md").read_text(encoding="utf-8")

    # pregunta verificada que cita el art. 30
    m = proy.mod("marcar")
    ruta = proy.escribir_preguntas("t.json", [pregunta()])
    m.aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "ok"}}])

    estado.update(F="20260101T000000Z", A="20260101", T="2. Plazos hábiles, excluidos sábados, domingos y festivos.")
    cambios = b.descargar_ley(ley, solo_cambiados=True)
    assert [x["id"] for x in cambios["cambiados"]] == ["a30"]
    assert b.marcar_revisar("ley39-2015", cambios["cambiados"]) == ["GEN-T-E03-001"]
    assert proy.leer(ruta)[0]["estado"] == "revisar"
    assert b.descargar_ley({**ley, "titulo_contiene": "Contratos"}) == {"error": "titulo"}


def test_parser_examen(proy, tmp_path):
    texto = """EDICTO RELATIVO A LA PUBLICACIÓN DEL EXAMEN Y PLANTILLA PROVISIONAL
EXAMEN.
1.- La soberanía nacional reside:
a) En la nación
b) En el pueblo espa-
ñol, del que emanan los poderes
c) En las Cortes Generales
d) En el Rey
Código Seguro De Verificación XX
2.- Cuando los plazos se señalen por días:
a) Son naturales.
b) Son hábiles.
c) Reserva de ley.
d) Ninguna es correcta.
PREGUNTAS DE RESERVA
1.- Pregunta de reserva:
a) uno
b) dos
c) tres
d) cuatro
PLANTILLA PROVISIONAL DE RESPUESTAS CORRECTAS
1 B 2 ANULADA
RESERVA
1 C
"""
    origen = tmp_path / "examen.txt"
    origen.write_text(texto, encoding="utf-8")
    import subprocess, sys, os
    r = subprocess.run([sys.executable, str(proy.raiz / "scripts/parsear_examen.py"), str(origen), "--prefijo", "OF-T"],
                       capture_output=True, text=True, env={**os.environ, "OPOS_RAIZ": str(proy.raiz)})
    assert r.returncode == 0, r.stderr
    d = json.loads((proy.raiz / "datos/borradores/examen.json").read_text(encoding="utf-8"))
    assert [q["id"] for q in d] == ["OF-T-001", "OF-T-002", "OF-T-R001"]
    assert d[0]["opciones"]["b"] == "En el pueblo español, del que emanan los poderes" and d[0]["correcta"] == "b"
    assert d[1]["estado"] == "anulada"
    assert d[2]["fuente"]["reserva"] and d[2]["correcta"] == "c" and d[2]["opciones"]["d"] == "cuatro"


def test_vigilar_items(proy):
    v = proy.mod("vigilar_boe")
    xml = ('<response><data><sumario><diario numero="1"><seccion codigo="2B" nombre="II. B. Oposiciones y concursos">'
           '<departamento codigo="1" nombre="ADMINISTRACIÓN LOCAL">'
           '<item><identificador>BOE-A-2026-1</identificador><titulo>Resolución del Ayuntamiento de Chiclana de la Frontera '
           '(Cádiz), referente a la convocatoria para proveer varias plazas.</titulo><url_html>h</url_html><url_xml>x</url_xml></item>'
           '<item><identificador>BOE-A-2026-2</identificador><titulo>Resolución del Ayuntamiento de Lugo.</titulo></item>'
           '</departamento></seccion></diario></sumario></data></response>').encode()
    cfg = proy.mod("comun").cargar_yaml(proy.raiz / "config/vigilancia.yaml")
    items = v.items_relevantes(xml, cfg)
    assert [i["id"] for i in items] == ["BOE-A-2026-1"] and items[0]["nivel"] == "prioridad_alta"


def test_boe_texto_completo_una_peticion(proy):
    b = proy.mod("boe_leyes")
    ids = [f"a{i}" for i in range(1, 31)]
    idx = "<response><data>" + "".join(
        f"<bloque><id>{i}</id><titulo>Artículo {i[1:]}. T.</titulo><fecha_actualizacion>20151002</fecha_actualizacion></bloque>"
        for i in ids) + "</data></response>"
    texto = "<response><data><texto>" + "".join(
        f'<bloque id="{i}" tipo="precepto" titulo="t"><version id_norma="X" fecha_publicacion="20151002">'
        f"<p>Texto {i}</p></version></bloque>" for i in ids) + "</texto></data></response>"
    llamadas = []

    def falso(url, intentos=4):
        llamadas.append(url)
        if url.endswith("/metadatos"):
            return META.replace("{F}", "20200101T000000Z").encode()
        if url.endswith("/texto/indice"):
            return idx.encode()
        if url.endswith("/texto"):
            return texto.encode()
        raise AssertionError(f"no debería pedir bloque a bloque: {url}")

    b.pedir = falso
    b.descargar_ley({"clave": "ley39-2015", "boe_id": "BOE-A-2015-10565", "titulo_contiene": "Procedimiento"})
    assert len(llamadas) == 3
    assert "Texto a17" in (proy.raiz / "fuentes/leyes/ley39-2015/a17.md").read_text(encoding="utf-8")


def test_descargar_examenes_descomprime_gzip(proy):
    import gzip
    d = proy.mod("descargar_examenes")
    pdf = b"%PDF-1.7 contenido"
    assert d.descomprimir(gzip.compress(pdf)) == pdf      # dipucadiz.es lo manda comprimido
    assert d.descomprimir(pdf) == pdf                     # lo normal: sin tocar
    assert d.descomprimir(b"<html>error</html>").startswith(b"<html>")  # una página de error sigue sin ser PDF
