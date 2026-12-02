// Sesiones de preguntas (test, repaso, tarjetas, relámpago, simulacro, supuesto, reto), corrección y resultados.
import { h, montar, toast, barra, copiar, num, pct, confirmar, duracion } from "./ui.js";
import { seleccionar, responder, MODOS } from "./sesion.js";
import { puntuar, analizarEstrategia } from "./puntuacion.js";
import { resaltar } from "./articulos.js";
import { sumarXP } from "./estado.js";
import { abrirMazmorra, salaActual, progresoMazmorra, avanzarMazmorra, reiniciarMazmorra, registrarJefe } from "./mazmorra.js";
import { codigoResultado, registrarResultado } from "./liga.js";
import { botonEscuchar, textoPregunta, paraOir } from "./audio.js";
import { estadoGuardado } from "./guardado.js";
import { guardarAhora } from "./vistas.js";
import { bloquesDe } from "./rpg.js";
import { hayFranja, lugarDeSesion } from "./mundo.js";
import { franjaBioma } from "./paisaje.js";
import { LUGAR_DE_MODO } from "./progresion.js";

const DIFERIDOS = new Set(["simulacro", "reto", "jefe"]);

// Preguntas de una mazmorra: todas las del tema salvo las de supuesto práctico
export const idsMazmorra = (ctx, tema) => ctx.datos.preguntas.filter((p) => !p.caso && p.temas?.[ctx.convId]?.includes(tema)).map((p) => p.id);

export function iniciarSesion(ctx, modo, opciones = {}) {
  // Modo Aventura: los modos que aún están en obras enseñan su requisito en vez de empezar
  const lugar = LUGAR_DE_MODO[modo];
  if (lugar && ctx.lugar && !ctx.lugar(lugar, { bloque: opciones.bloque }).abierto) return ctx.obras(lugar, null, { bloque: opciones.bloque });
  let mazmorra = null;
  if (modo === "mazmorra") {
    // Todas las preguntas del tema (sin supuestos), en salas; se reanuda donde se dejó
    const ids = idsMazmorra(ctx, opciones.tema);
    const m = abrirMazmorra(ctx.estado, ctx.convId, opciones.tema, ids);
    if (opciones.reiniciar || (m.limpiada && !salaActual(m).length)) reiniciarMazmorra(ctx.estado, ctx.convId, opciones.tema);
    const pr = progresoMazmorra(m);
    opciones = { ...opciones, sala: salaActual(m), titulo: `🏰 ${opciones.tema} · Sala ${pr.sala}/${pr.salas}` };
    mazmorra = { tema: opciones.tema };
    ctx.guardar();
  }
  const items = opciones.lista || seleccionar(modo, { datos: ctx.datos, conv: ctx.conv, convId: ctx.convId, estado: ctx.estado, ...opciones });
  if (!items.length) {
    toast(modo === "repaso" ? "No tienes repasos pendientes: ¡al día!" : "Todavía no hay preguntas para esto.", "aviso");
    return;
  }
  const ej = ctx.conv.ejercicios?.[opciones.ejercicio || 0] || {};
  let limiteMs = null;
  if (modo === "relampago") limiteMs = 60000;
  if (modo === "simulacro" || modo === "jefe") limiteMs = Math.round(((ej.minutos || 60) * 60000 * items.length) / (ej.preguntas || items.length));
  if (modo === "reto") limiteMs = Math.round((items.length / 50) * 60 * 60000);
  ctx.sesion = {
    modo, items, i: 0, respuestas: [], inicio: Date.now(), limiteMs, ejercicio: ej, ejIndice: opciones.ejercicio || 0,
    reto: opciones.reto || null, temas: opciones.temas || (opciones.tema ? [opciones.tema] : null), titulo: opciones.titulo || MODOS[modo], mazmorra, bloque: opciones.bloque || null, dudo: false, feedback: null, tPregunta: Date.now(), xp: 0,
  };
  ctx.ir("#sesion");
}

// Simulacro hecho en papel: se corrige con el mismo camino que un simulacro en pantalla
export function corregirPapel(ctx, items, letras, ejIndice = 0) {
  ctx.sesion = {
    modo: "simulacro", items, i: 0, respuestas: letras.map((l) => ({ letra: l || null, dudo: false, ms: 0 })),
    inicio: Date.now(), limiteMs: null, ejercicio: ctx.conv.ejercicios?.[ejIndice] || {}, ejIndice,
    titulo: "Simulacro en papel", xp: 0, feedback: null, dudo: false, tPregunta: Date.now(),
  };
  terminar(ctx);
}

