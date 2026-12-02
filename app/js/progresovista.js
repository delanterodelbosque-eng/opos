// Vistas de la progresión: elección de partida (Aventura / Libre), lugares «en obras», ceremonia de apertura
// y el Árbol del saber (lo que de verdad sabes hoy, con el olvido y el repaso). La lógica está en progresion.js y dominio.js.
import { h, sv, barra, pct, toast, confirmar, mostrarHoja, cerrarHoja } from "./ui.js";
import { iniciarSesion } from "./juego.js";
import { bloquesDe } from "./rpg.js";
import * as P from "./progresion.js";
import * as D from "./dominio.js";
import * as M from "./mundo.js";
import { iconoEdificio, spriteEdificios } from "./paisaje.js";

const bloquesIds = (ctx) => bloquesDe(ctx.conv).map((b) => b.id);

// Nombre y modo de un lugar (para carteles y ceremonias)
function infoLugar(ctx, id) {
  if (id.startsWith("guardian")) {
    const b = bloquesDe(ctx.conv).find((x) => x.id === id.split(":")[1]);
    return { nombre: "Portal del guardián", modo: b ? `Jefe de ${b.nombre}` : "Jefe del bloque", forma: "coliseo", icono: "👹" };
  }
  const ejercicios = (ctx.conv.ejercicios || []).map((e, i) => ({ ...e, i })).filter((e) => e.tipo === "test");
  const lista = M.edificios({ ejercicios, hayCasos: true });
  const x = lista.find((e) => e.id === id) || lista.find((e) => P.claveRequisito(e.id) === P.claveRequisito(id));
  return x ? { nombre: x.nombre, modo: x.modo, forma: x.forma, icono: x.icono, accion: x.accion } : { nombre: id, modo: "", forma: "relojero", icono: "🏗️" };
}

// El tema que más acerca a cumplir el requisito que falta
function temaParaAbrir(ctx, ev, bloque) {
  const { arb } = ctx.progreso();
  const falta = ev.partes.find((p, i) => i > 0 && !p.ok) || ev.partes[0];
  let candidatos = arb.hojas.filter((x) => x.total);
  if (bloque) candidatos = candidatos.filter((x) => bloquesDe(ctx.conv).find((b) => b.id === bloque)?.temas.includes(x.codigo));
  if (!candidatos.length) return null;
  const casiFirme = candidatos.filter((x) => !P.esFirme(x) && x.vistas > 0).sort((a, b) => b.dominio - a.dominio)[0];
  if (/firme|dominio/.test(falta.texto) && casiFirme) return { tema: casiFirme, motivo: `${casiFirme.codigo} está al ${pct(casiFirme.dominio)} de dominio (firme: ${pct(P.FIRME.dominio)})` };
  const menosVisto = [...candidatos].sort((a, b) => a.cobertura - b.cobertura || b.peso - a.peso)[0];
  return { tema: menosVisto, motivo: menosVisto.vistas ? `${menosVisto.codigo} es el que menos has visto (${pct(menosVisto.cobertura)})` : `${menosVisto.codigo} aún no lo has pisado y es de los que más caen en los exámenes` };
}

