// Motor de sesiones: elige qué preguntas tocan en cada modo y registra las respuestas.
import { barajar, rng } from "./util.js";
import { notaDesde, recuerdoActual, repasar, vencidos } from "./fsrs.js";
import { temasDeConvocatoria } from "./maestria.js";
import { rachaDias, xpRespuesta } from "./rpg.js";
import { sumarXP } from "./estado.js";

// «Todas»: test de tema o bloque completo (todas sus preguntas, en orden ponderado)
export const TODAS = 9999;

export const MODOS = {
  tema: "Test por tema", bloque: "Test por bloque", mazmorra: "Mazmorra", jefe: "Jefe de bloque", repaso: "Repaso espaciado", falladas: "Repaso de falladas", seguros: "Errores seguros",
  tarjetas: "Tarjetas de huecos", relampago: "Relámpago (60 s)", simulacro: "Simulacro oficial", practico: "Supuesto práctico", reto: "Reto",
};

export function normalizar(banco, tarjetas) {
  const preguntas = (banco || []).map((p) => ({ ...p, tipo: "pregunta" }));
  const cartas = (tarjetas || []).map((t) => ({
    id: t.id, tipo: "tarjeta", enunciado: t.frase, opciones: t.opciones, correcta: t.correcta, bloques: t.bloques || [],
    temas: t.temas, dificultad: 1, respuesta: t.respuesta, tipoHueco: t.tipo,
    explicacion: `El texto literal dice «${t.respuesta}». Fíjate en la palabra exacta: el tribunal suele cambiar justo este dato.`,
  }));
  return { preguntas, cartas, todos: [...preguntas, ...cartas] };
}

function ultimoResultado(estado) {
  const m = {};
  for (const i of estado.intentos) if (i.ok !== null) m[i.id] = i.ok;
  return m;
}

// «Errores seguros»: lo que fallaste la última vez marcando una opción sin señalar «Dudo».
// Son los más peligrosos en el examen: restan y no los dejarías en blanco.
export function erroresSeguros(estado) {
  const ult = {};
  for (const i of estado.intentos) if (i.ok !== null) ult[i.id] = i;
  return new Set(Object.values(ult).filter((i) => i.ok === false && !i.dudo && i.resp && i.resp !== "-").map((i) => i.id));
}

// Muestreo ponderado: lo no visto, lo vencido, lo fallado y lo que se está olvidando sale antes
function ponderar(items, estado, ahora, aleatorio) {
  const ultimo = ultimoResultado(estado);
  const venc = new Set(vencidos(estado.fsrs, ahora));
  const pesos = items.map((it) => {
    const f = estado.fsrs[it.id];
    if (!f) return 3;
    if (ultimo[it.id] === false) return 4;
    if (venc.has(it.id)) return 4;
    return 0.5 + 2 * (1 - recuerdoActual(f, ahora));
  });
  const res = [];
  const pool = items.map((it, i) => ({ it, w: pesos[i] }));
  while (pool.length) {
    const total = pool.reduce((x, p) => x + p.w, 0);
    let r = aleatorio() * total;
    const i = pool.findIndex((p) => (r -= p.w) <= 0);
    res.push(pool.splice(i < 0 ? pool.length - 1 : i, 1)[0].it);
  }
  return res;
}

