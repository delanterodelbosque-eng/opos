// Algoritmo de dominio por tema: qué llevas mejor y peor, prioridades y nota estimada del examen.
//
// maestría = 0,5 · acierto reciente (los intentos pesan menos cuanto más antiguos: vida media 14 días)
//          + 0,3 · recuerdo actual estimado por FSRS de lo ya visto
//          + 0,2 · cobertura (parte de las preguntas del tema que has visto)
// y se encoge hacia el azar (1/nº opciones) cuando hay pocos intentos, para no sobrevalorar 3 aciertos de suerte.
import { recuerdoActual } from "./fsrs.js";
import { DIA, phi } from "./util.js";

const VIDA_MEDIA = 14;
const K_ENCOGER = 6;
export const NIVELES = [
  { min: 0.85, nombre: "Maestro", clase: "n5" },
  { min: 0.7, nombre: "Experto", clase: "n4" },
  { min: 0.55, nombre: "Oficial", clase: "n3" },
  { min: 0.4, nombre: "Aprendiz", clase: "n2" },
  { min: 0, nombre: "Novato", clase: "n1" },
];

export function temasDeConvocatoria(conv) {
  const res = [];
  for (const [grupo, temas] of Object.entries(conv.temas || {})) {
    if (temas && typeof temas === "object") for (const [codigo, titulo] of Object.entries(temas)) res.push({ codigo, titulo, grupo });
  }
  return res.sort((a, b) => a.codigo.localeCompare(b.codigo));
}

export function pesoTema(conv, tema) {
  const grupo = temasDeConvocatoria(conv).find((t) => t.codigo === tema)?.grupo;
  let peso = 0;
  for (const ej of conv.ejercicios || []) {
    if (ej.tipo !== "test") continue;
    const alc = ej.temas ?? "todos";
    if (alc === "todos" || alc === grupo || (Array.isArray(alc) && alc.includes(tema))) peso++;
  }
  return Math.max(peso, 1);
}

export function nivelDe(maestria, n) {
  if (n < 3) return { nombre: "Sin explorar", clase: "n0" };
  return NIVELES.find((l) => maestria >= l.min);
}

// Mapa con niebla: cuánto del tema has visto. La niebla se despeja al ver sus preguntas.
export const NIEBLA = [
  { min: 0.8, clase: "despejado", nombre: "Despejado" },
  { min: 0.4, clase: "bruma", nombre: "Bruma" },
  { min: 0.0001, clase: "niebla", nombre: "Niebla" },
  { min: 0, clase: "inexplorado", nombre: "Sin explorar" },
];
export function niebla(vistos, total) {
  const f = total ? Math.min(1, vistos / total) : 0;
  return { ...NIEBLA.find((n) => f >= n.min), fraccion: f };
}

// índice item → temas de la convocatoria (preguntas y tarjetas)
export function indiceTemas(items, convId) {
  const m = new Map();
  for (const it of items) m.set(it.id, it.temas?.[convId] || []);
  return m;
}

