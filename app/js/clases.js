// Clases de personaje según cómo estudias (últimas 300 respuestas). Lógica pura, sin DOM.
// Cada clase sale de un dato medible, lo enseña («por qué eres esto») y trae un consejo para el examen.
// No cambia nada del estudio: es un espejo con estética de MMORPG.
import { DIA } from "./util.js";
import { umbralContestar } from "./consejos.js";

export const VENTANA = 300;
export const MIN_RESPUESTAS = 30;
const MODOS_EXAMEN = new Set(["simulacro", "jefe", "reto"]);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const pct = (x) => `${Math.round(x * 100)} %`;
const mediana = (xs) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Rasgos medibles de tu forma de estudiar
export function rasgos(estado, { ej = null, totalTemas = 0, ahora = Date.now() } = {}) {
  const todas = (estado.intentos || []).filter((i) => !i.tarjeta).slice(-VENTANA);
  const resp = todas.filter((i) => i.ok !== null && i.ok !== undefined);
  const n = resp.length;
  const k = (xs) => xs.filter((i) => i.ok).length;
  const seguras = resp.filter((i) => !i.dudo), dudas = resp.filter((i) => i.dudo);
  const examen = todas.filter((i) => MODOS_EXAMEN.has(i.modo));
  const mitad = resp.length >> 1;
  const antes = resp.slice(0, mitad), despues = resp.slice(mitad);
  const dias28 = new Set((estado.intentos || []).filter((i) => i.t >= ahora - 28 * DIA).map((i) => new Date(i.t).toDateString())).size;
  const temas = new Set(resp.flatMap((i) => i.temas || []));
  const ms = resp.map((i) => i.ms).filter((x) => x > 0 && x < 10 * 60000);
  const escritos = estado.escritos || {};
  return {
    n,
    acierto: n ? k(resp) / n : 0,
    dudo: n ? dudas.length / n : 0,
    aciertoSeguras: seguras.length ? k(seguras) / seguras.length : null, nSeguras: seguras.length,
    aciertoDudas: dudas.length ? k(dudas) / dudas.length : null, nDudas: dudas.length,
    nExamen: examen.length,
    blancoExamen: examen.length ? examen.filter((i) => i.ok === null || i.ok === undefined).length / examen.length : null,
    aciertoExamen: examen.filter((i) => i.ok !== null && i.ok !== undefined).length ? k(examen.filter((i) => i.ok !== null)) / examen.filter((i) => i.ok !== null && i.ok !== undefined).length : null,
    tendencia: antes.length >= 15 && despues.length >= 15 ? k(despues) / despues.length - k(antes) / antes.length : 0,
    msMediana: mediana(ms),
    sPorPreguntaExamen: ej?.minutos && ej?.preguntas ? (ej.minutos * 60) / ej.preguntas : 72,
    repaso: n ? resp.filter((i) => i.modo === "repaso").length / n : 0,
    diasActivos: dias28 / 28,
    temas: totalTemas ? temas.size / totalTemas : 0,
    escritos: Object.keys(escritos.runas || {}).length + Object.keys(escritos.encargos || {}).length + Object.keys(escritos.desarrollos || {}).length,
    umbral: umbralContestar(ej),
  };
}