// ---------- Explicación al fallar: por qué, la correcta y el artículo literal
export function panelExplicacion(ctx, item, letra) {
  const ok = letra === item.correcta;
  const porQue = letra && !ok ? item.explicacion_opciones?.[letra] : null;
  return h("div.explicacion",
    letra && !ok && h("div.bloque-exp.mal",
      h("strong", `Marcaste ${letra.toUpperCase()}) `), item.opciones[letra],
      h("p", porQue ? `❌ Por qué no: ${porQue}` : "❌ Esta opción no coincide con lo que dice la ley.")),
    !letra && h("div.bloque-exp.blanco", h("strong", "La dejaste en blanco.")),
    h("div.bloque-exp.bien", h("strong", `Correcta: ${item.correcta.toUpperCase()}) `), item.opciones[item.correcta],
      item.explicacion && h("p", `✅ ${item.explicacion}`)),
    item.origen === "importada"
      ? h("p.fuente.no-oficial", `📒 No oficial · ${item.fuente?.nombre || "banco privado"} · clave comprobada con la ley`)
      : item.fuente?.organismo && h("p.fuente", `📄 Pregunta oficial · ${item.fuente.organismo} ${item.fuente.anio || ""}`,
        item.tambien_en?.length ? ` · también cayó en ${[...new Set(item.tambien_en.map((o) => `${o.organismo} ${o.anio || ""}`.trim()))].join(", ")}` : ""),
    ...(item.bloques || []).map((clave) => panelArticulo(ctx, clave, item, ok)),
    botonReportar(ctx, item));
}

const fechaCorte = (f) => (f && f.length >= 8 ? `${f.slice(6, 8)}/${f.slice(4, 6)}/${f.slice(0, 4)}` : f);

export function panelArticulo(ctx, clave, item, plegado = false) {
  const art = ctx.articulos?.[clave];
  if (!art) {
    // Banco grande: los artículos van en un archivo por norma y se cargan la primera vez que hacen falta
    if (ctx.cargarNorma) {
      const hueco = h("p.nota", "Cargando el artículo…");
      ctx.cargarNorma(clave.split(":")[0])
        .then(() => hueco.isConnected && hueco.replaceWith(panelArticulo(ctx, clave, item, plegado)))
        .catch(() => { hueco.textContent = "No se ha podido cargar el artículo (¿sin conexión?)."; });
      return hueco;
    }
    return h("p.nota", `Artículo ${clave} no disponible en los datos.`);
  }
  // Si tu convocatoria fija la normativa a otra fecha y el artículo cambió, se muestra la redacción que vale para ti
  const suya = art.por_convocatoria?.[ctx.convId];
  const texto = suya ? suya.texto : art.texto;
  const frases = resaltar(texto, { respuesta: item.opciones?.[item.correcta] || item.respuesta || "", enunciado: item.enunciado });
  const cuerpo = suya?.no_existia
    ? h("p.aviso.medio", "Este artículo no existía en la fecha de la normativa de tu convocatoria.")
    : h("div.articulo-texto", frases.map((f) => (f.destacada ? h("p", h("mark", f.texto)) : h("p", f.texto))));
  const version = suya ? ` · redacción vigente a ${fechaCorte(ctx.conv.fecha_corte)} (la de tu convocatoria)`
    : art.version === "demo" ? " · texto DEMO" : art.version ? ` · versión ${art.version}` : "";
  const cab = h("div.articulo-cab", h("span", "📖 "), h("strong", art.norma_nombre), h("span", ` · ${art.titulo}`),
    version && h("span.version", version));
  const caido = art.examenes > 0 && h("p.nota.caido", art.examenes === 1
    ? `🎯 Este artículo ya ha caído en 1 examen oficial${art.ultimo_examen ? ` (${art.ultimo_examen})` : ""}.`
    : `🔥 Este artículo ha caído en ${art.examenes} exámenes oficiales${art.ultimo_examen ? ` (el último, en ${art.ultimo_examen})` : ""}: los tribunales lo repiten.`);
  return h("details.articulo", { open: !plegado }, h("summary", plegado ? "Ver el artículo literal" : "Artículo literal"),
    cab, caido, suya && h("p.nota", "⚠️ La redacción actual es distinta; en tu examen vale esta."), cuerpo,
    h("div.acciones-articulo", botonEscuchar(() => paraOir(`${art.titulo}. ${texto}`), "🔊 Escuchar"),
      art.url && h("a.enlace", { href: art.url, target: "_blank", rel: "noopener" }, "Abrir el original ↗")));
}

