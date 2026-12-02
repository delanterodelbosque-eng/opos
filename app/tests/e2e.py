"""Prueba de la app en un navegador real (Playwright): recorre todas las pantallas como lo haría un opositor,
falla si hay errores de JavaScript y guarda capturas en informes/capturas/ para revisarlas (o para el agente revisor-app).

Uso:  python3 app/tests/e2e.py [--movil|--escritorio] [--sin-capturas]
Requisitos: pip install playwright && playwright install chromium   (o Chrome instalado: se usa si existe)
Sirve la carpeta app/ en un puerto libre; si app/datos/ no tiene banco usa la demo.
"""
from __future__ import annotations

import argparse
import asyncio
import functools
import http.server
import shutil
import socket
import sys
import threading
from pathlib import Path

APP = Path(__file__).resolve().parent.parent
CAPTURAS = APP.parent / "informes" / "capturas"
# 404 esperados: app/datos/ vacío (usa la demo) o sin privado.json
RUIDO_ESPERADO = ("datos/banco.json", "datos/tarjetas.json", "datos/convocatorias.json", "datos/articulos.json",
                  "datos/privado.json", "404", "Failed to load resource")


def servidor() -> tuple[http.server.ThreadingHTTPServer, str]:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        puerto = s.getsockname()[1]
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    manejador = functools.partial(Silencioso, directory=str(APP))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", puerto), manejador)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{puerto}/index.html"


class Prueba:
    def __init__(self, pagina, url, capturas: bool):
        self.pg, self.url, self.capturas = pagina, url, capturas
        self.errores, self.pasos = [], []

    async def ir(self, ruta: str):
        await self.pg.goto(f"{self.url}#{ruta}")
        await self.pg.wait_for_timeout(350)

    async def foto(self, nombre: str):
        if self.capturas:
            CAPTURAS.mkdir(parents=True, exist_ok=True)
            await self.pg.screenshot(path=str(CAPTURAS / f"{nombre}.png"), full_page=True)

    async def texto(self) -> str:
        return await self.pg.inner_text("main")

    def comprobar(self, cond: bool, paso: str):
        self.pasos.append(("✓" if cond else "✗", paso))
        if not cond:
            self.errores.append(f"falló: {paso}")

    async def responder(self, indice: int = 0) -> bool:
        ops = await self.pg.query_selector_all("button.opcion:not([disabled])")
        if not ops:
            return False
        await ops[min(indice, len(ops) - 1)].click()
        await self.pg.wait_for_timeout(150)
        return True

    async def aceptar_modal(self):
        boton = await self.pg.query_selector(".modal .boton:not(.secundario)")
        if boton:
            await boton.click()
            await self.pg.wait_for_timeout(300)


JS_CONTRASTE = """() => {
  const parse = c => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).map(Number); return {r: p[0], g: p[1], b: p[2], a: p[3] ?? 1}; };
  const lum = ({r, g, b}) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const sels = ['.region-titulo', '.region-sub', '.enc-chip', '.portal', '.lugar strong', '.lugar small', '.edif-modo', '.edif-nombre', '.edif-desc', '.zona > h3', '.hoy-info', '.franja-lugar'];
  const malos = [];
  for (const sel of sels) for (const el of document.querySelectorAll(sel)) {
    const fg = parse(getComputedStyle(el).color); let bg = null, n = el;
    while (n) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > .95) { bg = c; break; } n = n.parentElement; }
    if (!fg || !bg) continue;
    const a = lum(fg), b = lum(bg), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (r < 4.5) malos.push(sel + ' ' + r.toFixed(2));
  }
  return [...new Set(malos)];
}"""


async def contrastes(t: Prueba) -> list:
    return await t.pg.evaluate(JS_CONTRASTE)


