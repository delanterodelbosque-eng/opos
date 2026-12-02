// Scriptorium: preparación de la prueba escrita. Lógica pura (sin DOM), testeable.
// · Runas del tema: escribir de memoria el esqueleto de un tema (epígrafes, artículos clave, datos duros)
//   y compararlo con el esqueleto oficial (Anexo I + mapa de artículos + BOE). Cada tema es una tarjeta FSRS.
// · Encargos del Gremio: resolver por escrito un supuesto práctico verificado, puntuarse con una rúbrica
//   ANTES de ver la clave y comparar (calibración: «Ojo de halcón»).
// El corrector es determinista y orientativo: propone, la persona decide (puede corregir cada marca).
import { repasar, NOTA, recuerdoActual, vencidos } from "./fsrs.js";
import { sumarXP } from "./estado.js";

const VACIAS = new Set(("para por como sobre entre desde hasta ante bajo cada todo toda todos todas otro otra otros otras " +
  "este esta estos estas ese esos esas aquel cual cuales cuando donde segun sino tambien tanto tras sobre mediante " +
  "seran sera son ser estan esta haber hayan pueda puedan podra podran debe deben dicho dicha dichos dichas mismo misma " +
  "especial referencia breve concepto conceptos clases clase general generales principales principal tipos tipo " +
  "regimen juridico juridica normas norma ambito aplicacion caracteristicas").split(" "));

const NUMEROS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, noventa: 90, cien: 100 };

export const MINUTOS_RUNA = 4;
export const MINUTOS_ENCARGO = 20;
export const MAX_CUESTIONES = 8;
export const TAM_TRAMO = 6;
export const RUBRICA = [
  { id: "cuestiones", nombre: "Identifiqué las cuestiones", niveles: ["Se me escaparon varias", "Vi las principales", "Vi todas"] },
  { id: "norma", nombre: "Cité la norma y el artículo", niveles: ["Sin citas o erróneas", "Alguna cita correcta", "Norma y artículo en cada una"] },
  { id: "conclusion", nombre: "Llegué a una conclusión clara", niveles: ["Sin conclusión", "Conclusión incompleta", "Conclusión concreta (plazo, órgano, decisión)"] },
];

export function normalizar(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ/]+/g, " ")
    .replace(/\b[a-z]+\b/g, (w) => (w in NUMEROS ? String(NUMEROS[w]) : w))
    .replace(/\s+/g, " ").trim();
}

// Raíces de 6 letras de las palabras con contenido: tolera plurales y pequeñas variaciones
export function raices(t) {
  return new Set(normalizar(t).split(" ").filter((w) => w.length >= 4 && !VACIAS.has(w) && !/^\d+$/.test(w)).map((w) => w.slice(0, 6)));
}

