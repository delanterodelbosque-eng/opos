// Herramientas de estudio (lógica pura, sin DOM, testeable):
// · Inspector: tú auditas preguntas contra el artículo; los fallos salen como reportes (scripts/importar_reportes.py)
// · Duelo de gemelos: pares de datos del texto literal que se confunden entre sí
// · Grimorio: todos los plazos, mayorías y órganos del temario, filtrables
// · Ritmo por tema: dónde respondes más lento que el examen
// · Cuenta atrás: plan de carga hasta la fecha del examen
import { DIA, barajar, sinTildes } from "./util.js";
import { normalizar } from "./escritos.js";

// ---------- Inspector
export const TAM_INSPECCION = 20;

export function candidatasInspeccion(preguntas, estado, convId) {
  const hechas = estado.inspecciones || {};
  return (preguntas || []).filter((p) => p.tipo !== "tarjeta" && p.origen !== "importada" && !hechas[p.id]
    && (p.bloques || []).length > 0 && (!convId || (p.temas?.[convId] || []).length > 0));
}

export function seleccionarInspeccion(preguntas, estado, convId, n = TAM_INSPECCION, aleatorio = Math.random) {
  return barajar(candidatasInspeccion(preguntas, estado, convId), aleatorio).slice(0, n);
}

// veredicto: "bien" | "fallo" | "duda". Un fallo se convierte en reporte (la pregunta pasará a «revisar» al importarlo)
export function registrarInspeccion(estado, id, veredicto, motivo = "", ahora = Date.now()) {
  estado.inspecciones ||= {};
  estado.inspecciones[id] = { v: veredicto, t: ahora, ...(motivo ? { motivo } : {}) };
  if (veredicto === "fallo") {
    estado.reportes ||= [];
    estado.reportes.push({ id, motivo: `Inspector: ${motivo || "no coincide con el artículo"}`, fecha: new Date(ahora).toISOString().slice(0, 10) });
  }
}

export function resumenInspeccion(estado) {
  const v = Object.values(estado.inspecciones || {});
  const fallos = v.filter((x) => x.v === "fallo").length;
  const juzgadas = v.filter((x) => x.v !== "duda").length;
  return { revisadas: v.length, fallos, dudas: v.length - juzgadas, tasa: juzgadas ? fallos / juzgadas : null };
}

// ---------- Duelo de gemelos
const VACIAS = new Set("para por como sobre entre desde hasta cada todo toda todos todas otro otra este esta estos estas cual cuales cuando donde sera seran podra podran debera deberan dicho dicha mismo misma".split(" "));
const raicesFrase = (t) => new Set(sinTildes(String(t || "").toLowerCase()).replace(/_+/g, " ").split(/[^a-z0-9ñ]+/)
  .filter((w) => w.length >= 4 && !VACIAS.has(w)).map((w) => w.slice(0, 6)));
// «un año» y «1 año» son el mismo dato
const normResp = (t) => normalizar(t);

function jaccard(a, b) {
  let comun = 0;
  for (const x of a) if (b.has(x)) comun++;
  const union = a.size + b.size - comun;
  return union ? comun / union : 0;
}

export const MIN_PARECIDO = 0.35;

