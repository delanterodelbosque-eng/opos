// Dominio real del temario: cuánto acertarías HOY de cada tema, cuánto aguanta sin repasar y cuánto has visto.
// Lógica pura (sin DOM, «ahora» inyectable). Es una capa de lectura: no cambia la selección, la puntuación ni el FSRS.
// Modelo «sabe o adivina»: con probabilidad R recuerdas y aciertas; si no, aciertas por azar g = 1/opciones.
// Diseño y justificación: informes/progresion_y_arbol.md (parte 2).
import { DIA } from "./util.js";
import { recuerdo, repasar, notaDesde } from "./fsrs.js";
import { temasDeConvocatoria } from "./maestria.js";
import { bloquesDe } from "./rpg.js";

// phiFallo: el FSRS da 100 % de recuerdo justo después de fallar; aquí la última respuesta fallada pesa.
// phiDudo: acertar dudando es saber a medias. tau: cuánto de lo aprendido en preguntas vistas se transfiere a las nuevas.
export const PARAMS = { phiFallo: 0.4, phiDudo: 0.85, tau: 0.7, K: 4 };
export const PROYECCIONES = [0, 7, 30];
export const FLOR_1 = 21, FLOR_2 = 90;      // días de solidez para una y dos flores

const mediana = (xs) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Última respuesta contestada (no en blanco) de cada pregunta
export function ultimos(intentos) {
  const m = new Map();
  for (const i of intentos || []) if (i.ok !== null && i.ok !== undefined && !i.tarjeta) m.set(i.id, i);
  return m;
}

// Probabilidad de acertar una pregunta ya vista en el instante t
export function pVista(fs, ult, t, g, par = PARAMS) {
  if (!fs) return g;
  let R = recuerdo((t - fs.ultimo) / DIA, fs.S);
  if (ult?.ok === false) R *= par.phiFallo;
  else if (ult?.dudo) R *= par.phiDudo;
  return g + (1 - g) * R;
}

// Las tres magnitudes de un tema. ids = preguntas del banco del tema (sin tarjetas)
export function dominioTema({ ids, fsrs = {}, ult = new Map(), t, g, par = PARAMS, repasoHoy = false }) {
  const N = ids.length;
  const ps = [], Ss = [];
  for (const id of ids) {
    const fs = fsrs[id];
    if (!fs) continue;
    let p = pVista(fs, ult.get(id), t, g, par);
    if (repasoHoy && fs.proximo <= t) p = Math.max(p, g + (1 - g) * 0.9);   // lo que daría limpiar el Pozo hoy
    ps.push(p);
    Ss.push(fs.S);
  }
  const n = ps.length;
  const m = n ? ps.reduce((a, b) => a + b, 0) / n : g;
  const mEnc = (n * m + par.K * g) / (n + par.K);
  const pNueva = g + par.tau * (mEnc - g);
  const cob = N ? n / N : 0;
  return { dominio: cob * m + (1 - cob) * pNueva, examen: pNueva, solidez: mediana(Ss), cobertura: cob, vistas: n, total: N, fiabilidad: n / (n + par.K) };
}

// Peso de cada tema en el examen: preguntas oficiales del banco con ese tema (+1 de suavizado); planos si no hay oficiales
export function pesosExamen(codigos, items, convId) {
  const f = Object.fromEntries(codigos.map((c) => [c, 0]));
  let hay = 0;
  for (const it of items) {
    if (it.tipo === "tarjeta" || it.origen !== "oficial") continue;
    for (const t of it.temas?.[convId] || []) if (t in f) { f[t]++; hay++; }
  }
  const w = {};
  const tot = codigos.reduce((s, c) => s + (hay ? f[c] + 1 : 1), 0) || 1;
  for (const c of codigos) w[c] = (hay ? f[c] + 1 : 1) / tot;
  return { pesos: w, oficiales: hay > 0 };
}

// Preguntas (no tarjetas) de cada tema de la convocatoria
export function idsPorTema(items, convId) {
  const m = {};
  for (const it of items) {
    if (it.tipo === "tarjeta") continue;
    for (const t of it.temas?.[convId] || []) (m[t] ||= []).push(it.id);
  }
  return m;
}

const ponderada = (lista, campo, w) => {
  let s = 0, sw = 0;
  for (const x of lista) { s += (w[x.codigo] || 0) * x[campo]; sw += w[x.codigo] || 0; }
  return sw ? s / sw : 0;
};

// Primer día (0-365) en que el dominio de un tema baja del umbral si no repasas; null si no baja en un año
export function olvidoEn(f, umbral) {
  if (f(0) < umbral) return 0;
  if (f(365) >= umbral) return null;
  let a = 0, b = 365;
  while (b - a > 0.5) { const c = (a + b) / 2; if (f(c) < umbral) b = c; else a = c; }
  return Math.ceil(b);
}