function contenidoObras(ctx, id, { bloque = null, enHoja = false } = {}) {
  const est = ctx.lugar(id, { bloque });
  const info = infoLugar(ctx, est.idGuardado || id);
  const ev = est.ev || P.evaluar(id, ctx.progreso().m, { bloque });
  const rec = temaParaAbrir(ctx, ev, bloque);
  const idTitulo = `obras-${id.replace(/[^a-z0-9]/gi, "")}`;
  const salir = (fn) => () => { if (enHoja) cerrarHoja(false); fn(); };
  return { idTitulo, hijos: [
    h("div.obras-cab", iconoEdificio(info.forma, 56), h("div", h("h3", { id: idTitulo }, `🚧 ${info.nombre} · en obras`), h("p.nota", `${info.modo}: se abre al saber más.`))),
    h("ul.obras-requisitos", ev.partes.map((p) => h("li", { class: p.ok ? "ok" : "" },
      h("div.fila-entre", h("span", `${p.ok ? "✅" : "⬜"} ${p.texto}`), h("strong", p.lleva)),
      barra(p.progreso, { clase: p.ok ? "completa" : "", etiqueta: `${p.texto}: llevas ${p.lleva}` })))),
    rec && h("p.nota", `Para avanzar: ${rec.motivo}.`),
    h("div.hoja-acciones",
      rec && h("button.boton", { onclick: salir(() => iniciarSesion(ctx, "tema", { temas: [rec.tema.codigo], n: 15, titulo: `${rec.tema.codigo} · ${rec.tema.titulo}` })) }, `📖 Entrenar ${rec.tema.codigo}`),
      h("button.boton.secundario", { onclick: async () => {
        if (!(await confirmar(`¿Abrir ya ${info.nombre} con la llave? No pierdes nada; solo te saltas el requisito.`, { si: "Abrir ya" }))) return;
        P.abrirConLlave(ctx.estado, est.idGuardado || P.claveRequisito(id));
        ctx.guardar();
        if (enHoja) cerrarHoja(false);
        toast(`🗝️ ${info.nombre} abierto`, "exito");
        ctx.ir(location.hash || "#inicio");
      } }, "🗝️ Abrir ya (llave)"),
      h("button.enlace-boton", { onclick: salir(() => ctx.ir("#ajustes")) }, "O juega en modo Libre (todo abierto) desde Ajustes"),
      enHoja && h("button.boton.secundario.cerrar-hoja", { onclick: () => cerrarHoja() }, "Cerrar"))] };
}

// Hoja «en obras» al tocar un lugar cerrado
export function mostrarObras(ctx, id, origen = null, { bloque = null } = {}) {
  const { idTitulo, hijos } = contenidoObras(ctx, id, { bloque, enHoja: true });
  mostrarHoja({ idTitulo, region: "gadir", origen, hijos: [spriteEdificios(), ...hijos] });
}

// Pantalla «en obras» cuando se entra por la dirección (#grimorio…) a un lugar cerrado
export function obrasVista(ctx, id) {
  const { hijos } = contenidoObras(ctx, id);
  return h("div", spriteEdificios(), h("div.tarjeta.obras", hijos), h("button.boton.secundario.ancho", { onclick: () => ctx.ir("#estudiar") }, "🏙️ Volver a Gádir"));
}

// Ceremonia breve: se abre uno o varios lugares (nunca en mitad de una sesión)
export function ceremonia(ctx, nuevas) {
  if (!nuevas.length) return;
  const infos = nuevas.map((id) => ({ id, ...infoLugar(ctx, id) }));
  const primero = infos[0];
  mostrarHoja({ idTitulo: "ceremonia-t", region: "gadir", hijos: [
    spriteEdificios(),
    h("div.ceremonia", { role: "status" },
      h("div.ceremonia-edificio", iconoEdificio(primero.forma, 84)),
      h("h3", { id: "ceremonia-t" }, infos.length === 1 ? `✨ ${primero.nombre} abre sus puertas` : `✨ Gádir crece: ${infos.length} lugares nuevos`),
      h("ul.ceremonia-lista", infos.map((x) => h("li", h("strong", x.nombre), ` · ${x.modo}`))),
      h("p.nota", "Lo has ganado sabiendo más, no echando horas. Lo abierto ya no se vuelve a cerrar.")),
    h("div.hoja-acciones",
      primero.accion && h("button.boton", { onclick: () => { cerrarHoja(false); ctx.ejecutar(primero.accion); } }, `Visitar ${primero.nombre}`),
      h("button.boton.secundario.cerrar-hoja", { onclick: () => cerrarHoja() }, "Luego"))] });
}

