// Arranque, datos, navegación y contexto compartido por todas las vistas.
import { cargar, guardar, sumarXP, cargarPrivado, guardarPrivado, validarPrivado } from "./estado.js";
import { normalizar } from "./sesion.js";
import { estadisticasTemas } from "./maestria.js";
import { logrosNuevos, LOGROS } from "./rpg.js";
import { h, montar, toast } from "./ui.js";
import * as V from "./vistas.js";
import * as J from "./juego.js";
import { audioVista } from "./audio.js";
import { convocatoriaActiva } from "./oposicion.js";
import { papelVista } from "./papel.js";
import * as G from "./guardado.js";
import * as MV from "./mundovista.js";

const ctx = {
  estado: cargar(),
  demo: false,
  sesion: null,
  ultimoResultado: null,
  guardar() { guardar(this.estado); this.autoguardar(); },
  // Ordenador con archivo vinculado: la partida se reescribe sola unos segundos después de cada cambio
  vinculo: null, vinculoActivo: false, _temporizador: null,
  autoguardar(inmediato = false) {
    if (!this.vinculoActivo) return;
    clearTimeout(this._temporizador);
    const escribir = async () => {
      try {
        const texto = G.contenidoPartida(this.estado);
        await G.escribirEnArchivo(this.vinculo, texto);
        this.estado.ultimaCopia = Date.now();
        guardar(this.estado);
        V.cabecera(this);
      } catch {
        this.vinculoActivo = false;   // permiso caducado o archivo movido: el cofre pedirá reactivarlo
        V.cabecera(this);
      }
    };
    if (inmediato) escribir(); else this._temporizador = setTimeout(escribir, 4000);
  },
  get convId() { return convocatoriaActiva(this.convs, this.estado.perfil.grupo, this.estado.perfil.convocatoria); },
  get conv() { return this.convs[this.convId]; },
  stats(ahora = Date.now()) {
    return estadisticasTemas({ conv: this.conv, convId: this.convId, items: this.datos.todos, estado: this.estado, ahora });
  },
  ir(ruta) { if (location.hash === ruta) render(); else location.hash = ruta; }, // misma ruta: no hay hashchange
  // Sustituye el banco privado (o lo quita con []) y recalcula los datos sin recargar la página
  ponerPrivado(preguntas, persistir = true) {
    this.privadas = preguntas;
    if (persistir && !guardarPrivado(preguntas)) toast("No cabe en el almacenamiento del navegador: se usará solo en esta sesión", "aviso");
    const ids = new Set(this.banco.preguntas.map((p) => p.id));
    this.datos = normalizar([...this.banco.preguntas, ...preguntas.filter((p) => !ids.has(p.id))], this.tarjetas);
  },
  comprobarLogros() {
    const nuevos = logrosNuevos(this.estado, this.stats());
    for (const l of nuevos) {
      this.estado.logros[l.id] = Date.now();
      sumarXP(this.estado, 100, `logro:${l.id}`);
      toast(`${l.icono} Logro desbloqueado: ${l.nombre} (+100 XP)`, "exito");
    }
    if (nuevos.length) this.guardar();
    return nuevos;
  },
  LOGROS,
};

