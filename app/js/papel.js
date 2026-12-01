// Simulacro en papel: imprime el examen y su hoja de respuestas, haces el examen con boli y cronómetro
// (como el día real) y luego metes tus marcas para corregirlo con la puntuación oficial.
import { h, montar, toast, confirmar } from "./ui.js";
import { seleccionar } from "./sesion.js";
import { corregirPapel } from "./juego.js";

const LETRAS = ["a", "b", "c", "d"];

export function examenPapel(ctx, ejIndice, semilla = Date.now()) {
  const items = seleccionar("simulacro", { datos: ctx.datos, conv: ctx.conv, convId: ctx.convId, estado: ctx.estado, ejercicio: ejIndice, semilla });
  return { t: Date.now(), s: semilla, conv: ctx.convId, ejercicio: ejIndice, ids: items.map((i) => i.id), respuestas: {} };
}

// Convierte lo tecleado («abcd-ab c…» o «1a 2b 3-») en respuestas por posición
export function leerMarcas(texto, n) {
  const res = Array(n).fill(null);
  const t = String(texto || "").toLowerCase().trim();
  if (/\d/.test(t)) {
    for (const [, num, l] of t.matchAll(/(\d+)\s*[\.\-:)]?\s*([a-d\-_x ])/g)) {
      const i = +num - 1;
      if (i >= 0 && i < n) res[i] = LETRAS.includes(l) ? l : null;
    }
  } else {
    [...t.replace(/\s+/g, "")].slice(0, n).forEach((c, i) => { res[i] = LETRAS.includes(c) ? c : null; });
  }
  return res;
}

function imprimir(clase) {
  document.body.classList.add("imprimiendo", clase);
  const limpiar = () => document.body.classList.remove("imprimiendo", "solo-examen", "solo-hoja");
  window.addEventListener("afterprint", limpiar, { once: true });
  try {
    window.print();
  } catch {
    toast("Usa «Imprimir» en el menú del navegador (o guarda como PDF).", "aviso");
  }
  setTimeout(limpiar, 60000);
}

export function papelVista(ctx) {
  const cont = h("div");
  const ejercicios = (ctx.conv.ejercicios || []).map((e, i) => ({ ...e, i })).filter((e) => e.tipo === "test");
  const porId = new Map(ctx.datos.preguntas.map((p) => [p.id, p]));

  const pintar = () => {
    const papel = ctx.estado.papel && ctx.estado.papel.conv === ctx.convId ? ctx.estado.papel : null;
    const items = papel ? papel.ids.map((id) => porId.get(id)).filter(Boolean) : [];
    const ej = papel ? ctx.conv.ejercicios?.[papel.ejercicio] || {} : {};
    const marcas = papel?.respuestas || {};
    const respondidas = Object.values(marcas).filter(Boolean).length;

    const nuevo = (i) => async () => {
      if (papel && respondidas && !(await confirmar("Ya tienes un examen en papel a medias. ¿Generar otro y descartarlo?", { si: "Generar otro" }))) return;
      ctx.estado.papel = examenPapel(ctx, i);
      ctx.guardar();
      pintar();
    };
    const marcar = (n, l) => {
      papel.respuestas[n] = papel.respuestas[n] === l ? null : l;
      ctx.guardar();
      pintar();
    };
    const pegado = h("input", { type: "text", placeholder: "o teclea todas: abcd-ab… (– = blanco) o 1a 2c 3-…", autocomplete: "off" });

    montar(cont,
      h("div.no-imprimir",
        h("h2", "🖨️ Simulacro en papel"),
        h("p", "El día del examen es en papel, con hoja de respuestas y reloj. Imprime, hazlo con boli en el tiempo oficial y luego mete tus marcas aquí para corregirlo con la puntuación real."),
        h("div.tarjeta",
          h("h3", papel ? "Generar otro examen" : "1. Genera el examen"),
          h("div.acciones", ejercicios.map((e) => h("button.boton", { class: papel ? "secundario" : "", onclick: nuevo(e.i) },
            `Ejercicio ${e.id} · ${e.preguntas} preg. · ${e.minutos} min`)))),
        papel && h("div.tarjeta",
          h("h3", "2. Imprime"),
          h("p.nota", `${items.length} preguntas · ${ej.minutos || 60} minutos · aciertos ${ej.puntuacion?.acierto ?? "?"}, errores ${ej.puntuacion?.error ?? "?"}. Generado el ${new Date(papel.t).toLocaleDateString("es-ES")}.`),
          h("div.acciones",
            h("button.boton", { onclick: () => imprimir("solo-examen") }, "Imprimir examen"),
            h("button.boton.secundario", { onclick: () => imprimir("solo-hoja") }, "Imprimir hoja de respuestas")),
          h("p.nota", "En el móvil: menú del navegador → Compartir/Imprimir → Guardar como PDF.")),
        papel && h("div.tarjeta",
          h("h3", `3. Mete tus marcas (${respondidas}/${items.length})`),
          h("div.hoja-marcas", items.map((_, n) => h("div.fila-marca",
            h("span.num", n + 1),
            LETRAS.slice(0, Object.keys(items[n].opciones).length).map((l) => h("button.marca", {
              class: marcas[n] === l ? "marcada" : "", "aria-pressed": marcas[n] === l ? "true" : "false",
              "aria-label": `Pregunta ${n + 1}, opción ${l.toUpperCase()}`, onclick: () => marcar(n, l),
            }, l.toUpperCase()))))),
          h("div.acciones", pegado, h("button.boton.secundario", { onclick: () => {
            leerMarcas(pegado.value, items.length).forEach((l, n) => { papel.respuestas[n] = l; });
            ctx.guardar(); pintar();
          } }, "Aplicar")),
          h("button.boton.ancho", { onclick: async () => {
            if (respondidas < items.length && !(await confirmar(`Hay ${items.length - respondidas} en blanco. ¿Corregir así?`, { si: "Corregir" }))) return;
            const letras = items.map((_, n) => marcas[n] || null);
            ctx.estado.papel = null;
            ctx.guardar();
            corregirPapel(ctx, items, letras, papel.ejercicio);
          } }, "4. Corregir"))),
      // ---- Solo para imprimir
      papel && h("section.impresion.examen-impreso",
        h("header.cab-impresion", h("strong", `${ctx.conv.organismo} · ${ctx.conv.plaza}`),
          h("span", ` — Simulacro · ejercicio ${ej.id ?? ""} · ${items.length} preguntas · ${ej.minutos || 60} minutos`),
          h("p", "Nombre: ________________________   Hora de inicio: ______   Hora de fin: ______")),
        h("ol.preguntas-impresas", items.map((p) => h("li",
          p.caso && h("p.caso-impreso", p.caso.texto),
          h("p", p.enunciado),
          h("ol.opciones-impresas", { type: "a" }, Object.values(p.opciones).map((t) => h("li", t))))))),
      papel && h("section.impresion.hoja-impresa",
        h("header.cab-impresion", h("strong", "HOJA DE RESPUESTAS"), h("span", ` — ${items.length} preguntas. Marca con una X; para anular, rodea la X.`)),
        h("div.rejilla-hoja", items.map((_, n) => h("div.celda-hoja", h("span", `${n + 1}.`),
          LETRAS.slice(0, Object.keys(items[n].opciones).length).map((l) => h("span.casilla", l.toUpperCase())))))));
  };
  pintar();
  return cont;
}