// ---------- Elección de partida (primera vez, o una vez para quien ya tenía progreso)
export function partidaVista(ctx) {
  const hayProgreso = ctx.estado.intentos.length > 0;
  const elegir = (modo) => {
    const nuevas = P.cambiarModo(ctx.estado, modo, ctx.progreso(true).m, { bloques: bloquesIds(ctx) });
    ctx.guardar();
    toast(modo === "libre" ? "Modo Libre: todo abierto" : nuevas.length ? `Modo Aventura: se te reconocen ${nuevas.length} lugares por lo que ya sabes` : "Modo Aventura: Gádir se abrirá a medida que sepas más", "exito");
    ctx.ir("#inicio");
  };
  return h("div.partida",
    h("h2", "⚔️ ¿Cómo quieres jugar?"),
    h("p.nota", "Puedes cambiar cuando quieras en Ajustes. No pierdes progreso."),
    h("button.tarjeta-partida.aventura", { onclick: () => elegir("aventura") },
      h("span.partida-icono", "🗺️"), h("strong", "Aventura"),
      h("span", "Gádir se abre a medida que sabes más. Desde el principio tienes todos los temas y bloques, la escritura (Scriptorium) y el repaso espaciado; los demás modos se abren al dominar temas."),
      h("small", hayProgreso ? "Se te reconocerá lo que ya sabes; lo demás quedará «en obras» (siempre con llave para abrirlo ya)." : "Recomendado si empiezas.")),
    h("button.tarjeta-partida.libre", { onclick: () => elegir("libre") },
      h("span.partida-icono", "🔓"), h("strong", "Libre"),
      h("span", "Todo abierto desde el primer minuto, como hasta ahora."),
      h("small", hayProgreso ? "Es como tienes la app ahora mismo." : "Para quien ya lleva tiempo estudiando.")));
}

// Ajustes: selector del modo de partida
export function ajusteModo(ctx) {
  const modo = P.modoPartida(ctx.estado.perfil);
  const abiertos = Object.keys(ctx.estado.perfil.desbloqueos || {}).length;
  const recta = P.rectaFinal(ctx.estado.perfil);
  return h("div.tarjeta.formulario",
    h("h3", "⚔️ Modo de partida"),
    h("div.fila", ["aventura", "libre"].map((m) => h("button.boton", { class: m === modo ? "" : "secundario", "aria-pressed": String(m === modo), onclick: () => {
      if (m === modo) return;
      const nuevas = P.cambiarModo(ctx.estado, m, ctx.progreso(true).m, { bloques: bloquesIds(ctx) });
      ctx.guardar();
      toast(m === "libre" ? "Modo Libre: todo abierto" : `Modo Aventura${nuevas.length ? `: se te reconocen ${nuevas.length} lugares` : ""}`, "exito");
      ctx.ir("#ajustes");
    } }, m === "aventura" ? "🗺️ Aventura" : "🔓 Libre"))),
    h("p.nota", modo === "libre" ? "Todo abierto. Si pasas a Aventura se te reconoce lo que ya sabes." :
      `Los modos se abren al saber más (${abiertos} lugar${abiertos === 1 ? "" : "es"} ganado${abiertos === 1 ? "" : "s"}). Temas, bloques, Scriptorium y repaso están siempre abiertos.${recta ? " Recta final (≤ 45 días para el examen): todo abierto." : ""}`));
}

// ---------- Árbol del saber (en el Atlas)
const DIAS_TXT = { 0: "Hoy", 7: "+7 días", 30: "+30 días" };

function colorHoja(p, azar) {
  const x = Math.max(0, (p - azar) / (1 - azar));   // 0 = azar, 1 = lo sabes todo
  return x >= 0.8 ? "h5" : x >= 0.6 ? "h4" : x >= 0.4 ? "h3" : x >= 0.2 ? "h2" : "h1";
}

const solidezTxt = (x) => (!x.vistas ? "—" : x.solidez < 1 ? "<1 d" : `${Math.round(x.solidez)} d`);
const diasTxt = (d) => (d == null ? "más de un año" : d <= 0 ? "ya" : d === 1 ? "1 día" : `${d} días`);

