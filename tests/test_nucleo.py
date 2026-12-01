import json
import os
import subprocess
import sys

from conftest import pregunta


def test_articulos(proy):
    c = proy.mod("comun")
    assert c.parsear_articulo("21") == (21, 0)
    assert c.parsear_articulo("7bis") == (7, 1)
    assert c.titulo_disposicion("da2") == "disposición adicional segunda"
    assert c.token_valido("13-33") and c.token_valido("da2") and not c.token_valido("21-xx")
    assert c.token_valido("preambulo") and not c.token_valido("preambulos")
    proy.instalar_ley()
    bloques = c.indice_norma("ley39-2015")["bloques"]
    assert [b["id"] for b in c.expandir_articulos(["29-30bis"], bloques)] == ["a29", "a30", "a30bis"]
    assert [b["id"] for b in c.expandir_articulos(["30", "da2"], bloques)] == ["a30", "da2"]


def test_peso_tema(proy):
    c = proy.mod("comun")
    conv = c.convocatorias()["dipucadiz_aux_44"]
    assert c.peso_tema(conv, "E05") == 2  # específicos: ejercicio 1 y 2
    assert c.peso_tema(conv, "C01") == 1


def test_validar_ok_y_errores(proy):
    proy.instalar_ley()
    v = proy.mod("validar_preguntas")
    ok = proy.escribir_preguntas("ok.json", [pregunta()])
    assert v.validar_archivo(ok, {})[0] == []
    mala = pregunta(id="X", opciones={"a": "x", "b": "x", "d": "y"}, correcta="c",
                    referencias=[{"norma": "ley99"}], temas={"dipucadiz_aux_44": ["E99"]})
    errores = v.validar_archivo(proy.escribir_preguntas("mal.json", [mala]), {})[0]
    texto = " ".join(errores)
    for fragmento in ("consecutivas", "repetidas", "correcta", "ley99", "E99"):
        assert fragmento in texto
    # Oficial anulada por tener dos opciones iguales: se guarda tal cual, con aviso y sin error
    anulada = pregunta(id="OF-T-001", origen="oficial", estado="anulada", correcta=None,
                       opciones={"a": "x", "b": "y", "c": "z", "d": "x"})
    errores, avisos = v.validar_archivo(proy.escribir_preguntas("anulada.json", [anulada]), {})[:2]
    assert not any("repetidas" in e for e in errores) and any("repetidas" in a for a in avisos)


def test_marcar_y_huella(proy):
    proy.instalar_ley()
    ruta = proy.escribir_preguntas("t.json", [pregunta()])
    m = proy.mod("marcar")
    hechos, errores = m.aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "ok",
                                                                         "texto_comprobado": "art. 30.2"}}])
    assert not errores
    p = proy.leer(ruta)[0]
    assert p["estado"] == "verificada" and p["verificacion"]["huella"]
    assert p["referencias"][0]["version_boe"] == "20151002"
    v = proy.mod("validar_preguntas")
    assert v.validar_archivo(ruta, {})[0] == []
    # Si alguien edita una pregunta verificada, la huella ya no cuadra
    datos = proy.leer(ruta)
    datos[0]["correcta"] = "c"
    ruta.write_text(json.dumps(datos), encoding="utf-8")
    assert any("modificada" in e for e in v.validar_archivo(ruta, {})[0])


def test_marcar_reglas(proy):
    proy.instalar_ley()
    ruta = proy.escribir_preguntas("t.json", [pregunta(), pregunta(id="GEN-T-E03-002", referencias=[])])
    m = proy.mod("marcar")
    _, errores = m.aplicar([
        {"id": "GEN-T-E03-002", "verificacion": {"resultado": "verificada", "motivo": ""}},  # sin referencias
        {"id": "GEN-T-E03-001", "estado": "verificada", "motivo": "x"},                       # atajo prohibido
        {"id": "NO-EXISTE", "estado": "revisar", "motivo": "x"},
    ])
    assert len(errores) == 3
    m.aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "escalar", "motivo": "dudosa"}}])
    assert proy.leer(ruta)[0]["estado"] == "revisar"
    m.aplicar([{"id": "GEN-T-E03-001", "alegacion": {"motivo": "c también", "opcion_alternativa": "c"}}])
    assert proy.leer(ruta)[0]["alegaciones"][0]["opcion_alternativa"] == "c"