// Catálogo: puntuacion(r) en [0,1] (0 = no encaja); por qué y consejo con tus cifras
export const CLASES = [
  { id: "berserker", icono: "🪓", nombre: "Berserker", lema: "Contestas a todo, sin miedo… y sin freno.",
    requisito: "Casi nunca marcas «Dudo» ni dejas en blanco, pero fallas bastante de lo que das por seguro.",
    puntuacion: (r) => (r.nSeguras >= 30 && r.dudo < 0.06 && r.aciertoSeguras < 0.8 ? clamp01((0.8 - r.aciertoSeguras) / 0.25 + (r.blancoExamen != null && r.blancoExamen < 0.03 ? 0.3 : 0)) : 0),
    porque: (r) => `Marcas «Dudo» en el ${pct(r.dudo)} de las preguntas y aciertas el ${pct(r.aciertoSeguras)} de las que das por seguras${r.blancoExamen != null ? `; en examen dejas en blanco el ${pct(r.blancoExamen)}` : ""}.`,
    consejo: (r) => `Cada fallo te resta. Marca «Dudo» cuando no lo tengas claro y, en el examen, deja en blanco lo que esté por debajo del ${pct(r.umbral)} de seguridad.` },
  { id: "centinela", icono: "🦉", nombre: "Centinela prudente", lema: "Dudas más de lo que deberías: sabes más de lo que crees.",
    requisito: "Marcas «Dudo» a menudo y, aun así, aciertas las dudas bastante por encima de lo que hace falta para arriesgar.",
    puntuacion: (r) => (r.nDudas >= 15 && r.dudo >= 0.2 && r.aciertoDudas > r.umbral + 0.15 ? clamp01((r.aciertoDudas - r.umbral) / 0.4 + (r.blancoExamen > 0.2 ? 0.3 : 0)) : 0),
    porque: (r) => `Dudas en el ${pct(r.dudo)} de las preguntas y aun así aciertas el ${pct(r.aciertoDudas)} de ellas (hace falta el ${pct(r.umbral)}).`,
    consejo: () => "En el examen, contesta también las que dudes: tu instinto acierta lo bastante para que compense. Deja en blanco solo lo que no sepas ni por dónde empezar." },
  { id: "paladin", icono: "🛡️", nombre: "Paladín", lema: "Firme y certero: cuando dices algo, es que es.",
    requisito: "Aciertas el 85 % o más de lo que contestas sin dudar.",
    puntuacion: (r) => (r.nSeguras >= 30 && r.aciertoSeguras >= 0.85 ? clamp01((r.aciertoSeguras - 0.8) / 0.18) : 0),
    porque: (r) => `Aciertas el ${pct(r.aciertoSeguras)} de lo que das por seguro (${r.nSeguras} respuestas).`,
    consejo: () => "Tu confianza es fiable: ahora gana amplitud. Abre temas sin pisar y pasa un simulacro para medirte con el reloj." },
  { id: "picaro", icono: "🗡️", nombre: "Pícaro veloz", lema: "Rápido como un rayo… a veces demasiado.",
    requisito: "Contestas muy deprisa (menos de 15 s de mediana) y aciertas menos del 60 %.",
    puntuacion: (r) => (r.msMediana != null && r.n >= 30 && r.msMediana < 15000 && r.acierto < 0.6 ? clamp01((15000 - r.msMediana) / 10000 + (0.6 - r.acierto)) : 0),
    porque: (r) => `Tardas ${Math.round(r.msMediana / 1000)} s de mediana por pregunta y aciertas el ${pct(r.acierto)}.`,
    consejo: (r) => `En el examen tienes ${Math.round(r.sPorPreguntaExamen)} s por pregunta: úsalos. Lee las cuatro opciones antes de marcar; el tribunal pone la trampa en el detalle (plazos, «salvo», «en todo caso»).` },
  { id: "erudito", icono: "📚", nombre: "Erudito", lema: "Lento pero sabio: cada respuesta, bien pensada.",
    requisito: "Aciertas el 70 % o más, pero tardas más de lo que da el examen por pregunta.",
    puntuacion: (r) => (r.msMediana != null && r.n >= 30 && r.acierto >= 0.7 && r.msMediana / 1000 > r.sPorPreguntaExamen ? clamp01((r.msMediana / 1000 - r.sPorPreguntaExamen) / r.sPorPreguntaExamen + 0.3) : 0),
    porque: (r) => `Aciertas el ${pct(r.acierto)}, pero tardas ${Math.round(r.msMediana / 1000)} s de mediana y el examen da ${Math.round(r.sPorPreguntaExamen)} s.`,
    consejo: () => "Entrena el ritmo: el Campanario (relámpago) y los simulacros con reloj. Lo que sabes de memoria tiene que salir en segundos." },
  { id: "herrero", icono: "🔨", nombre: "Herrero de la Fragua", lema: "Fallas mucho, pero cada fallo es metal para forjar.",
    requisito: "Aciertas menos de la mitad de lo que contestas.",
    puntuacion: (r) => (r.n >= 30 && r.acierto < 0.5 && r.tendencia < 0.08 ? clamp01((0.5 - r.acierto) / 0.25 + 0.2) : 0),
    porque: (r) => `Aciertas el ${pct(r.acierto)} de tus últimas ${r.n} respuestas.`,
    consejo: () => "Menos temas a la vez y más profundidad: lee el artículo después de cada fallo y vuelve al día siguiente a la Fragua (repaso de falladas). Fallar estudiando es aprender; fallar en el examen, no." },
  { id: "fenix", icono: "🐦‍🔥", nombre: "Fénix", lema: "Empezaste fallando y estás renaciendo.",
    requisito: "Tu acierto ha subido 8 puntos o más entre la primera y la segunda mitad de tus respuestas.",
    puntuacion: (r) => (r.tendencia >= 0.08 ? clamp01(r.tendencia / 0.2 + 0.2) : 0),
    porque: (r) => `Tu acierto ha subido ${Math.round(r.tendencia * 100)} puntos entre la primera y la segunda mitad de tus últimas respuestas.`,
    consejo: () => "Lo que haces funciona: mantén el ritmo y no dejes que se apague el Pozo (repasos al día)." },
  { id: "monje", icono: "🧘", nombre: "Monje del Pozo", lema: "Constancia y repaso: la memoria a largo plazo es tuya.",
    requisito: "Al menos un 30 % de tus respuestas son repasos y estudias 4 de cada 7 días o más.",
    puntuacion: (r) => (r.n >= 30 && r.repaso >= 0.3 && r.diasActivos >= 0.55 ? clamp01(r.repaso + r.diasActivos - 0.6) : 0),
    porque: (r) => `El ${pct(r.repaso)} de tus respuestas son repasos y has estudiado ${Math.round(r.diasActivos * 28)} de los últimos 28 días.`,
    consejo: () => "Es la estrategia que más rinde. Suma un simulacro a la semana para entrenar el formato del examen." },
  { id: "guerrero", icono: "⚔️", nombre: "Guerrero incansable", lema: "No faltas a una batalla.",
    requisito: "Has estudiado 22 de los últimos 28 días o más.",
    puntuacion: (r) => (r.diasActivos >= 0.78 ? clamp01((r.diasActivos - 0.7) / 0.3 + 0.2) : 0),
    porque: (r) => `Has estudiado ${Math.round(r.diasActivos * 28)} de los últimos 28 días.`,
    consejo: () => "La constancia ya la tienes: asegúrate de que una parte de cada día sea repaso (Pozo), no solo material nuevo." },
  { id: "explorador", icono: "🏹", nombre: "Explorador", lema: "Has pisado medio mundo; ahora toca conquistarlo.",
    requisito: "Has tocado el 60 % de los temas o más, pero aciertas menos del 65 %.",
    puntuacion: (r) => (r.n >= 30 && r.temas >= 0.6 && r.acierto < 0.65 ? clamp01(r.temas - 0.4 + (0.65 - r.acierto)) : 0),
    porque: (r) => `Has practicado el ${pct(r.temas)} de los temas y aciertas el ${pct(r.acierto)}.`,
    consejo: () => "Toca profundidad: termina las mazmorras de los temas que más caen y deja que el árbol te diga cuáles se marchitan." },
  { id: "escriba", icono: "✒️", nombre: "Escriba", lema: "Lo que escribes, lo recuerdas.",
    requisito: "Has hecho 5 o más ejercicios en el Scriptorium (runas, encargos o desarrollos).",
    puntuacion: (r) => (r.escritos >= 5 ? clamp01(r.escritos / 20 + 0.2) : 0),
    porque: (r) => `Llevas ${r.escritos} ejercicios escritos en el Scriptorium.`,
    consejo: () => "Escribir de memoria es práctica de recuerdo de la buena. Combínalo con test para no perder velocidad de reconocimiento." },
];

