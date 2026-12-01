// Modo audio: la app lee en voz alta preguntas, respuestas y artículos con la voz del propio navegador
// (Web Speech API, sin coste ni conexión). Para repasar caminando o conduciendo.
import { h, montar, toast } from "./ui.js";
import { seleccionar } from "./sesion.js";

export const disponible = () => typeof globalThis.speechSynthesis !== "undefined";

let vozCache;
function voz() {
  if (vozCache !== undefined) return vozCache;
  const voces = globalThis.speechSynthesis?.getVoices?.() || [];
  vozCache = voces.find((v) => v.lang === "es-ES") || voces.find((v) => v.lang?.startsWith("es")) || null;
  if (!voces.length) vozCache = undefined; // aún cargando: volver a intentarlo la próxima vez
  return vozCache || null;
}

// Texto pensado para el oído: siglas y abreviaturas que la voz leería mal
export function paraOir(texto) {
  return String(texto || "")
    .replace(/\b([Aa])rt\.\s*/g, (_, a) => (a === "A" ? "Artículo " : "artículo "))
    .replace(/\b([Aa])pdo\.\s*/g, (_, a) => (a === "A" ? "Apartado " : "apartado "))
    .replace(/\bLRBRL\b/g, "Ley de Bases de Régimen Local")
    .replace(/\bLPACAP\b/g, "Ley de Procedimiento Administrativo Común")
    .replace(/\bEBEP\b/g, "Estatuto Básico del Empleado Público")
    .replace(/\bCE\b/g, "Constitución")
    .replace(/(\d+)\/(\d{4})/g, "$1 de $2")
    .replace(/\s+/g, " ")
    .trim();
}

export function textoPregunta(item, { conOpciones = true } = {}) {
  const ops = conOpciones ? Object.entries(item.opciones || {}).map(([l, t]) => `${l.toUpperCase()}: ${t}.`).join(" ") : "";
  return paraOir(`${item.enunciado} ${ops}`);
}

export function textoRespuesta(item) {
  const correcta = item.opciones?.[item.correcta] || item.respuesta || "";
  return paraOir(`Respuesta ${String(item.correcta || "").toUpperCase()}: ${correcta}. ${item.explicacion || ""}`);
}

// Lee una lista de frases en orden; devuelve una promesa que se resuelve al terminar (o al parar)
export function leer(frases, { velocidad = 1 } = {}) {
  if (!disponible()) return Promise.resolve(false);
  const lista = (Array.isArray(frases) ? frases : [frases]).filter(Boolean);
  return new Promise((resolver) => {
    let i = 0;
    const siguiente = () => {
      if (i >= lista.length) return resolver(true);
      const u = new SpeechSynthesisUtterance(lista[i++]);
      u.lang = "es-ES";
      u.rate = velocidad;
      const v = voz();
      if (v) u.voice = v;
      u.onend = siguiente;
      u.onerror = () => resolver(false);
      speechSynthesis.speak(u);
    };
    siguiente();
  });
}

export function parar() {
  if (disponible()) speechSynthesis.cancel();
}

// Botón pequeño «🔊» para cualquier texto
export function botonEscuchar(obtenerTexto, etiqueta = "🔊 Escuchar") {
  if (!disponible()) return null;
  let sonando = false;
  const b = h("button.enlace-boton.escuchar", {
    type: "button",
    onclick: async () => {
      if (sonando) { parar(); return; }
      sonando = true;
      b.textContent = "⏹ Parar";
      await leer(obtenerTexto());
      sonando = false;
      b.textContent = etiqueta;
    },
  }, etiqueta);
  return b;
}

const espera = (ms, control) => new Promise((r) => { control.despertar = r; control.timer = setTimeout(r, ms); });

// ---------- Vista del modo audio (#audio)
export function audioVista(ctx) {
  const cont = h("div");
  const opciones = { fuente: "repaso", pausa: 6, velocidad: 1, opciones: true };
  const control = { activo: false, i: 0, items: [], timer: null };

  const detener = () => {
    control.activo = false;
    clearTimeout(control.timer);
    control.despertar?.();
    parar();
  };
  window.addEventListener("hashchange", detener, { once: true });

  const pintar = () => {
    const item = control.items[control.i];
    montar(cont,
      h("h2", "🎧 Modo audio"),
      !disponible() && h("div.aviso.alto", "Este navegador no puede leer en voz alta. Prueba con Chrome o Safari actualizados."),
      h("div.tarjeta.formulario",
        h("label", "Qué escuchar", h("select", { onchange: (e) => (opciones.fuente = e.target.value) },
          [["repaso", "Repasos pendientes"], ["falladas", "Lo que has fallado"], ["tarjetas", "Tarjetas de texto literal"], ["tema", "Preguntas al azar de tu convocatoria"]]
            .map(([v, t]) => h("option", { value: v, selected: v === opciones.fuente }, t)))),
        h("label", `Pausa para pensar: ${opciones.pausa} s`, h("input", { type: "range", min: 2, max: 15, value: opciones.pausa, oninput: (e) => { opciones.pausa = +e.target.value; e.target.previousSibling.textContent = `Pausa para pensar: ${opciones.pausa} s`; } })),
        h("label", "Velocidad", h("select", { onchange: (e) => (opciones.velocidad = +e.target.value) },
          [0.85, 1, 1.15, 1.3].map((v) => h("option", { value: v, selected: v === opciones.velocidad }, `${v}×`)))),
        h("label.interruptor", h("input", { type: "checkbox", checked: opciones.opciones, onchange: (e) => (opciones.opciones = e.target.checked) }), " Leer también las opciones")),
      h("div.acciones",
        control.activo
          ? [h("button.boton", { onclick: () => { detener(); pintar(); } }, "⏹ Parar"),
            h("button.boton.secundario", { onclick: () => { control.saltar = true; parar(); clearTimeout(control.timer); control.despertar?.(); } }, "⏭ Siguiente")]
          : h("button.boton", { disabled: !disponible(), onclick: empezar }, "▶ Empezar")),
      item && h("div.tarjeta", h("p.etiqueta", `${control.i + 1} de ${control.items.length}`), h("p.enunciado", item.enunciado)),
      h("p.nota", "Con la pantalla bloqueada algunos móviles paran la voz: déjala encendida o usa auriculares con la app abierta. El modo audio no cuenta como respuesta (no cambia tus estadísticas)."));
  };

  async function empezar() {
    const fuente = opciones.fuente === "tema" ? "relampago" : opciones.fuente;
    control.items = seleccionar(fuente, { datos: ctx.datos, conv: ctx.conv, convId: ctx.convId, estado: ctx.estado, n: 30 }).filter((x) => !x.caso);
    if (!control.items.length) { toast("No hay nada que escuchar con esa opción.", "aviso"); return; }
    control.activo = true;
    control.i = 0;
    pintar();
    while (control.activo && control.i < control.items.length) {
      const item = control.items[control.i];
      control.saltar = false;
      await leer([`Pregunta ${control.i + 1}.`, textoPregunta(item, { conOpciones: opciones.opciones && item.tipo !== "tarjeta" })], opciones);
      if (!control.activo) break;
      if (!control.saltar) await espera(opciones.pausa * 1000, control);
      if (!control.activo) break;
      if (!control.saltar) await leer(textoRespuesta(item), opciones);
      control.i++;
      if (control.activo) pintar();
    }
    if (control.activo) { toast("🎧 Sesión de audio terminada", "exito"); }
    control.activo = false;
    pintar();
  }

  pintar();
  return cont;
}