async def recorrido(t: Prueba):
    await t.ir("inicio")
    t.comprobar("¿Qué oposición preparas?" in await t.texto(), "la primera vez pide elegir oposición (C1/C2)")
    t.comprobar(await t.pg.is_hidden("nav"), "el menú se oculta mientras se elige")
    t.comprobar(await t.pg.is_enabled("button.oposicion.grupo:has-text('(C1)')"), "la opción C1 (Administrativo) está disponible")
    await t.foto("00_elegir_oposicion")
    await t.pg.click("button.oposicion.grupo:has-text('(C2)')")
    await t.pg.wait_for_timeout(300)
    if await t.pg.query_selector("button.oposicion:has-text('44 plazas')"):
        await t.foto("00b_elegir_convocatoria")
        await t.pg.click("button.oposicion:has-text('44 plazas')")
        await t.pg.wait_for_timeout(300)
    # Modo de partida: Aventura (se abre al saber más) o Libre (todo abierto); se elige una vez y se cambia en Ajustes
    t.comprobar("¿Cómo quieres jugar?" in await t.texto(), "tras la oposición se elige el modo de partida")
    await t.foto("00c_modo_partida")
    await t.pg.click("button.tarjeta-partida.aventura")
    await t.pg.wait_for_timeout(300)
    t.comprobar(await t.pg.evaluate("__ctx.estado.perfil.modoPartida") == "aventura", "Aventura queda elegido")
    # Tutorial de la primera vez: pasos sobre el mapa señalando cada pieza; se recorre entero
    await t.pg.wait_for_timeout(700)
    t.comprobar("Bienvenido/a a Gádir" in (await t.pg.inner_text("[role=dialog]") if await t.pg.query_selector("[role=dialog]") else ""), "la primera vez arranca el tutorial")
    await t.foto("00e_tutorial")
    pasos_vistos = 1
    for _ in range(12):
        siguiente = await t.pg.query_selector("[role=dialog] button:has-text('Siguiente')")
        if not siguiente:
            break
        await siguiente.click()
        await t.pg.wait_for_timeout(150)
        pasos_vistos += 1
        if pasos_vistos == 3:
            t.comprobar(await t.pg.query_selector(".tuto-foco") is not None, "el tutorial señala la pieza de la que habla")
    await t.pg.click("[role=dialog] button:has-text('Empezar')")
    t.comprobar(pasos_vistos >= 6 and await t.pg.query_selector("[role=dialog]") is None and await t.pg.evaluate("__ctx.estado.perfil.tutorialVisto") is True,
                "el tutorial se recorre entero y no vuelve a salir")
    await t.ir("estudiar")
    abiertos = await t.pg.evaluate("[...document.querySelectorAll('.edificio:not(.en-obras) .edif-modo')].map(e => e.textContent)")
    t.comprobar("Repaso espaciado" in abiertos and "Scriptorium" in abiertos and "Grimorio" not in abiertos,
                "en Aventura el repaso y el Scriptorium están abiertos desde el nivel 1 y el Grimorio en obras")
    await t.pg.click(".edificio.en-obras", force=True)  # aria-disabled: Playwright no lo da por «enabled», pero es un botón real
    await t.pg.wait_for_timeout(300)
    t.comprobar(await t.pg.query_selector("[role=dialog] .obras-requisitos") is not None, "tocar un lugar en obras enseña su requisito")
    await t.foto("00d_en_obras")
    await t.pg.keyboard.press("Escape")
    await t.ir("grimorio")
    t.comprobar("en obras" in await t.texto(), "entrar por la dirección a un lugar cerrado enseña las obras")
    await t.ir("ajustes")
    await t.pg.click("button.boton:has-text('🔓 Libre')")
    await t.pg.wait_for_timeout(300)
    t.comprobar(await t.pg.evaluate("__ctx.estado.perfil.modoPartida") == "libre", "en Ajustes se cambia a Libre (todo abierto)")
    await t.ir("inicio")
    t.comprobar(await t.pg.evaluate("__ctx.estado.perfil.grupo") == "C2" and await t.pg.evaluate("__ctx.convId") == "dipucadiz_aux_44",
                "elegir C2 y su convocatoria lleva al inicio con esa convocatoria")
    t.comprobar("C2" in await t.pg.inner_text(".barra-superior .marca"), "la cabecera muestra la oposición elegida")
    t.comprobar("Cargando" not in await t.texto(), "la app arranca y carga el banco")
    await t.foto("01_inicio")
    malos = await contrastes(t)
    t.comprobar(not malos, f"contraste de los textos del mundo >= 4,5:1 en claro {malos[:3]}")

    # Mundo: el inicio es el mapa de regiones; cada tema es un enclave (botón real con nombre accesible)
    regiones = await t.pg.query_selector_all("section.region[data-region]:not(.plaza)")
    enclaves = await t.pg.query_selector_all("button.enclave")
    t.comprobar(len(regiones) == 7 and len(enclaves) >= 10, "el inicio es el mapa del mundo: 7 regiones con un enclave por tema")
    t.comprobar(await t.pg.evaluate("[...document.querySelectorAll('button.enclave')].every(b => /Niebla/.test(b.getAttribute('aria-label') || '') && b.getAttribute('aria-label').startsWith(b.querySelector('.enc-chip').textContent.trim()))"),
                "cada enclave tiene nombre accesible con tema, niebla y estado")
    t.comprobar(await t.pg.evaluate("[...document.querySelectorAll('button.enclave, .chip-region, .lugar, .portal, .continuar, .hoy-info')].every(b => { const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; })"),
                "enclaves, chips, lugares, portales y la pieza Hoy miden al menos 44 px")
    t.comprobar(await t.pg.evaluate("document.querySelector('button.lugar:nth-child(2)').getBoundingClientRect().bottom") < 780,
                "a 390x844 se ve ya el principio del mundo (Continuar y el Campamento) sin bajar")
    await t.pg.set_viewport_size({"width": 360, "height": 740})
    t.comprobar(await t.pg.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), "el mapa no desborda a 360 px")
    await t.pg.set_viewport_size({"width": 390, "height": 844})
    t.comprobar(await t.pg.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), "el mapa no hace scroll horizontal")
    t.comprobar(await t.pg.evaluate("[...document.querySelectorAll('main svg')].every(s => s.getAttribute('aria-hidden') === 'true' || s.closest('[aria-hidden=true]'))"), "los SVG del mundo son decorativos (aria-hidden)")
    t.comprobar(await t.pg.evaluate("document.querySelectorAll('main svg *').length") < 1000, "el mapa es ligero (pocos nodos SVG)")
    t.comprobar(await t.pg.query_selector("button.lugar:has-text('Pozo')") is not None and await t.pg.query_selector("button.continuar") is not None,
                "el inicio mantiene Continuar y los lugares del Campamento (repaso, relámpago, tarjetas, simulacro)")
    t.comprobar(await t.pg.locator("button.lugar").count() >= 8 and await t.pg.query_selector("button.lugar:has-text('Tablón')") is not None
                and await t.pg.query_selector("button.lugar:has-text('Muralla')") is not None and await t.pg.query_selector("button.lugar:has-text('Cofre')") is not None,
                "Gádir, Tablón, Muralla, Atlas y Cofre son lugares pulsables del mapa")
    t.comprobar(await t.pg.evaluate("document.querySelectorAll('.camino-pendiente, .camino-hecho').length") >= 7, "un camino curvo recorre el mapa")
    await t.pg.click("button.hoy-info")
    await t.pg.wait_for_timeout(200)
    t.comprobar(await t.pg.query_selector(".hoja h3:has-text('Tu día')") is not None, "la pieza Hoy abre la hoja «Tu día»")
    await t.pg.keyboard.press("Escape")
    await t.pg.click("button.lugar:has-text('Tablón')")
    await t.pg.wait_for_timeout(300)
    t.comprobar((await t.pg.evaluate("location.hash")) == "#misiones", "el Tablón del mapa lleva a las misiones")
    await t.ir("inicio")
    await t.pg.click(".chip-region[aria-label*='Río']")
    await t.pg.wait_for_timeout(500)
    t.comprobar(await t.pg.evaluate("document.querySelector('section.region[data-region=rio]').getBoundingClientRect().top < 400"), "los chips llevan a su región")
    # Hoja del enclave: estudiar el tema a 2 toques (enclave -> acción), con franja de bioma en la sesión
    await t.pg.click("button.enclave:not(.inexplorado) >> nth=0") if await t.pg.query_selector("button.enclave:not(.inexplorado)") else await t.pg.click("button.enclave >> nth=0")
    await t.pg.wait_for_timeout(250)
    t.comprobar(await t.pg.query_selector(".hoja[role=dialog] h3") is not None and await t.pg.query_selector(".hoja button:has-text('Estudiar el tema')") is not None,
                "pulsar un enclave abre su hoja con las acciones del tema")
    await t.foto("01b_hoja_enclave")
    await t.pg.keyboard.press("Escape")
    t.comprobar(await t.pg.query_selector(".hoja") is None, "Escape cierra la hoja")
    await t.pg.click("button.enclave:has-text('E03')") if await t.pg.query_selector("button.enclave:has-text('E03')") else await t.pg.click("button.enclave >> nth=-1")
    await t.pg.click(".hoja button:has-text('Estudiar el tema')")
    await t.pg.wait_for_timeout(300)
    t.comprobar((await t.pg.evaluate("location.hash")) == "#sesion" and await t.pg.evaluate("document.querySelector('.franja-bioma')?.getAttribute('aria-hidden')") == "true",
                "la sesión por tema lleva su franja de bioma decorativa")
    t.comprobar(await t.pg.evaluate("!document.querySelector('.franja-bioma').closest('.tarjeta.pregunta') && !document.querySelector('.tarjeta.pregunta .franja-bioma')"),
                "la franja queda fuera de la tarjeta de la pregunta")
    await t.foto("01c_sesion_franja")
    await t.pg.click("button[aria-label='Salir']")
    await t.pg.wait_for_timeout(200)
    await t.aceptar_modal()

    # Gádir: los modos como edificios, cada uno con su nombre de siempre; la lista sigue disponible
    await t.ir("estudiar")
    t.comprobar(await t.pg.locator("button.edificio").count() >= 10, "Gádir muestra los modos como edificios")
    t.comprobar("Duelo de gemelos" in await t.texto() and "Grimorio" in await t.texto() and "Scriptorium" in await t.texto(), "cada edificio conserva el nombre de siempre del modo")
    t.comprobar(await t.pg.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), "Gádir no hace scroll horizontal")
    await t.foto("01d_gadir")
    await t.pg.click("button:has-text('Ver todo en lista')")
    await t.pg.wait_for_timeout(300)
    t.comprobar(await t.pg.query_selector("button.boton-tema") is not None and "Mazmorra" in await t.texto(), "la lista de modos y temas sigue disponible")
    await t.foto("01e_lista")

    await t.ir("ajustes")
    await t.pg.fill("input[maxlength='24']", "Prueba E2E")
    await t.pg.press("input[maxlength='24']", "Tab")
    t.comprobar(await t.pg.evaluate("__ctx.estado.perfil.nombre") == "Prueba E2E", "ajustes guarda el nombre")
    t.comprobar("Banco privado" in await t.texto(), "ajustes muestra el banco privado")
    # cargar un banco privado pegado (simula privado.json) y comprobar que se suma al banco
    antes = await t.pg.evaluate("__ctx.datos.preguntas.length")
    privado = await t.pg.evaluate("""JSON.stringify({preguntas: [{...__ctx.banco.preguntas[0], id: 'IMP-e2e-001',
        origen: 'importada', fuente: {tipo: 'importada', nombre: 'Academia E2E'}}]})""")
    await t.pg.click("summary:has-text('Pegar en lugar de cargar')")
    await t.pg.fill("textarea[placeholder*='privado.json']", privado)
    await t.pg.click("button:has-text('Cargar lo pegado')")
    await t.pg.wait_for_timeout(300)
    t.comprobar(await t.pg.evaluate("__ctx.datos.preguntas.length") == antes + 1, "el banco privado se carga desde Ajustes")
    await t.foto("02_ajustes")

    await t.ir("lista")
    await t.foto("03_estudiar")
    tema = await t.pg.query_selector("button.boton-tema")
    t.comprobar(tema is not None, "hay temas para estudiar")
    if tema:
        await tema.click()
        await t.pg.wait_for_timeout(300)
        correcta = await t.pg.evaluate("__ctx.sesion?.items?.[__ctx.sesion.i ?? 0]?.correcta")
        letras = "abcd"
        mala = next((i for i, l in enumerate(letras) if l != correcta), 0)
        await t.responder(mala)
        txt = await t.texto()
        t.comprobar("Correcta" in txt, "al fallar se muestra la respuesta correcta y su explicación")
        t.comprobar(await t.pg.query_selector(".articulo-texto, .articulo-cab") is not None, "al fallar se muestra el artículo literal")
        await t.foto("04_feedback")
        for _ in range(30):  # terminar la sesión
            sig = await t.pg.query_selector("button.boton.ancho")
            if not sig:
                break
            await sig.click()
            await t.pg.wait_for_timeout(120)
            await t.responder(1)
        await t.pg.wait_for_timeout(300)
        t.comprobar((await t.pg.evaluate("location.hash")).startswith("#resultado"), "la sesión termina en el resultado")
        await t.foto("05_resultado")

    # Mazmorra: tema completo por salas; el progreso se guarda y se retoma
    await t.ir("lista")
    mz = await t.pg.query_selector("button.mini.mazmorra")
    t.comprobar(mz is not None, "cada tema ofrece su mazmorra")
    if mz:
        await mz.click()
        await t.pg.wait_for_timeout(300)
        await t.pg.click("button.boton:has-text('Entrar')")   # la mazmorra tiene pantalla de entrada
        await t.pg.wait_for_timeout(300)
        t.comprobar("Sala 1/" in await t.texto(), "la mazmorra empieza en la sala 1")
        for _ in range(12):
            await t.responder(0)
            sig = await t.pg.query_selector("button.boton.ancho")
            if not sig:
                break
            await sig.click()
            await t.pg.wait_for_timeout(120)
        await t.pg.wait_for_timeout(300)
        hechas = await t.pg.evaluate("Object.values(__ctx.estado.mazmorras?.[__ctx.convId] || {})[0]?.cursor || 0")
        t.comprobar(hechas > 0, "al acabar una sala el avance de la mazmorra queda guardado")
        await t.foto("05b_mazmorra")

    # Mapa con niebla: una casilla por tema; las ya practicadas dejan de estar «sin explorar»
    await t.ir("mapa")
    casillas = await t.pg.query_selector_all("button.casilla")
    t.comprobar(len(casillas) > 0, "el mapa con niebla muestra una casilla por tema")
    t.comprobar(await t.pg.query_selector("button.casilla:not(.inexplorado)") is not None, "lo practicado despeja la niebla")
    await t.foto("05c_mapa_niebla")
    await t.ir("estudiar")
    t.comprobar("Errores seguros" in await t.texto(), "Gádir ofrece el modo de errores seguros")

    # Scriptorium (prueba escrita): runa de un tema escrita de memoria y corregida contra su esqueleto
    await t.ir("scriptorium")
    t.comprobar("Runas del tema" in await t.texto(), "el Scriptorium abre")
    runa = await t.pg.query_selector("button.runa")
    if runa:   # la demo no trae esqueletos: solo se prueba con el banco real
        await runa.click()
        await t.pg.wait_for_timeout(300)
        await t.pg.fill("textarea.pergamino", "Procedimiento administrativo: iniciación, ordenación e instrucción.\nart. 21 plazo de tres meses")
        await t.pg.click("button.boton:has-text('Sellar el pergamino')")
        await t.pg.wait_for_timeout(200)
        t.comprobar("sellada" in await t.texto(), "al sellar se revelan las runas")
        await t.foto("05d_runa_sellada")
        await t.pg.click("button.boton:has-text('Grabar las runas')")
        await t.pg.wait_for_timeout(200)
        t.comprobar(await t.pg.evaluate("Object.keys(__ctx.estado.escritos?.runas?.[__ctx.convId] || {}).length") == 1,
                    "la runa queda grabada con su repaso espaciado")

    # Inspector: una pregunta con su artículo; «tiene un fallo» deja un reporte
    await t.ir("inspector")
    if await t.pg.query_selector("button.boton:has-text('Tiene un fallo')"):
        antes = await t.pg.evaluate("__ctx.estado.reportes.length")
        await t.pg.click("button.boton:has-text('Tiene un fallo')")
        await t.pg.fill(".inspector textarea", "prueba e2e")
        await t.pg.click("button.boton:has-text('Enviar como fallo')")
        await t.pg.wait_for_timeout(200)
        t.comprobar(await t.pg.evaluate("__ctx.estado.reportes.length") == antes + 1, "el inspector convierte un fallo en reporte")
        await t.foto("05e_inspector")

    # Grimorio y duelo de gemelos (solo con tarjetas reales)
    await t.ir("grimorio")
    t.comprobar("Grimorio" in await t.texto(), "el grimorio abre")
    await t.ir("duelo")
    if await t.pg.query_selector("button.boton:has-text('Al duelo')"):
        await t.foto("05f_duelo")
        await t.pg.click("button.boton:has-text('Al duelo')")
        await t.pg.wait_for_timeout(200)
        await t.pg.click("button.opcion-duelo >> nth=0")
        await t.pg.wait_for_timeout(200)
        t.comprobar("Duelo" in await t.texto() and ("certero" in await t.texto() or "gemelo" in await t.texto()), "el duelo corrige la respuesta")

    # Cuenta atrás en inicio con fecha de examen
    await t.pg.evaluate("__ctx.estado.perfil.fechaExamen = '2099-01-01'; __ctx.guardar()")
    await t.ir("inicio")
    t.comprobar("para el examen" in await t.texto(), "inicio muestra la cuenta atrás con su fase")
    await t.foto("05g_inicio_aventura")

    # Cofre: guardar partida con un toque (en escritorio sin archivo vinculado, descarga) y el punto del HUD
    await t.ir("guardar")
    t.comprobar("Cofre de la partida" in await t.texto(), "el cofre abre")
    await t.foto("05h_cofre")
    async with t.pg.expect_download() as descarga:
        await t.pg.click("button.boton.gigante")
    t.comprobar((await descarga.value).suggested_filename.startswith("partida-oposiciones-"), "guardar partida descarga el archivo")
    await t.pg.wait_for_timeout(300)
    t.comprobar(await t.pg.evaluate("__ctx.estado.ultimaCopia > 0"), "guardar partida marca la copia")
    t.comprobar(await t.pg.evaluate("document.getElementById('boton-guardar').classList.contains('ok')"), "el cofre del HUD se pone en verde")

    await t.ir("inicio")
    simu = await t.pg.query_selector("button.lugar:has-text('Coliseo')")
    t.comprobar(simu is not None, "el Campamento del inicio ofrece el simulacro (Coliseo)")
    if simu:
        await simu.click()
        await t.pg.wait_for_timeout(300)
        t.comprobar(await t.pg.query_selector(".franja-bioma") is None, "el simulacro no lleva franja de paisaje (condiciones de examen)")
        for i in range(120):
            if not await t.responder(i % 3):
                break
        entregar = await t.pg.query_selector("button.boton:has-text('Entregar')")
        if entregar:
            await entregar.click()
            await t.pg.wait_for_timeout(200)
            await t.aceptar_modal()
        t.comprobar(await t.pg.evaluate("__ctx.estado.simulacros.length") >= 1, "el simulacro se entrega y se guarda")
        await t.foto("06_simulacro")

    for i, ruta in enumerate(["ramas", "misiones", "liga", "stats"], 7):
        await t.ir(ruta)
        t.comprobar("Algo ha fallado" not in await t.texto(), f"la pantalla {ruta} se pinta sin errores")
        await t.foto(f"{i:02d}_{ruta}")
        if ruta == "ramas":
            # Árbol del saber: una hoja (botón) por tema, con dominio y proyección en su nombre; el tiempo se puede adelantar
            hojas = await t.pg.locator("button.hoja-arbol").count()
            t.comprobar(hojas >= 10 and await t.pg.evaluate("[...document.querySelectorAll('button.hoja-arbol')].every(b => /Dominio/.test(b.getAttribute('aria-label')) && b.getBoundingClientRect().width >= 44 && b.getBoundingClientRect().height >= 44)"),
                        "el árbol tiene una hoja por tema, con nombre accesible y 44 px")
            await t.pg.click(".arbol-tiempo button:has-text('+30 días')")
            await t.pg.wait_for_timeout(200)
            t.comprobar(await t.pg.query_selector(".arbol-tiempo button[aria-pressed=true]:has-text('+30')") is not None, "el árbol se puede ver a +30 días sin repasar")
            await t.pg.click("button.hoja-arbol")
            t.comprobar(await t.pg.query_selector(".arbol-detalle") is not None, "tocar una hoja enseña su detalle (dominio, proyección, solidez)")
            t.comprobar(await t.pg.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), "el árbol no hace scroll horizontal")
            await t.foto("07b_arbol")
            t.comprobar(await t.pg.query_selector(".clase-personaje h3") is not None, "el Atlas enseña tu clase de personaje con su porqué y su consejo")

    await t.ir("estudiar")
    tarjetas = await t.pg.query_selector("button.edificio:has-text('Tarjetas')")
    if tarjetas:
        await tarjetas.click()
        await t.pg.wait_for_timeout(300)
        t.comprobar(await t.responder(2), "las tarjetas de huecos funcionan")
        await t.foto("11_tarjetas")

    # Simulacro en papel: generar, marcar con el teclado rápido y corregir
    await t.ir("papel")
    await t.pg.click("button:has-text('Ejercicio 1')")
    await t.pg.wait_for_timeout(200)
    n = await t.pg.evaluate("__ctx.estado.papel.ids.length")
    t.comprobar(n > 0 and await t.pg.query_selector(".examen-impreso li") is not None, "el simulacro en papel genera examen imprimible")
    await t.pg.fill("input[placeholder*='teclea todas']", "abcd" * 20)
    await t.pg.click("button:has-text('Aplicar')")
    await t.foto("12_papel")
    simus = await t.pg.evaluate("__ctx.estado.simulacros.length")
    await t.pg.click("button:has-text('4. Corregir')")
    await t.pg.wait_for_timeout(300)
    await t.aceptar_modal()
    t.comprobar(await t.pg.evaluate("__ctx.estado.simulacros.length") == simus + 1
                and (await t.pg.evaluate("location.hash")).startswith("#resultado"), "el simulacro en papel se corrige y se guarda")

    await t.ir("audio")
    t.comprobar("Modo audio" in await t.texto(), "el modo audio se pinta")
    await t.foto("13_audio")

    # Tema oscuro forzado desde Ajustes
    await t.ir("ajustes")
    await t.pg.select_option("select:has(option[value='oscuro'])", "oscuro")
    t.comprobar(await t.pg.evaluate("document.documentElement.dataset.tema") == "oscuro", "el tema oscuro se aplica")
    await t.foto("14_ajustes_oscuro")
    for ruta, nombre in (("inicio", "14b_inicio_oscuro"), ("estudiar", "14c_gadir_oscuro")):
        await t.ir(ruta)
        await t.foto(nombre)
        malos = await contrastes(t)
        t.comprobar(not malos, f"contraste de los textos del mundo >= 4,5:1 en oscuro ({ruta}) {malos[:3]}")
    await t.ir("ajustes")
    await t.pg.select_option("select:has(option[value='oscuro'])", "auto")

    estado = await t.pg.evaluate("({xp: __ctx.estado.xp.total, intentos: __ctx.estado.intentos.length})")
    t.comprobar(estado["intentos"] > 0 and estado["xp"] > 0, "se registran intentos y XP")