// Empareja tarjetas del mismo tipo y norma con frases parecidas y respuesta distinta (cada tarjeta, en un solo par)
export function gemelos(tarjetas, convId, minimo = MIN_PARECIDO) {
  const grupos = new Map();
  for (const t of tarjetas || []) {
    if (convId && !(t.temas?.[convId] || []).length) continue;
    const k = `${t.tipo}|${t.norma}`;
    if (!grupos.has(k)) grupos.set(k, []);
    const llena = normResp(String(t.frase).replace(/_{3,}/, t.respuesta)).replace(/[^a-z0-9ñ ]/g, "");
    grupos.get(k).push({ t, r: raicesFrase(t.frase), resp: normResp(t.respuesta), llena });
  }
  const candidatos = [];
  for (const lista of grupos.values()) {
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length; j++) {
        const [a, b] = [lista[i], lista[j]];
        // misma frase con el hueco en otro sitio (o la misma tarjeta repetida): no es una confusión
        if (a.resp === b.resp || a.llena === b.llena || a.r.size < 3 || b.r.size < 3) continue;
        if (a.t.bloque === b.t.bloque && jaccard(raicesFrase(a.llena), raicesFrase(b.llena)) >= 0.8) continue;
        const s = jaccard(a.r, b.r);
        if (s >= minimo) candidatos.push({ a: a.t, b: b.t, parecido: s });
      }
    }
  }
  candidatos.sort((x, y) => y.parecido - x.parecido || x.a.id.localeCompare(y.a.id));
  const usadas = new Set();
  const pares = [];
  for (const c of candidatos) {
    if (usadas.has(c.a.id) || usadas.has(c.b.id)) continue;
    usadas.add(c.a.id); usadas.add(c.b.id);
    pares.push({ id: `${c.a.id}~${c.b.id}`, ...c, temas: [...new Set([...(c.a.temas?.[convId] || []), ...(c.b.temas?.[convId] || [])])].sort() });
  }
  return pares;
}

// Preguntas del duelo: la frase de cada gemelo con sus DOS respuestas como opciones (o la suya o la de su gemelo)
export function preguntasDuelo(pares, aleatorio = Math.random) {
  const res = [];
  for (const p of pares) {
    for (const [yo, otro] of [[p.a, p.b], [p.b, p.a]]) {
      const correctaPrimero = aleatorio() < 0.5;
      res.push({ id: yo.id, par: p.id, frase: yo.frase, norma: yo.norma, articulo: yo.articulo, bloques: yo.bloques || [],
        temas: yo.temas, tipo: "tarjeta", respuesta: yo.respuesta,
        opciones: correctaPrimero ? { a: yo.respuesta, b: otro.respuesta } : { a: otro.respuesta, b: yo.respuesta },
        correcta: correctaPrimero ? "a" : "b" });
    }
  }
  return barajar(res, aleatorio);
}

// Pares que tocan hoy: primero los que tienen alguna tarjeta fallada o vencida, luego los nunca vistos
export function paresDelDia(pares, estado, n = 4, ahora = Date.now(), aleatorio = Math.random) {
  const ult = {};
  for (const i of estado.intentos || []) if (i.ok !== null) ult[i.id] = i.ok;
  const vence = (id) => estado.fsrs?.[id] && estado.fsrs[id].proximo <= ahora;
  const prioridad = (p) => (ult[p.a.id] === false || ult[p.b.id] === false ? 0 : vence(p.a.id) || vence(p.b.id) ? 1
    : ult[p.a.id] === undefined && ult[p.b.id] === undefined ? 2 : 3);
  return barajar(pares, aleatorio).sort((x, y) => prioridad(x) - prioridad(y)).slice(0, n);
}

// ---------- Grimorio
export const TIPOS_GRIMORIO = { plazo: "⏳ Plazos", mayoria: "🗳️ Mayorías", porcentaje: "📊 Porcentajes", organo: "🏛️ Órganos" };

const numArticulo = (a) => parseInt(String(a || "").match(/\d+/)?.[0] || "0", 10);