export function seleccionar(modo, { datos, conv, convId, estado, ahora = Date.now(), semilla, temas = [], n, ejercicio = 0, lista, sala }) {
  const aleatorio = rng(semilla ?? ahora);
  const enConv = (it) => (it.temas?.[convId] || []).length > 0;
  const deTemas = (it) => (it.temas?.[convId] || []).some((t) => temas.includes(t));
  const { preguntas, cartas, todos } = datos;
  switch (modo) {
    case "tema":
    case "bloque":
      return ponderar(preguntas.filter((p) => deTemas(p) && !p.caso), estado, ahora, aleatorio).slice(0, n || 15);
    case "mazmorra": {
      // `sala` = ids de la sala actual (los fija mazmorra.js); se devuelven en ese orden
      const porId = new Map(preguntas.map((p) => [p.id, p]));
      return (sala || []).map((id) => porId.get(id)).filter(Boolean);
    }
    case "repaso": {
      const ids = new Set(vencidos(estado.fsrs, ahora));
      return todos.filter((it) => ids.has(it.id) && enConv(it)).slice(0, n || 25);
    }
    case "falladas": {
      const ult = ultimoResultado(estado);
      return barajar(todos.filter((it) => ult[it.id] === false && enConv(it)), aleatorio).slice(0, n || 20);
    }
    case "seguros": {
      const ids = erroresSeguros(estado);
      return barajar(todos.filter((it) => ids.has(it.id) && enConv(it)), aleatorio).slice(0, n || 20);
    }
    case "tarjetas":
      return ponderar(cartas.filter((c) => enConv(c) && (!temas.length || deTemas(c))), estado, ahora, aleatorio).slice(0, n || 15);
    case "relampago":
      return barajar(todos.filter((it) => enConv(it) && !it.caso), aleatorio).slice(0, 60);
    case "jefe":
    case "simulacro": {
      const ej = conv.ejercicios?.[ejercicio] || {};
      // El jefe de bloque es un simulacro acotado a los temas del bloque y con menos preguntas
      const total = n || ej.preguntas || 50;
      const enAlcance = temas.length ? temas
        : temasDeConvocatoria(conv).filter((t) => ej.temas === "todos" || ej.temas === t.grupo || (Array.isArray(ej.temas) && ej.temas.includes(t.codigo))).map((t) => t.codigo);
      const porTema = Object.fromEntries(enAlcance.map((t) => [t, barajar(preguntas.filter((p) => !p.caso && p.temas?.[convId]?.includes(t)), aleatorio)]));
      const elegidas = new Set();
      const res = [];
      let ronda = 0;
      while (res.length < total && enAlcance.some((t) => porTema[t].length > ronda)) {
        for (const t of barajar(enAlcance, aleatorio)) {
          const p = porTema[t][ronda];
          if (p && !elegidas.has(p.id) && res.length < total) { elegidas.add(p.id); res.push(p); }
        }
        ronda++;
      }
      return barajar(res, aleatorio);
    }
    case "practico": {
      const casos = {};
      for (const p of preguntas) if (p.caso && enConv(p)) (casos[p.caso.id] ||= []).push(p);
      return barajar(Object.values(casos), aleatorio).slice(0, n || 2).flat();
    }
    case "reto":
      return lista || [];
    default:
      return [];
  }
}

// Registra una respuesta: historial, repaso espaciado y experiencia. letra = null → en blanco
export function responder(estado, item, { letra, dudo = false, ms = 0, modo, convId, ahora = Date.now(), diferido = false }) {
  const ok = letra == null ? null : letra === item.correcta;
  const hoy = new Date(ahora).toDateString();
  const repetidaHoy = estado.intentos.some((i) => i.id === item.id && new Date(i.t).toDateString() === hoy);
  const vencida = Boolean(estado.fsrs[item.id]) && vencidos(estado.fsrs, ahora).includes(item.id);
  estado.intentos.push({ id: item.id, t: ahora, ok, dudo, ms, modo, resp: letra, tarjeta: item.tipo === "tarjeta", temas: item.temas?.[convId] || [] });
  if (ok !== null) estado.fsrs[item.id] = repasar(estado.fsrs[item.id], notaDesde({ ok, dudo }), ahora);
  const xp = diferido ? 0 : sumarXP(estado, xpRespuesta({ ok, dudo, dificultad: item.dificultad || 1, rachaDias: rachaDias(estado.intentos, ahora), vencida, repetidaHoy }), modo, ahora);
  return { ok, xp, correcta: item.correcta };
}