function botonReportar(ctx, item) {
  const caja = h("div.reportar");
  const abrir = () => {
    const texto = h("textarea", { rows: 2, placeholder: "¿Qué crees que está mal? (p. ej. «la c también es correcta según el art. 30.4»)" });
    montar(caja, texto, h("button.boton.secundario", {
      onclick: () => {
        ctx.estado.reportes.push({ id: item.id, motivo: texto.value.trim() || "sin motivo", fecha: new Date().toISOString().slice(0, 10) });
        ctx.guardar();
        montar(caja, h("p.nota", "✅ Reportada. Se revisará al importar tu progreso en el proyecto (/importar-reportes)."));
      },
    }, "Enviar reporte"));
  };
  montar(caja, h("button.enlace-boton", { onclick: abrir }, "⚑ Reportar un error en esta pregunta"));
  return caja;
}

// ---------- Vista de sesión
export function sesionVista(ctx) {
  const s = ctx.sesion;
  if (!s) return h("div.tarjeta", h("p", "No hay ninguna sesión en curso."), h("button.boton", { onclick: () => ctx.ir("#estudiar") }, "Elegir qué estudiar"));
  const cont = h("div.sesion");
  const pintar = () => montar(cont, construir(ctx, pintar));
  pintar();
  clearInterval(s.reloj);
  s.reloj = setInterval(() => {
    if (!cont.isConnected) return clearInterval(s.reloj);
    const r = cont.querySelector(".reloj");
    if (!s.limiteMs) { if (r) r.textContent = formatear(Date.now() - s.inicio); return; }
    const resta = s.limiteMs - (Date.now() - s.inicio);
    if (r) { r.textContent = formatear(Math.max(0, resta)); r.classList.toggle("urgente", resta < Math.min(60000, s.limiteMs * 0.1)); }
    if (resta <= 0) { clearInterval(s.reloj); toast("⏰ ¡Tiempo!"); terminar(ctx); }
  }, 250);
  return cont;
}

const formatear = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;