async def principal(args) -> int:
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        print("Falta Playwright: pip install playwright && playwright install chromium")
        return 2
    srv, url = servidor()
    vista = {"width": 1280, "height": 900} if args.escritorio else {"width": 390, "height": 844}
    async with async_playwright() as p:
        chrome = shutil.which("google-chrome") or shutil.which("chromium")
        try:
            nav = await p.chromium.launch(args=["--no-sandbox"])
        except Exception:  # noqa: BLE001  (sin navegador de Playwright: usar Chrome del sistema)
            if not chrome:
                raise
            nav = await p.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
        pagina = await nav.new_page(viewport=vista)
        t = Prueba(pagina, url, not args.sin_capturas)
        pagina.on("pageerror", lambda e: t.errores.append(f"error JS: {e}"))
        pagina.on("console", lambda m: t.errores.append(f"consola: {m.text}")
                  if m.type == "error" and not any(r in m.text for r in RUIDO_ESPERADO) else None)
        pagina.on("dialog", lambda d: t.errores.append(f"diálogo nativo (usa confirmar()): {d.message}") or asyncio.ensure_future(d.dismiss()))
        try:
            await recorrido(t)
        except Exception as e:  # noqa: BLE001
            t.errores.append(f"excepción en el recorrido: {e}")
            await t.foto("99_fallo")
        await nav.close()
    srv.shutdown()
    for marca, paso in t.pasos:
        print(f"{marca} {paso}")
    if t.capturas:
        print(f"Capturas en {CAPTURAS}")
    if t.errores:
        print("\nERRORES:")
        for e in t.errores:
            print(f"  - {e}")
        return 1
    print("\nE2E correcto")
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--movil", action="store_true", help="390×844 (por defecto)")
    g.add_argument("--escritorio", action="store_true")
    ap.add_argument("--sin-capturas", action="store_true")
    sys.exit(asyncio.run(principal(ap.parse_args())))
