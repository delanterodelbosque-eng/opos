// Vistas: inicio, estudiar, ramas (RPG), misiones, liga, estadísticas y ajustes.
import { h, montar, barra, toast, copiar, descargar, num, pct, confirmar, duracion } from "./ui.js";
import { iniciarSesion, idsMazmorra, panelArticulo } from "./juego.js";
import { prioridades, fuertesYDebiles, notaEstimada, temasDeConvocatoria, niebla } from "./maestria.js";
import { ramas, personaje, rachaDias, bloquesDe, LOGROS, xpHoy } from "./rpg.js";
import { campana, diarias, semanales, reclamar } from "./misiones.js";
import { avisosHoy, pildoraDelDia, generarICS, TIPOS } from "./recordatorios.js";
import { vencidos } from "./fsrs.js";
import { sumarXP, exportar, importar, estadoInicial, validarPrivado, guardar as guardarEstado } from "./estado.js";
import * as G from "./guardado.js";
import * as Liga from "./liga.js";
import { DIA, inicioDia, hoyClave } from "./util.js";
import { MODOS, TODAS, erroresSeguros, responder } from "./sesion.js";
import { GRUPOS, resumenGrupos, convocatoriasDeGrupo } from "./oposicion.js";
import { progresoMazmorra, estadoJefe, registroMazmorras, PREGUNTAS_JEFE } from "./mazmorra.js";
import * as W from "./escritos.js";
import * as H from "./herramientas.js";
import { paisaje } from "./paisaje.js";
import * as PV from "./progresovista.js";
import * as P from "./progresion.js";
import * as C from "./consejos.js";
const escena = (clave) => h("div.region-cab.escena", { "data-region": "gadir" }, paisaje(clave));

// ---------- comunes
export function cabecera(ctx) {
  const p = personaje(ctx.estado.perfil.nombre, ctx.estado.xp.total, []);
  const el = document.getElementById("chip-nivel");
  if (el) el.textContent = `Nv ${p.nivel} · 🔥${rachaDias(ctx.estado.intentos)}`;
  const marca = document.querySelector(".barra-superior .marca");
  const g = GRUPOS[ctx.estado.perfil.grupo];
  if (marca) marca.textContent = g ? `📚 ${g.codigo === "C1" ? "Administrativo" : "Auxiliar"} ${g.codigo}` : "📚 Oposiciones";
  const cofre = document.getElementById("boton-guardar");
  if (cofre) {
    const st = G.estadoGuardado(ctx.estado, { vinculado: ctx.vinculoActivo });
    cofre.className = `icono boton-guardar ${st.nivel}`;
    cofre.setAttribute("aria-label", `Guardar partida: ${G.TEXTO_NIVEL[st.nivel].texto}`);
    cofre.title = G.TEXTO_NIVEL[st.nivel].texto;
  }
  const xp = document.getElementById("xp-cabecera");
  if (xp) xp.style.width = `${Math.round(p.progreso * 100)}%`;
}

// ---------- Elegir oposición (primera pantalla; también desde Ajustes)
export function elegirVista(ctx, [grupoElegido]) {
  const grupos = resumenGrupos(ctx.convs);
  const fijar = (grupo, convId) => {
    const nuevo = ctx.estado.perfil.grupo !== grupo;
    ctx.estado.perfil.grupo = grupo;
    ctx.estado.perfil.convocatoria = convId;
    ctx.guardar();
    toast(`${nuevo ? "Oposición" : "Proceso"}: ${GRUPOS[grupo].nombre} (${grupo})`, "exito");
    ctx.ir("#inicio");
  };
  const elegirGrupo = (g) => {
    if (g.convocatorias.length === 1) return fijar(g.codigo, g.convocatorias[0][0]);
    ctx.ir(`#elegir/${g.codigo}`);
  };
  const g = grupos.find((x) => x.codigo === grupoElegido && x.convocatorias.length);
  if (g) {
    return h("div.elegir",
      h("h2", `${g.icono} ${g.nombre} (${g.codigo})`),
      h("p", "¿Con qué proceso quieres prepararte? Cada uno trae su temario y el formato de su examen (preguntas, tiempo y penalización). Puedes cambiarlo cuando quieras en Ajustes."),
      h("div.lista-oposiciones", g.convocatorias.map(([id, c]) => h("button.oposicion", { onclick: () => fijar(g.codigo, id) },
        h("strong", c.organismo),
        h("span", `${c.plaza}${c.plazas ? ` · ${c.plazas} plazas` : ""}`),
        c.estado && h("small", `Estado: ${c.estado}`)))),
      h("button.boton.secundario", { onclick: () => ctx.ir("#elegir") }, "← Volver"));
  }
  return h("div.elegir",
    h("h2", "¿Qué oposición preparas?"),
    h("p", "Elige tu grupo para ver solo las preguntas, temas y simulacros de tu examen. Podrás cambiarlo en Ajustes."),
    h("div.lista-oposiciones", grupos.map((x) => {
      const sin = !x.convocatorias.length;
      return h("button.oposicion.grupo", { disabled: sin, "aria-disabled": sin ? "true" : "false", onclick: () => !sin && elegirGrupo(x) },
        h("span.icono-grande", x.icono),
        h("strong", `${x.nombre} (${x.codigo})`),
        h("span", x.desc),
        h("small", sin ? "Aún no hay temario de este grupo cargado en la app"
          : `Temario y examen de referencia: ${[...new Set(x.convocatorias.map(([, c]) => c.organismo))].join(" · ")}`));
    })));
}

export function accion(ctx, a) {
  if (!a) return;
  if (a.startsWith("tema:")) return iniciarSesion(ctx, "tema", { temas: [a.slice(5)], titulo: `Tema ${a.slice(5)}` });
  if (a === "estudiar") return ctx.ir("#estudiar");
  if (a === "ajustes") return ctx.ir("#ajustes");
  if (a === "guardar") return ctx.ir("#guardar");
  if (a === "simulacro") return iniciarSesion(ctx, "simulacro", { ejercicio: 0 });
  return iniciarSesion(ctx, a);
}

function tarjetaPersonaje(ctx, listaRamas, grande = false) {
  const p = personaje(ctx.estado.perfil.nombre, ctx.estado.xp.total, listaRamas);
  return h("div.tarjeta.personaje", { class: grande ? "grande" : "" },
    h("div.avatar", p.mejor && p.mejor.poder >= 30 ? p.mejor.icono : "🧭"),
    h("div.datos-personaje",
      h("div.nombre", p.nombre),
      h("div.titulo-rpg", p.titulo),
      h("div.nivel", `Nivel ${p.nivel}`, h("span.xp-texto", ` · ${p.xp - p.desde}/${p.hasta - p.desde} XP`)),
      barra(p.progreso, { clase: "xp" })),
    h("div.racha", { title: "Días seguidos estudiando" }, `🔥 ${rachaDias(ctx.estado.intentos)}`));
}

// ---------- Inicio: el mapa del mundo vive en mundovista.js; aquí queda «Tu día» (lo que antes llenaba el inicio)
export function tuDia(ctx, stats) {
  const listaRamas = ramas(ctx.conv, stats);
  const est = notaEstimada(stats, ctx.conv, 0);
  const camp = campana(ctx.estado, stats, ctx.convId);
  const pildora = ctx.estado.perfil.recordatorios?.pildora !== false ? pildoraDelDia(ctx.articulos, ctx.tarjetas) : null;
  return [
    tarjetaPersonaje(ctx, listaRamas),
    tarjetaCuentaAtras(ctx, stats),
    est && h("div.tarjeta.estimacion", { onclick: () => ctx.ir("#ramas") },
      h("h3", "🔮 Si te examinaras hoy (1er ejercicio)"),
      est.fiabilidad < 0.25
        ? h("p", `Practica al menos una cuarta parte de los temas para estimar tu nota (llevas ${pct(est.fiabilidad)}).`)
        : [h("div.fila-entre", h("span.nota-media", num(est.nota, 1)), h("span", `${pct(est.pAprobar)} de aprobar`)),
          h("p.nota", est.fiabilidad < 0.6
            ? `Orientativa: has practicado el ${pct(est.fiabilidad)} de los temas y los demás cuentan como azar.`
            : `±${num(est.sd, 1)} puntos. Basado en tu acierto reciente por tema y la penalización real.`)]),
    camp.actual && h("div.tarjeta.mision-principal",
      h("p.etiqueta", `⚔️ Campaña · Capítulo ${camp.actual.numero} de ${camp.capitulos.length}`),
      h("h3", `${camp.actual.tema} · ${camp.actual.titulo}`),
      camp.actual.objetivos.map((o) => h("div.objetivo", h("span", o.texto), barra(o.actual / o.meta), h("span.nota", `${o.actual}/${o.meta}`))),
      h("button.boton", { onclick: () => accion(ctx, `tema:${camp.actual.tema}`) }, "Continuar la campaña")),
    pildora && h("div.tarjeta.pildora",
      h("h3", "💊 Píldora del día"),
      h("p.etiqueta", `${pildora.norma_nombre} · ${pildora.titulo}`),
      h("p", pildora.texto.length > 420 ? pildora.texto.slice(0, 420) + "…" : pildora.texto)),
    tarjetaNovedades(ctx),
  ];
}

// Reformas recientes o a punto de entrar en vigor: suelen caer en el examen siguiente
export function tarjetaNovedades(ctx) {
  const lista = (ctx.novedades || []).slice(0, 5);
  if (!lista.length) return null;
  const f = (d) => (d && d.length >= 8 ? `${d.slice(6, 8)}/${d.slice(4, 6)}/${d.slice(0, 4)}` : "");
  return h("details.tarjeta.novedades",
    h("summary", h("strong", `📰 Novedades normativas (${(ctx.novedades || []).length})`)),
    h("ul", lista.map((n) => h("li", h("strong", n.norma_nombre), ` · ${n.titulo} — `,
      n.entra_en_vigor ? h("span.aviso-texto", `entra en vigor el ${f(n.entra_en_vigor)}`) : `modificado el ${f(n.fecha)}`))),
    h("p.nota", "Estúdialas aunque aún no tengan preguntas: los tribunales preguntan mucho por lo último que ha cambiado."));
}

