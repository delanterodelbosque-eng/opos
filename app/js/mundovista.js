// Vistas del mundo de Gádir: el mapa de regiones (inicio), la hoja de cada enclave y la ciudad de los modos.
// La lógica (qué región, qué niebla, qué edificio) está en mundo.js; los dibujos, en paisaje.js.
import { h, barra, pct, mostrarHoja, cerrarHoja } from "./ui.js";
import { iniciarSesion, idsMazmorra } from "./juego.js";
import { bloquesDe, xpHoy } from "./rpg.js";
import { campana } from "./misiones.js";
import { avisosHoy } from "./recordatorios.js";
import { vencidos } from "./fsrs.js";
import { inicioDia } from "./util.js";
import { erroresSeguros } from "./sesion.js";
import { progresoMazmorra, estadoJefe, PREGUNTAS_JEFE } from "./mazmorra.js";
import * as H from "./herramientas.js";
import * as G from "./guardado.js";
import * as V from "./vistas.js";
import * as M from "./mundo.js";
import * as P from "./progresion.js";
import * as C from "./consejos.js";
import * as PV from "./progresovista.js";
import { paisaje, iconoEnclave, spriteMundo, spriteEdificios, iconoEdificio, caminoRegion } from "./paisaje.js";

const reducido = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Ejecuta la acción de un edificio u objeto del mundo (ver mundo.edificios)
export function ejecutar(ctx, accion) {
  const i = accion.indexOf(":");
  const tipo = accion.slice(0, i), valor = accion.slice(i + 1);
  if (tipo === "ir") return ctx.ir(valor);
  if (tipo === "sesion") return iniciarSesion(ctx, valor);
  if (tipo === "simulacro") {
    const n = +valor;
    return iniciarSesion(ctx, "simulacro", { ejercicio: n, titulo: `Simulacro · ejercicio ${ctx.conv.ejercicios?.[n]?.id ?? n + 1}` });
  }
}

// Lugar en obras (modo Aventura): mismo botón, en gris, con el requisito en la etiqueta y la hoja de obras al tocarlo
function obra(ctx, id, opciones = {}) {
  const est = ctx.lugar ? ctx.lugar(id, opciones) : { abierto: true };
  if (est.abierto) return null;
  return { texto: P.textoRequisito(est.ev), corto: `🚧 En obras · ${est.ev.partes.filter((p) => !p.ok).map((p) => p.texto).join(" y ")}` };
}

function datosEdificios(ctx) {
  const ejercicios = (ctx.conv.ejercicios || []).map((e, i) => ({ ...e, i })).filter((e) => e.tipo === "test");
  return M.edificios({
    vencidos: vencidos(ctx.estado.fsrs).length, seguros: erroresSeguros(ctx.estado).size, ejercicios,
    hayCasos: ctx.datos.preguntas.some((p) => p.caso && p.temas?.[ctx.convId]?.length),
  });
}