// Números de artículo citados: «art. 21», «artículos 47 y 48», «arts. 106-111»
export function articulosCitados(texto) {
  const res = new Set();
  const t = String(texto || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  for (const m of t.matchAll(/\bart(?:iculos?|s)?\.?\s*((?:\d+\s*(?:bis|ter)?(?:\.\d+)?\s*(?:[,;\-–]|\by\b|\be\b|\bal?\b)?\s*)+)/g)) {
    const trozo = m[1].replace(/\.\d+/g, ""); // «art. 21.3» → 21 (el apartado no cuenta)
    for (const r of trozo.matchAll(/(\d+)\s*(?:[-–]|\bal?\b)\s*(\d+)/g)) {
      const [a, b] = [+r[1], +r[2]];
      if (b > a && b - a <= 30) for (let n = a; n <= b; n++) res.add(String(n));
    }
    for (const n of trozo.match(/\d+/g) || []) res.add(n);
  }
  return res;
}

const numeroDe = (etiqueta) => (String(etiqueta).match(/\d+/) || [""])[0];

function proporcion(lista) {
  return lista.length ? lista.filter((x) => x.ok).length / lista.length : null;
}

// Cobertura ponderada: epígrafes 50 %, artículos clave 30 %, datos duros 20 % (se reparte si falta un grupo)
export function coberturaDe({ epigrafes = [], calientes = [], datos = [] }) {
  const partes = [[proporcion(epigrafes), 0.5], [proporcion(calientes), 0.3], [proporcion(datos), 0.2]].filter(([p]) => p !== null);
  const peso = partes.reduce((x, [, w]) => x + w, 0);
  return peso ? partes.reduce((x, [p, w]) => x + p * w, 0) / peso : 0;
}

export function evaluarRunas(texto, esq) {
  const r = raices(texto);
  const plano = ` ${normalizar(texto)} `;
  const citados = articulosCitados(texto);
  const epigrafes = (esq?.epigrafes || []).map((e) => {
    const claves = [...raices(e)];
    const aciertos = claves.filter((k) => r.has(k)).length;
    return { texto: e, ok: claves.length > 0 && aciertos / claves.length >= 0.5 };
  });
  const calientes = (esq?.calientes || []).map((c) => ({ ...c, ok: citados.has(numeroDe(c.etiqueta)) }));
  const datos = (esq?.datos || []).map((d) => ({ ...d, ok: plano.includes(` ${normalizar(d.respuesta)} `) }));
  const res = { epigrafes, calientes, datos };
  return { ...res, cobertura: coberturaDe(res) };
}

export const NIVELES_RUNA = [
  { min: 0.9, nombre: "Runa maestra", icono: "🌟", clase: "maestra" },
  { min: 0.75, nombre: "Runa ardiente", icono: "🔥", clase: "ardiente" },
  { min: 0.5, nombre: "Runa viva", icono: "✨", clase: "viva" },
  { min: 0.25, nombre: "Runa tenue", icono: "🕯️", clase: "tenue" },
  { min: 0, nombre: "Runa apagada", icono: "🪨", clase: "apagada" },
];
export const nivelRuna = (c) => NIVELES_RUNA.find((n) => (c ?? 0) >= n.min);

const notaRuna = (c) => (c >= 0.9 ? NOTA.FACIL : c >= 0.7 ? NOTA.BIEN : c >= 0.4 ? NOTA.DIFICIL : NOTA.OTRA_VEZ);

function cajon(estado, tipo, convId) {
  estado.escritos ||= { runas: {}, encargos: {} };
  estado.escritos[tipo] ||= {};
  return (estado.escritos[tipo][convId] ||= {});
}

// Graba un intento (con las marcas ya corregidas por la persona). Devuelve el XP ganado y si es récord.
export function registrarRunas(estado, convId, tema, res, ahora = Date.now(), ms = 0) {
  const caja = cajon(estado, "runas", convId);
  const r = (caja[tema] ||= { intentos: [], mejor: 0, fsrs: null });
  const cobertura = coberturaDe(res);
  const agujeros = [
    ...res.epigrafes.filter((e) => !e.ok).map((e) => e.texto),
    ...res.calientes.filter((c) => !c.ok).map((c) => `${c.nombre} ${c.etiqueta}`),
    ...res.datos.filter((d) => !d.ok).map((d) => `${d.respuesta} (${d.nombre}, ${d.articulo})`),
  ];
  const record = r.intentos.length > 0 && cobertura > r.mejor + 1e-9;   // la primera vez no es récord
  r.intentos = [...r.intentos, { t: ahora, cobertura, agujeros, ms }].slice(-10);
  r.mejor = Math.max(r.mejor, cobertura);
  r.fsrs = repasar(r.fsrs, notaRuna(cobertura), ahora);
  const xp = sumarXP(estado, 20 + Math.round(60 * cobertura) + (record ? 30 : 0), "runas", ahora);
  return { cobertura, nivel: nivelRuna(cobertura), agujeros, record, xp };
}

// Estado de cada tema del temario en el Scriptorium (para el mapa de runas y la sugerencia del día)
export function temasRunas(estado, convId, esqueletos, ahora = Date.now()) {
  const caja = estado.escritos?.runas?.[convId] || {};
  const fsrsMapa = Object.fromEntries(Object.entries(caja).filter(([, r]) => r.fsrs).map(([t, r]) => [t, r.fsrs]));
  const venc = new Set(vencidos(fsrsMapa, ahora));
  return Object.entries(esqueletos || {}).map(([tema, esq]) => {
    const r = caja[tema];
    const ultima = r?.intentos?.at(-1)?.cobertura ?? null;
    return { tema, titulo: esq.titulo, nunca: !r, vencida: venc.has(tema), ultima, mejor: r?.mejor ?? 0,
      recuerdo: r?.fsrs ? recuerdoActual(r.fsrs, ahora) : 0, nivel: r ? nivelRuna(ultima) : null };
  });
}

// Qué runa invocar hoy: primero las que tocan repaso, luego las nunca escritas, luego la más débil
export function runaSugerida(lista) {
  return lista.find((x) => x.vencida) || lista.find((x) => x.nunca) || [...lista].sort((a, b) => a.recuerdo - b.recuerdo)[0] || null;
}

// ---------- Encargos del Gremio (supuesto práctico por escrito)
export function casosEscritos(preguntas, convId) {
  const casos = new Map();
  for (const p of preguntas || []) {
    if (!p.caso || !(p.temas?.[convId] || []).length) continue;
    const c = casos.get(p.caso.id) || { id: p.caso.id, texto: p.caso.texto, cuestiones: [], temas: new Set() };
    c.cuestiones.push(p);
    for (const t of p.temas[convId]) c.temas.add(t);
    casos.set(p.caso.id, c);
  }
  const res = [];
  for (const c of casos.values()) {
    if (c.cuestiones.length < 3) continue;
    const base = { ...c, temas: [...c.temas].sort() };
    // Los supuestos oficiales tipo test traen 20+ cuestiones: para escribir se trocean en encargos de 4-6
    const partes = c.cuestiones.length > MAX_CUESTIONES ? Math.ceil(c.cuestiones.length / TAM_TRAMO) : 1;
    if (partes === 1) { res.push({ ...base, parte: null }); continue; }
    const tam = Math.ceil(c.cuestiones.length / partes);
    for (let k = 0; k < partes; k++) {
      const cuestiones = c.cuestiones.slice(k * tam, (k + 1) * tam);
      const temas = [...new Set(cuestiones.flatMap((q) => q.temas[convId]))].sort();
      if (cuestiones.length) res.push({ ...base, id: `${c.id}#${k + 1}`, cuestiones, temas, parte: { n: k + 1, de: partes } });
    }
  }
  return res;
}

export function evaluarEncargo(respuestas, caso) {
  const cuestiones = caso.cuestiones.map((q, i) => {
    const texto = respuestas?.[i] || "";
    const citados = articulosCitados(texto);
    const articulos = (q.referencias || []).filter((r) => /^\d/.test(String(r.articulo || "")))
      .map((r) => ({ norma: r.norma, articulo: String(r.articulo), ok: citados.has(numeroDe(r.articulo)) }));
    const claves = [...raices(q.opciones?.[q.correcta] || "")];
    const hechas = raices(texto);
    const claveOk = claves.length > 0 && claves.filter((k) => hechas.has(k)).length / claves.length >= 0.5;
    return { id: q.id, enunciado: q.enunciado, correcta: q.opciones?.[q.correcta] || "", explicacion: q.explicacion || "",
      articulos, claveOk, ok: claveOk, escrito: texto.trim().length > 0 };
  });
  return { cuestiones, auto: autoEncargo(cuestiones) };
}

// Nota automática orientativa por cuestión: 0,8 por la solución + 0,2 por citar el artículo
// (si la cuestión no tiene artículo que citar, esos 0,2 van con la solución)
export function autoEncargo(cuestiones) {
  if (!cuestiones.length) return 0;
  const cita = (c) => (c.articulos.length ? c.articulos.some((a) => a.ok) : c.ok);
  const pts = cuestiones.map((c) => (c.ok ? 0.8 : 0) + (cita(c) ? 0.2 : 0));
  return pts.reduce((x, y) => x + y, 0) / cuestiones.length;
}

export const notaRubrica = (valores) => {
  const v = RUBRICA.map((c) => Number(valores?.[c.id] ?? 0));
  return v.reduce((x, y) => x + y, 0) / (2 * RUBRICA.length);
};

export const SELLOS = [
  { min: 0.85, nombre: "Sello de oro", icono: "🥇", clase: "oro" },
  { min: 0.6, nombre: "Sello de plata", icono: "🥈", clase: "plata" },
  { min: 0.35, nombre: "Sello de bronce", icono: "🥉", clase: "bronce" },
  { min: 0, nombre: "Sin sello", icono: "📄", clase: "sin" },
];
export const sello = (p) => SELLOS.find((s) => (p ?? 0) >= s.min);

// Graba un encargo: nota propia (rúbrica, antes de ver la clave) y automática. Premia la honestidad al puntuarse.
export function registrarEncargo(estado, convId, casoId, { auto, propia }, ahora = Date.now(), ms = 0) {
  const caja = cajon(estado, "encargos", convId);
  const lista = (caja[casoId] ||= []);
  lista.push({ t: ahora, auto, propia, ms });
  if (lista.length > 10) lista.splice(0, lista.length - 10);
  const sesgo = propia - auto;
  const ojo = Math.abs(sesgo) <= 0.15;
  const xp = sumarXP(estado, 30 + Math.round(70 * auto) + (ojo ? 25 : 0), "encargo", ahora);
  return { sello: sello(auto), sesgo, ojoDeHalcon: ojo, xp };
}

// Calibración: cuánto se sobrevalora (+) o infravalora (−) la persona al puntuarse, de media
export function calibracion(estado, convId) {
  const todos = Object.values(estado.escritos?.encargos?.[convId] || {}).flat();
  if (!todos.length) return { n: 0, sesgo: 0, error: 0 };
  const sesgos = todos.map((x) => x.propia - x.auto);
  return { n: todos.length, sesgo: sesgos.reduce((a, b) => a + b, 0) / todos.length,
    error: sesgos.reduce((a, b) => a + Math.abs(b), 0) / todos.length };
}

export const mejorSello = (estado, convId, casoId) => {
  const l = estado.escritos?.encargos?.[convId]?.[casoId] || [];
  return l.length ? sello(Math.max(...l.map((x) => x.auto))) : null;
};

// ---------- Lectura ante el Tribunal (desarrollo de un tema completo, escrito y leído en voz alta)
// Minutos por tema: los del ejercicio de desarrollo repartidos entre los temas que se escriben
export function minutosDesarrollo(conv) {
  const e = (conv?.ejercicios || []).find((x) => x.tipo === "desarrollo");
  if (!e?.minutos) return 60;
  const m = String(e.descripcion || "").match(/\b(dos|tres|cuatro|[2-4])\s+temas\b/i);
  const n = m ? ({ dos: 2, tres: 3, cuatro: 4 }[m[1].toLowerCase()] || Number(m[1])) : 1;
  return Math.round(e.minutos / n);
}

export const palabras = (t) => (String(t || "").match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+/g) || []).length;

export function registrarDesarrollo(estado, convId, tema, { res, texto, msEscritura = 0, msLectura = 0 }, ahora = Date.now()) {
  const caja = cajon(estado, "desarrollos", convId);
  const lista = (caja[tema] ||= []);
  const cobertura = coberturaDe(res);
  const n = palabras(texto);
  const ppm = msLectura > 0 ? Math.round(n / (msLectura / 60000)) : null;
  lista.push({ t: ahora, cobertura, palabras: n, msEscritura, msLectura, ppm });
  if (lista.length > 10) lista.splice(0, lista.length - 10);
  const xp = sumarXP(estado, 40 + Math.round(80 * cobertura), "tribunal", ahora);
  return { cobertura, nivel: nivelRuna(cobertura), palabras: n, ppm, xp };
}