// ---------- Estudiar
export function estudiar(ctx) {
  const stats = ctx.stats();
  const bloques = bloquesDe(ctx.conv);
  const n = { valor: 15 };
  const hayCasos = ctx.datos.preguntas.some((p) => p.caso && p.temas?.[ctx.convId]?.length);
  const ejercicios = (ctx.conv.ejercicios || []).map((e, i) => ({ ...e, i })).filter((e) => e.tipo === "test");
  return h("div",
    h("h2", "📋 Estudiar en lista"),
    h("button.boton.secundario.ancho", { onclick: () => ctx.ir("#estudiar") }, "🏙️ Volver a Gádir (los modos como edificios)"),
    h("div.tarjeta",
      h("h3", "Modos"),
      h("div.lista-modos",
        modo("🧠", "Repaso espaciado", `${vencidos(ctx.estado.fsrs).length} pendientes hoy (FSRS)`, () => iniciarSesion(ctx, "repaso")),
        modo("🔁", "Repaso de falladas", "Lo último que fallaste", () => iniciarSesion(ctx, "falladas"), ctx.lugar("fragua")),
        modo("🎯", "Errores seguros", `${erroresSeguros(ctx.estado).size} fallos que diste por buenos (sin marcar «Dudo»): los que más restan`, () => iniciarSesion(ctx, "seguros"), ctx.lugar("balanza")),
        modo("🌫️", "Mapa con niebla", "Qué temas aún no has pisado", () => ctx.ir("#mapa")),
        modo("⚔️", "Duelo de gemelos", "Plazos y órganos que se parecen tanto que el tribunal los usa de trampa", () => ctx.ir("#duelo"), ctx.lugar("espejos")),
        modo("📖", "Grimorio", "Todos los plazos, mayorías y órganos del temario, con su artículo", () => ctx.ir("#grimorio"), ctx.lugar("torre")),
        modo("📜", "Scriptorium", "Prueba escrita: runas, encargos por escrito y lectura ante el tribunal", () => ctx.ir("#scriptorium")),
        modo("🔍", "Inspector", "Audita 20 preguntas contra el artículo: si ves un fallo, se revisa", () => ctx.ir("#inspector"), ctx.lugar("garita")),
        modo("🧩", "Tarjetas de huecos", "Plazos, órganos y mayorías del texto literal", () => iniciarSesion(ctx, "tarjetas"), ctx.lugar("mosaico")),
        modo("⚡", "Relámpago", "60 segundos, todo vale", () => iniciarSesion(ctx, "relampago"), ctx.lugar("campanario")),
        ...ejercicios.map((e) => modo("📝", `Simulacro · ejercicio ${e.id}`, `${e.preguntas} preguntas · ${e.minutos} min · +${e.puntuacion?.acierto ?? "?"}/${e.puntuacion?.error ?? "?"}`,
          () => iniciarSesion(ctx, "simulacro", { ejercicio: e.i, titulo: `Simulacro · ejercicio ${e.id}` }), ctx.lugar("coliseo"))),
        hayCasos && modo("📂", "Supuesto práctico", "Casos con varias preguntas", () => iniciarSesion(ctx, "practico"), ctx.lugar("sala")),
        modo("🎧", "Modo audio", "Te lee preguntas y respuestas: para caminar o conducir", () => ctx.ir("#audio"), ctx.lugar("caracola")),
        modo("🖨️", "Simulacro en papel", "Imprímelo, hazlo con boli y corrígelo aquí", () => ctx.ir("#papel"), ctx.lugar("mesa")))),
    h("div.tarjeta",
      h("div.fila-entre", h("h3", "Por tema"),
        h("label.nota", "Preguntas ", h("select", { onchange: (e) => (n.valor = +e.target.value) },
          [[10, "10"], [15, "15"], [25, "25"], [40, "40"], [TODAS, "Todas (tema completo)"]].map(([x, t]) => h("option", { value: x, selected: x === 15 }, t))))),
      bloques.map((b) => h("details.bloque", { open: true },
        h("summary", `${b.icono} ${b.nombre}`,
          h("button.mini", { onclick: (e) => { e.preventDefault(); iniciarSesion(ctx, "bloque", { temas: b.temas, n: n.valor, titulo: b.nombre }); } }, "Todo el bloque"),
          botonJefe(ctx, b, true)),
        b.temas.map((t) => {
          const s = stats[t];
          if (!s) return null;
          return h("div.fila-tema-accion",
            h("button.fila-tema.boton-tema", { onclick: () => iniciarSesion(ctx, "tema", { temas: [t], n: n.valor, titulo: `${t} · ${s.titulo}` }), disabled: !s.total },
              h("span.codigo", t), h("span.titulo-tema", s.titulo),
              h("span.insignia", { class: s.nivel.clase }, s.nivel.nombre),
              h("span.nota", s.total ? `${s.total} preg.` : "sin preguntas")),
            botonMazmorra(ctx, t));
        }))),
      h("p.nota", "🏰 Mazmorra: recorre TODAS las preguntas del tema en salas de 10, sin repetir, y retómala cuando quieras. 👹 Jefe: examen del bloque con la puntuación real; derrótalo aprobando.")));
}

// ---------- Mapa con niebla: cada tema es una casilla; la niebla se despeja al ver sus preguntas
export function mapaVista(ctx) {
  const stats = ctx.stats();
  const bloques = bloquesDe(ctx.conv);
  const todos = Object.values(stats).filter((s) => s.total);
  const vistos = todos.reduce((x, s) => x + Math.min(s.vistos, s.total), 0);
  const total = todos.reduce((x, s) => x + s.total, 0);
  const sinPisar = todos.filter((s) => !s.vistos);
  return h("div",
    h("h2", "🌫️ Mapa con niebla"),
    h("div.tarjeta",
      h("p", `Has visto ${vistos} de ${total} preguntas (${pct(total ? vistos / total : 0)}). Cada casilla es un tema: la niebla se despeja a medida que ves sus preguntas.`),
      barra(total ? vistos / total : 0),
      h("p.nota.leyenda", ["inexplorado", "niebla", "bruma", "despejado"].map((c) => h("span.casilla-leyenda", { class: c }, { inexplorado: "Sin explorar", niebla: "Niebla (<40 %)", bruma: "Bruma (40-80 %)", despejado: "Despejado (≥80 %)" }[c])))),
    sinPisar.length > 0 && h("div.tarjeta",
      h("h3", `🧭 Sin pisar (${sinPisar.length})`),
      h("p.nota", "Empieza por aquí: cualquier pregunta de estos temas te da más que repetir lo que ya sabes."),
      h("div.fila", sinPisar.slice(0, 6).map((s) => h("button.mini", { onclick: () => iniciarSesion(ctx, "tema", { temas: [s.codigo], titulo: `${s.codigo} · ${s.titulo}` }) }, `${s.codigo} →`)))),
    bloques.map((b) => h("div.tarjeta",
      h("h3", `${b.icono} ${b.nombre}`),
      h("div.mapa-niebla", b.temas.map((t) => {
        const s = stats[t];
        if (!s) return null;
        const nb = niebla(s.vistos, s.total);
        return h("button.casilla", {
          class: nb.clase, disabled: !s.total, title: `${t} · ${s.titulo}`,
          "aria-label": `${t}: ${nb.nombre}, ${s.vistos} de ${s.total} preguntas vistas`,
          onclick: () => iniciarSesion(ctx, "tema", { temas: [t], titulo: `${t} · ${s.titulo}` }),
        }, h("strong", t), h("small", s.total ? `${Math.min(s.vistos, s.total)}/${s.total}` : "—"));
      })))));
}

// ---------- Mazmorras y jefes (test de tema completo con toque MMORPG)
function botonMazmorra(ctx, tema) {
  if (!idsMazmorra(ctx, tema).length) return null;
  const pr = progresoMazmorra(ctx.estado.mazmorras?.[ctx.convId]?.[tema]);
  const texto = pr.limpiada ? "🏆 Limpiada" : pr.hechas ? `🏰 ${pr.hechas}/${pr.total}` : "🏰 Mazmorra";
  return h("button.mini.mazmorra", {
    title: pr.limpiada ? "Mazmorra limpiada: pulsa para otra vuelta" : "Test del tema completo, por salas",
    "aria-label": `Mazmorra del tema ${tema}: ${pr.limpiada ? "limpiada, empezar otra vuelta" : pr.hechas ? `${pr.hechas} de ${pr.total} preguntas` : "empezar"}`,
    onclick: (e) => { e.preventDefault(); ctx.ir(`#mazmorra/${tema}`); },
  }, texto);
}

// Entrada de la mazmorra: aquí (y solo aquí) se ve el tiempo; dentro no hay cronómetro.
export function mazmorraVista(ctx, [tema] = []) {
  const s = ctx.stats()[tema];
  if (!s) return h("div.tarjeta", h("p", "Ese tema no existe en tu convocatoria."), h("button.boton", { onclick: () => ctx.ir("#estudiar") }, "Volver"));
  const m = ctx.estado.mazmorras?.[ctx.convId]?.[tema];
  const pr = progresoMazmorra(m);
  const total = pr.total || idsMazmorra(ctx, tema).length;
  const salas = pr.salas || Math.ceil(total / 10);
  if (!total) return h("div.tarjeta", h("p", "Este tema aún no tiene preguntas de test para su mazmorra (solo supuestos prácticos)."), h("button.boton", { onclick: () => ctx.ir("#estudiar") }, "Volver"));
  const registro = registroMazmorras(ctx.estado, ctx.convId).filter((v) => v.tema === tema);
  const empezada = pr.hechas > 0 && !pr.limpiada;
  return h("div",
    h("h2", `🏰 Mazmorra ${tema}`),
    h("div.tarjeta.mazmorra-entrada",
      h("p", h("strong", s.titulo)),
      h("p.nota", `${total} ${total === 1 ? "pregunta" : "preguntas"} en ${salas} ${salas === 1 ? "sala" : "salas"} de 10. Recorres el tema entero, sin repetir, a tu ritmo: puedes salir cuando quieras y retomarla donde la dejaste.`),
      empezada && [barra(pr.pct), h("p", `Vas por la sala ${pr.sala} de ${pr.salas} · ${pr.hechas}/${pr.total} preguntas · ${pct(pr.acierto || 0)} de aciertos`)],
      h("div.marcadores",
        h("div.marcador", h("span.nota", empezada ? "⏱️ Llevas en esta vuelta" : "⏱️ Tiempo"), h("strong", empezada ? duracion(m.tiempoMs || 0) : "Empieza a contar al entrar")),
        h("div.marcador", h("span.nota", "🥇 Tu récord"), h("strong", m?.mejorMs != null ? duracion(m.mejorMs) : "Sin récord aún"))),
      h("p.nota", "Sin cronómetro: dentro no verás el reloj. Se apunta solo lo que tardas en contestar cada pregunta (máximo 3 min por pregunta) y lo verás aquí y al limpiarla."),
      h("div.fila",
        h("button.boton", { onclick: () => iniciarSesion(ctx, "mazmorra", { tema, reiniciar: pr.limpiada }) },
          pr.limpiada ? "Empezar otra vuelta ▶" : empezada ? `Entrar en la sala ${pr.sala} ▶` : "Entrar ▶"),
        h("button.boton.secundario", { onclick: () => history.back() }, "Volver"))),
    h("div.tarjeta",
      h("h3", "📜 Registro"),
      registro.length
        ? h("table.registro", h("thead", h("tr", h("th", "Vuelta"), h("th", "Fecha"), h("th", "Tiempo"), h("th", "Acierto"))),
          h("tbody", registro.map((v) => h("tr", { class: v.mejor ? "mejor" : "" },
            h("td", `${v.vuelta}${v.mejor ? " 🥇" : ""}`), h("td", new Date(v.fin).toLocaleDateString("es-ES")), h("td", duracion(v.ms)), h("td", pct(v.acierto))))))
        : h("p.nota", "Aún no has limpiado esta mazmorra. Cuando la termines, cada vuelta quedará aquí con su tiempo y su acierto.")));
}

function tarjetaRegistroMazmorras(ctx) {
  const reg = registroMazmorras(ctx.estado, ctx.convId).slice(0, 10);
  if (!reg.length) return null;
  return h("div.tarjeta",
    h("h3", "📜 Registro de mazmorras"),
    h("table.registro", h("thead", h("tr", h("th", "Tema"), h("th", "Vuelta"), h("th", "Tiempo"), h("th", "Acierto"))),
      h("tbody", reg.map((v) => h("tr", { class: v.mejor ? "mejor" : "" },
        h("td", h("button.enlace-boton", { onclick: () => ctx.ir(`#mazmorra/${v.tema}`) }, v.tema)), h("td", `${v.vuelta}${v.mejor ? " 🥇" : ""}`), h("td", duracion(v.ms)), h("td", pct(v.acierto)))))));
}

// Sello vivo: un jefe vencido cuyo bloque tiene temas que se marchitan
function selloEmpanado(ctx, bloqueId) {
  const rama = ctx.progreso?.().arb.ramas.find((r) => r.id === bloqueId);
  return C.selloVivo(true, rama).estado === "empanado";
}

function botonJefe(ctx, bloque, enSummary = false) {
  const j = estadoJefe(ctx.estado, ctx.convId, bloque.id);
  const conPreg = ctx.datos.preguntas.some((p) => !p.caso && p.temas?.[ctx.convId]?.some((t) => bloque.temas.includes(t)));
  if (!conPreg) return null;
  return h("button.mini.jefe", {
    title: j.derrotado ? `Jefe derrotado · mejor nota ${num(j.mejor, 2)}` : "Mini-examen del bloque con la puntuación real",
    onclick: (e) => { if (enSummary) e.preventDefault(); iniciarSesion(ctx, "jefe", { temas: bloque.temas, n: PREGUNTAS_JEFE, bloque: bloque.id, ejercicio: 0, titulo: `👹 Jefe · ${bloque.nombre}` }); },
  }, j.derrotado ? (selloEmpanado(ctx, bloque.id) ? "🌫️ Sello empañado" : "⚔️ Jefe vencido") : "👹 Jefe");
}