function abrirHoja(ctx, e, region, origen) {
  const v = e.estado;
  const t = e.codigo;
  const pr = progresoMazmorra(ctx.estado.mazmorras?.[ctx.convId]?.[t]);
  const hayMazmorra = idsMazmorra(ctx, t).length > 0;
  const esq = ctx.esqueletos?.[ctx.convId]?.[t];
  const ir = (fn) => () => { cerrarHoja(false); fn(); };
  const titulo = `${t} · ${e.titulo}`;
  const idTitulo = `hoja-titulo-${t}`;
  mostrarHoja({ idTitulo, region: region.clave, origen, hijos: [
    h("h3", { id: idTitulo }, titulo),
    h("p.nota", `${region.icono} ${region.nombre} · ${e.tipo.emoji} ${e.tipo.nombre}`),
    h("ul.hoja-estado",
      h("li", h("strong", "Edificio: "), `${v.edificio} · nivel ${v.nivelNombre}`),
      h("li", h("strong", "Niebla: "), `${v.nieblaNombre} · ${e.total ? `${Math.min(e.vistos, e.total)} de ${e.total} preguntas vistas` : "sin preguntas todavía"}`),
      h("li", h("strong", "Farolillo: "), v.luz.nombre)),
    barra(v.cobertura, { etiqueta: `Cobertura del tema: ${pct(v.cobertura)}` }),
    h("div.hoja-acciones",
      h("button.boton", { disabled: !e.total, onclick: ir(() => iniciarSesion(ctx, "tema", { temas: [t], n: 15, titulo })) }, "📖 Estudiar el tema"),
      hayMazmorra && h("button.boton.secundario", { onclick: ir(() => ctx.ir(`#mazmorra/${t}`)),
        "aria-label": `Mazmorra del tema ${t}: ${pr.limpiada ? "limpiada, otra vuelta" : pr.hechas ? `${pr.hechas} de ${pr.total} preguntas` : "empezar"}` },
      pr.limpiada ? "🏆 Mazmorra limpiada" : pr.hechas ? `🏰 Mazmorra ${pr.hechas}/${pr.total}` : "🏰 Mazmorra del tema"),
      esq && h("button.boton.secundario", { onclick: ir(() => ctx.ir(`#runas/${t}`)) }, "🔮 Runas del tema (escribir de memoria)"),
      esq && h("button.boton.secundario", { onclick: ir(() => ctx.ir(`#tribunal/${t}`)) }, "🎙️ Lectura ante el Tribunal"),
      h("button.boton.secundario.cerrar-hoja", { onclick: () => cerrarHoja() }, "Cerrar"))] });
}

// Hoja «Tu día»: objetivo, cuenta atrás, avisos, campaña y el resto de información que antes eran tarjetas del inicio
function abrirTuDia(ctx, stats, origen, resumen) {
  const avisos = avisosHoy(ctx.estado, { instalada: ctx.instalada, persistente: ctx.persistente }).filter((a) => a.tipo !== "diario" && a.tipo !== "examen");
  const camp = campana(ctx.estado, stats, ctx.convId);
  mostrarHoja({ idTitulo: "hoja-tudia", region: "gadir", origen, hijos: [
    h("h3", { id: "hoja-tudia" }, "📋 Tu día"),
    h("p", resumen.objetivo), barra(resumen.fraccion, { clase: resumen.fraccion >= 1 ? "completa" : "", etiqueta: `Objetivo de hoy: ${resumen.hoy} de ${resumen.meta}` }),
    !ctx.estado.perfil.nombre && h("button.aviso", { onclick: () => { cerrarHoja(false); ctx.ir("#ajustes"); } }, "👋 ¡Bienvenido/a! Ponte un nombre y la fecha del examen en Ajustes"),
    avisos.length > 0 && h("div.avisos", avisos.map((a) => h("button.aviso", { class: a.nivel, onclick: () => { cerrarHoja(false); V.accion(ctx, a.accion); } }, a.texto))),
    camp.actual && h("button.boton.secundario", { onclick: () => { cerrarHoja(false); V.accion(ctx, `tema:${camp.actual.tema}`); } }, `⚔️ Campaña: ${camp.actual.tema} · ${camp.actual.titulo}`.slice(0, 80)),
    PV.tarjetaRiego(ctx, { compacta: true }),
    h("div.hoja-tarjetas", V.tuDia(ctx, stats)),
    h("div.hoja-acciones",
      h("button.boton.secundario", { onclick: () => { cerrarHoja(false); ctx.ir("#lista"); } }, "📋 Ver todos los temas en lista (sin mapa)"),
      h("button.boton.secundario.cerrar-hoja", { onclick: () => cerrarHoja() }, "Cerrar"))] });
}

// ---------- Mapa de regiones (un solo mapa continuo con un solo camino)
function enclaveBoton(ctx, e, r) {
  const v = e.estado;
  return h("button.enclave", {
    id: `enc-${e.codigo}`, class: `${v.niebla} ${v.nivel}`, style: `--dy:${e.dy}px;grid-column:${e.colV + 1};grid-row:${e.fila + 1}`, title: `${e.codigo} · ${e.titulo}`,
    "aria-label": M.etiquetaEnclave(e, r.region.nombre),
    onclick: (ev) => { ctx.ultimoLugar = e.codigo; abrirHoja(ctx, e, r.region, ev.currentTarget); },
  }, iconoEnclave(e, r.clave), h("span.enc-chip", e.codigo));
}

