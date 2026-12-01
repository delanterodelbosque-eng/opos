// Mazmorras (test de tema completo) y jefes de bloque. Lógica pura: sin DOM, con `ahora` inyectable.
// Una mazmorra recorre TODAS las preguntas de un tema una sola vez, en salas de 10, y se puede
// dejar a medias y reanudar. Un jefe es un mini-simulacro del bloque con la puntuación real del examen.
import { barajar, rng } from "./util.js";

export const TAM_SALA = 10;
export const PREGUNTAS_JEFE = 25;

function mazmorrasDe(estado, convId) {
  estado.mazmorras ||= {};
  return (estado.mazmorras[convId] ||= {});
}

// Crea la mazmorra o la pone al día: si el banco trae preguntas nuevas del tema, se añaden al final
// (las ya recorridas no se repiten) y si alguna desapareció del banco, se quita.
export function abrirMazmorra(estado, convId, tema, ids, ahora = Date.now()) {
  const todas = mazmorrasDe(estado, convId);
  const actuales = new Set(ids);
  let m = todas[tema];
  if (!m) {
    m = todas[tema] = { orden: barajar([...ids], rng(ahora)), cursor: 0, aciertos: 0, fallos: 0, inicio: ahora, limpiada: null, vueltas: 0 };
    return m;
  }
  const hechas = m.orden.slice(0, m.cursor).filter((id) => actuales.has(id));
  const pendientes = m.orden.slice(m.cursor).filter((id) => actuales.has(id));
  const conocidas = new Set(m.orden);
  const nuevas = ids.filter((id) => !conocidas.has(id));
  m.orden = [...hechas, ...pendientes, ...barajar(nuevas, rng(ahora))];
  m.cursor = hechas.length;
  if (nuevas.length && m.limpiada) m.limpiada = null; // hay salas nuevas que explorar
  return m;
}

export function salaActual(m, tam = TAM_SALA) {
  return m.orden.slice(m.cursor, m.cursor + tam);
}

export function progresoMazmorra(m, tam = TAM_SALA) {
  if (!m || !m.orden.length) return { sala: 0, salas: 0, hechas: 0, total: 0, pct: 0, limpiada: false, acierto: null };
  const salas = Math.ceil(m.orden.length / tam);
  const respondidas = m.aciertos + m.fallos;
  return {
    sala: Math.min(salas, Math.floor(m.cursor / tam) + 1), salas, hechas: m.cursor, total: m.orden.length,
    pct: m.cursor / m.orden.length, limpiada: Boolean(m.limpiada), acierto: respondidas ? m.aciertos / respondidas : null,
  };
}

// Tiempo que cuenta: lo que tardas en contestar cada pregunta, con tope por pregunta
// (si te levantas a por un café con una pregunta abierta, no te penaliza la vuelta entera).
export const TOPE_PREGUNTA_MS = 3 * 60000;
export const tiempoDe = (respuestas) => respuestas.filter(Boolean).reduce((x, r) => x + Math.min(r.ms || 0, TOPE_PREGUNTA_MS), 0);

// Tras jugar una sala: avanza lo respondido (lo no respondido vuelve a salir la próxima vez)
// y suma su tiempo a la vuelta. Al limpiarla, la vuelta queda en el registro.
export function avanzarMazmorra(m, respuestas, ahora = Date.now()) {
  const respondidas = respuestas.filter(Boolean);
  m.cursor = Math.min(m.orden.length, m.cursor + respondidas.length);
  m.aciertos += respondidas.filter((r) => r.ok).length;
  m.fallos += respondidas.filter((r) => r.ok === false || r.ok === null).length;
  m.tiempoMs = (m.tiempoMs || 0) + tiempoDe(respondidas);
  const acabada = m.cursor >= m.orden.length;
  let record = false;
  if (acabada && !m.limpiada) {
    m.limpiada = ahora;
    const total = m.aciertos + m.fallos;
    const vuelta = { vuelta: (m.vueltas || 0) + 1, fin: ahora, ms: m.tiempoMs, preguntas: m.orden.length, acierto: total ? m.aciertos / total : 0 };
    (m.registro ||= []).push(vuelta);
    record = m.mejorMs == null || vuelta.ms < m.mejorMs;
    if (record) m.mejorMs = vuelta.ms;
  }
  return { acabada, record, tiempoMs: m.tiempoMs, mejorMs: m.mejorMs ?? null, ...progresoMazmorra(m) };
}

// Todas las vueltas terminadas de una convocatoria, la más reciente primero (para el registro)
export function registroMazmorras(estado, convId) {
  return Object.entries(estado.mazmorras?.[convId] || {})
    .flatMap(([tema, m]) => (m.registro || []).map((v) => ({ tema, ...v, mejor: v.ms === m.mejorMs })))
    .sort((a, b) => b.fin - a.fin);
}

// Volver a empezar una mazmorra ya limpiada (nuevo orden, contadores a cero; se recuerda cuántas vueltas)
export function reiniciarMazmorra(estado, convId, tema, ahora = Date.now()) {
  const m = mazmorrasDe(estado, convId)[tema];
  if (!m) return null;
  Object.assign(m, { orden: barajar([...m.orden], rng(ahora)), cursor: 0, aciertos: 0, fallos: 0, tiempoMs: 0, limpiada: null, vueltas: (m.vueltas || 0) + 1 });
  return m;
}

// ---------- Jefes de bloque
export function registrarJefe(estado, convId, bloque, { nota, aprobado, minima }, ahora = Date.now()) {
  estado.jefes ||= {};
  const j = ((estado.jefes[convId] ||= {})[bloque] ||= { intentos: 0, mejor: null, derrotado: null });
  j.intentos++;
  if (j.mejor === null || nota > j.mejor) j.mejor = nota;
  if (aprobado && !j.derrotado) j.derrotado = ahora;
  j.minima = minima;
  return j;
}

export function estadoJefe(estado, convId, bloque) {
  return estado.jefes?.[convId]?.[bloque] || { intentos: 0, mejor: null, derrotado: null };
}
