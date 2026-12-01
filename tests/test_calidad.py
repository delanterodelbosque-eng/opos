import datetime as dt

from conftest import pregunta


def _oficial(i, correcta="b", **kw):
    return pregunta(id=f"OF-T-{i:03d}", origen="oficial", correcta=correcta,
                    fuente={"organismo": "D", "plaza": "Aux", "anio": 2026, "ejercicio": 1, "numero": i,
                            "plantilla": "definitiva"}, **kw)


def test_duplicados(proy):
    proy.instalar_ley()
    proy.escribir_preguntas("a.json", [pregunta(), pregunta(id="GEN-T-E03-002",
        enunciado="Según el art. 30 de la Ley 39/2015, cuando los plazos se señalen por días, son:")])
    import sys
    sys.argv = ["duplicados.py"]
    proy.mod("duplicados").main()
    informe = (proy.raiz / "informes/duplicados.md").read_text(encoding="utf-8")
    assert "GEN-T-E03-001" in informe and "GEN-T-E03-002" in informe


def test_cobertura_y_frecuencias(proy):
    proy.instalar_ley()
    m = proy.mod("marcar")
    proy.escribir_preguntas("g.json", [pregunta()])
    proy.escribir_preguntas("o.json", [_oficial(1), _oficial(2)], carpeta="oficiales")
    m.aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "ok"}}])
    c = proy.mod("cobertura")
    preg = proy.mod("comun").cargar_preguntas()
    frec = c.frecuencias(preg)
    assert frec[("ley39-2015", "a30")] == 2
    conv = proy.mod("comun").convocatorias()["dipucadiz_aux_44"]
    filas = {f["tema"]: f for f in c.analizar("dipucadiz_aux_44", conv, preg, frec, c.cubiertos(preg))}
    e03 = filas["E03"]
    assert e03["articulos"] == 3 and e03["cubiertos"] == 1  # mapa E03 incluye 29-33 → a29, a30, a30bis
    assert e03["cobertura_ponderada"] > e03["cobertura"]      # el artículo cubierto es el que más cae
    assert filas["C01"]["sin_leyes"]


def test_muestra_evaluar(proy):
    proy.instalar_ley()
    ruta = proy.escribir_preguntas("g.json", [pregunta(), pregunta(id="GEN-T-E03-002", enunciado="Otra pregunta de prueba distinta")])
    m = proy.mod("marcar")
    m.aplicar([{"id": i, "verificacion": {"resultado": "verificada", "motivo": "ok"}} for i in ("GEN-T-E03-001", "GEN-T-E03-002")])
    mu = proy.mod("muestra")
    archivo = mu.nueva(2)
    t = archivo.read_text(encoding="utf-8")
    partes = t.split("## ")
    partes[1] = partes[1].replace("- [ ] Errónea — motivo: ", "- [x] Errónea — motivo: plazo mal")
    partes[2] = partes[2].replace("- [ ] Correcta", "- [x] Correcta")
    archivo.write_text("## ".join(partes), encoding="utf-8")
    mu.evaluar(archivo)
    estados = sorted(p["estado"] for p in proy.leer(ruta))
    assert estados == ["revisar", "verificada"]
    assert proy.mod("comun").cargar_json(mu.HIST)[-1]["tasa_error"] == 0.5


def test_calibracion(proy):
    proy.escribir_preguntas("o.json", [_oficial(i, correcta="abcd"[i % 4]) for i in range(1, 6)], carpeta="oficiales")
    cal = proy.mod("calibracion")
    cal.preparar(5)
    base = f"ronda_{dt.date.today().isoformat()}"
    ciega = proy.mod("comun").cargar_json(cal.DIR / f"{base}_ciega.json")
    assert ciega and all("correcta" not in q and q["id"].startswith("C") for q in ciega)
    assert not list(cal.DIR.glob("*_clave.json"))  # la clave no está en el proyecto
    respuestas = [{"id": q["id"], "respuesta": "a", "seguridad": "alta"} for q in ciega]
    ruta = cal.DIR / f"{base}_respuestas.json"
    proy.mod("comun").guardar_json(ruta, respuestas)
    cal.evaluar(ruta)
    h = proy.mod("comun").cargar_json(cal.HIST)[-1]
    assert h["total"] == 5 and h["aciertos"] == 1