function portalGuardian(ctx, r, izquierda) {
  if (!r.bloqueId) return null;
  const bloque = bloquesDe(ctx.conv).find((b) => b.id === r.bloqueId);
  if (!bloque) return null;
  const conPreg = ctx.datos.preguntas.some((p) => !p.caso && p.temas?.[ctx.convId]?.some((t) => bloque.temas.includes(t)));
  if (!conPreg) return null;
  const j = estadoJefe(ctx.estado, ctx.convId, bloque.id);
  const g = r.region.guardian;
  const sello = C.selloVivo(j.derrotado, ctx.progreso().arb.ramas.find((x) => x.id === bloque.id));
  if (sello.estado === "empanado") return h("button.portal.empanado", { class: izquierda ? "izq" : "",
    "aria-label": `Sello del guardián empañado: se te marchitan ${sello.temas.join(", ")}. Pulirlo con 10 preguntas de esos temas`,
    onclick: () => iniciarSesion(ctx, "tema", { temas: sello.temas, n: 10, titulo: `🌫️ Pulir el sello · ${bloque.nombre}` }) },
  h("span.portal-icono", g.icono), h("span.portal-texto", "🌫️ Sello empañado"));
  const nombre = `${g.nombre[0].toUpperCase()}${g.nombre.slice(1)}`;
  const o = obra(ctx, "guardian", { bloque: bloque.id });
  if (o) return h("button.portal.en-obras", { class: izquierda ? "izq" : "", "aria-disabled": "true", title: o.texto,
    "aria-label": `Portal del guardián de ${bloque.nombre}, en obras. ${o.texto}`, onclick: (ev) => ctx.obras("guardian", ev.currentTarget, { bloque: bloque.id }) },
  h("span.portal-icono", "🚧"), h("span.portal-texto", "Portal en obras"));
  return h("button.portal", {
    class: izquierda ? "izq" : "",
    title: j.derrotado ? "Jefe vencido: puedes repetirlo" : `Jefe del bloque con ${g.nombre}: mini-examen con la puntuación real`,
    "aria-label": j.derrotado ? `Jefe del bloque vencido. ${nombre} te ha dado su sello. Repetir el mini-examen` : `Jefe del bloque: ${nombre} guarda el portal. Mini-examen de ${bloque.nombre} con la puntuación real`,
    onclick: () => iniciarSesion(ctx, "jefe", { temas: bloque.temas, n: PREGUNTAS_JEFE, bloque: bloque.id, ejercicio: 0, titulo: `👹 Jefe · ${bloque.nombre}` }),
  }, h("span.portal-icono", g.icono), h("span.portal-texto", j.derrotado ? "⚔️ Jefe vencido" : "Jefe del bloque"));
}

function regionDOM(ctx, r, camino, prev, siguiente) {
  const trazo = M.trazarCamino(r.enclaves, {
    entradaX: camino.x, hechoEntrada: r.enclaves[0].vistos > 0,
    hechoSalida: Boolean(siguiente && siguiente.enclaves[0].vistos > 0 && r.enclaves.at(-1).vistos > 0),
  });
  camino.x = trazo.salidaX;
  const izq = trazo.salidaX > 200;
  return h("section.region", { id: `region-${r.clave}`, "data-region": r.clave, class: r.completa ? "completa" : "", style: `--prev:var(--${prev}-tierra)`, "aria-labelledby": `region-t-${r.clave}` },
    h("div.region-cab", paisaje(r.clave),
      h("h3.region-titulo", { id: `region-t-${r.clave}` }, `${r.region.icono} ${r.region.nombre}`),
      h("p.region-sub", { title: r.region.frase }, `${r.bloqueIcono} ${r.bloqueNombre} · ${pct(r.cobertura)} visto${r.completa ? " · 🌈 dominada" : ""}`)),
    h("div.enclaves", { style: `height:${trazo.alto}px` }, caminoRegion(trazo.tramos, trazo.alto), r.enclaves.map((e) => enclaveBoton(ctx, e, r)), portalGuardian(ctx, r, izq)));
}

function irARegion(clave) {
  document.getElementById(`region-${clave}`)?.scrollIntoView({ behavior: reducido() ? "auto" : "smooth", block: "start" });
}