export function grimorio(tarjetas, convId, { tema = "", tipo = "", texto = "" } = {}) {
  const q = sinTildes(texto.toLowerCase().trim());
  const vistos = new Set();
  const res = [];
  for (const t of tarjetas || []) {
    const temas = t.temas?.[convId] || [];
    if (!temas.length || (tema && !temas.includes(tema)) || (tipo && t.tipo !== tipo)) continue;
    const clave = `${t.norma}|${t.bloque}|${normResp(t.respuesta)}|${normResp(t.frase).slice(0, 60)}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const completa = String(t.frase).replace(/_{3,}/, `[${t.respuesta}]`);
    if (q && !sinTildes(`${completa} ${t.articulo}`.toLowerCase()).includes(q)) continue;
    res.push({ id: t.id, tipo: t.tipo, norma: t.norma, articulo: t.articulo, bloque: t.bloque, bloques: t.bloques || [],
      respuesta: t.respuesta, frase: completa, temas });
  }
  return res.sort((a, b) => a.norma.localeCompare(b.norma) || numArticulo(a.articulo) - numArticulo(b.articulo) || a.respuesta.localeCompare(b.respuesta));
}

// ---------- Ritmo por tema
export const MIN_RITMO = 5;
const MAX_MS = 10 * 60000;   // más de 10 min en una pregunta = se dejó la app abierta

export function ritmoExamen(conv) {
  const e = (conv?.ejercicios || []).find((x) => x.tipo === "test" && x.preguntas && x.minutos);
  return e ? (e.minutos * 60) / e.preguntas : null;
}

const mediana = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Segundos por pregunta (mediana de las 30 últimas respuestas de test de cada tema) frente al ritmo del examen
export function ritmoPorTema(estado, conv, convId, ultimas = 30) {
  const objetivo = ritmoExamen(conv);
  const por = {};
  for (const i of estado.intentos || []) {
    if (i.tarjeta || !i.ms || i.ms > MAX_MS || i.ok === null) continue;
    for (const t of i.temas || []) (por[t] ||= []).push(i.ms / 1000);
  }
  const res = {};
  for (const [t, xs] of Object.entries(por)) {
    const ult = xs.slice(-ultimas);
    if (ult.length < MIN_RITMO) continue;
    const s = mediana(ult);
    res[t] = { segundos: s, n: ult.length, objetivo, lento: objetivo != null && s > objetivo, ratio: objetivo ? s / objetivo : null };
  }
  return res;
}

// ---------- Cuenta atrás
export const FASES = [
  { id: "aprender", nombre: "📚 Aprender", consejo: "Temas nuevos cada día y el repaso que toque. Un simulacro a la semana." },
  { id: "consolidar", nombre: "🧱 Consolidar", consejo: "Ya has visto todo: repaso, falladas y dos simulacros por semana." },
  { id: "simulacros", nombre: "⚔️ Simulacros", consejo: "Simulacro completo cada dos o tres días, en las condiciones del examen. Repasa lo fallado." },
  { id: "final", nombre: "🏁 Recta final", consejo: "Solo repaso, grimorio de datos y descanso. Nada nuevo; duerme bien la víspera." },
];

// temas: [{codigo, vistos, total}] (de ctx.stats()); fechaExamen: "AAAA-MM-DD"
export function planExamen(fechaExamen, temas, ahora = Date.now()) {
  if (!fechaExamen) return null;
  const examen = new Date(`${fechaExamen}T09:00:00`).getTime();
  if (Number.isNaN(examen)) return null;
  const dias = Math.ceil((examen - ahora) / DIA);
  if (dias < 0) return { dias, pasado: true };
  const sinEmpezar = temas.filter((t) => t.total > 0 && t.vistos === 0).length;
  const aMedias = temas.filter((t) => t.total > 0 && t.vistos > 0 && t.vistos / t.total < 0.5).length;
  const pendientes = sinEmpezar + aMedias * 0.5;
  const final = Math.min(7, dias);                                  // última semana: nada nuevo
  const simulacros = Math.min(42, Math.max(14, Math.round(dias * 0.25)));   // ~25 % del tiempo, entre 2 y 6 semanas
  const aprender = Math.max(0, dias - final - simulacros);
  let fase;
  if (dias <= final) fase = FASES[3];
  else if (dias <= final + simulacros) fase = FASES[2];
  else if (pendientes > 0) fase = FASES[0];
  else fase = FASES[1];
  const temasPorSemana = aprender > 0 ? (pendientes / aprender) * 7 : null;
  return { dias, semanas: Math.floor(dias / 7), fase, sinEmpezar, aMedias, aprender, simulacros, final,
    temasPorSemana, apretado: fase.id !== "aprender" && pendientes > 0 };
}