function modo(icono, titulo, desc, fn, est = null) {
  if (est && !est.abierto) {
    const req = P.textoRequisito(est.ev);
    return h("button.modo.en-obras", { "aria-disabled": "true", "aria-label": `${titulo}, en obras. ${req}`, onclick: fn },
      h("span.icono-grande", "🚧"), h("span", h("strong", titulo), h("br"), h("small", `En obras · ${req}`)));
  }
  return h("button.modo", { onclick: fn }, h("span.icono-grande", icono), h("span", h("strong", titulo), h("br"), h("small", desc)));
}

// ---------- Ramas (RPG)
function radar(lista) {
  const n = lista.length, R = 90, c = 110;
  const punto = (i, r) => [c + r * Math.sin((2 * Math.PI * i) / n), c - r * Math.cos((2 * Math.PI * i) / n)];
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 220 220");
  svg.setAttribute("class", "radar");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Poder por rama: " + lista.map((r) => `${r.nombre} ${r.poder}`).join(", "));
  const el = (tag, attrs) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); svg.append(e); return e; };
  for (const f of [0.25, 0.5, 0.75, 1]) el("polygon", { points: lista.map((_, i) => punto(i, R * f).join(",")).join(" "), class: "malla" });
  lista.forEach((r, i) => {
    const [x, y] = punto(i, R + 12);
    el("line", { x1: c, y1: c, x2: punto(i, R)[0], y2: punto(i, R)[1], class: "eje" });
    const t = el("text", { x, y, "text-anchor": "middle", "dominant-baseline": "middle", class: "etiqueta-radar" });
    t.textContent = r.icono;
  });
  el("polygon", { points: lista.map((r, i) => punto(i, (R * Math.max(r.poder, 3)) / 100).join(",")).join(" "), class: "area" });
  return svg;
}

export function ramasVista(ctx) {
  const stats = ctx.stats();
  const lista = ramas(ctx.conv, stats);
  const { fuertes, debiles } = fuertesYDebiles(stats);
  const ests = (ctx.conv.ejercicios || []).map((e, i) => ({ e, est: notaEstimada(stats, ctx.conv, i) })).filter((x) => x.est);
  return h("div",
    h("h2", "🌳 Atlas · tu árbol del saber"),
    PV.arbolTarjeta(ctx),
    PV.tarjetaClase(ctx),
    tarjetaPersonaje(ctx, lista, true),
    tarjetaRegistroMazmorras(ctx),
    h("div.tarjeta.centro", radar(lista), h("p.nota", "Poder de cada rama (0-100): tu dominio de sus temas, ponderado por lo que valen en el examen.")),
    ests.length > 0 && h("div.tarjeta", h("h3", "🔮 Nota estimada hoy"),
      ests.map(({ e, est }) => h("div.fila-entre", h("span", `Ejercicio ${e.id}`), h("strong", `${num(est.nota, 1)} ± ${num(est.sd, 1)}`), h("span", `${pct(est.pAprobar)} aprobar`)))),
    (fuertes.length > 0 || debiles.length > 0) && h("div.tarjeta.dos-columnas",
      h("div", h("h3", "💪 Lo llevas bien"), fuertes.map((s) => h("p", `${s.codigo} · ${pct(s.maestria)}`))),
      h("div", h("h3", "🎯 A reforzar"), debiles.map((s) => h("button.enlace-boton", { onclick: () => accion(ctx, `tema:${s.codigo}`) }, `${s.codigo} · ${pct(s.maestria)} →`)))),
    lista.map((r) => h("details.tarjeta.rama",
      h("summary", h("span.icono-grande", r.icono), h("span.rama-nombre", h("strong", r.nombre), h("br"), h("small", `${r.rango} · ${r.clase}`)),
        h("span.poder", r.poder)),
      barra(r.poder / 100, { clase: "poder" }),
      h("p.nota", `Exploración: ${pct(r.exploracion)} de sus temas practicados`),
      r.temas.map((s) => h("div.nodo", { class: s.nivel.clase },
        h("div.fila-entre", h("span", h("strong", s.codigo), ` ${s.titulo}`), h("span.insignia", { class: s.nivel.clase }, s.nivel.nombre)),
        barra(s.maestria),
        h("div.fila-entre.nota",
          h("span", `Maestría ${pct(s.maestria)} · acierto reciente ${s.n ? pct(s.accRec) : "—"} · ${s.vistos}/${s.total} vistas`),
          s.tendencia != null && h("span", s.tendencia > 0.05 ? "📈" : s.tendencia < -0.05 ? "📉" : "➡️")),
        h("div.fila", h("button.mini", { onclick: () => accion(ctx, `tema:${s.codigo}`), disabled: !s.total }, "Entrenar"),
          botonMazmorra(ctx, s.codigo)))),
      h("div.centro", botonJefe(ctx, { id: r.id, nombre: r.nombre, temas: r.temas.map((s) => s.codigo) })))));
}

// ---------- Misiones
export function misionesVista(ctx) {
  const stats = ctx.stats();
  const camp = campana(ctx.estado, stats, ctx.convId);
  const dia = diarias(ctx.estado, stats);
  const sem = semanales(ctx.estado);
  const cont = h("div");
  const repintar = () => montar(cont, misionesVista(ctx));
  const cobrar = (m) => {
    const xp = reclamar(ctx.estado, m);
    if (xp) { sumarXP(ctx.estado, xp, `mision:${m.id}`); ctx.guardar(); toast(`🎁 +${xp} XP`, "exito"); ctx.comprobarLogros(); repintar(); }
  };
  const fila = (m) => h("div.mision", { class: m.completada ? "hecha" : "" },
    h("div.fila-entre", h("span", m.titulo), h("span.nota", `${Math.min(m.actual, m.meta)}/${m.meta}`)),
    barra(m.actual / m.meta),
    m.completada
      ? (m.reclamada ? h("span.nota", "✔ Recompensa cobrada") : h("button.mini.dorado", { onclick: () => cobrar(m) }, `Cobrar +${m.recompensa} XP`))
      : m.accion && h("button.mini", { onclick: () => accion(ctx, m.accion) }, "Ir"));
  const capsReclamables = camp.capitulos.filter((c) => c.completado).map((c) => ({ ...c, completada: true, reclamada: Boolean(ctx.estado.misiones.reclamadas[c.id]) }));
  montar(cont,
    escena("plaza"),
    h("h2", "Misiones"),
    h("div.tarjeta",
      h("h3", `⚔️ Campaña principal · ${camp.completados}/${camp.capitulos.length}`),
      h("p.nota", "El orden lo decide tu algoritmo: primero lo que más vale en el examen y peor llevas."),
      (() => {
        const idx = camp.actual ? camp.capitulos.indexOf(camp.actual) : camp.capitulos.length;
        const visibles = camp.capitulos.filter((c, i) => i >= idx - 1 && i <= idx + 3);
        const lista = (caps) => h("ol.campana", caps.map((c) => h("li", { value: c.numero, class: c.completado ? "hecho" : c === camp.actual ? "actual" : c.sinMaterial ? "bloqueado" : "" },
        h("div.fila-entre", h("span", `${c.tema} · ${c.titulo}`), h("span", c.completado ? "✔" : c.sinMaterial ? "🔒" : "")),
        c === camp.actual && [c.objetivos.map((o) => h("div.objetivo", h("span.nota", o.texto), barra(o.actual / o.meta))),
          h("button.mini", { onclick: () => accion(ctx, `tema:${c.tema}`) }, "Jugar capítulo")],
        capsReclamables.find((x) => x.id === c.id && !x.reclamada) && h("button.mini.dorado", { onclick: () => cobrar(capsReclamables.find((x) => x.id === c.id)) }, `Cobrar +${c.recompensa} XP`))));
        return [lista(visibles), h("details", h("summary.nota", `Ver los ${camp.capitulos.length} capítulos`), lista(camp.capitulos))];
      })()),
    PV.tarjetaRiego(ctx),
    h("div.tarjeta", h("h3", "☀️ Misiones del día"), dia.map(fila)),
    h("div.tarjeta", h("h3", "📅 Misiones de la semana"), sem.map(fila)),
    h("div.tarjeta", h("h3", `🏆 Logros · ${Object.keys(ctx.estado.logros).length}/${LOGROS.length}`),
      h("div.logros", LOGROS.map((l) => h("div.logro", { class: ctx.estado.logros[l.id] ? "conseguido" : "", title: l.desc },
        h("span.icono-grande", l.icono), h("strong", l.nombre), h("small", l.desc))))));
  return cont;
}

// ---------- Liga
export function ligaVista(ctx) {
  const stats = ctx.stats();
  const lista = ramas(ctx.conv, stats);
  const p = personaje(ctx.estado.perfil.nombre, ctx.estado.xp.total, lista);
  const racha = rachaDias(ctx.estado.intentos);
  const codigo = Liga.miTarjeta(ctx.estado, { nivel: p.nivel, racha, ramas: lista });
  const yo = Liga.decodificar(codigo, "LIGA");
  const tabla = Liga.clasificacion(ctx.estado, yo);
  const cont = h("div");
  const repintar = () => montar(cont, ligaVista(ctx));
  const entradaAmigo = h("textarea", { rows: 2, placeholder: "Pega aquí el código LIGA1… de tu amigo/a" });
  const entradaReto = h("textarea", { rows: 2, placeholder: "Pega un código RETO1… para jugarlo o RES1… para añadir un resultado" });
  const nReto = { v: 20 };
  const retos = Object.entries(ctx.estado.liga.retos || {});
  montar(cont,
    escena("almenas"),
    h("h2", "Liga con amigos"),
    !ctx.estado.perfil.nombre && h("div.aviso.medio", "Ponte un nombre en Ajustes para que tus amigos te reconozcan."),
    h("div.tarjeta",
      h("h3", `🏆 Clasificación · semana ${yo.sem.split("-W")[1]}`),
      h("table.tabla", h("thead", h("tr", h("th", "#"), h("th", "Nombre"), h("th", "XP semana"), h("th", "Nivel"), h("th", "🔥"))),
        h("tbody", tabla.map((f, i) => h("tr", { class: f.yo ? "yo" : "" }, h("td", i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1),
          h("td", f.nombre, !f.yo && h("small.nota", ` · hace ${Math.max(0, Math.round((Date.now() - f.actualizado) / DIA))} d`)),
          h("td", f.xpSemana), h("td", f.nivel), h("td", f.racha))))),
      h("p.nota", "Sin servidor: cada uno comparte su código cuando quiera y los demás lo pegan. Actualizadlo a menudo (por ejemplo, en vuestro grupo de WhatsApp).")),
    h("div.tarjeta",
      h("h3", "📤 Tu código"),
      h("textarea.codigo", { readonly: true, rows: 3 }, codigo),
      h("div.acciones",
        h("button.boton", { onclick: () => copiar(codigo) }, "Copiar"),
        navigator.share && h("button.boton.secundario", { onclick: () => navigator.share({ text: `Mi progreso en la liga de oposiciones: ${codigo}` }).catch(() => {}) }, "Compartir"))),
    h("div.tarjeta",
      h("h3", "➕ Añadir o actualizar amigo/a"),
      entradaAmigo,
      h("button.boton", { onclick: () => {
        try { const d = Liga.anadirAmigo(ctx.estado, entradaAmigo.value); ctx.guardar(); ctx.comprobarLogros(); toast(`${d.n} añadido/a a tu liga`, "exito"); repintar(); }
        catch (e) { toast(e.message, "error"); }
      } }, "Añadir")),
    h("div.tarjeta",
      h("h3", "⚔️ Retos: mismas preguntas, a ver quién saca más"),
      h("div.fila-entre",
        h("label", "Preguntas ", h("select", { onchange: (e) => (nReto.v = +e.target.value) }, [10, 20, 30, 50].map((x) => h("option", { value: x, selected: x === 20 }, x)))),
        h("button.boton", { onclick: () => {
          const c = Liga.crearReto({ conv: ctx.convId, n: nReto.v, versionBanco: ctx.banco.version, nombre: ctx.estado.perfil.nombre });
          copiar(c);
          entradaReto.value = c;
        } }, "Crear reto y copiar código")),
      entradaReto,
      h("button.boton.secundario", { onclick: () => {
        const v = entradaReto.value.trim();
        try {
          if (v.startsWith("RES")) { const r = Liga.registrarResultado(ctx.estado, v); ctx.guardar(); toast(`Resultado de ${r.n} añadido`, "exito"); repintar(); return; }
          const reto = Liga.decodificar(v, "RETO");
          if (reto.v && reto.v !== ctx.banco.version) toast("Aviso: tu banco de preguntas es distinto al de quien creó el reto; las preguntas pueden no coincidir.", "aviso");
          const listaP = Liga.preguntasReto(reto, ctx.banco.preguntas, reto.c);
          iniciarSesion(ctx, "reto", { lista: ctx.datos.preguntas.filter((x) => listaP.some((y) => y.id === x.id)), reto, titulo: `Reto de ${reto.de}` });
        } catch (e) { toast(e.message, "error"); }
      } }, "Jugar reto / añadir resultado"),
      retos.map(([semilla, r]) => h("div.reto", h("p.etiqueta", `Reto ${String(semilla).slice(-5)}`),
        Object.values(r.resultados).sort((a, b) => b.nota - a.nota || a.ms - b.ms).map((x, i) => h("div.fila-entre",
          h("span", `${i + 1}. ${x.n}`), h("span", `${num(x.nota, 2)} · ${x.a}✅ ${x.f}❌ · ${Math.round(x.ms / 1000)} s`)))))));
  return cont;
}