def test_clasificacion(proy):
    proy.instalar_ley()
    ruta = proy.escribir_preguntas("o.json", [pregunta(id="OF-1", origen="oficial", referencias=[], temas={}, explicacion=None,
        fuente={"organismo": "D", "plaza": "Aux", "anio": 2026, "ejercicio": 1, "numero": 1, "plantilla": "definitiva"})],
        carpeta="oficiales")
    m = proy.mod("marcar")
    _, err = m.aplicar([{"id": "OF-1", "clasificacion": {"temas": {"dipucadiz_aux_44": ["E03"]},
                                                         "referencias": [{"norma": "ley39-2015", "articulo": "30"}]}}])
    assert not err
    p = proy.leer(ruta)[0]
    assert p["temas"]["dipucadiz_aux_44"] == ["E03"] and p["referencias"][0]["version_boe"] == "20151002"
    # La explicación del verificador puede venir al nivel de la decisión y se guarda en la oficial
    _, err = m.aplicar([{"id": "OF-1", "verificacion": {"resultado": "verificada", "motivo": "ok"},
                         "explicacion": "Art. 30.2: los días son hábiles."}])
    assert not err and proy.leer(ruta)[0]["explicacion"] == "Art. 30.2: los días son hábiles."


def _hook(proy, script, payload, *args):
    env = {**os.environ, "OPOS_RAIZ": str(proy.raiz), "CLAUDE_PROJECT_DIR": str(proy.raiz)}
    return subprocess.run([sys.executable, str(proy.raiz / "scripts" / script), *args], input=json.dumps(payload),
                          capture_output=True, text=True, env=env)


def test_hook_validar(proy):
    buena = proy.escribir_preguntas("b.json", [pregunta()])
    assert _hook(proy, "hook_validar.py", {"tool_input": {"file_path": str(buena)}}).returncode == 0
    mala = proy.escribir_preguntas("m.json", [pregunta(id="Y", correcta="z")])
    r = _hook(proy, "hook_validar.py", {"tool_input": {"file_path": str(mala)}})
    assert r.returncode == 2 and "correcta" in r.stderr
    # fuera de datos/preguntas: no hace nada
    assert _hook(proy, "hook_validar.py", {"tool_input": {"file_path": str(proy.raiz / "README.md")}}).returncode == 0


def test_hook_config(proy):
    mapa = proy.raiz / "config" / "mapa_temario" / "dipucadiz_aux_44.yaml"
    mapa.write_text(mapa.read_text(encoding="utf-8").replace("norma: lprl", "norma: ley-inventada"), encoding="utf-8")
    r = _hook(proy, "hook_validar.py", {"tool_input": {"file_path": str(mapa)}})
    assert r.returncode == 2 and "ley-inventada" in r.stderr


def test_hook_limitar_escritura(proy):
    dentro = {"tool_input": {"file_path": str(proy.raiz / "informes" / "lotes" / "x.json")}}
    fuera = {"tool_input": {"file_path": str(proy.raiz / "datos" / "preguntas" / "generadas" / "x.json")}}
    assert _hook(proy, "hook_limitar_escritura.py", dentro, "informes/lotes").returncode == 0
    r = _hook(proy, "hook_limitar_escritura.py", fuera, "informes/lotes")
    assert r.returncode == 2 and "solo puede escribir" in r.stderr
    truco = {"tool_input": {"file_path": str(proy.raiz / "informes" / "lotes" / ".." / ".." / "datos" / "x.json")}}
    assert _hook(proy, "hook_limitar_escritura.py", truco, "informes/lotes").returncode == 2


def test_config_real_sin_errores(proy):
    err, _ = proy.mod("validar_config").validar()
    assert err == []


def test_estrategia(proy):
    e = proy.mod("estrategia")
    assert round(e.valor_esperado(0.2, -0.05, 4), 4) == 0.0125
    assert round(e.valor_esperado(0.2, -0.075, 4), 5) == -0.00625
    r = e.estrategia({"opciones": 4, "puntuacion": {"acierto": 0.2, "error": -0.075}})
    assert r["descartes_minimos"] == 1


def test_hook_bloquear_lectura(proy):
    r = _hook(proy, "hook_bloquear_lectura.py", {"tool_input": {"pattern": "soberanía", "path": "datos/preguntas"}}, "datos/")
    assert r.returncode == 2
    r = _hook(proy, "hook_bloquear_lectura.py", {"tool_input": {"command": "python3 scripts/consultar_articulo.py ce 1"}}, "datos/")
    assert r.returncode == 0


def test_titulos_de_articulo_abreviados_y_en_letras(proy):
    c = proy.mod("comun")
    assert c.clave_articulo_desde_titulo("Art 52") == (52, 0)  # TRRL
    assert c.clave_articulo_desde_titulo("Artículo doscientos siete") == (207, 0)  # LOREG
    assert c.clave_articulo_desde_titulo("Artículo cuarenta y dos bis") == (42, 1)
    assert c.clave_articulo_desde_titulo("Artículo 13 bis.") == (13, 1)
    assert c.clave_articulo_desde_titulo("Artículo sin número") is None