// Copa del árbol: ramas (bloques) con sus hojas (temas) colgadas del tronco, alternando a izquierda y derecha
function copa(ctx, arb, dias, alElegir) {
  const COL = 3, HOJA = 52, CAB = 26;
  let yI = 0, yD = 0;
  const grupos = arb.ramas.map((r, i) => {
    const filas = Math.ceil(r.temas.length / COL);
    const alto = CAB + filas * HOJA + 10;
    const izq = yI <= yD;
    const y = izq ? yI : yD;
    if (izq) yI += alto + 12; else yD += alto + 12;
    return { r, i, izq, y, alto };
  });
  const H = Math.max(yI, yD) + 70;
  const tronco = 180;
  const ramasSvg = sv("svg", { class: "arbol-svg", viewBox: `0 0 360 ${H}`, width: "100%", height: H, "aria-hidden": "true", preserveAspectRatio: "none" },
    sv("path", { class: "arbol-tronco", d: `M${tronco - 14} ${H} C ${tronco - 8} ${H - 60}, ${tronco - 6} 40, ${tronco} 0 C ${tronco + 6} 40, ${tronco + 8} ${H - 60}, ${tronco + 14} ${H} Z` }),
    grupos.map((g) => {
      const yCentro = H - g.y - g.alto / 2 - 30;  // las ramas crecen de abajo arriba
      const xFin = g.izq ? 90 : 270;
      const reg = M.regionDeBloque(g.r.id, g.i);
      return sv("path", { class: "arbol-rama", "data-region": reg.clave, d: `M${tronco} ${yCentro + 26} Q ${(tronco + xFin) / 2} ${yCentro + 30}, ${xFin} ${yCentro}`, "stroke-width": String(4 + 10 * (g.r.peso || 0)) });
    }));
  const cont = h("div.arbol-copa", { style: `height:${H}px` }, ramasSvg,
    grupos.map((g) => {
      const reg = M.regionDeBloque(g.r.id, g.i);
      const top = H - g.y - g.alto - 30;
      return h("div.arbol-grupo", { "data-region": reg.clave, class: g.izq ? "izq" : "der", style: `top:${top}px;height:${g.alto}px` },
        h("div.arbol-grupo-cab", `${g.r.icono} ${g.r.nombre} · ${pct(g.r.proy[dias])}`),
        h("div.arbol-hojas", g.r.temas.map((x) => {
          const p = x.proy[dias];
          const clase = x.yema ? "yema" : colorHoja(p, arb.azar);
          const cayendo = dias === 0 ? x.marchita : x.proy[dias] - x.dominio < -0.05;
          return h("button.hoja-arbol", {
            class: `${clase}${cayendo && !x.yema ? " marchita" : ""}`,
            "aria-label": `${x.codigo}, ${x.titulo.replace(/\.+$/, "")}. ${x.yema ? "Yema: aún sin datos suficientes. " : ""}Dominio ${DIAS_TXT[dias].toLowerCase()}: ${pct(p)}. En 7 días: ${pct(x.proy[7])}. ${x.vistas ? `Aguanta unos ${Math.round(x.solidez)} días sin repasar.` : ""} ${x.vistas} de ${x.total} preguntas vistas.`,
            onclick: (ev) => alElegir(x, ev.currentTarget),
          }, h("span.hoja-forma", { "aria-hidden": "true" }, x.flores ? "🌸".repeat(x.flores) : ""), h("span.hoja-codigo", x.codigo));
        })));
    }));
  return cont;
}

function detalleHoja(ctx, x, arb) {
  return h("div.arbol-detalle",
    h("h3", `${x.codigo} · ${x.titulo}`),
    h("div.arbol-cifras",
      h("div", h("strong", pct(x.dominio)), h("small", "dominio hoy")),
      h("div", h("strong", pct(x.proy[7])), h("small", "en 7 días")),
      h("div", h("strong", pct(x.proy[30])), h("small", "en 30 días")),
      h("div", h("strong", solidezTxt(x)), h("small", "solidez"))),
    h("p.nota", x.vistas
      ? `Has visto ${x.vistas} de ${x.total} preguntas (${pct(x.cobertura)}). Con preguntas nuevas acertarías un ${pct(x.examen)}. ${x.bajaEn != null ? `Si no repasas, baja en ${diasTxt(x.bajaEn)}.` : "Aguanta más de un año."}${x.ganancia > 0.005 ? ` Repasar hoy lo vencido sube ${pct(x.ganancia)}.` : ""}`
      : `Aún no has visto este tema: el árbol supone el azar (${pct(arb.azar)}).`),
    h("div.fila",
      h("button.boton", { disabled: !x.total, onclick: () => iniciarSesion(ctx, "tema", { temas: [x.codigo], n: 15, titulo: `${x.codigo} · ${x.titulo}` }) }, "📖 Entrenar"),
      h("button.boton.secundario", { onclick: () => ctx.ir(`#mazmorra/${x.codigo}`) }, "🏰 Mazmorra")));
}