def test_huecos(proy):
    proy.instalar_ley()
    import sys
    sys.argv = ["generar_huecos.py", "dipucadiz_aux_44"]
    proy.mod("generar_huecos").main()
    tarjetas = proy.leer(proy.raiz / "datos/tarjetas/dipucadiz_aux_44.json")
    assert tarjetas
    for t in tarjetas:
        assert "_____" in t["frase"] and len(t["opciones"]) == 4
        assert t["opciones"][t["correcta"]] == t["respuesta"]
        assert len({v.lower() for v in t["opciones"].values()}) == 4
    tipos = {t["tipo"] for t in tarjetas}
    assert {"plazo", "organo"} <= tipos


def test_reportes_y_plan(proy, tmp_path):
    proy.instalar_ley()
    ruta = proy.escribir_preguntas("g.json", [pregunta()])
    export = tmp_path / "export.json"
    export.write_text('{"reportes": [{"id": "GEN-T-E03-001", "motivo": "creo que es la c"}],'
                      '"estadisticas": [{"id": "GEN-T-E03-001", "vistas": 8, "aciertos": 1, "fallos": 7,'
                      '"respuestas": {"b": 1, "c": 7}}]}', encoding="utf-8")
    import sys
    sys.argv = ["importar_reportes.py", str(export)]
    proy.mod("importar_reportes").main()
    assert proy.leer(ruta)[0]["estado"] == "revisar"
    assert "GEN-T-E03-001" in (proy.raiz / "informes/anomalias_uso.md").read_text(encoding="utf-8")

    fecha = (dt.date.today() + dt.timedelta(weeks=20)).isoformat()
    sys.argv = ["plan_estudio.py", "dipucadiz_aux_44", "--examen", fecha, "--horas-dia", "4", "--progreso", str(export)]
    proy.mod("plan_estudio").main()
    plan = (proy.raiz / "informes/plan_estudio_dipucadiz_aux_44.md").read_text(encoding="utf-8")
    assert "| 1 |" in plan and "E03" in plan


def test_construir_banco(proy):
    proy.instalar_ley()
    proy.escribir_preguntas("g.json", [pregunta(), pregunta(id="GEN-T-E03-002", enunciado="Pendiente que no debe salir")])
    proy.mod("marcar").aplicar([{"id": "GEN-T-E03-001", "verificacion": {"resultado": "verificada", "motivo": "ok"}}])
    proy.mod("construir_banco").construir(proy.raiz / "app/datos")
    banco = proy.leer(proy.raiz / "app/datos/banco.json")
    assert [p["id"] for p in banco["preguntas"]] == ["GEN-T-E03-001"]
    assert banco["preguntas"][0]["bloques"] == ["ley39-2015:a30"]
    art = proy.leer(proy.raiz / "app/datos/articulos.json")["articulos"]["ley39-2015:a30"]
    assert "sábados" in art["texto"] and art["version"] == "20151002"
    convs = proy.leer(proy.raiz / "app/datos/convocatorias.json")["convocatorias"]
    assert convs["dipucadiz_aux_44"]["ejercicios"][0]["estrategia"]["descartes_minimos"] == 1


def test_construir_banco_fusiona_repetidas(proy):
    proy.instalar_ley()
    f = lambda anio: {"organismo": "Ayto", "plaza": "Aux", "anio": anio, "ejercicio": 1, "numero": 1,  # noqa: E731
                      "plantilla": "definitiva"}
    vieja = pregunta(id="OF-A-001", origen="oficial", fuente=f(2023), temas={"dipucadiz_admin": ["E08"]})
    # Misma pregunta en otro examen, con las opciones en otro orden
    ops = vieja["opciones"]
    nueva = pregunta(id="OF-B-001", origen="oficial", fuente=f(2026), correcta="a",
                     opciones={"a": ops["b"], "b": ops["a"], "c": ops["c"], "d": ops["d"]})
    proy.escribir_preguntas("o.json", [vieja, nueva], carpeta="oficiales")
    proy.mod("marcar").aplicar([{"id": i, "verificacion": {"resultado": "verificada", "motivo": "ok"}}
                                for i in ("OF-A-001", "OF-B-001")])
    r = proy.mod("construir_banco").construir(proy.raiz / "app/datos")
    banco = proy.leer(proy.raiz / "app/datos/banco.json")["preguntas"]
    assert r["repetidas"] == 1 and [p["id"] for p in banco] == ["OF-B-001"]  # se queda la más reciente
    assert banco[0]["tambien_en"][0]["anio"] == 2023
    assert banco[0]["temas"]["dipucadiz_admin"] == ["E08"]  # hereda los temas de la repetida
    # Aunque se publique una sola, el artículo cuenta los dos exámenes en los que cayó
    arts = proy.leer(proy.raiz / "app/datos/articulos.json")["articulos"]
    clave = banco[0]["bloques"][0]
    assert arts[clave]["examenes"] == 2 and arts[clave]["ultimo_examen"] == 2026