export function estadisticasTemas({ conv, convId, items, estado, ahora = Date.now() }) {
  const temas = temasDeConvocatoria(conv);
  const idx = indiceTemas(items, convId);
  const totalPorTema = {};
  for (const it of items) for (const t of idx.get(it.id)) totalPorTema[t] = (totalPorTema[t] || 0) + 1;
  const opciones = conv.ejercicios?.[0]?.opciones || 4;
  const base = 1 / opciones;

  const acc = {};
  for (const t of temas) acc[t.codigo] = { pesoOk: 0, pesoTot: 0, n: 0, vistos: new Set(), rec: [], ult7: [0, 0], prev7: [0, 0] };
  for (const it of estado.intentos || []) {
    if (it.ok === null) continue;
    const ts = idx.get(it.id) || [];
    const edad = (ahora - it.t) / DIA;
    const w = Math.pow(0.5, edad / VIDA_MEDIA);
    for (const t of ts) {
      const a = acc[t];
      if (!a) continue;
      a.pesoOk += w * (it.ok ? 1 : 0);
      a.pesoTot += w;
      a.n++;
      a.vistos.add(it.id);
      const ventana = edad <= 7 ? a.ult7 : edad <= 14 ? a.prev7 : null;
      if (ventana) { ventana[0] += it.ok ? 1 : 0; ventana[1]++; }
    }
  }
  const res = {};
  for (const t of temas) {
    const a = acc[t.codigo];
    const total = totalPorTema[t.codigo] || 0;
    const accRec = a.pesoTot ? a.pesoOk / a.pesoTot : base;
    const rets = [...a.vistos].map((id) => recuerdoActual(estado.fsrs?.[id], ahora));
    const ret = rets.length ? rets.reduce((x, y) => x + y, 0) / rets.length : 0;
    const cov = total ? Math.min(1, a.vistos.size / total) : 0;
    const bruta = 0.5 * accRec + 0.3 * ret + 0.2 * cov;
    const maestria = (a.pesoTot * bruta + K_ENCOGER * base) / (a.pesoTot + K_ENCOGER);
    const pAcierto = (a.pesoTot * accRec + K_ENCOGER * base) / (a.pesoTot + K_ENCOGER);
    const tendencia = a.ult7[1] >= 5 && a.prev7[1] >= 5 ? a.ult7[0] / a.ult7[1] - a.prev7[0] / a.prev7[1] : null;
    res[t.codigo] = {
      ...t, n: a.n, vistos: a.vistos.size, total, accRec, ret, cov, maestria, pAcierto, tendencia,
      peso: pesoTema(conv, t.codigo), nivel: nivelDe(maestria, a.n),
    };
  }
  return res;
}

// Temas por prioridad de estudio: pesan más los que entran en más ejercicios, los peores y los que tienen material
export function prioridades(stats) {
  return Object.values(stats)
    .map((s) => ({ ...s, prioridad: s.peso * (1 - s.maestria) * (s.total ? 1 : 0.3) }))
    .sort((a, b) => b.prioridad - a.prioridad);
}

export function fuertesYDebiles(stats, n = 3) {
  const vistos = Object.values(stats).filter((s) => s.n >= 5);
  const orden = [...vistos].sort((a, b) => b.maestria - a.maestria);
  const fuertes = orden.filter((s) => s.maestria >= 0.55).slice(0, n);
  const debiles = orden.filter((s) => !fuertes.includes(s)).slice(-n).reverse();
  return { fuertes, debiles };
}

// Nota esperada de un ejercicio tipo test si te examinaras hoy, aplicando la estrategia óptima de blancos
export function notaEstimada(stats, conv, ejIndice = 0) {
  const ej = conv.ejercicios?.[ejIndice];
  if (!ej || ej.tipo !== "test" || !ej.puntuacion || ej.puntuacion.acierto == null) return null;
  const a = ej.puntuacion.acierto, e = ej.puntuacion.error ?? 0;
  const temas = temasDeConvocatoria(conv).filter((t) => ej.temas === "todos" || ej.temas === t.grupo || (Array.isArray(ej.temas) && ej.temas.includes(t.codigo)));
  if (!temas.length) return null;
  const nPorTema = ej.preguntas / temas.length;
  let media = 0, varianza = 0, vistos = 0;
  for (const t of temas) {
    const s = stats[t.codigo];
    const p = s?.pAcierto ?? 1 / (ej.opciones || 4);
    if (s?.n) vistos++;
    const ev = p * a + (1 - p) * e;
    if (ev > 0) {
      media += nPorTema * ev;
      varianza += nPorTema * p * (1 - p) * (a - e) ** 2;
    }
  }
  const escala = (ej.escala?.[1] ?? 10) / (a * ej.preguntas);
  const nota = media * escala, sd = Math.sqrt(varianza) * escala;
  const minima = ej.nota_minima ?? 5;
  const pAprobar = sd > 0 ? 1 - phi((minima - nota) / sd) : (nota >= minima ? 1 : 0);
  return { nota: +nota.toFixed(2), sd: +sd.toFixed(2), pAprobar: +pAprobar.toFixed(3), fiabilidad: vistos / temas.length };
}
