"""Importación de tests de terceros: lectura de formatos, duplicados, confirmación, corrección de claves y banco privado."""
import json

import pytest

from conftest import pregunta

TXT = """TEST TEMA 3 - PROCEDIMIENTO
1. Según la Ley 39/2015, los plazos señalados por días se entienden:
a) Naturales.
b) Hábiles. *
c) Hábiles salvo sábados.
d) Ninguna es correcta.
2. ¿Qué órgano aprueba el presupuesto municipal?
a) El Alcalde.
b) La Junta de Gobierno.
c) El Pleno.
d) El Interventor.
Respuesta: c
3. El plazo máximo para resolver si la norma no fija otro es de:
a) Un mes.
b) Tres meses.
c) Seis meses.
d) Diez días.
"""


def _escribir_entrada(proy, nombre, contenido):
    ruta = proy.raiz / "fuentes" / "entrada" / nombre
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(contenido, encoding="utf-8")
    return ruta


def test_texto_con_claves_en_linea_y_marcas(proy):
    ruta = _escribir_entrada(proy, "academia_t3.txt", TXT)
    imp = proy.mod("importar")
    imp.analizar([ruta], "Academia Prueba")
    borr = proy.leer(proy.raiz / "datos/borradores/importados/academia_t3.json")
    assert [p["correcta"] for p in borr] == ["b", "c", None]
    assert borr[0]["opciones"]["b"] == "Hábiles."          # la marca * no queda en el texto
    assert all(p["origen"] == "importada" and p["privada"] for p in borr)
    assert borr[0]["fuente"]["nombre"] == "Academia Prueba"
    assert borr[0]["id"].startswith("IMP-academia-prueba-")


def test_csv_con_cabeceras_libres(proy):
    csv = ("Pregunta;Opción A;Opción B;Opción C;Opción D;Solución;Tema\n"
           "¿Quién convoca el Pleno?;El Alcalde;El Secretario;La Junta;El Interventor;A;Tema 5\n"
           "Fila incompleta;solo una;;;;;\n")
    ruta = _escribir_entrada(proy, "hoja.csv", csv)
    imp = proy.mod("importar")
    imp.analizar([ruta], None)
    borr = proy.leer(proy.raiz / "datos/borradores/importados/hoja.json")
    assert len(borr) == 1 and borr[0]["correcta"] == "a" and borr[0]["fuente"]["tema_origen"] == "Tema 5"


def test_docx_negrita_es_la_correcta(proy):
    docx = pytest.importorskip("docx")
    d = docx.Document()
    d.add_paragraph("1. ¿Cuántos concejales tiene un municipio de 85.000 habitantes?")
    d.add_paragraph("a) 21")
    d.add_paragraph("b) 25")
    d.add_paragraph().add_run("c) 27").bold = True
    d.add_paragraph("d) 31")
    ruta = proy.raiz / "fuentes" / "entrada" / "word.docx"
    ruta.parent.mkdir(parents=True, exist_ok=True)
    d.save(str(ruta))
    proy.mod("importar").analizar([ruta], "Compañero")
    borr = proy.leer(proy.raiz / "datos/borradores/importados/word.json")
    assert borr[0]["correcta"] == "c" and borr[0]["opciones"]["c"] == "27"


def test_duplicado_contra_banco_y_confirmar(proy):
    proy.instalar_ley()
    proy.escribir_preguntas("g.json", [pregunta()])
    existente = pregunta()
    txt = (f"1. {existente['enunciado']}\n" + "".join(f"{l}) {t}\n" for l, t in existente["opciones"].items())
           + "Respuesta: b\n" + TXT.split("\n", 1)[1].replace("1. Según", "2. Según", 1)
           .replace("2. ¿Qué", "3. ¿Qué").replace("3. El plazo", "4. El plazo"))
    ruta = _escribir_entrada(proy, "mezcla.txt", txt)
    imp = proy.mod("importar")
    imp.analizar([ruta], "Academia")
    borr_ruta = proy.raiz / "datos/borradores/importados/mezcla.json"
    borr = proy.leer(borr_ruta)
    assert borr[0]["duplicada_de"] == "GEN-T-E03-001"
    imp.confirmar(borr_ruta)
    banco = proy.leer(proy.raiz / "datos/preguntas/importadas/mezcla.json")
    assert len(banco) == 2 and all(p["correcta"] for p in banco)          # sin duplicada ni sin clave
    assert (proy.raiz / "datos/borradores/importados/mezcla_sin_clave.json").exists()
    assert (proy.raiz / "fuentes/entrada/procesados/mezcla.txt").exists()
    v = proy.mod("validar_preguntas")
    errores = [e for p in banco for e in v.validar_pregunta(p, set(), {})[0]]
    assert not [e for e in errores if "fuente" in e]
    sin_nombre = dict(banco[0], fuente={"tipo": "importada"})
    assert any("fuente.nombre" in e for e in v.validar_pregunta(sin_nombre, set(), {})[0])


def test_corregir_clave_solo_importadas_y_banco_privado(proy):
    proy.instalar_ley()
    imp = pregunta(id="IMP-x-001", origen="importada", privada=True, correcta="a",
                   fuente={"tipo": "importada", "nombre": "Academia"})
    imp.pop("generacion")
    proy.escribir_preguntas("x.json", [imp], carpeta="importadas")
    proy.escribir_preguntas("g.json", [pregunta()])
    m = proy.mod("marcar")
    _, errores = m.aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "corregir", "correcta": "a", "motivo": "x"}}])
    assert errores and "importadas" in errores[0]
    m.aplicar([{"id": "IMP-x-001", "verificacion": {"resultado": "corregir", "correcta": "b", "motivo": "art. 30.2"}}])
    p = proy.leer(proy.raiz / "datos/preguntas/importadas/x.json")[0]
    assert p["correcta"] == "b" and p["correcta_original"] == "a" and p["estado"] == "pendiente"
    m.aplicar([{"id": "IMP-x-001", "verificacion": {"resultado": "verificada", "motivo": "ok"}},
               {"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "ok"}}])
    salida = proy.raiz / "app" / "datos"
    r = proy.mod("construir_banco").construir(salida)
    assert r["preguntas"] == 1 and r["privadas"] == 1
    publico = json.loads((salida / "banco.json").read_text(encoding="utf-8"))
    privado = json.loads((salida / "privado.json").read_text(encoding="utf-8"))
    assert [q["id"] for q in publico["preguntas"]] == ["GEN-T-E03-001"]
    assert [q["id"] for q in privado["preguntas"]] == ["IMP-x-001"]