// Plaza de entrada: Gádir, el Campamento, el cofre y los demás apartados, como lugares del mapa
function plaza(ctx, edif, nVenc, regiones) {
  const st = G.estadoGuardado(ctx.estado, { vinculado: ctx.vinculoActivo });
  const lista = M.lugares(edif, { guardado: G.TEXTO_NIVEL[st.nivel].texto });
  const sub = (x) => (x.id === "pozo" ? `Repaso · ${nVenc}` : x.modo);
  return h("section.region.plaza", { "data-region": "gadir", "aria-labelledby": "plaza-t" },
    h("div.region-cab.corta", paisaje("gadir"), h("h3.region-titulo", { id: "plaza-t" }, "🏙️ Gádir y el Campamento")),
    h("div.rejilla-lugares", lista.map((x) => {
      const o = obra(ctx, x.id);
      if (o) return h("button.lugar.en-obras", { "aria-disabled": "true", title: o.texto, "aria-label": `${x.nombre}: ${x.modo}, en obras. ${o.texto}`, onclick: (ev) => ctx.obras(x.id, ev.currentTarget) },
        iconoEdificio(x.forma, 40), h("strong", x.nombre), h("small", "🚧 En obras"));
      return h("button.lugar", { class: x.id === "cofre" ? st.nivel : "", onclick: () => ejecutar(ctx, x.accion), title: x.desc, "aria-label": `${x.nombre}: ${x.modo}. ${x.desc}` },
        iconoEdificio(x.forma, 40), h("strong", x.nombre), h("small", sub(x)));
    })),
    h("div.chips-region", { role: "group", "aria-label": "Viajar a una región" },
      regiones.map((r) => h("button.chip-region", { "aria-label": `Ir a ${r.region.nombre}`, title: r.region.nombre, onclick: () => irARegion(r.clave) }, r.region.icono))));
}

// Pieza flotante «Hoy»: bocadillo del guía con Continuar, objetivo y cuenta atrás
function hoyFlotante(ctx, stats) {
  const hoy = ctx.estado.intentos.filter((i) => i.t >= inicioDia() && i.ok !== null).length;
  const meta = ctx.estado.perfil.objetivoDiario || 30;
  const nVenc = vencidos(ctx.estado.fsrs).length;
  const camp = campana(ctx.estado, stats, ctx.convId);
  const sinPisar = Object.values(stats).filter((s) => s.total && !s.vistos).map((s) => s.codigo);
  const dest = M.destinoContinuar({ vencidos: nVenc, tema: camp.actual?.tema ?? null, sinPisar });
  const plan = ctx.estado.perfil.fechaExamen ? H.planExamen(ctx.estado.perfil.fechaExamen, Object.values(stats)) : null;
  const luna = plan && !plan.pasado ? `🌙 ${plan.dias} día${plan.dias === 1 ? "" : "s"} para el examen · ${plan.fase.nombre}` : "🌙 Sin fecha de examen";
  const tituloDe = (c) => `${c} · ${stats[c]?.titulo ?? ""}`;
  let icono, texto, fn;
  if (dest.tipo === "repaso") { icono = "🪣"; texto = `Pozo: ${nVenc} repaso${nVenc === 1 ? "" : "s"}`; fn = () => iniciarSesion(ctx, "repaso"); }
  else if (dest.tipo === "tema") { icono = "🧭"; texto = `${camp.actual ? "Campaña" : "Sin pisar"}: ${tituloDe(dest.tema)}`; fn = () => V.accion(ctx, `tema:${dest.tema}`); }
  else { icono = "🏙️"; texto = "Elige cómo estudiar hoy en Gádir"; fn = () => ctx.ir("#estudiar"); }
  const hayAvisos = avisosHoy(ctx.estado, { instalada: ctx.instalada, persistente: ctx.persistente }).some((a) => a.tipo !== "diario" && a.tipo !== "examen");
  const resumen = { hoy, meta, fraccion: hoy / meta, objetivo: `🎯 Objetivo de hoy: ${hoy}/${meta} preguntas · ${xpHoy(ctx.estado)} XP · ${luna}` };
  return h("div.hoy-flotante",
    h("button.continuar", { onclick: fn }, h("span.continuar-icono", icono),
      h("span.continuar-texto", h("strong", "Continuar"), h("small", texto), h("small.luna", luna))),
    h("button.hoy-info", { "aria-label": `Tu día: ${hoy} de ${meta} preguntas hoy${hayAvisos ? ", con avisos" : ""}`, onclick: (ev) => abrirTuDia(ctx, stats, ev.currentTarget, resumen) },
      h("span", "🎯"), h("strong", `${hoy}/${meta}`), hayAvisos && h("span.punto-aviso", { "aria-hidden": "true" }, "🔔")));
}