// ---------- Estadísticas
export function statsVista(ctx) {
  const stats = ctx.stats();
  const intentos = ctx.estado.intentos.filter((i) => i.ok !== null);
  const total = intentos.length, ok = intentos.filter((i) => i.ok).length;
  const ms = intentos.filter((i) => i.ms).map((i) => i.ms);
  const porDia = {};
  for (const i of intentos) porDia[hoyClave(i.t)] = (porDia[hoyClave(i.t)] || 0) + 1;
  const dias = 12 * 7;
  const inicioMapa = inicioDia() - (dias - 1) * DIA;
  const celdas = Array.from({ length: dias }, (_, k) => {
    const t = inicioMapa + k * DIA, n = porDia[hoyClave(t)] || 0;
    return h("span.celda", { class: n === 0 ? "c0" : n < 15 ? "c1" : n < 40 ? "c2" : "c3", title: `${hoyClave(t)}: ${n}` });
  });
  const simus = ctx.estado.simulacros.filter((s) => s.conv === ctx.convId);
  return h("div",
    h("h2", "Estadísticas"),
    h("div.tarjeta.cifras-grandes",
      h("div", h("strong", total), h("small", "respuestas")),
      h("div", h("strong", pct(total ? ok / total : 0)), h("small", "acierto")),
      h("div", h("strong", ms.length ? `${Math.round(ms.reduce((a, b) => a + b, 0) / ms.length / 1000)} s` : "—"), h("small", "por pregunta")),
      h("div", h("strong", ctx.estado.xp.total), h("small", "XP total"))),
    h("div.tarjeta", h("h3", "Actividad (12 semanas)"), h("div.mapa-calor", celdas)),
    PV.tarjetaCalibracion(ctx),
    PV.tarjetaClase(ctx),
    simus.length > 0 && h("div.tarjeta", h("h3", "Simulacros"),
      simus.slice(-10).reverse().map((s) => h("div.fila-entre", h("span", new Date(s.t).toLocaleDateString("es-ES")),
        h("span", `Ej. ${s.ejercicio + 1}`), h("strong", { class: s.aprobado ? "aprobado" : "suspenso" }, num(s.nota, 2)), h("span.nota", `${s.aciertos}✅ ${s.fallos}❌ ${s.blancos}⬜`)))),
    tarjetaRitmo(ctx, stats),
    h("div.tarjeta", h("h3", "Por tema"),
      h("table.tabla", h("thead", h("tr", h("th", "Tema"), h("th", "Resp."), h("th", "Acierto"), h("th", "Maestría"), h("th", "Nivel"))),
        h("tbody", Object.values(stats).map((s) => h("tr", h("td", s.codigo), h("td", s.n), h("td", s.n ? pct(s.accRec) : "—"),
          h("td", pct(s.maestria)), h("td", h("span.insignia", { class: s.nivel.clase }, s.nivel.nombre))))))),
    h("p.nota", "Maestría = acierto reciente (pesa más lo último), recuerdo estimado por repetición espaciada y cobertura del tema, ajustada por el nº de intentos."));
}

// ---------- Ajustes
export function ajustesVista(ctx) {
  const p = ctx.estado.perfil;
  const cont = h("div");
  const cambiar = (campo, valor) => { p[campo] = valor; ctx.guardar(); };
  const pegado = h("textarea", { rows: 3, placeholder: "Pega aquí el progreso copiado en otro dispositivo" });
  const archivo = h("input", { type: "file", accept: "application/json", onchange: async (e) => {
    try { importar(ctx.estado, JSON.parse(await e.target.files[0].text())); ctx.guardar(); toast("Progreso importado y fusionado", "exito"); }
    catch (err) { toast(err.message, "error"); }
  } });
  montar(cont,
    h("h2", "Ajustes"),
    h("div.tarjeta.formulario",
      h("label", "Tu nombre (para la liga)", h("input", { value: p.nombre, maxlength: 24, onchange: (e) => cambiar("nombre", e.target.value.trim()) })),
      h("div.fila-entre", h("span", h("strong", "Oposición: "), GRUPOS[p.grupo] ? `${GRUPOS[p.grupo].nombre} (${p.grupo})` : "sin elegir"),
        h("button.boton.secundario", { onclick: () => ctx.ir("#elegir") }, "Cambiar")),
      h("label", "Proceso de referencia (temario y examen)", h("select", { onchange: (e) => { cambiar("convocatoria", e.target.value); toast("Proceso cambiado"); } },
        (p.grupo ? convocatoriasDeGrupo(ctx.convs, p.grupo) : Object.entries(ctx.convs)).map(([id, c]) => h("option", { value: id, selected: id === ctx.convId }, `${c.organismo} · ${c.plaza} (${id})`)))),
      h("label", "Fecha del examen", h("input", { type: "date", value: p.fechaExamen, onchange: (e) => cambiar("fechaExamen", e.target.value) })),
      h("label", "Objetivo diario de preguntas", h("input", { type: "number", min: 5, max: 300, value: p.objetivoDiario, onchange: (e) => cambiar("objetivoDiario", +e.target.value || 30) })),
      h("label", "Apariencia", h("select", { onchange: (e) => { cambiar("tema", e.target.value); ctx.aplicarTema?.(e.target.value); } },
        [["auto", "Automática (como el sistema)"], ["claro", "Clara"], ["oscuro", "Oscura"]].map(([v, t]) => h("option", { value: v, selected: (p.tema || "auto") === v }, t)))),
      h("label.interruptor", h("input", { type: "checkbox", checked: p.franjaBioma !== false, onchange: (e) => cambiar("franjaBioma", e.target.checked) }),
        " Paisaje del mundo sobre las preguntas (franja fina decorativa; el enunciado y las opciones siguen sobre fondo liso)")),
    PV.ajusteModo(ctx),
    h("div.tarjeta.formulario",
      h("h3", "🔔 Recordatorios"),
      Object.entries(TIPOS).map(([k, desc]) => h("label.interruptor", h("input", { type: "checkbox", checked: p.recordatorios[k] !== false,
        onchange: (e) => { p.recordatorios[k] = e.target.checked; ctx.guardar(); } }), ` ${desc}`)),
      h("label", "Hora del recordatorio diario", h("input", { type: "time", value: p.horaRecordatorio, onchange: (e) => cambiar("horaRecordatorio", e.target.value) })),
      h("div.acciones",
        "Notification" in window && h("button.boton.secundario", { onclick: async () => {
          const r = await Notification.requestPermission();
          toast(r === "granted" ? "Notificaciones activadas (funcionan con la app abierta o instalada)" : "Permiso denegado", r === "granted" ? "exito" : "aviso");
        } }, "Activar notificaciones"),
        h("button.boton", { onclick: () => {
          const orden = campana(ctx.estado, ctx.stats(), ctx.convId).capitulos.filter((c) => !c.completado && !c.sinMaterial).map((c) => `${c.tema} ${c.titulo}`.slice(0, 60));
          descargar("oposiciones.ics", generarICS({ perfil: p, temasPorDia: orden, dias: 28 }), "text/calendar");
          toast("Ábrelo en tu móvil para añadir los avisos a tu calendario");
        } }, "Descargar calendario (.ics)")),
      h("p.nota", "El calendario es la forma más fiable de recibir avisos aunque la app esté cerrada: incluye tus sesiones diarias con el tema de la campaña, el simulacro de los sábados y la cuenta atrás del examen.")),
    bancoPrivado(ctx),
    h("div.tarjeta.formulario",
      h("h3", "💾 Tu progreso"),
      h("button.boton.ancho", { onclick: () => ctx.ir("#guardar") }, "🧰 Abrir el cofre: guardar o cargar partida"),
      h("p.nota", "Opciones avanzadas:"),
      h("div.acciones",
        h("button.boton", { onclick: () => { ctx.estado.ultimaCopia = Date.now(); ctx.guardar(); descargar(`progreso-${hoyClave()}.json`, JSON.stringify(exportar(ctx.estado), null, 1)); } }, "Exportar"),
        h("label.boton.secundario", "Importar", archivo)),
      h("p", { class: ctx.persistente || ctx.instalada ? "nota" : "aviso medio" },
        ctx.persistente ? "🔒 El navegador ha marcado tu progreso como permanente."
          : ctx.instalada ? "📲 App instalada: el progreso está más protegido, pero haz copia de vez en cuando."
            : "⚠️ Tu progreso vive solo en este navegador y puede borrarse (sobre todo en iPhone si pasas días sin abrir la app). Instálala en la pantalla de inicio y exporta cada semana."),
      h("p.nota", `Última copia: ${ctx.estado.ultimaCopia ? new Date(ctx.estado.ultimaCopia).toLocaleDateString("es-ES") : "nunca"}.`),
      h("p.nota", "Exportar sirve como copia de seguridad, para pasar el progreso a otro dispositivo (importar fusiona sin duplicar) y para enviar tus reportes y estadísticas al proyecto con /importar-reportes."),
      h("details",
        h("summary.nota", "¿No puedes descargar archivos? Copia y pega el progreso"),
        h("div.acciones", h("button.boton.secundario", { onclick: () => { ctx.estado.ultimaCopia = Date.now(); ctx.guardar(); copiar(JSON.stringify(exportar(ctx.estado))); } }, "Copiar progreso")),
        pegado,
        h("button.boton.secundario", { onclick: () => {
          try { importar(ctx.estado, JSON.parse(pegado.value)); ctx.guardar(); toast("Progreso importado y fusionado", "exito"); }
          catch (err) { toast(err.message || "Texto no válido", "error"); }
        } }, "Importar lo pegado")),
      h("button.boton.peligro", { onclick: async () => {
        if (await confirmar("¿Borrar todo tu progreso de este dispositivo? No se puede deshacer.", { si: "Borrar" })) { ctx.estado = estadoInicial(); ctx.guardar(); toast("Progreso borrado"); ctx.ir("#inicio"); }
      } }, "Borrar progreso")),
    h("p.nota.centro", `Banco ${ctx.banco.version || "—"} · ${ctx.datos.preguntas.length} preguntas${ctx.privadas?.length ? ` (${ctx.privadas.length} privadas)` : ""} · ${ctx.datos.cartas.length} tarjetas${ctx.demo ? " · DEMO" : ""}`));
  return cont;
}

