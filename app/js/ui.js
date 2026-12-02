// Mini-librería de interfaz: crear elementos sin innerHTML (todo el texto se inserta como texto, sin riesgo de inyección).

export function h(selector, attrs, ...hijos) {
  if (attrs == null || typeof attrs !== "object" || attrs instanceof Node || Array.isArray(attrs)) {
    hijos.unshift(attrs);
    attrs = {};
  }
  const [, tag = "div", resto = ""] = selector.match(/^([a-z0-9-]*)(.*)$/i) || [];
  const el = document.createElement(tag || "div");
  for (const m of resto.matchAll(/([.#])([\w-]+)/g)) {
    if (m[1] === ".") el.classList.add(m[2]);
    else el.id = m[2];
  }
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className += " " + v;
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k === "value") el.value = v;
    else if (k === "checked") el.checked = Boolean(v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  anadir(el, hijos);
  return el;
}

// Igual que h() pero para SVG (createElementNS). Los atributos se ponen tal cual: sv("rect", { x: 1, class: "pz-sil" })
const NS_SVG = "http://www.w3.org/2000/svg";
export function sv(tag, attrs, ...hijos) {
  if (attrs == null || typeof attrs !== "object" || attrs instanceof Node || Array.isArray(attrs)) { hijos.unshift(attrs); attrs = {}; }
  const el = document.createElementNS(NS_SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) el.setAttribute(k, v === true ? "" : v);
  for (const c of hijos.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

function anadir(el, hijos) {
  for (const c of hijos.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function montar(contenedor, ...hijos) {
  contenedor.replaceChildren();
  anadir(contenedor, hijos);
}

export function barra(valor, { clase = "", etiqueta } = {}) {
  const pct = Math.round(Math.max(0, Math.min(1, valor)) * 100);
  return h("div.barra", { class: clase, role: "progressbar", "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": etiqueta || `${pct} %` },
    h("div.relleno", { style: { width: `${pct}%` } }));
}

let temporizadorToast;
export function toast(texto, tipo = "info") {
  let t = document.getElementById("toast");
  if (!t) document.body.append((t = h("div#toast", { role: "status", "aria-live": "polite" })));
  t.textContent = texto;
  t.className = `visible ${tipo}`;
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => (t.className = ""), 2600);
}

export function descargar(nombre, contenido, tipo = "application/json") {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = h("a", { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    toast("Copiado al portapapeles");
  } catch {
    toast("No se pudo copiar: selecciónalo y cópialo a mano", "aviso");
  }
}

export const pct = (x) => `${Math.round((x || 0) * 100)} %`;
export const num = (x, d = 1) => (x ?? 0).toLocaleString("es-ES", { maximumFractionDigits: d, minimumFractionDigits: d });

// Confirmación dentro de la página (confirm() está bloqueado en algunos visores)
export function confirmar(texto, { si = "Sí", no = "Cancelar" } = {}) {
  return new Promise((resolver) => {
    const cerrar = (v) => { fondo.remove(); resolver(v); };
    const fondo = h("div.modal-fondo", { role: "dialog", "aria-modal": "true", onclick: (e) => { if (e.target === fondo) cerrar(false); } },
      h("div.modal", h("p", texto), h("div.acciones",
        h("button.boton.secundario", { onclick: () => cerrar(false) }, no),
        h("button.boton", { onclick: () => cerrar(true) }, si))));
    document.body.append(fondo);
    fondo.querySelector(".boton:not(.secundario)").focus();
  });
}

// Duración legible: «45 s», «12 min 30 s», «1 h 05 min»
export function duracion(ms) {
  if (ms == null) return "—";
  const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), seg = s % 60;
  if (h) return `${h} h ${String(m).padStart(2, "0")} min`;
  if (m) return `${m} min${seg ? ` ${seg} s` : ""}`;
  return `${seg} s`;
}

// ---------- Hojas (panel inferior accesible: foco atrapado, Escape y retorno de foco)
let hojaAbierta = null;
export function cerrarHoja(devolverFoco = true) {
  if (!hojaAbierta) return;
  const { fondo, origen, alTecla, alCerrar } = hojaAbierta;
  document.removeEventListener("keydown", alTecla);
  fondo.remove();
  hojaAbierta = null;
  alCerrar?.();
  if (devolverFoco && origen?.isConnected) origen.focus();
}

export function mostrarHoja({ idTitulo, region, hijos, origen, clase = "", alCerrar = null }) {
  cerrarHoja(false);
  const fondo = h("div.hoja-fondo", { class: clase, onclick: (ev) => { if (ev.target === fondo) cerrarHoja(); } },
    h("div.hoja", { role: "dialog", "aria-modal": "true", "aria-labelledby": idTitulo, "data-region": region },
      h("div.hoja-asa", { "aria-hidden": "true" }), hijos));
  const alTecla = (ev) => {
    if (ev.key === "Escape") return cerrarHoja();
    if (ev.key !== "Tab") return;
    const f = [...fondo.querySelectorAll("button:not([disabled]), summary")];
    if (!f.length) return;
    const primero = f[0], ultimo = f[f.length - 1];
    if (ev.shiftKey && document.activeElement === primero) { ev.preventDefault(); ultimo.focus(); }
    else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primero.focus(); }
  };
  document.addEventListener("keydown", alTecla);
  window.addEventListener("hashchange", () => cerrarHoja(false), { once: true });
  document.body.append(fondo);
  hojaAbierta = { fondo, origen, alTecla, alCerrar };
  fondo.querySelector("button:not([disabled])")?.focus();
}