function construir(ctx, pintar) {
  const s = ctx.sesion;
  const item = s.items[s.i];
  const diferido = DIFERIDOS.has(s.modo);
  const elegida = diferido ? s.respuestas[s.i]?.letra : s.feedback?.letra;
  const cabecera = h("div.sesion-cab",
    h("button.icono", { "aria-label": "Salir", onclick: async () => { if (await confirmar("¿Salir de la sesión? Se guardará lo respondido.", { si: "Salir" })) terminar(ctx); } }, "✕"),
    h("span.titulo-sesion", s.titulo),
    h("span.contador", `${s.i + 1}/${s.items.length}`),
    !s.mazmorra && h("span.reloj", "0:00")); // en la mazmorra no hay cronómetro: el tiempo se apunta solo
  const progreso = barra((s.i + (s.feedback ? 1 : 0)) / s.items.length, { clase: "fina" });

  const elegir = (letra) => {
    if (s.feedback) return;
    const ms = Date.now() - s.tPregunta;
    if (diferido) {
      s.respuestas[s.i] = { letra, dudo: s.dudo, ms };
      s.dudo = false;
      if (s.i < s.items.length - 1) { s.i++; s.tPregunta = Date.now(); }
      pintar();
      return;
    }
    // «No lo sé» cuenta como fallo para el repaso espaciado y las estadísticas (es lo honesto)
    const r = responder(ctx.estado, item, { letra: letra ?? "-", dudo: s.dudo, ms, modo: s.modo, convId: ctx.convId });
    s.respuestas[s.i] = { letra, dudo: s.dudo, ms, ok: r.ok };
    s.xp += r.xp;
    ctx.guardar();
    if (s.modo === "relampago") {
      toast(r.ok ? `✅ +${r.xp}` : `❌ Era la ${item.correcta.toUpperCase()}`, r.ok ? "exito" : "error");
      siguiente(ctx, pintar);
      return;
    }
    s.feedback = { letra, ok: r.ok, xp: r.xp };
    pintar();
  };

  const opciones = h("div.opciones", Object.entries(item.opciones).map(([letra, texto]) => {
    let estado = "";
    if (s.feedback) estado = letra === item.correcta ? "correcta" : letra === s.feedback.letra ? "incorrecta" : "apagada";
    else if (elegida === letra) estado = "elegida";
    return h("button.opcion", { class: estado, onclick: () => elegir(letra), disabled: Boolean(s.feedback) },
      h("span.letra", letra.toUpperCase()), h("span", texto));
  }));

  const pregunta = h("div.tarjeta.pregunta",
    item.caso && h("details.caso", { open: s.i === 0 || item.caso.id !== s.items[s.i - 1]?.caso?.id },
      h("summary", "📂 Supuesto práctico"), h("p", item.caso.texto)),
    item.tipo === "tarjeta" && h("p.etiqueta", `🧩 Completa el texto literal (${item.tipoHueco})`),
    h("p.enunciado", item.enunciado),
    opciones,
    !diferido && botonEscuchar(() => textoPregunta(item, { conOpciones: item.tipo !== "tarjeta" }), "🔊 Leer en voz alta"),
    !s.feedback && s.modo !== "relampago" && h("div.acciones-pregunta",
      h("label.dudo", h("input", { type: "checkbox", checked: s.dudo, onchange: (e) => { s.dudo = e.target.checked; } }), " 🤔 Dudo"),
      diferido && h("button.boton.secundario", { onclick: () => { s.respuestas[s.i] = { letra: null, dudo: false, ms: Date.now() - s.tPregunta }; if (s.i < s.items.length - 1) s.i++; pintar(); } }, "Dejar en blanco"),
      !diferido && h("button.boton.secundario", { onclick: () => elegir(null) }, "No lo sé")));

  const pie = diferido
    ? h("div.navegacion",
      h("button.boton.secundario", { disabled: s.i === 0, onclick: () => { s.i--; pintar(); } }, "◀ Anterior"),
      h("span.nota", `${s.respuestas.filter((r) => r?.letra).length} respondidas`),
      s.i < s.items.length - 1
        ? h("button.boton.secundario", { onclick: () => { s.i++; s.tPregunta = Date.now(); pintar(); } }, "Siguiente ▶")
        : h("button.boton", { onclick: async () => { if (await confirmar("¿Entregar el examen? Las que no hayas contestado contarán en blanco.", { si: "Entregar" })) terminar(ctx); } }, "Entregar"))
    : null;

  const feedback = s.feedback && h("div.tarjeta.feedback", { class: s.feedback.ok ? "ok" : "ko" },
    h("h3", s.feedback.ok ? `✅ ¡Correcto! +${s.feedback.xp} XP` : s.feedback.letra ? "❌ Incorrecto" : "⏭️ Sin responder"),
    panelExplicacion(ctx, item, s.feedback.letra),
    h("button.boton.ancho", { onclick: () => siguiente(ctx, pintar) }, s.i < s.items.length - 1 ? "Siguiente →" : "Ver resultado"));

  // Franja de paisaje del mundo (decorativa, arriba): solo en estudio por tema, bloque o mazmorra; nunca en simulacro, jefe ni relámpago
  const lugar = hayFranja(s.modo, ctx.estado.perfil) ? lugarDeSesion(bloquesDe(ctx.conv), s.temas) : null;
  const franja = lugar && franjaBioma(lugar.region, `${lugar.region.nombre} · ${lugar.tema}`, (s.i + (s.feedback ? 1 : 0)) / s.items.length, s.feedback ? (s.feedback.ok ? "ok" : "ko") : null);
  return [cabecera, progreso, franja, pregunta, feedback, pie];
}

function siguiente(ctx, pintar) {
  const s = ctx.sesion;
  s.feedback = null;
  s.dudo = false;
  if (s.i >= s.items.length - 1) return terminar(ctx);
  s.i++;
  s.tPregunta = Date.now();
  pintar();
}