function bancoPrivado(ctx) {
  const n = ctx.privadas?.length || 0;
  const repintar = () => window.dispatchEvent(new HashChangeEvent("hashchange"));
  const cargarTexto = (texto) => {
    try {
      const nuevas = validarPrivado(JSON.parse(texto));
      const porId = new Map([...(ctx.privadas || []), ...nuevas].map((p) => [p.id, p]));
      ctx.ponerPrivado([...porId.values()]);
      toast(nuevas.length === 1 ? "1 pregunta privada cargada" : `${nuevas.length} preguntas privadas cargadas`, "exito");
      repintar();
    } catch (err) { toast(err.message || "Archivo no válido", "error"); }
  };
  const pegado = h("textarea", { rows: 3, placeholder: "O pega aquí el contenido de privado.json" });
  return h("div.tarjeta.formulario",
    h("h3", "📒 Banco privado"),
    h("p", n ? `${n === 1 ? "1 pregunta" : `${n} preguntas`} de tests importados (academias, compañeros…), verificadas contra la ley.` : "Sin preguntas privadas."),
    h("div.acciones",
      h("label.boton.secundario", "Cargar privado.json", h("input", { type: "file", accept: "application/json",
        onchange: async (e) => cargarTexto(await e.target.files[0].text()) })),
      n > 0 && h("button.boton.peligro", { onclick: async () => {
        if (await confirmar(`¿Quitar las ${n} preguntas privadas de este dispositivo? Tu progreso con ellas se conserva.`, { si: "Quitar" })) {
          ctx.ponerPrivado([]); toast("Banco privado quitado"); repintar();
        }
      } }, "Quitar")),
    h("details", h("summary.nota", "Pegar en lugar de cargar archivo"), pegado,
      h("button.boton.secundario", { onclick: () => cargarTexto(pegado.value) }, "Cargar lo pegado")),
    h("p.nota", "Lo genera /construir-banco en app/datos/privado.json con lo que importas en Claude Code. Solo vive en tu ordenador y en este navegador: no se sube a git, no se publica y no sale en los retos de la liga."));
}

export { MODOS, temasDeConvocatoria, prioridades };

// ---------- Scriptorium: la sala del escriba (prueba escrita)
// Runas del tema = esqueleto de memoria · Encargos del Gremio = supuesto práctico por escrito
function relojDeArena(minutos, alAcabar) {
  const fin = Date.now() + minutos * 60000;
  const el = h("span.reloj-arena", { role: "timer", "aria-label": "Tiempo restante" }, `⏳ ${minutos}:00`);
  const id = setInterval(() => {
    if (!el.isConnected && Date.now() - fin + minutos * 60000 > 2000) return clearInterval(id);
    const resta = Math.max(0, fin - Date.now());
    el.textContent = `⏳ ${Math.floor(resta / 60000)}:${String(Math.floor((resta % 60000) / 1000)).padStart(2, "0")}`;
    el.classList.toggle("urgente", resta < 30000);
    if (!resta) { clearInterval(id); if (el.isConnected) alAcabar?.(); }
  }, 500);
  return el;
}

const recortar = (t, n) => (t.length > n ? `${t.slice(0, n)}…` : t);

export function scriptoriumVista(ctx) {
  const esq = ctx.esqueletos?.[ctx.convId] || {};
  const lista = W.temasRunas(ctx.estado, ctx.convId, esq);
  const sugerida = W.runaSugerida(lista);
  const casos = W.casosEscritos(ctx.datos.preguntas, ctx.convId);
  const cal = W.calibracion(ctx.estado, ctx.convId);
  const escritas = lista.filter((x) => !x.nunca).length;
  return h("div.scriptorium",
    h("h2", "📜 Scriptorium"),
    h("p.nota", "La sala del escriba: aquí se entrena la prueba escrita. Nada de releer: escribes de memoria y después lo comparas con el texto oficial."),
    h("div.tarjeta",
      h("h3", "🔮 Runas del tema"),
      h("p", "Escribe de memoria el esqueleto de un tema: sus apartados, los artículos que citarías y los datos clave (plazos, mayorías). Al sellarlo, cada runa que recordaste se enciende."),
      lista.length === 0
        ? h("p.aviso", "Aún no hay esqueletos para esta convocatoria (python3 scripts/generar_esqueletos.py y /construir-banco).")
        : [
          sugerida && h("button.boton.ancho", { onclick: () => ctx.ir(`#runas/${sugerida.tema}`) },
            `${sugerida.vencida ? "⏰ Toca repasar" : sugerida.nunca ? "✨ Runa nueva" : "🕯️ La más débil"}: ${sugerida.tema} · ${recortar(sugerida.titulo, 60)}`),
          h("p.nota", `${escritas} de ${lista.length} temas invocados alguna vez. Cada runa vuelve cuando empiezas a olvidarla (repaso espaciado).`),
          h("div.mapa-runas", lista.map((x) => h("button.runa", {
            class: x.nivel ? x.nivel.clase : "nueva", title: `${x.tema} · ${x.titulo}`,
            "aria-label": `${x.tema}: ${x.nivel ? `${x.nivel.nombre}, ${pct(x.ultima)}` : "sin invocar"}${x.vencida ? ", toca repasar" : ""}`,
            onclick: () => ctx.ir(`#runas/${x.tema}`),
          }, h("strong", x.tema), h("small", x.nivel ? `${x.nivel.icono} ${pct(x.ultima)}` : "·"), x.vencida && h("small.vence", "⏰")))),
        ]),
    h("div.tarjeta",
      h("h3", "🛡️ Encargos del Gremio"),
      h("p", "Supuestos prácticos que resuelves por escrito, como en el examen: razona cada cuestión con su norma y artículo. Antes de ver la solución te puntúas tú; luego el Tribunal compara."),
      cal.n > 0 && h("p.nota", `🦅 Ojo de halcón: ${cal.sesgo > 0.05 ? `te sobrevaloras ${pct(cal.sesgo)} de media` : cal.sesgo < -0.05 ? `te infravaloras ${pct(-cal.sesgo)} de media` : "te puntúas con precisión"} (${cal.n} encargo${cal.n === 1 ? "" : "s"}).`),
      casos.length === 0 ? h("p.nota", "Todavía no hay supuestos prácticos verificados para esta convocatoria.")
        : h("div.lista-encargos", casos.map((c) => {
          const s = W.mejorSello(ctx.estado, ctx.convId, c.id);
          return h("button.encargo", { onclick: () => ctx.ir(`#encargo/${encodeURIComponent(c.id)}`) },
            h("span.sello", s ? s.icono : "📄"),
            h("span.encargo-texto", h("strong", `Encargo · ${c.temas.join(", ")}${c.parte ? ` · parte ${c.parte.n}/${c.parte.de}` : ""}`), h("br"), h("small", recortar(c.texto, 110))),
            h("small.nota", `${c.cuestiones.length} cuestiones`));
        })),
      h("p.nota", "Los supuestos oficiales largos se trocean en encargos de 4 a 6 cuestiones.")),
    Object.keys(esq).length > 0 && h("div.tarjeta",
      h("h3", "🎙️ Lectura ante el Tribunal"),
      h("p", `Sorteo de 4 temas, eliges uno, lo desarrollas por escrito (${W.minutosDesarrollo(ctx.conv)} min) y lo lees en voz alta cronometrado.`),
      h("button.boton", { onclick: () => ctx.ir("#tribunal") }, "🎲 Sacar las bolas")));
}

export function runasVista(ctx, [tema] = []) {
  const esq = ctx.esqueletos?.[ctx.convId]?.[tema];
  if (!esq) return h("div.tarjeta", h("p", "Ese tema no tiene esqueleto."), h("button.boton", { onclick: () => ctx.ir("#scriptorium") }, "Volver al Scriptorium"));
  const cont = h("div.scriptorium");
  const inicio = Date.now();
  let sellado = false;
  const caja = h("textarea.pergamino", { rows: 12, "aria-label": "Tu esqueleto del tema",
    placeholder: "Apartados del tema, una idea por línea…\nNormas y artículos que citarías (p. ej. «art. 21 Ley 39/2015»)…\nPlazos, órganos, mayorías…" });
  const sellar = () => { if (!sellado) { sellado = true; revelar(W.evaluarRunas(caja.value, esq)); } };
  const anteriores = ctx.estado.escritos?.runas?.[ctx.convId]?.[tema];
  montar(cont,
    h("div.fila-entre", h("h2", `🔮 Runa ${tema}`), relojDeArena(W.MINUTOS_RUNA, () => { if (!sellado) { toast("⏳ Se acabó la arena: se sella el pergamino"); sellar(); } })),
    h("div.tarjeta", h("p.enunciado", esq.titulo),
      h("p.nota", `Escribe de memoria, sin mirar nada. Te esperan ${esq.epigrafes.length} apartados, ${esq.calientes.length} artículos clave y ${esq.datos.length} datos duros.`),
      anteriores && h("p.nota", `Tu mejor invocación: ${pct(anteriores.mejor)}.`),
      caja,
      h("div.acciones", h("button.boton", { onclick: sellar }, "🔏 Sellar el pergamino"),
        h("button.boton.secundario", { onclick: () => ctx.ir("#scriptorium") }, "Salir"))));
  setTimeout(() => caja.focus(), 50);

  function marcaConmutable(item, icono, partes) {
    const b = h("button.marca", { class: item.ok ? "encendida" : "apagada", "aria-pressed": String(item.ok) },
      h("span.icono-marca", item.ok ? icono : "○"), ...partes);
    return b;
  }

  function revelar(res) {
    const marcador = h("div");
    const pintarMarcador = () => {
      const c = W.coberturaDe(res);
      const n = W.nivelRuna(c);
      montar(marcador, h("div.runa-grande", { class: n.clase }, h("span", n.icono), h("strong", pct(c)), h("small", n.nombre)), barra(c));
    };
    const fila = (item, etiqueta, detalle) => {
      const b = marcaConmutable(item, "✨", [h("span", etiqueta), detalle && h("small", detalle)]);
      b.addEventListener("click", () => {
        item.ok = !item.ok;
        b.className = `marca ${item.ok ? "encendida" : "apagada"}`;
        b.setAttribute("aria-pressed", String(item.ok));
        b.querySelector(".icono-marca").textContent = item.ok ? "✨" : "○";
        pintarMarcador();
      });
      return b;
    };
    pintarMarcador();
    montar(cont,
      h("h2", `🔮 Runa ${tema} · sellada`),
      marcador,
      h("p.nota", "Las marcas las pone el corrector comparando palabras. Si lo pusiste con otras palabras, tócalo para encenderlo (y al revés). Sé honesto: la runa es para ti."),
      h("div.tarjeta", h("h3", "📑 Apartados del tema (Anexo I)"), res.epigrafes.map((e) => fila(e, e.texto))),
      res.calientes.length > 0 && h("div.tarjeta", h("h3", "🔥 Artículos que más caen"),
        res.calientes.map((c) => fila(c, `${c.nombre}, ${c.etiqueta}`, `${c.examenes} examen${c.examenes === 1 ? "" : "es"} oficial${c.examenes === 1 ? "" : "es"}`))),
      res.datos.length > 0 && h("div.tarjeta", h("h3", "🎯 Datos duros"),
        res.datos.map((d) => fila(d, d.respuesta, `${recortar(d.frase.replace("_____", `[${d.respuesta}]`), 180)} · ${d.nombre}${d.articulo ? `, ${d.articulo}` : ""}`))),
      esq.normas.length > 0 && h("details.tarjeta", h("summary", "📚 Normas y artículos del tema"),
        esq.normas.map((n) => h("p", h("strong", n.nombre), ` · arts. ${n.articulos.join(", ") || "—"}`, n.nota && h("small", ` · ${n.nota}`)))),
      h("div.tarjeta", h("h3", "Lo que escribiste"), h("pre.pergamino-escrito", caja.value.trim() || "(en blanco)")),
      h("div.acciones", h("button.boton", { onclick: () => grabar(res) }, "📜 Grabar las runas")));
  }

  function grabar(res) {
    const r = W.registrarRunas(ctx.estado, ctx.convId, tema, res, Date.now(), Date.now() - inicio);
    ctx.guardar();
    montar(cont,
      h("div.tarjeta.centro",
        h("div.runa-grande", { class: r.nivel.clase }, h("span", r.nivel.icono), h("strong", pct(r.cobertura)), h("small", r.nivel.nombre)),
        h("p", `⭐ +${r.xp} XP`, r.record ? " · 🥇 ¡Tu mejor invocación de este tema!" : ""),
        h("p.nota", "Esta runa volverá cuando empieces a olvidarla.")),
      r.agujeros.length > 0 && h("div.tarjeta", h("h3", `🕳️ Agujeros (${r.agujeros.length})`),
        h("p.nota", "Repásalos en el artículo, no en apuntes: es lo que hoy no salió."),
        h("ul", r.agujeros.slice(0, 15).map((a) => h("li", a)))),
      h("div.acciones",
        h("button.boton", { onclick: () => iniciarSesion(ctx, "tema", { temas: [tema], titulo: `Tema ${tema} · test tras la runa` }) }, "Test de este tema"),
        h("button.boton.secundario", { onclick: () => ctx.ir("#scriptorium") }, "Volver al Scriptorium")));
    ctx.comprobarLogros?.();
    cabecera(ctx);
  }
  return cont;
}