async function cargarJSON(carpeta, archivo) {
  const r = await fetch(`${carpeta}/${archivo}`, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${archivo}: ${r.status}`);
  return r.json();
}

async function cargarDatos() {
  for (const carpeta of ["datos", "datos-demo"]) {
    try {
      const [banco, tarjetas, convs, articulos] = await Promise.all(
        ["banco.json", "tarjetas.json", "convocatorias.json", "articulos.json"].map((f) => cargarJSON(carpeta, f)));
      if (!banco.preguntas?.length && carpeta === "datos") continue; // banco vacío: mejor la demo
      // privado.json solo existe en tu ordenador (lo genera /construir-banco con las importadas): nunca se publica
      const privado = carpeta === "datos" ? await cargarJSON(carpeta, "privado.json").catch(() => null) : null;
      // Esqueletos de tema para la prueba escrita (Scriptorium): opcionales
      const esqueletos = await cargarJSON(carpeta, "esqueletos.json").catch(() => null);
      return { banco, tarjetas, convs, articulos, privado, esqueletos, carpeta, demo: carpeta === "datos-demo" };
    } catch { /* probar la siguiente carpeta */ }
  }
  throw new Error("No hay datos. Ejecuta /construir-banco o python3 scripts/crear_demo.py");
}

const RUTAS = {
  inicio: MV.inicioMundo, estudiar: MV.gadirVista, lista: V.estudiar, ramas: V.ramasVista, misiones: V.misionesVista, liga: V.ligaVista,
  stats: V.statsVista, ajustes: V.ajustesVista, sesion: J.sesionVista, resultado: J.resultadoVista,
  audio: audioVista, papel: papelVista, elegir: V.elegirVista, mazmorra: V.mazmorraVista, mapa: V.mapaVista, guardar: V.cofreVista, scriptorium: V.scriptoriumVista, inspector: V.inspectorVista, duelo: V.dueloVista, grimorio: V.grimorioVista, tribunal: V.tribunalVista, runas: V.runasVista, encargo: V.encargoVista,
};

function render() {
  let [ruta, ...params] = (location.hash.replace(/^#\/?/, "") || "inicio").split("/");
  // Primera vez: elegir oposición (C1 o C2) antes de nada
  if (!ctx.estado.perfil.grupo && ruta !== "elegir") ruta = "elegir";
  const vista = RUTAS[ruta] || MV.inicioMundo;
  const main = document.getElementById("vista");
  try {
    montar(main, vista(ctx, params));
  } catch (e) {
    console.error(e);
    montar(main, h("div.tarjeta.error", h("h2", "Algo ha fallado"), h("p", String(e.message || e)),
      h("button.boton", { onclick: () => ctx.ir("#inicio") }, "Volver al inicio")));
  }
  document.body.classList.toggle("eligiendo", ruta === "elegir");
  document.body.dataset.ruta = RUTAS[ruta] ? ruta : "inicio";
  // «lista» y «mapa» (niebla) cuelgan de Gádir en el menú
  const enMenu = ruta === "lista" || ruta === "mapa" ? "estudiar" : ruta;
  for (const a of document.querySelectorAll("nav a")) a.classList.toggle("activa", a.getAttribute("href") === `#${enMenu}`);
  V.cabecera(ctx);
  window.scrollTo(0, 0);
}

// Tema claro/oscuro: «auto» sigue al sistema
export function aplicarTema(tema) {
  if (tema === "claro" || tema === "oscuro") document.documentElement.dataset.tema = tema;
  else delete document.documentElement.dataset.tema;
}
ctx.aplicarTema = aplicarTema;

function programarRecordatorio() {
  const p = ctx.estado.perfil;
  if (!("Notification" in window) || Notification.permission !== "granted" || !p.recordatorios?.diario) return;
  const [hh, mm] = (p.horaRecordatorio || "09:00").split(":").map(Number);
  const objetivo = new Date(); objetivo.setHours(hh, mm, 0, 0);
  const espera = objetivo - Date.now();
  if (espera > 0 && espera < 86400000) {
    setTimeout(async () => {
      const reg = await navigator.serviceWorker?.getRegistration();
      const opciones = { body: "Tu sesión diaria te espera. 10 minutos mantienen viva la racha.", icon: "icono.svg", tag: "diario" };
      if (reg) reg.showNotification("📚 Hora de estudiar", opciones); else new Notification("📚 Hora de estudiar", opciones);
    }, espera);
  }
}

async function iniciar() {
  try {
    const d = await cargarDatos();
    ctx.banco = d.banco;
    ctx.convs = d.convs.convocatorias;
    ctx.articulos = d.articulos.articulos || {};
    ctx.nombresNorma = d.articulos.nombres || {};
    if (d.articulos.particion) {
      const cargadas = {};
      ctx.cargarNorma = (norma) => (cargadas[norma] ||= cargarJSON(d.carpeta, `articulos/${norma}.json`)
        .then((x) => Object.assign(ctx.articulos, x.articulos)));
    }
    ctx.novedades = d.convs.novedades || [];
    ctx.tarjetas = d.tarjetas.tarjetas;
    ctx.esqueletos = d.esqueletos?.convocatorias || {};
    ctx.demo = d.demo;
    let privadas = cargarPrivado();
    if (d.privado) { try { privadas = validarPrivado(d.privado); } catch { /* privado.json vacío o dañado */ } }
    ctx.ponerPrivado(privadas, false);
  } catch (e) {
    montar(document.getElementById("vista"), h("div.tarjeta.error", h("h2", "No se han podido cargar los datos"), h("p", e.message)));
    return;
  }
  // Pedir al navegador que no borre el progreso (Safari en iPhone borra los datos de webs no instaladas sin usar unos días)
  ctx.instalada = matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
  ctx.persistente = false;
  navigator.storage?.persisted?.()
    .then((ya) => ya || navigator.storage.persist())
    .then((v) => { ctx.persistente = Boolean(v); })
    .catch(() => {});
  aplicarTema(ctx.estado.perfil.tema);
  // Archivo de guardado vinculado (ordenador): si el navegador conserva el permiso, el autoguardado sigue activo
  G.leerVinculo().then(async (v) => {
    if (!v) return;
    ctx.vinculo = v;
    ctx.vinculoActivo = (await G.permisoVinculo(v).catch(() => "denied")) === "granted";
    V.cabecera(ctx);
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") ctx.autoguardar(true); });
  window.addEventListener("hashchange", render);
  render();
  programarRecordatorio();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
}

window.__ctx = ctx; // para depurar desde la consola
iniciar();