function terminar(ctx) {
  const s = ctx.sesion;
  if (!s || s.terminado) return;
  s.terminado = true;
  clearInterval(s.reloj);
  const ahora = Date.now();
  const res = { modo: s.modo, titulo: s.titulo, items: [], respuestas: [], xp: s.xp, logros: [] };
  if (DIFERIDOS.has(s.modo)) {
    s.items.forEach((item, i) => {
      const r = s.respuestas[i] || { letra: null, dudo: false, ms: 0 };
      const out = responder(ctx.estado, item, { letra: r.letra, dudo: r.dudo, ms: r.ms, modo: s.modo, convId: ctx.convId, diferido: true, ahora });
      res.items.push(item);
      res.respuestas.push({ ...r, ok: out.ok });
    });
    const ej = s.modo === "simulacro" || s.modo === "jefe" ? s.ejercicio : { puntuacion: { acierto: 0.2, error: -0.05 }, escala: [0, 10], nota_minima: 5, estrategia: s.ejercicio.estrategia };
    res.puntuacion = puntuar(res.respuestas, ej);
    res.analisis = analizarEstrategia(res.respuestas, ej);
    res.xp += sumarXP(ctx.estado, res.puntuacion.aciertos * 10 + 100 + Math.round(res.puntuacion.nota * 20), s.modo, ahora);
    if (s.modo === "simulacro") {
      ctx.estado.simulacros.push({ t: ahora, conv: ctx.convId, ejercicio: s.ejIndice, n: s.items.length, nota: res.puntuacion.nota,
        aciertos: res.puntuacion.aciertos, fallos: res.puntuacion.fallos, blancos: res.puntuacion.blancos, aprobado: res.puntuacion.aprobado,
        ganoArriesgando: res.analisis.dudas > 0 && res.analisis.real.nota > res.analisis.sinDudas.nota });
    }
    if (s.modo === "jefe" && s.bloque) {
      const j = registrarJefe(ctx.estado, ctx.convId, s.bloque, res.puntuacion, ahora);
      res.jefe = { derrotado: res.puntuacion.aprobado, primeraVez: j.derrotado === ahora, mejor: j.mejor };
    }
    if (s.modo === "reto" && s.reto) {
      const codigo = codigoResultado(s.reto, ctx.estado.perfil.nombre, { ...res.puntuacion, ms: ahora - s.inicio });
      registrarResultado(ctx.estado, codigo);
      res.retoCodigo = codigo;
      res.retoSemilla = s.reto.s;
    }
  } else {
    s.items.forEach((item, i) => { if (s.respuestas[i]) { res.items.push(item); res.respuestas.push(s.respuestas[i]); } });
    if (s.mazmorra) {
      const m = ctx.estado.mazmorras?.[ctx.convId]?.[s.mazmorra.tema];
      if (m) {
        const pr = avanzarMazmorra(m, s.respuestas, ahora);
        res.mazmorra = { tema: s.mazmorra.tema, ...pr };
        // Botín: limpiar una mazmorra entera da un premio grande, una vez por vuelta
        if (pr.acabada && m.limpiada === ahora) res.xp += sumarXP(ctx.estado, 50 + Math.round(150 * (pr.acierto || 0)), "mazmorra", ahora);
      }
    }
  }
  const aciertos = res.respuestas.filter((r) => r.ok).length;
  ctx.estado.sesiones.push({ t: ahora, modo: s.modo, n: res.respuestas.length, aciertos, fallos: res.respuestas.filter((r) => r.ok === false).length, ms: ahora - s.inicio });
  ctx.guardar();
  res.logros = ctx.comprobarLogros();
  ctx.ultimoResultado = res;
  ctx.sesion = null;
  ctx.ir("#resultado");
}

// ---------- Resultado
// Tras cada sesión, si la partida lleva días sin guardar, un botón directo (un toque)
function avisoGuardar(ctx) {
  const st = estadoGuardado(ctx.estado, { vinculado: ctx.vinculoActivo });
  if (st.nivel === "ok" || st.nivel === "nuevo") return null;
  return h("div.tarjeta.aviso-guardar", { class: st.nivel },
    h("p", st.nivel === "urgente" ? "🔴 Llevas tiempo sin guardar la partida. Hazlo ahora: es un toque." : "🟡 Buen momento para guardar la partida."),
    h("button.boton", { onclick: async (e) => { if (await guardarAhora(ctx)) e.target.closest(".aviso-guardar")?.remove(); } }, "💾 Guardar partida"));
}