export const APRENDIZ = { id: "aprendiz", icono: "🎒", nombre: "Aprendiz", lema: "Aún te estamos conociendo.",
  requisito: `Hasta tus primeras ${MIN_RESPUESTAS} respuestas.`,
  porque: (r) => `Llevas ${r.n} respuestas: con ${MIN_RESPUESTAS} descubrirás tu clase.`,
  consejo: () => "Marca «Dudo» cuando no estés seguro: así tu clase (y tus consejos) serán más certeros." };

export const VIAJERO = { id: "viajero", icono: "🧭", nombre: "Viajero equilibrado", lema: "Sin excesos: ni temerario ni timorato.",
  requisito: "Ningún rasgo destaca sobre los demás.",
  porque: (r) => `Aciertas el ${pct(r.acierto)} y marcas «Dudo» en el ${pct(r.dudo)}: nada se sale de lo normal.`,
  consejo: () => "Sigue el Continuar de cada día y mira el árbol: te dirá qué tema necesita agua." };

// Tu clase principal y hasta dos facetas más
export function clase(estado, opciones = {}) {
  const r = rasgos(estado, opciones);
  const con = (c, puntos) => ({ ...c, puntos, porque: c.porque(r), consejo: c.consejo(r) });
  if (r.n < MIN_RESPUESTAS) return { principal: con(APRENDIZ, 0), facetas: [], rasgos: r };
  const lista = CLASES.map((c) => ({ c, p: c.puntuacion(r) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p);
  if (!lista.length) return { principal: con(VIAJERO, 0), facetas: [], rasgos: r };
  return { principal: con(lista[0].c, lista[0].p), facetas: lista.slice(1, 3).map((x) => con(x.c, x.p)), rasgos: r };
}