def test_perfil_estilo(proy):
    of = [_oficial(i, correcta="abcd"[i % 4]) for i in range(1, 9)]
    gen = [pregunta(id=f"GEN-T-E03-{i:03d}", correcta="b",
                    opciones={"a": "x1", "b": "Respuesta correcta muchísimo más larga que las demás", "c": "x3", "d": "x4"})
           for i in range(1, 9)]
    proy.escribir_preguntas("o.json", of, carpeta="oficiales")
    proy.escribir_preguntas("g.json", gen)
    proy.mod("perfil_estilo").main()
    md = (proy.raiz / "informes/perfil_estilo.md").read_text(encoding="utf-8")
    assert "la correcta es la opción más larga" in md and "está en 'b'" in md


def test_realismo(proy):
    proy.escribir_preguntas("o.json", [_oficial(i) for i in range(1, 7)], carpeta="oficiales")
    proy.escribir_preguntas("g.json", [pregunta(id=f"GEN-T-E03-{i:03d}", enunciado=f"Pregunta generada número {i} de prueba")
                                       for i in range(1, 7)])
    r = proy.mod("realismo")
    r.preparar(6)
    base = f"ronda_{dt.date.today().isoformat()}"
    mezcla = proy.mod("comun").cargar_json(r.DIR / f"{base}_mezcla.json")
    assert len(mezcla) == 12 and all(set(q) == {"id", "enunciado", "opciones"} for q in mezcla)
    resp = [{"id": q["id"], "origen_estimado": "generada" if "generada" in q["enunciado"] else "oficial",
             "confianza": "alta", "pista": "dice 'generada'"} for q in mezcla]
    ruta = r.DIR / f"{base}_respuestas.json"
    proy.mod("comun").guardar_json(ruta, resp)
    r.evaluar(ruta)
    assert proy.mod("comun").cargar_json(r.HIST)[-1]["tasa_deteccion"] == 1.0


def test_supuesto_y_explicaciones(proy):
    proy.instalar_ley()
    caso = {"id": "SUP-1", "texto": "Don Juan presenta el 3 de marzo una solicitud en el registro electrónico de la Diputación "
                                    "pidiendo una licencia; el día 10 se le requiere subsanación."}
    ruta = proy.escribir_preguntas("s.json", [pregunta(caso=caso, explicacion_opciones={"a": "No"}),
                                              pregunta(id="GEN-T-E03-002", caso={**caso, "texto": caso["texto"] + " Otro."})])
    errores = proy.mod("validar_preguntas").validar_archivo(ruta, {})[0]
    assert any("textos distintos" in e for e in errores)
    ruta = proy.escribir_preguntas("s.json", [pregunta(id="OF-9", origen="oficial", explicacion=None,
        fuente={"organismo": "D", "plaza": "A", "anio": 2026, "ejercicio": 1, "numero": 9, "plantilla": "definitiva"})])
    proy.mod("marcar").aplicar([{"id": "OF-9", "verificacion": {"resultado": "verificada", "motivo": "ok",
        "explicacion": "Art. 30.2", "explicacion_opciones": {"a": "Son hábiles", "z": "ignorada"}}}])
    p = proy.leer(ruta)[0]
    assert p["explicacion"] == "Art. 30.2" and p["explicacion_opciones"] == {"a": "Son hábiles"}
    assert proy.mod("validar_preguntas").validar_archivo(ruta, {})[0] == []


def test_huecos_descarta_frases_sin_contexto(proy):
    gh = proy.mod("generar_huecos")
    assert not gh.frase_util("Del Vicepresidente o Vicepresidentes del Gobierno.")
    assert not gh.frase_util("Corresponden al Pleno las siguientes atribuciones:")
    assert not gh.frase_util("b) De 5.001 a 20.000 habitantes, el Pleno.")
    assert gh.frase_util("Las Comisiones Informativas son órganos sin atribuciones resolutorias que estudian los asuntos.")