export function encargoVista(ctx, [idCodificado] = []) {
  const id = decodeURIComponent(idCodificado || "");
  const caso = W.casosEscritos(ctx.datos.preguntas, ctx.convId).find((c) => c.id === id);
  if (!caso) return h("div.tarjeta", h("p", "No encuentro ese encargo."), h("button.boton", { onclick: () => ctx.ir("#scriptorium") }, "Volver al Scriptorium"));
  const cont = h("div.scriptorium");
  const inicio = Date.now();
  const cajas = caso.cuestiones.map((q, i) => h("textarea.pergamino", { rows: 4, "aria-label": `Respuesta a la cuestión ${i + 1}`,
    placeholder: "Cuestión → norma y artículo → aplicación al caso → conclusión (plazo, órgano, decisión)" }));
  const plan = h("textarea.pergamino.plan", { rows: 3, "aria-label": "Plan de batalla",
    placeholder: "Un minuto: ¿qué cuestiones jurídicas ves en el caso? (opcional, pero ayuda)" });
  montar(cont,
    h("div.fila-entre", h("h2", `🛡️ Encargo del Gremio${caso.parte ? ` · ${caso.parte.n}/${caso.parte.de}` : ""}`), relojDeArena(W.MINUTOS_ENCARGO, () => toast("⏳ Se acabó el tiempo: termina la frase y entrega"))),
    h("div.tarjeta", h("h3", "📂 El caso"), h("p", caso.texto)),
    h("div.tarjeta", h("h3", "🗺️ Plan de batalla"), plan),
    caso.cuestiones.map((q, i) => h("div.tarjeta", h("p.enunciado", `${i + 1}. ${q.enunciado}`), cajas[i])),
    h("div.acciones", h("button.boton", { onclick: juramento }, "📨 Entregar al Tribunal"),
      h("button.boton.secundario", { onclick: () => ctx.ir("#scriptorium") }, "Salir")));

  function juramento() {
    const valores = {};
    montar(cont,
      h("h2", "⚖️ Juramento del escriba"),
      h("p.nota", "Antes de ver la solución, puntúate con honestidad. Si tu nota se parece a la del Tribunal ganas el bonus «Ojo de halcón»."),
      h("div.tarjeta", W.RUBRICA.map((c) => h("fieldset.rubrica", h("legend", c.nombre),
        c.niveles.map((txt, n) => h("label", h("input", { type: "radio", name: c.id, value: String(n), onchange: () => { valores[c.id] = n; } }), ` ${n} · ${txt}`))))),
      h("div.acciones", h("button.boton", { onclick: () => {
        if (W.RUBRICA.some((c) => valores[c.id] == null)) return toast("Puntúa los tres criterios antes del veredicto", "aviso");
        veredicto(W.notaRubrica(valores));
      } }, "⚖️ Ver el veredicto")));
    window.scrollTo(0, 0);
  }

  function veredicto(propia) {
    const ev = W.evaluarEncargo(cajas.map((c) => c.value), caso);
    const marcador = h("div");
    const pintar = () => {
      ev.auto = W.autoEncargo(ev.cuestiones);
      const s = W.sello(ev.auto);
      montar(marcador, h("div.runa-grande", { class: s.clase }, h("span", s.icono), h("strong", pct(ev.auto)), h("small", s.nombre)),
        h("p.centro.nota", `Tu nota: ${pct(propia)} · Tribunal: ${pct(ev.auto)}`));
    };
    pintar();
    montar(cont,
      h("h2", "📜 Veredicto del Tribunal"),
      marcador,
      h("p.nota", "El Tribunal compara tu texto con la solución verificada. Si resolviste bien una cuestión con otras palabras, márcala tú."),
      ev.cuestiones.map((c, i) => {
        const b = h("button.marca", { class: c.ok ? "encendida" : "apagada", "aria-pressed": String(c.ok) },
          h("span.icono-marca", c.ok ? "✅" : "○"), h("span.texto-marca", c.ok ? "Resuelta" : "No resuelta"));
        b.addEventListener("click", () => {
          c.ok = !c.ok;
          b.className = `marca ${c.ok ? "encendida" : "apagada"}`;
          b.setAttribute("aria-pressed", String(c.ok));
          b.querySelector(".icono-marca").textContent = c.ok ? "✅" : "○";
          b.querySelector(".texto-marca").textContent = c.ok ? "Resuelta" : "No resuelta";
          pintar();
        });
        return h("div.tarjeta",
          h("p.enunciado", `${i + 1}. ${c.enunciado}`),
          h("p", h("strong", "Tu respuesta: "), cajas[i].value.trim() || "(en blanco)"),
          h("p", h("strong", "Solución: "), c.correcta),
          c.explicacion && h("p.nota", `✅ ${c.explicacion}`),
          c.articulos.length > 0 && h("p.nota", "Artículos: ", c.articulos.map((a) => `${a.ok ? "✔️" : "✖️"} ${a.norma} art. ${a.articulo}`).join(" · ")),
          b);
      }),
      h("div.acciones", h("button.boton", { onclick: () => {
        const r = W.registrarEncargo(ctx.estado, ctx.convId, caso.id, { auto: ev.auto, propia }, Date.now(), Date.now() - inicio);
        ctx.guardar();
        montar(cont,
          h("div.tarjeta.centro",
            h("div.runa-grande", { class: r.sello.clase }, h("span", r.sello.icono), h("strong", pct(ev.auto)), h("small", r.sello.nombre)),
            h("p", `⭐ +${r.xp} XP`),
            h("p", r.ojoDeHalcon ? "🦅 ¡Ojo de halcón! Te puntuaste casi igual que el Tribunal."
              : r.sesgo > 0 ? `Te diste ${pct(r.sesgo)} más de lo que sacaste: en el examen, desconfía de esa sensación.`
                : `Te diste ${pct(-r.sesgo)} menos de lo que sacaste: sabes más de lo que crees.`)),
          h("div.acciones", h("button.boton", { onclick: () => ctx.ir("#scriptorium") }, "Volver al Scriptorium")));
        ctx.comprobarLogros?.();
        cabecera(ctx);
        window.scrollTo(0, 0);
      } }, "📜 Grabar el encargo")));
    window.scrollTo(0, 0);
  }
  return cont;
}

// ---------- Cuenta atrás (tarjeta de inicio)
export function tarjetaCuentaAtras(ctx, stats) {
  const fecha = ctx.estado.perfil.fechaExamen;
  if (!fecha) {
    return h("div.tarjeta.cuenta-atras", h("h3", "⏳ Cuenta atrás"),
      h("p.nota", "Aún no hay fecha de examen. Pon una fecha objetivo en Ajustes (aunque sea estimada) y te reparto lo que queda: temas por semana, cuándo empiezan los simulacros y cuándo parar de ver cosas nuevas."),
      h("button.boton.secundario", { onclick: () => ctx.ir("#ajustes") }, "Poner fecha"));
  }
  const plan = H.planExamen(fecha, Object.values(stats));
  if (!plan || plan.pasado) return null;
  return h("div.tarjeta.cuenta-atras",
    h("div.fila-entre", h("h3", `⏳ ${plan.dias} día${plan.dias === 1 ? "" : "s"} para el examen`), h("span.insignia.fase", { class: plan.fase.id }, plan.fase.nombre)),
    h("p", plan.fase.consejo),
    plan.fase.id === "aprender" && plan.temasPorSemana != null && h("p.nota",
      `Te quedan ${plan.sinEmpezar} temas sin empezar y ${plan.aMedias} a medias: unos ${num(plan.temasPorSemana, 1)} temas nuevos por semana durante ${Math.round(plan.aprender / 7)} semanas. Luego, ${Math.round(plan.simulacros / 7)} semanas de simulacros y la última, solo repaso.`),
    plan.apretado && h("p.aviso", `Vas justo: aún hay ${plan.sinEmpezar} temas sin empezar. Prioriza los que más caen (Ramas → prioridades) y no abras temas nuevos la última semana.`));
}

// ---------- Inspector: tú auditas preguntas contra el artículo literal
export function inspectorVista(ctx) {
  const cont = h("div.inspector");
  const lote = H.seleccionarInspeccion(ctx.datos.preguntas, ctx.estado, ctx.convId);
  const res = { bien: 0, fallo: 0, duda: 0 };
  let i = 0;
  const cabecera = () => {
    const r = H.resumenInspeccion(ctx.estado);
    return h("p.nota", `Llevas ${r.revisadas} preguntas inspeccionadas en total${r.tasa != null ? ` · ${r.fallos} con fallo (${pct(r.tasa)})` : ""}.`);
  };
  const pintar = () => {
    if (i >= lote.length) return fin();
    const q = lote[i];
    const motivo = h("textarea", { rows: 2, "aria-label": "Qué está mal", placeholder: "Qué está mal (p. ej. «el artículo dice diez días, no quince»)" });
    const cajaFallo = h("div.oculto", motivo,
      h("button.boton.peligro", { onclick: () => decidir("fallo", motivo.value.trim()) }, "Enviar como fallo"));
    montar(cont,
      h("div.fila-entre", h("h2", "🔍 Inspector"), h("span.nota", `${i + 1}/${lote.length}`)),
      i === 0 && cabecera(),
      h("div.tarjeta",
        h("p.enunciado", q.enunciado),
        q.caso && h("details", h("summary", "Ver el caso"), h("p", q.caso.texto)),
        h("ol.opciones-inspector", Object.entries(q.opciones || {}).map(([l, t]) => h("li", { class: l === q.correcta ? "correcta" : "" },
          h("strong", `${l.toUpperCase()}) `), t, l === q.correcta ? " ✅" : ""))),
        q.explicacion && h("p.nota", `Explicación: ${q.explicacion}`),
        h("p.nota", "Referencia: ", (q.referencias || []).map((r) => `${r.norma} art. ${r.articulo}${r.apartado ? `.${r.apartado}` : ""}`).join(" · "))),
      ...(q.bloques || []).map((clave) => panelArticulo(ctx, clave, q, false)),
      h("div.tarjeta",
        h("p", "¿La respuesta marcada es la que dice el artículo, y es la única defendible?"),
        h("div.acciones",
          h("button.boton", { onclick: () => decidir("bien") }, "✅ Correcta"),
          h("button.boton.secundario", { onclick: () => { cajaFallo.classList.remove("oculto"); motivo.focus(); } }, "❌ Tiene un fallo"),
          h("button.boton.secundario", { onclick: () => decidir("duda") }, "🤔 No lo sé")),
        cajaFallo));
    window.scrollTo(0, 0);
  };
  const decidir = (v, motivo = "") => {
    H.registrarInspeccion(ctx.estado, lote[i].id, v, motivo);
    ctx.guardar();
    res[v]++;
    i++;
    pintar();
  };
  const fin = () => {
    const juzgadas = res.bien + res.fallo;
    montar(cont, h("h2", "🔍 Inspección terminada"),
      h("div.tarjeta.cifras-grandes",
        h("div", h("strong", res.bien), h("small", "correctas")), h("div", h("strong", res.fallo), h("small", "con fallo")),
        h("div", h("strong", res.duda), h("small", "sin decidir"))),
      h("div.tarjeta",
        h("p", juzgadas === 0 ? "No has juzgado ninguna." : res.fallo === 0 ? "Ningún fallo en esta muestra: buena señal."
          : res.fallo <= 1 ? "Un fallo en la muestra: normal, pero conviene revisarlo." : "Varios fallos: avísame para revisar esos temas a fondo."),
        res.fallo > 0 && h("p.nota", "Los fallos quedan como reportes. Exporta tu progreso en Ajustes y pásalo al proyecto con /importar-reportes: esas preguntas pasan a «revisar» y se vuelven a verificar."),
        cabecera()),
      h("div.acciones",
        h("button.boton", { onclick: () => ctx.ir("#inspector") }, "Otra muestra"),
        h("button.boton.secundario", { onclick: () => ctx.ir("#estudiar") }, "Volver")));
  };
  if (!lote.length) montar(cont, h("h2", "🔍 Inspector"), h("p", "Ya has inspeccionado todas las preguntas con artículo de esta convocatoria. ¡Gracias!"));
  else pintar();
  return cont;
}