export function resultadoVista(ctx) {
  const r = ctx.ultimoResultado;
  if (!r) return h("div.tarjeta", h("p", "Aún no hay resultados."), h("button.boton", { onclick: () => ctx.ir("#inicio") }, "Inicio"));
  const aciertos = r.respuestas.filter((x) => x.ok).length;
  const fallos = r.respuestas.filter((x) => x.ok === false).length;
  const blancos = r.respuestas.length - aciertos - fallos;
  const porTema = {};
  r.items.forEach((it, i) => {
    for (const t of it.temas?.[ctx.convId] || []) {
      const p = (porTema[t] ||= [0, 0]);
      p[1]++;
      if (r.respuestas[i].ok) p[0]++;
    }
  });
  const malas = r.items.map((it, i) => ({ it, r: r.respuestas[i] })).filter((x) => x.r.ok !== true);
  return h("div",
    h("div.tarjeta.resumen",
      h("h2", r.titulo),
      r.puntuacion
        ? [h("div.nota-grande", { class: r.puntuacion.aprobado ? "aprobado" : "suspenso" }, num(r.puntuacion.nota, 2)),
          h("p.centro", r.puntuacion.aprobado ? "✅ Aprobado" : `❌ Por debajo del ${num(r.puntuacion.minima, 0)}`)]
        : h("div.nota-grande", `${aciertos}/${r.respuestas.length}`),
      h("div.cifras", h("span.ok", `✅ ${aciertos}`), h("span.ko", `❌ ${fallos}`), h("span", `⬜ ${blancos}`), h("span.xp", `⭐ +${r.xp} XP`)),
      r.logros?.length > 0 && h("p", r.logros.map((l) => `${l.icono} ${l.nombre}`).join(" · "))),
    avisoGuardar(ctx),
    r.mazmorra && h("div.tarjeta.mazmorra-fin",
      r.mazmorra.acabada
        ? [h("h3", `🏆 ¡Mazmorra ${r.mazmorra.tema} limpiada!`), h("p", `Has recorrido las ${r.mazmorra.total} preguntas del tema con un ${pct(r.mazmorra.acierto || 0)} de aciertos.`),
          h("p", `⏱️ Tiempo de la vuelta: ${duracion(r.mazmorra.tiempoMs)}`, r.mazmorra.record ? " · 🥇 ¡Nuevo récord!" : ` · récord: ${duracion(r.mazmorra.mejorMs)}`),
          h("button.boton.secundario", { onclick: () => ctx.ir(`#mazmorra/${r.mazmorra.tema}`) }, "Ver registro")]
        : [h("h3", `🏰 Mazmorra ${r.mazmorra.tema} · ${r.mazmorra.hechas}/${r.mazmorra.total}`), barra(r.mazmorra.pct),
          h("p.nota", `Siguiente: sala ${r.mazmorra.sala} de ${r.mazmorra.salas}. Tu progreso queda guardado.`)],
      !r.mazmorra.acabada && h("button.boton", { onclick: () => iniciarSesion(ctx, "mazmorra", { tema: r.mazmorra.tema }) }, "Siguiente sala ▶")),
    r.jefe && h("div.tarjeta", h("h3", r.jefe.derrotado ? (r.jefe.primeraVez ? "⚔️ ¡Jefe derrotado!" : "⚔️ Jefe derrotado otra vez") : "💀 El jefe sigue en pie"),
      h("p.nota", r.jefe.derrotado ? "Has aprobado el bloque con la puntuación real del examen." : `Necesitas aprobar con la puntuación real del examen. Tu mejor nota: ${num(r.jefe.mejor ?? 0, 2)}.`)),
    r.analisis && h("div.tarjeta",
      h("h3", "♟️ Estrategia de respuesta"),
      h("p", r.analisis.consejo),
      r.analisis.regla && h("p.nota", `Regla para esta convocatoria: ${r.analisis.regla}`),
      r.analisis.dudas > 0 && h("p.nota", `Nota real ${num(r.analisis.real.nota, 2)} · dejando en blanco las dudosas ${num(r.analisis.sinDudas.nota, 2)}`)),
    r.retoCodigo && h("div.tarjeta",
      h("h3", "⚔️ Tu resultado del reto"),
      h("p.nota", "Envía este código a tus amigos para que lo añadan en Liga → Retos:"),
      h("textarea.codigo", { readonly: true, rows: 3 }, r.retoCodigo),
      h("button.boton", { onclick: () => copiar(r.retoCodigo) }, "Copiar código")),
    Object.keys(porTema).length > 0 && h("div.tarjeta",
      h("h3", "Por tema"),
      Object.entries(porTema).sort().map(([t, [a, n]]) => h("div.fila-tema", h("span.codigo", t), barra(a / n), h("span", `${a}/${n}`)))),
    malas.length > 0 && h("div.tarjeta",
      h("h3", `Repasa tus fallos (${malas.length})`),
      malas.map(({ it, r: resp }) => h("details.fallo", h("summary", it.enunciado), panelExplicacion(ctx, it, resp.letra)))),
    h("div.acciones",
      malas.length > 0 && h("button.boton", { onclick: () => iniciarSesion(ctx, "tema", { lista: malas.map((m) => m.it), titulo: "Repetir fallos" }) }, "Repetir los fallos"),
      h("button.boton.secundario", { onclick: () => ctx.ir("#inicio") }, "Volver al inicio")));
}

export { pct };