export function arbolTarjeta(ctx) {
  const { arb } = ctx.progreso();
  const gl = arb.global;
  const cont = h("div");
  let dias = 0;
  const detalle = h("div", { "aria-live": "polite" });
  const elegir = (x) => { detalle.replaceChildren(detalleHoja(ctx, x, arb)); detalle.scrollIntoView?.({ block: "nearest" }); };
  const bt = gl.vistas >= 30 ? D.backtest({ intentos: ctx.estado.intentos, items: ctx.datos.todos, convId: ctx.convId, g: arb.azar }) : null;
  const pintar = () => cont.replaceChildren(
    h("div.fila.arbol-tiempo", { role: "group", "aria-label": "Pasar el tiempo sin repasar" },
      D.PROYECCIONES.map((d) => h("button.boton", { class: d === dias ? "" : "secundario", "aria-pressed": String(d === dias), onclick: () => { dias = d; pintar(); } }, DIAS_TXT[d]))),
    dias === 0 ? "" : h("p.nota.centro", `Así estaría tu árbol si no repasas en ${d2(dias)}: ${pct(gl.proy[dias])} de dominio (hoy ${pct(gl.dominio)}).`),
    copa(ctx, arb, dias, elegir));
  const d2 = (d) => `${d} días`;
  pintar();
  return h("section.tarjeta.arbol", { "aria-labelledby": "arbol-t" },
    h("h3", { id: "arbol-t" }, "🌳 El Ficus de Gádir · lo que sabes hoy"),
    h("div.arbol-cifras",
      h("div", h("strong", pct(gl.dominio)), h("small", "dominio")),
      h("div", h("strong", pct(gl.examen)), h("small", "con preguntas nuevas")),
      h("div", h("strong", solidezTxt(gl)), h("small", "solidez")),
      h("div", h("strong", pct(gl.cobertura)), h("small", "visto"))),
    h("p.nota", "Cada hoja es un tema: su color es cuánto acertarías hoy (baja con los días si no repasas y sube al repasar). 🌸 = aguanta más de 3 semanas; 🌸🌸 = más de 3 meses. Las hojas ocres se están marchitando. Pesa más lo que más cae en los exámenes oficiales."),
    gl.ganancia > 0.005 && h("button.aviso", { onclick: () => iniciarSesion(ctx, "repaso") }, `🪣 Si limpias el Pozo hoy, tu árbol sube ${pct(gl.ganancia)}`),
    cont, detalle,
    bt && bt.altos.n >= 20 && h("p.nota", `🎯 Fiabilidad: cuando el árbol te daba ≥ 70 % de acierto, acertaste el ${pct(bt.altos.acierto)} (${bt.altos.n} respuestas).`),
    h("details", h("summary", "Ver como tabla"),
      h("table.arbol-tabla", h("thead", h("tr", ["Tema", "Hoy", "+7 d", "+30 d", "Solidez", "Visto"].map((t) => h("th", t)))),
        h("tbody", arb.hojas.map((x) => h("tr", h("td", h("button.enlace-boton", { onclick: () => elegir(x) }, x.codigo)), h("td", pct(x.dominio)), h("td", pct(x.proy[7])), h("td", pct(x.proy[30])),
          h("td", solidezTxt(x)), h("td", pct(x.cobertura))))))));
}