// ---------- Duelo de gemelos: datos del texto literal que se confunden entre sí
let cacheGemelos = { clave: null, pares: [] };
function paresGemelos(ctx) {
  const clave = `${ctx.convId}|${ctx.tarjetas?.length || 0}`;
  if (cacheGemelos.clave !== clave) cacheGemelos = { clave, pares: H.gemelos(ctx.tarjetas || [], ctx.convId) };
  return cacheGemelos.pares;
}

const fraseCompleta = (t) => String(t.frase).replace(/_{3,}/, "\u0000").split("\u0000");

function fraseResaltada(t) {
  const [antes, despues = ""] = fraseCompleta(t);
  return h("p", antes, h("mark", t.respuesta), despues);
}

const nombreNorma = (ctx, norma, bloque) => String(ctx.nombresNorma?.[norma] || ctx.articulos?.[bloque]?.norma_nombre || norma).split(",")[0];
const citaTarjeta = (ctx, t) => `${nombreNorma(ctx, t.norma, t.bloques?.[0])} · ${t.articulo}`;

export function dueloVista(ctx) {
  const cont = h("div.duelo");
  const todos = paresGemelos(ctx);
  if (!todos.length) return h("div.tarjeta", h("h2", "⚔️ Duelo de gemelos"), h("p", "No hay pares de gemelos para esta convocatoria."));
  const pares = H.paresDelDia(todos, ctx.estado, 4);
  montar(cont,
    h("h2", "⚔️ Duelo de gemelos"),
    h("p.nota", `Datos del texto literal que se parecen tanto que el tribunal los usa de trampa. Hay ${todos.length} parejas en tu temario; hoy te tocan ${pares.length}. Primero míralas juntas; luego, el duelo.`),
    pares.map((p) => h("div.tarjeta.par-gemelos",
      h("div.gemelo", h("small.nota", citaTarjeta(ctx, p.a)), fraseResaltada(p.a)),
      h("div.versus", "VS"),
      h("div.gemelo", h("small.nota", citaTarjeta(ctx, p.b)), fraseResaltada(p.b)))),
    h("div.acciones", h("button.boton.ancho", { onclick: () => duelo(H.preguntasDuelo(pares)) }, "⚔️ ¡Al duelo!")));

  function duelo(preguntas) {
    let i = 0, aciertos = 0, xp = 0;
    const siguiente = () => {
      if (i >= preguntas.length) return final();
      const q = preguntas[i];
      const [antes, despues = ""] = fraseCompleta(q);
      const resultado = h("div");
      const botones = Object.entries(q.opciones).map(([l, t]) => h("button.boton.opcion-duelo", { onclick: () => elegir(l) }, t));
      const elegir = (l) => {
        const r = responder(ctx.estado, { ...q, dificultad: 1 }, { letra: l, convId: ctx.convId, modo: "duelo" });
        ctx.guardar();
        if (r.ok) aciertos++;
        xp += r.xp;
        botones.forEach((b) => { b.disabled = true; });
        montar(resultado, h("p", { class: r.ok ? "bien" : "mal" }, r.ok ? "✅ ¡Golpe certero!" : `❌ Era «${q.respuesta}»: ese otro dato es de su gemelo.`),
          h("p.nota", citaTarjeta(ctx, q)),
          h("button.boton", { onclick: () => { i++; siguiente(); } }, i + 1 < preguntas.length ? "Siguiente" : "Ver resultado"));
      };
      montar(cont, h("div.fila-entre", h("h2", "⚔️ Duelo"), h("span.nota", `${i + 1}/${preguntas.length}`)),
        h("div.tarjeta", h("p.enunciado", antes, h("strong", " _____ "), despues), h("div.acciones", botones), resultado));
    };
    const final = () => {
      ctx.comprobarLogros?.();
      cabecera(ctx);
      montar(cont, h("div.tarjeta.centro", h("h2", aciertos === preguntas.length ? "🏆 ¡Duelo ganado!" : "⚔️ Duelo terminado"),
        h("p", `${aciertos} de ${preguntas.length} · ⭐ +${xp} XP`),
        h("p.nota", "Las parejas que falles volverán primero en el próximo duelo.")),
      h("div.acciones", h("button.boton", { onclick: () => ctx.ir("#duelo") }, "Otro duelo"),
        h("button.boton.secundario", { onclick: () => ctx.ir("#estudiar") }, "Volver")));
    };
    siguiente();
  }
  return cont;
}

// ---------- Grimorio: todos los plazos, mayorías y órganos, filtrables
export function grimorioVista(ctx) {
  const filtro = { tema: "", tipo: "plazo", texto: "" };
  const lista = h("div");
  const MAX = 150;
  const pintar = () => {
    const filas = H.grimorio(ctx.tarjetas || [], ctx.convId, filtro);
    const porNorma = new Map();
    for (const f of filas.slice(0, MAX)) {
      const nombre = nombreNorma(ctx, f.norma, f.bloques[0]);
      if (!porNorma.has(nombre)) porNorma.set(nombre, []);
      porNorma.get(nombre).push(f);
    }
    montar(lista,
      h("p.nota", filas.length > MAX ? `Mostrando ${MAX} de ${filas.length}: afina con el tema o el texto.` : `${filas.length} dato${filas.length === 1 ? "" : "s"}.`),
      [...porNorma].map(([nombre, fs]) => h("div.tarjeta.grimorio-norma", h("h3", nombre),
        fs.map((f) => {
          const fila = h("div.fila-grimorio",
            h("button.dato", { onclick: () => {
              const abierto = fila.querySelector(".articulo");
              if (abierto) abierto.remove(); else fila.append(panelArticulo(ctx, f.bloques[0], { respuesta: f.respuesta, enunciado: f.frase }, false));
            }, "aria-label": `${f.respuesta}: ver el artículo` },
            h("strong.respuesta-dato", f.respuesta), h("span.cita", f.articulo.replace("Artículo", "art.")), h("span.frase-dato", f.frase)));
          return fila;
        }))));
  };
  const temas = temasDeConvocatoria(ctx.conv);
  pintar();
  return h("div.grimorio",
    h("h2", "📖 Grimorio"),
    h("p.nota", "Los datos duros del texto literal de tu temario: plazos, mayorías, porcentajes y órganos. Toca uno para ver su artículo. Ideal para la última semana."),
    h("div.tarjeta.filtros",
      h("label", "Tipo ", h("select", { onchange: (e) => { filtro.tipo = e.target.value; pintar(); } },
        h("option", { value: "" }, "Todos"), Object.entries(H.TIPOS_GRIMORIO).map(([k, v]) => h("option", { value: k, selected: k === filtro.tipo }, v)))),
      h("label", "Tema ", h("select", { onchange: (e) => { filtro.tema = e.target.value; pintar(); } },
        h("option", { value: "" }, "Todos"), temas.map((t) => h("option", { value: t.codigo }, `${t.codigo} · ${t.titulo.slice(0, 50)}`)))),
      h("label", "Buscar ", h("input", { type: "search", placeholder: "recurso, Pleno, alzada…", oninput: (e) => { filtro.texto = e.target.value; pintar(); } }))),
    lista);
}

// ---------- Lectura ante el Tribunal: desarrollo de un tema completo, escrito y leído en voz alta
function cronometro() {
  const inicio = Date.now();
  const el = h("span.reloj-arena", { role: "timer" }, "⏱️ 0:00");
  const id = setInterval(() => {
    if (!el.isConnected && Date.now() - inicio > 2000) return clearInterval(id);
    const s = Math.floor((Date.now() - inicio) / 1000);
    el.textContent = `⏱️ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }, 500);
  return { el, ms: () => Date.now() - inicio, parar: () => clearInterval(id) };
}

export function tribunalVista(ctx, [tema] = []) {
  const esqs = ctx.esqueletos?.[ctx.convId] || {};
  const codigos = Object.keys(esqs);
  if (!codigos.length) return h("div.tarjeta", h("p", "Aún no hay esqueletos de temas para esta convocatoria."));
  const minutos = W.minutosDesarrollo(ctx.conv);
  if (!tema) {
    const bolas = [...codigos].sort(() => Math.random() - 0.5).slice(0, 4).sort();
    return h("div.scriptorium",
      h("h2", "🎙️ Lectura ante el Tribunal"),
      h("p.nota", `Como en el examen: salen 4 temas al azar y eliges uno. Lo desarrollas por escrito (${minutos} min) y luego lo lees en voz alta, cronometrado, como en la lectura pública. Al final se compara con el esqueleto del tema.`),
      h("div.tarjeta", h("h3", "🎲 Bolas del sorteo"),
        bolas.map((c) => h("button.encargo", { onclick: () => ctx.ir(`#tribunal/${c}`) },
          h("span.sello", "🎱"), h("span.encargo-texto", h("strong", c), h("br"), h("small", esqs[c].titulo))))),
      h("div.acciones", h("button.boton.secundario", { onclick: () => ctx.ir("#tribunal") }, "🎲 Otro sorteo"),
        h("button.boton.secundario", { onclick: () => ctx.ir("#scriptorium") }, "Volver al Scriptorium")));
  }
  const esq = esqs[tema];
  if (!esq) return h("div.tarjeta", h("p", "Ese tema no tiene esqueleto."));
  const cont = h("div.scriptorium");
  const inicio = Date.now();
  let msEscritura = 0, msLectura = 0;
  const contador = h("span.nota", "0 palabras");
  const caja = h("textarea.pergamino.desarrollo", { rows: 18, "aria-label": "Desarrollo del tema",
    placeholder: "Introducción (qué es y dónde se regula) → apartados del tema en orden, citando norma y artículo → conclusión.",
    oninput: () => { contador.textContent = `${W.palabras(caja.value)} palabras`; } });
  montar(cont,
    h("div.fila-entre", h("h2", `🎙️ Tema ${tema}`), relojDeArena(minutos, () => toast("⏳ Se acabó el tiempo de escritura: cierra y pasa a leer"))),
    h("div.tarjeta", h("p.enunciado", esq.titulo), caja, h("div.fila-entre", contador,
      h("button.boton", { onclick: lectura }, "✒️ Terminar de escribir"))));
  setTimeout(() => caja.focus(), 50);

  function lectura() {
    msEscritura = Date.now() - inicio;
    const zona = h("div.acciones", h("button.boton", { onclick: () => {
      const r = cronometro();
      montar(zona, r.el, h("button.boton", { onclick: () => { msLectura = r.ms(); r.parar(); revision(); } }, "⏹️ Terminé de leer"));
    } }, "▶️ Empezar a leer"), h("button.boton.secundario", { onclick: revision }, "Saltar la lectura"));
    montar(cont, h("h2", "🎙️ Lectura pública"),
      h("p.nota", "Ponte de pie si puedes y lee en voz alta, despacio y sin añadir nada que no hayas escrito: el tribunal solo puntúa lo que está en el papel."),
      h("div.tarjeta", h("pre.pergamino-escrito", caja.value.trim() || "(en blanco)")), zona);
    window.scrollTo(0, 0);
  }

  function revision() {
    const res = W.evaluarRunas(caja.value, esq);
    const marcador = h("div");
    const pintar = () => {
      const c = W.coberturaDe(res);
      const n = W.nivelRuna(c);
      montar(marcador, h("div.runa-grande", { class: n.clase }, h("span", n.icono), h("strong", pct(c)), h("small", n.nombre)), barra(c));
    };
    const fila = (item, etiqueta, detalle) => {
      const b = h("button.marca", { class: item.ok ? "encendida" : "apagada", "aria-pressed": String(item.ok) },
        h("span.icono-marca", item.ok ? "✨" : "○"), h("span", etiqueta), detalle && h("small", detalle));
      b.addEventListener("click", () => {
        item.ok = !item.ok;
        b.className = `marca ${item.ok ? "encendida" : "apagada"}`;
        b.setAttribute("aria-pressed", String(item.ok));
        b.querySelector(".icono-marca").textContent = item.ok ? "✨" : "○";
        pintar();
      });
      return b;
    };
    pintar();
    montar(cont, h("h2", "⚖️ Deliberación del Tribunal"), marcador,
      h("p.nota", "Comparado con el esqueleto del tema. Corrige las marcas si lo trataste con otras palabras."),
      h("div.tarjeta", h("h3", "📑 Apartados"), res.epigrafes.map((e) => fila(e, e.texto))),
      res.calientes.length > 0 && h("div.tarjeta", h("h3", "🔥 Artículos que más caen"), res.calientes.map((c) => fila(c, `${c.nombre}, ${c.etiqueta}`))),
      res.datos.length > 0 && h("div.tarjeta", h("h3", "🎯 Datos duros"), res.datos.map((d) => fila(d, d.respuesta, d.nombre))),
      h("div.acciones", h("button.boton", { onclick: () => {
        const r = W.registrarDesarrollo(ctx.estado, ctx.convId, tema, { res, texto: caja.value, msEscritura, msLectura });
        ctx.guardar();
        const agujeros = [...res.epigrafes.filter((e) => !e.ok).map((e) => e.texto), ...res.calientes.filter((c) => !c.ok).map((c) => `${c.nombre} ${c.etiqueta}`)];
        montar(cont, h("div.tarjeta.centro",
          h("div.runa-grande", { class: r.nivel.clase }, h("span", r.nivel.icono), h("strong", pct(r.cobertura)), h("small", r.nivel.nombre)),
          h("p", `⭐ +${r.xp} XP`),
          h("p.nota", `${r.palabras} palabras en ${duracion(msEscritura)}${r.ppm ? ` · lectura de ${duracion(msLectura)} (${r.ppm} palabras/min)` : ""}.`),
          r.ppm && r.ppm > 160 && h("p.aviso", "Has leído deprisa: en la lectura pública, más despacio se entiende mejor (y el tribunal toma notas).")),
        agujeros.length > 0 && h("div.tarjeta", h("h3", `🕳️ Lo que faltó (${agujeros.length})`), h("ul", agujeros.slice(0, 15).map((a) => h("li", a)))),
        h("div.acciones", h("button.boton", { onclick: () => ctx.ir("#tribunal") }, "🎲 Otro sorteo"),
          h("button.boton.secundario", { onclick: () => ctx.ir("#scriptorium") }, "Volver al Scriptorium")));
        ctx.comprobarLogros?.();
        cabecera(ctx);
      } }, "📜 Grabar el desarrollo")));
    window.scrollTo(0, 0);
  }
  return cont;
}

