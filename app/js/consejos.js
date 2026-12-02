// Consejos que salen del árbol del saber y de tus respuestas. Lógica pura (sin DOM, «ahora» inyectable):
// - calibración de la confianza: ¿te compensa contestar cuando dudas, con la penalización de tu examen?
// - riego de la mañana: los temas que se marchitan (bajarán más en 7 días) y una misión para rescatarlos
// - crónica del árbol: tu dominio global semana a semana, reconstruido de tu historia con el FSRS
// - sello vivo: el sello del guardián se empaña si olvidas temas de su bloque
// Diseño: informes/progresion_y_arbol.md (parte 3).
import { DIA, inicioDia } from "./util.js";
import { repasar, notaDesde } from "./fsrs.js";
import { dominioTema, idsPorTema, pesosExamen, PARAMS } from "./dominio.js";
import { temasDeConvocatoria } from "./maestria.js";

// ---------- Calibración de la confianza y blancos
// Contestar compensa si p·acierto + (1-p)·error > blanco  →  p > (blanco - error) / (acierto - error)
export function umbralContestar(ej) {
  const p = ej?.puntuacion || {};
  const a = p.acierto ?? 1, e = p.error ?? 0, b = p.blanco ?? 0;
  return a - e > 0 ? Math.max(0, Math.min(1, (b - e) / (a - e))) : 0;
}

// Intervalo de Wilson al 95 % para una proporción
export function wilson(k, n, z = 1.96) {
  if (!n) return [0, 1];
  const p = k / n, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d, m = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - m), Math.min(1, c + m)];
}

export const MIN_DUDAS = 10;

export function calibracion(intentos, ej, { ahora = Date.now(), dias = 90, opciones = 4 } = {}) {
  const desde = ahora - dias * DIA;
  const rs = (intentos || []).filter((i) => i.t >= desde && i.ok !== null && i.ok !== undefined && !i.tarjeta);
  const grupo = (lista) => {
    const n = lista.length, k = lista.filter((i) => i.ok).length;
    return { n, aciertos: k, acierto: n ? k / n : null, ic: wilson(k, n) };
  };
  const seguras = grupo(rs.filter((i) => !i.dudo)), dudosas = grupo(rs.filter((i) => i.dudo));
  const umbral = umbralContestar(ej);
  const azar = 1 / opciones, descartando1 = 1 / Math.max(1, opciones - 1);
  let veredicto, texto;
  if (dudosas.n < MIN_DUDAS) {
    veredicto = "pocos";
    texto = `Marca «Dudo» cuando no estés seguro: con ${MIN_DUDAS} dudas te diré si te compensa arriesgar (llevas ${dudosas.n}).`;
  } else if (dudosas.ic[0] > umbral) {
    veredicto = "contesta";
    texto = `Cuando dudas aciertas el ${Math.round(dudosas.acierto * 100)} %, por encima del ${Math.round(umbral * 100)} % que hace falta: contesta aunque dudes.`;
  } else if (dudosas.ic[1] < umbral) {
    veredicto = "blanco";
    texto = `Cuando dudas aciertas solo el ${Math.round(dudosas.acierto * 100)} % y hace falta el ${Math.round(umbral * 100)} %: en el examen, deja en blanco las que dudes.`;
  } else {
    veredicto = "limite";
    texto = `Cuando dudas aciertas el ${Math.round(dudosas.acierto * 100)} %, muy cerca del ${Math.round(umbral * 100)} % que hace falta: contesta solo si puedes descartar alguna opción.`;
  }
  const exceso = seguras.n >= 20 && seguras.acierto < 0.85;
  return {
    umbral, azar, descartando1, seguras, dudosas, veredicto, texto,
    azarCompensa: azar > umbral, descartarCompensa: descartando1 > umbral,
    exceso, textoExceso: exceso ? `Cuando NO marcas «Dudo» aciertas el ${Math.round(seguras.acierto * 100)} %: hay errores que das por buenos. Repásalos en la Balanza (errores seguros).` : null,
  };
}

// ---------- Riego de la mañana
// Temas que más van a bajar en 7 días (ponderado por lo que valen en el examen)
export function marchitas(arb, n = 3) {
  return arb.hojas.filter((x) => x.marchita)
    .map((x) => ({ ...x, perdida: (x.dominio - x.proy[7]) * (x.peso || 0) }))
    .sort((a, b) => b.perdida - a.perdida).slice(0, n);
}

export const RIEGO_PREGUNTAS = 10;

// Misión del día: contestar RIEGO_PREGUNTAS preguntas de los temas marchitos. Los temas se fijan al primer cálculo del día.
export function riego(estado, arb, convId, items, ahora = Date.now()) {
  const hoy = inicioDia(ahora);
  const r = estado.riego?.[convId];
  const temas = r && r.dia === hoy ? r.temas : marchitas(arb).map((x) => x.codigo);
  if (!temas.length) return { temas, hechas: 0, completo: false, hay: false };
  const deTema = new Map(items.map((it) => [it.id, it.temas?.[convId] || []]));
  const hechas = (estado.intentos || []).filter((i) => i.t >= hoy && i.ok !== null && !i.tarjeta && (deTema.get(i.id) || []).some((t) => temas.includes(t))).length;
  return { temas, hechas: Math.min(hechas, RIEGO_PREGUNTAS), completo: hechas >= RIEGO_PREGUNTAS, hay: true, dia: hoy };
}

// Guarda los temas del riego de hoy para que no cambien a mitad del día
export function fijarRiego(estado, convId, r) {
  if (!r.hay) return;
  (estado.riego ||= {})[convId] = { dia: r.dia, temas: r.temas };
}

// ---------- Crónica del árbol: dominio global al final de cada semana (reproduciendo la historia con el FSRS)
export function cronica({ conv, convId, items, intentos, ahora = Date.now(), semanas = 12, par = PARAMS }) {
  const g = 1 / (conv.ejercicios?.[0]?.opciones || 4);
  const codigos = temasDeConvocatoria(conv).map((t) => t.codigo);
  const ids = idsPorTema(items, convId);
  const { pesos } = pesosExamen(codigos, items, convId);
  const orden = [...(intentos || [])].filter((i) => i.ok !== null && i.ok !== undefined).sort((a, b) => a.t - b.t);
  if (!orden.length) return [];
  const fs = {}, ult = new Map();
  let k = 0;
  const puntos = [];
  for (let s = semanas - 1; s >= 0; s--) {
    const t = ahora - s * 7 * DIA;
    while (k < orden.length && orden[k].t <= t) {
      const it = orden[k++];
      fs[it.id] = repasar(fs[it.id], notaDesde(it), it.t);
      if (!it.tarjeta) ult.set(it.id, it);
    }
    if (!k) continue;   // antes de tu primera respuesta no hay árbol que contar
    let dom = 0, cob = 0;
    for (const c of codigos) {
      const d = dominioTema({ ids: ids[c] || [], fsrs: fs, ult, t, g, par });
      dom += (pesos[c] || 0) * d.dominio;
      cob += (pesos[c] || 0) * d.cobertura;
    }
    puntos.push({ t, dominio: dom, cobertura: cob });
  }
  return puntos;
}

// ---------- Sello vivo del guardián: brillante si dominas el bloque, empañado si se te marchitan temas
export function selloVivo(derrotado, rama) {
  if (!derrotado) return { estado: "sin" };
  const mar = (rama?.temas || []).filter((x) => x.marchita);
  return mar.length ? { estado: "empanado", temas: mar.map((x) => x.codigo) } : { estado: "brillante", temas: [] };
}