// Inicio = el mundo: un solo mapa continuo y vertical
export function inicioMundo(ctx) {
  const stats = ctx.stats();
  const mundo = M.disposicion(bloquesDe(ctx.conv), stats);
  const nVenc = vencidos(ctx.estado.fsrs).length;
  const edif = datosEdificios(ctx);
  if (ctx.ultimoLugar) {
    const id = ctx.ultimoLugar;
    ctx.ultimoLugar = null;
    requestAnimationFrame(() => document.getElementById(`enc-${id}`)?.scrollIntoView({ block: "center" }));
  }
  const camino = { x: null };
  return h("div.mundo", { role: "region", "aria-label": "Mapa del mundo de Gádir: una región por bloque del temario y un enclave por tema" },
    spriteMundo(), spriteEdificios(),
    ctx.demo && h("div.aviso-demo", "🧪 Modo demostración: 14 preguntas de ejemplo. Con tu banco real (/construir-banco) desaparece este aviso."),
    hoyFlotante(ctx, stats),
    plaza(ctx, edif, nVenc, mundo.regiones),
    mundo.regiones.map((r, i) => regionDOM(ctx, r, camino, i ? mundo.regiones[i - 1].clave : "gadir", mundo.regiones[i + 1])),
    h("div.fin-mapa", h("button.boton.secundario", { onclick: () => ctx.ir("#lista") }, "📋 Ver todos los temas en lista (sin mapa)")));
}

// ---------- Gádir: los modos como edificios (la lista de siempre está en #lista)
export function gadirVista(ctx) {
  const edif = datosEdificios(ctx);
  return h("div.gadir",
    h("h2", "🏙️ Gádir · Modos de estudio"),
    spriteEdificios(),
    h("div.region-cab.ciudad", { "data-region": "gadir" }, paisaje("gadir")),
    h("p.nota", "La ciudad de los modos de estudio. Cada edificio es un modo: su nombre de siempre va destacado debajo."),
    M.ZONAS.map((zona) => {
      const lista = edif.filter((x) => x.zona === zona);
      if (!lista.length) return null;
      return h("section.zona", { "data-zona": M.ZONAS.indexOf(zona), "aria-labelledby": `zona-${zona.replace(/\s/g, "")}` },
        h("h3", { id: `zona-${zona.replace(/\s/g, "")}` }, zona),
        h("div.ciudad-rejilla", lista.map((x) => {
          const o = obra(ctx, x.id);
          return h("button.edificio", o
            ? { class: "en-obras", "aria-disabled": "true", "aria-label": `${x.nombre}: ${x.modo}, en obras. ${o.texto}`, onclick: (ev) => ctx.obras(x.id, ev.currentTarget) }
            : { "aria-label": `${x.nombre}: ${x.modo}. ${x.desc}`, onclick: () => ejecutar(ctx, x.accion) },
          iconoEdificio(x.forma),
          h("span.edif-texto", h("small.edif-nombre", `${x.icono} ${x.nombre}`), h("strong.edif-modo", x.modo), h("small.edif-desc", o ? o.corto : x.desc)));
        })));
    }),
    h("div.tarjeta.por-tema",
      h("h3", "Por tema"),
      h("p.nota", "Cada tema es un enclave del mapa del mundo (estudiarlo, mazmorra, runas). También puedes verlos en lista."),
      h("div.fila", h("button.boton", { onclick: () => ctx.ir("#inicio") }, "🗺️ Abrir el mapa del mundo"),
        h("button.boton.secundario", { onclick: () => ctx.ir("#lista") }, "📋 Ver todo en lista"))));
}