// ---------- Ritmo por tema (tabla en Estadísticas)
function tarjetaRitmo(ctx, stats) {
  const r = H.ritmoPorTema(ctx.estado, ctx.conv, ctx.convId);
  const filas = Object.entries(r).sort((a, b) => b[1].segundos - a[1].segundos);
  const objetivo = H.ritmoExamen(ctx.conv);
  return h("div.tarjeta", h("h3", "🐢 Ritmo por tema"),
    h("p.nota", objetivo ? `En el examen tienes ${Math.round(objetivo)} s por pregunta. Mediana de tus últimas respuestas de cada tema (con al menos ${H.MIN_RITMO}).`
      : "Tu convocatoria no fija tiempo por pregunta."),
    filas.length === 0 ? h("p.nota", "Aún no hay respuestas suficientes por tema.")
      : h("table.tabla", h("thead", h("tr", h("th", "Tema"), h("th", "s/pregunta"), h("th", ""))),
        h("tbody", filas.map(([t, x]) => h("tr", { class: x.lento ? "lento" : "" }, h("td", `${t}${stats[t] ? ` · ${stats[t].titulo.slice(0, 40)}` : ""}`),
          h("td", Math.round(x.segundos)), h("td", x.lento ? "🐢 lento" : "🐇"))))));
}

// ---------- Cofre: guardar y cargar la partida (que el progreso no se pierda nunca)
function haceCuanto(t) {
  if (!t) return "nunca";
  const dias = Math.floor((Date.now() - t) / DIA);
  const hora = new Date(t).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  return dias <= 0 ? `hoy a las ${hora}` : dias === 1 ? `ayer a las ${hora}` : `hace ${dias} días (${new Date(t).toLocaleDateString("es-ES")})`;
}

export async function guardarAhora(ctx, preferir = "auto") {
  try {
    const r = await G.guardarPartida(ctx.estado, { vinculo: ctx.vinculoActivo ? ctx.vinculo : null, preferir });
    if (r === "cancelado") { toast("No se ha guardado: elige dónde guardarla (Drive, Archivos, correo…)", "aviso"); return false; }
    ctx.estado.ultimaCopia = Date.now();
    ctx.guardar();
    cabecera(ctx);
    toast(r === "archivo" ? "💾 Partida guardada en tu archivo" : r === "compartido" ? "💾 Partida guardada" : "💾 Partida descargada: guárdala en Drive, OneDrive o un pendrive", "exito");
    return true;
  } catch (e) {
    toast(`No se ha podido guardar: ${e.message}`, "error");
    return false;
  }
}

export function cofreVista(ctx) {
  const st = G.estadoGuardado(ctx.estado, { vinculado: ctx.vinculoActivo });
  const tn = G.TEXTO_NIVEL[st.nivel];
  const restaurar = G.leerPuntoRestauracion();
  const repintar = () => ctx.ir("#guardar");
  const cargarArchivo = h("input", { type: "file", accept: "application/json,.json", "aria-label": "Elegir archivo de partida", onchange: async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const datos = JSON.parse(await f.text());
      const r = G.resumenPartida(datos);
      const ok = await confirmar(`¿Cargar esta partida? Guardada ${r.guardada ? r.guardada.toLocaleString("es-ES") : "sin fecha"}, con ${r.respuestas} respuestas y ${r.xp} XP${r.nombre ? ` (${r.nombre})` : ""}. Se fusiona con la que tienes: no pierdes nada.`, { si: "Cargar partida" });
      if (!ok) return;
      G.guardarPuntoRestauracion(ctx.estado);
      importar(ctx.estado, datos);
      ctx.guardar();
      toast("📂 Partida cargada y fusionada", "exito");
      ctx.ir("#inicio");
    } catch (err) { toast(err.message || "Ese archivo no es una partida", "error"); }
  } });

  const autoguardado = G.puedeVincularArchivo() && h("div.tarjeta.cofre-auto",
    h("h3", "🔗 Guardado automático (ordenador)"),
    ctx.vinculoActivo
      ? [h("p", "✅ Activo: cada vez que respondes, la partida se reescribe sola en tu archivo. No tienes que hacer nada."),
        h("div.acciones", h("button.boton.secundario", { onclick: async () => {
          if (!(await confirmar("¿Dejar de guardar automáticamente en el archivo? El archivo no se borra.", { si: "Desvincular" }))) return;
          await G.desvincularArchivo(); ctx.vinculo = null; ctx.vinculoActivo = false; cabecera(ctx); repintar();
        } }, "Desvincular"))]
      : ctx.vinculo
        ? [h("p", "⏸️ Pausado: por seguridad, el navegador pide permiso otra vez tras reiniciarse."),
          h("button.boton", { onclick: async () => {
            const p = await G.permisoVinculo(ctx.vinculo, true).catch(() => "denied");
            ctx.vinculoActivo = p === "granted";
            if (ctx.vinculoActivo) { ctx.autoguardar(true); toast("🔗 Guardado automático reactivado", "exito"); }
            cabecera(ctx); repintar();
          } }, "▶️ Reactivar el guardado automático")]
        : [h("p", "Elige una vez un archivo (mejor dentro de tu carpeta de Google Drive, OneDrive o Dropbox) y la partida se guardará sola ahí después de cada respuesta: copia en la nube sin pensar en ello."),
          h("button.boton", { onclick: async () => {
            try {
              ctx.vinculo = await G.vincularArchivo();
              ctx.vinculoActivo = true;
              ctx.autoguardar(true);
              toast("🔗 Archivo vinculado: la partida se guardará sola", "exito");
              repintar();
            } catch (e) { if (e?.name !== "AbortError") toast(e.message, "error"); }
          } }, "🔗 Elegir archivo de guardado")]);

  return h("div.cofre",
    h("h2", "🧰 Cofre de la partida"),
    h("div.tarjeta.cofre-estado", { class: st.nivel },
      h("div.cofre-icono", tn.icono),
      h("div",
        h("strong", tn.texto),
        h("p.nota", `Guardada por última vez: ${haceCuanto(st.ultima)}.`),
        st.pendientes > 0 && h("p.nota", `${st.pendientes} respuesta${st.pendientes === 1 ? "" : "s"} sin guardar.`))),
    h("button.boton.gigante", { onclick: async () => { if (await guardarAhora(ctx)) repintar(); } },
      h("span.icono-grande", "💾"), h("span", h("strong", "Guardar partida"), h("small",
        ctx.vinculoActivo ? "en tu archivo vinculado" : G.puedeCompartirArchivos() ? "en Drive, Archivos, WhatsApp, correo…" : "descarga un archivo con todo tu progreso"))),
    (ctx.vinculoActivo || G.puedeCompartirArchivos()) && h("div.acciones.centro-flex",
      G.puedeCompartirArchivos() && h("button.mini", { onclick: () => guardarAhora(ctx, "compartir") }, "📤 Compartir una copia"),
      h("button.mini", { onclick: () => guardarAhora(ctx, "descargar") }, "⬇️ Descargar una copia")),
    autoguardado,
    h("div.tarjeta",
      h("h3", "📂 Cargar partida"),
      h("p.nota", "Para seguir en otro móvil u ordenador, o recuperar tu progreso: elige el archivo que guardaste. Se fusiona con lo que haya aquí, sin duplicar."),
      h("label.boton.secundario", "📂 Elegir archivo de partida", cargarArchivo),
      restaurar && h("button.mini", { onclick: async () => {
        if (!(await confirmar(`¿Volver a como estaba tu partida antes de la última carga (${new Date(restaurar.t).toLocaleString("es-ES")})?`, { si: "Deshacer la carga" }))) return;
        guardarEstado(restaurar.estado);
        G.borrarPuntoRestauracion();
        location.reload();
      } }, "↩️ Deshacer la última carga")),
    h("details.tarjeta.cofre-ayuda",
      h("summary", "❓ Dónde se guarda en cada dispositivo"),
      h("p", h("strong", "Android: "), "«Guardar partida» abre el menú de compartir. Elige «Drive» (o «Guardar en Drive») y queda en tu Google Drive. Para recuperarla: «Cargar partida» → Drive."),
      h("p", h("strong", "iPhone: "), "En el menú de compartir elige «Guardar en Archivos» → iCloud Drive. Para recuperarla: «Cargar partida» → Archivos."),
      h("p", h("strong", "Ordenador: "), "Vincula un archivo y olvídate (se guarda solo). Si tu navegador no lo permite, se descarga un archivo: muévelo a Drive, OneDrive o un pendrive."),
      h("p.nota", "La partida es tuya: no se envía a ningún servidor. Incluye tus respuestas, repasos, XP, misiones y escritos; no incluye el banco privado de academias.")),
    h("p.nota.centro", ctx.persistente ? "🔒 Además, el navegador ha marcado tu progreso como permanente."
      : ctx.instalada ? "📲 App instalada: el móvil protege mejor tu progreso."
        : "📲 Consejo: instala la app en la pantalla de inicio; así el móvil no borra tus datos si pasas días sin abrirla."));
}