// El árbol completo: convocatoria (tronco) → bloques (ramas) → temas (hojas), con proyecciones a +7 y +30 días
export function arbol({ conv, convId, items, estado, ahora = Date.now(), par = PARAMS }) {
  const g = 1 / (conv.ejercicios?.[0]?.opciones || 4);
  const temas = temasDeConvocatoria(conv);
  const ids = idsPorTema(items, convId);
  const ult = ultimos(estado.intentos);
  const fsrs = estado.fsrs || {};
  const { pesos, oficiales } = pesosExamen(temas.map((t) => t.codigo), items, convId);
  const calc = (codigo, dias, extra = {}) => dominioTema({ ids: ids[codigo] || [], fsrs, ult, t: ahora + dias * DIA, g, par, ...extra });
  const hojas = temas.map((t) => {
    const hoy = calc(t.codigo, 0);
    const proy = Object.fromEntries(PROYECCIONES.map((d) => [d, d ? calc(t.codigo, d).dominio : hoy.dominio]));
    const conRepaso = calc(t.codigo, 0, { repasoHoy: true }).dominio;
    return {
      codigo: t.codigo, titulo: t.titulo, peso: pesos[t.codigo], ...hoy, proy, ganancia: Math.max(0, conRepaso - hoy.dominio),
      marchita: hoy.vistas > 0 && proy[7] - hoy.dominio < -0.05,
      flores: hoy.vistas >= 3 ? (hoy.solidez >= FLOR_2 ? 2 : hoy.solidez >= FLOR_1 ? 1 : 0) : 0,
      yema: hoy.vistas < 3,
    };
  });
  const porCodigo = Object.fromEntries(hojas.map((x) => [x.codigo, x]));
  const resumen = (lista, extraS) => ({
    dominio: ponderada(lista, "dominio", pesos), examen: ponderada(lista, "examen", pesos), cobertura: ponderada(lista, "cobertura", pesos),
    proy: Object.fromEntries(PROYECCIONES.map((d) => [d, lista.length ? lista.reduce((s, x) => s + (pesos[x.codigo] || 0) * x.proy[d], 0) / (lista.reduce((s, x) => s + (pesos[x.codigo] || 0), 0) || 1) : g])),
    peso: lista.reduce((s, x) => s + (pesos[x.codigo] || 0), 0),
    solidez: mediana(extraS), vistas: lista.reduce((s, x) => s + x.vistas, 0), total: lista.reduce((s, x) => s + x.total, 0),
  });
  const sDe = (lista) => lista.flatMap((x) => (ids[x.codigo] || []).map((id) => fsrs[id]?.S).filter((s) => s !== undefined));
  const usados = new Set();
  const ramas = bloquesDe(conv).map((b) => {
    const lista = b.temas.map((c) => porCodigo[c]).filter(Boolean);
    lista.forEach((x) => usados.add(x.codigo));
    return { id: b.id, nombre: b.nombre, icono: b.icono, temas: lista, ...resumen(lista, sDe(lista)) };
  }).filter((r) => r.temas.length);
  const sueltos = hojas.filter((x) => !usados.has(x.codigo));
  if (sueltos.length) ramas.push({ id: null, nombre: "Otros temas", icono: "🌿", temas: sueltos, ...resumen(sueltos, sDe(sueltos)) });
  const umbral = 0.6;
  for (const x of hojas) x.bajaEn = x.vistas ? olvidoEn((d) => calc(x.codigo, d).dominio, Math.min(umbral, x.dominio - 0.05)) : null;
  const ganancia = hojas.reduce((s, x) => s + (pesos[x.codigo] || 0) * x.ganancia, 0);
  return { azar: g, oficiales, ramas, hojas, global: { ...resumen(hojas, sDe(hojas)), ganancia }, ahora };
}

// Reproduce toda la historia con el FSRS y compara lo que el modelo predecía con lo que pasó en la respuesta siguiente.
// Devuelve el error de Brier y una tabla de calibración por deciles. No guarda nada.
export function backtest({ intentos, items, convId, g, par = PARAMS }) {
  const deTema = new Map();
  for (const it of items) if (it.tipo !== "tarjeta") deTema.set(it.id, it.temas?.[convId] || []);
  const fs = {}, ult = new Map(), filas = [];
  const vistasTema = {};   // por tema: lista de ids vistos (para la probabilidad de una pregunta nueva)
  for (const it of [...(intentos || [])].sort((a, b) => a.t - b.t)) {
    if (it.ok === null || it.ok === undefined || it.tarjeta) continue;
    const temas = deTema.get(it.id);
    if (temas?.length) {
      const prev = fs[it.id];
      let p, tipo;
      if (prev) { p = pVista(prev, ult.get(it.id), it.t, g, par); tipo = it.t >= prev.proximo ? "vencida" : "adelantada"; }
      else {
        const vs = vistasTema[temas[0]] || [];
        const ps = vs.map((id) => pVista(fs[id], ult.get(id), it.t, g, par));
        const n = ps.length, m = n ? ps.reduce((a, b) => a + b, 0) / n : g;
        p = g + par.tau * ((n * m + par.K * g) / (n + par.K) - g);
        tipo = "primera";
      }
      filas.push({ p, y: it.ok ? 1 : 0, tipo });
      if (!prev) for (const t of temas) (vistasTema[t] ||= []).push(it.id);
    }
    fs[it.id] = repasar(fs[it.id], notaDesde(it), it.t);
    ult.set(it.id, it);
  }
  const n = filas.length;
  const brier = n ? filas.reduce((s, f) => s + (f.p - f.y) ** 2, 0) / n : null;
  const deciles = Array.from({ length: 10 }, () => ({ n: 0, p: 0, y: 0 }));
  for (const f of filas) { const d = deciles[Math.min(9, Math.floor(f.p * 10))]; d.n++; d.p += f.p; d.y += f.y; }
  const altos = filas.filter((f) => f.p >= 0.7);
  return {
    n, brier,
    calibracion: deciles.map((d, i) => ({ desde: i / 10, n: d.n, predicho: d.n ? d.p / d.n : null, observado: d.n ? d.y / d.n : null })),
    altos: { n: altos.length, acierto: altos.length ? altos.reduce((s, f) => s + f.y, 0) / altos.length : null },
    porTipo: Object.fromEntries(["primera", "vencida", "adelantada"].map((t) => [t, filas.filter((f) => f.tipo === t).length])),
  };
}
