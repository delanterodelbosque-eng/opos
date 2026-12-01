// Sistema RPG: experiencia, niveles, ramas (bloques del temario), títulos, rachas y logros.
import { DIA, diasEntre, hoyClave } from "./util.js";
import { temasDeConvocatoria } from "./maestria.js";

// El XP premia recordar, no pulsar: fallar no da puntos (si no, se sube de nivel contestando al azar),
// acertar una pregunta cuyo repaso tocaba hoy vale más y repetir la misma pregunta el mismo día vale la mitad.
export function xpRespuesta({ ok, dudo, dificultad = 1, rachaDias = 0, vencida = false, repetidaHoy = false }) {
  if (!ok) return 0;
  let base = (dudo ? 6 : 10) * dificultad;
  if (vencida) base *= 1.5;
  if (repetidaHoy) base *= 0.5;
  return Math.round(base * Math.min(1 + 0.05 * rachaDias, 1.5));
}

// Nivel L requiere 50·L·(L+1) XP acumulados
export function nivelDesdeXP(xp) {
  let L = 0;
  while (50 * (L + 1) * (L + 2) <= xp) L++;
  const desde = 50 * L * (L + 1), hasta = 50 * (L + 1) * (L + 2);
  return { nivel: L + 1, xp, desde, hasta, progreso: (xp - desde) / (hasta - desde) };
}

export function rachaDias(intentos, ahora = Date.now()) {
  const dias = new Set((intentos || []).map((i) => hoyClave(i.t)));
  let racha = 0;
  let t = ahora;
  if (!dias.has(hoyClave(t))) t -= DIA; // la racha sigue viva hasta que acabe hoy
  while (dias.has(hoyClave(t))) { racha++; t -= DIA; }
  return racha;
}

const CLASES = {
  constitucional: "Guardián de la Constitución", territorial: "Señor de los Municipios", ciudadania: "Defensor de la Ciudadanía",
  empleo: "Maestro del Funcionariado", procedimiento: "Archimago del Procedimiento", gestion_local: "Tesorero del Reino",
  documentacion: "Archivero Arcano", comunes: "Erudito de lo Común", especificos: "Especialista del Cuerpo",
};
const RANGOS = ["Aspirante", "Aprendiz", "Oficial", "Experto", "Maestro"];

export function bloquesDe(conv) {
  if (conv.bloques && Object.keys(conv.bloques).length) {
    return Object.entries(conv.bloques).map(([id, b]) => ({ id, nombre: b.nombre, icono: b.icono || "📘", temas: b.temas || [] }));
  }
  const grupos = {};
  for (const t of temasDeConvocatoria(conv)) (grupos[t.grupo] ||= []).push(t.codigo);
  return Object.entries(grupos).map(([id, temas]) => ({ id, nombre: id === "comunes" ? "Materias comunes" : "Materias específicas", icono: id === "comunes" ? "📗" : "📕", temas }));
}

export function ramas(conv, stats) {
  const azar = 1 / (conv.ejercicios?.[0]?.opciones || 4);
  return bloquesDe(conv).map((b) => {
    const ts = b.temas.map((t) => stats[t]).filter(Boolean);
    const pesoTotal = ts.reduce((x, s) => x + s.peso, 0) || 1;
    // 0 = lo que sacaría alguien contestando al azar; 100 = dominio total
    const media = ts.reduce((x, s) => x + s.maestria * s.peso, 0) / pesoTotal;
    const poder = Math.round(100 * Math.max(0, (media - azar) / (1 - azar)));
    const exploracion = ts.length ? ts.filter((s) => s.n >= 3).length / ts.length : 0;
    const rango = RANGOS[Math.min(4, Math.floor(poder / 20))];
    return { ...b, poder, exploracion, rango, clase: CLASES[b.id] || `Maestro de ${b.nombre}`, temas: ts };
  });
}

export function personaje(nombre, xpTotal, listaRamas) {
  const niv = nivelDesdeXP(xpTotal);
  const mejor = [...listaRamas].sort((a, b) => b.poder - a.poder)[0];
  const titulo = !mejor || mejor.poder < 30 ? "Opositor errante" : `${mejor.rango} · ${mejor.clase}`;
  return { nombre: nombre || "Opositor/a", ...niv, titulo, mejor };
}

// Logros: cada uno con su comprobación sobre el contexto (estado + estadísticas)
export const LOGROS = [
  { id: "primeros_pasos", nombre: "Primeros pasos", desc: "Responde tu primera pregunta", icono: "👣", ok: (c) => c.intentos.length >= 1 },
  { id: "cien", nombre: "Centenario", desc: "100 preguntas respondidas", icono: "💯", ok: (c) => c.intentos.length >= 100 },
  { id: "mil", nombre: "Mil batallas", desc: "1.000 preguntas respondidas", icono: "⚔️", ok: (c) => c.intentos.length >= 1000 },
  { id: "racha3", nombre: "En marcha", desc: "Racha de 3 días", icono: "🔥", ok: (c) => c.racha >= 3 },
  { id: "racha7", nombre: "Semana de hierro", desc: "Racha de 7 días", icono: "🛡️", ok: (c) => c.racha >= 7 },
  { id: "racha30", nombre: "Disciplina de funcionario", desc: "Racha de 30 días", icono: "🏅", ok: (c) => c.racha >= 30 },
  { id: "perfecto20", nombre: "Pleno sin fisuras", desc: "20 aciertos seguidos", icono: "🎯", ok: (c) => c.mejorSerie >= 20 },
  { id: "simulacro", nombre: "Bautismo de fuego", desc: "Completa un simulacro", icono: "📝", ok: (c) => c.simulacros.length >= 1 },
  { id: "aprobado", nombre: "Aprobado", desc: "Aprueba un simulacro", icono: "✅", ok: (c) => c.simulacros.some((s) => s.aprobado) },
  { id: "notable", nombre: "Notable", desc: "Saca un 7 o más en un simulacro", icono: "🌟", ok: (c) => c.simulacros.some((s) => s.nota >= 7) },
  { id: "maestro_tema", nombre: "Maestría", desc: "Un tema en nivel Maestro", icono: "🧙", ok: (c) => Object.values(c.stats).some((s) => s.nivel?.nombre === "Maestro") },
  { id: "explorador", nombre: "Explorador del temario", desc: "Practica todos los temas", icono: "🗺️", ok: (c) => Object.values(c.stats).every((s) => s.n >= 3) },
  { id: "estratega", nombre: "Estratega", desc: "Usa «Dudo» y mejora tu nota por saber cuándo arriesgar", icono: "♟️", ok: (c) => c.simulacros.some((s) => s.ganoArriesgando) },
  { id: "madrugador", nombre: "Madrugador", desc: "Estudia antes de las 8:00", icono: "🌅", ok: (c) => c.intentos.some((i) => new Date(i.t).getHours() < 8) },
  { id: "resucitado", nombre: "Ave fénix", desc: "Acierta 20 preguntas que antes habías fallado", icono: "🐦‍🔥", ok: (c) => c.recuperadas >= 20 },
  { id: "liga", nombre: "Compañeros de batalla", desc: "Añade a un amigo a tu liga", icono: "🤝", ok: (c) => c.amigos >= 1 },
];

export function contextoLogros(estado, stats, ahora = Date.now()) {
  const intentos = estado.intentos || [];
  let serie = 0, mejorSerie = 0, recuperadas = 0;
  const fallada = new Set();
  for (const i of intentos) {
    if (i.ok === null) continue;
    serie = i.ok ? serie + 1 : 0;
    mejorSerie = Math.max(mejorSerie, serie);
    if (!i.ok) fallada.add(i.id);
    else if (fallada.has(i.id)) { recuperadas++; fallada.delete(i.id); }
  }
  return { intentos, stats, racha: rachaDias(intentos, ahora), mejorSerie, recuperadas,
    simulacros: estado.simulacros || [], amigos: Object.keys(estado.liga?.amigos || {}).length };
}

export function logrosNuevos(estado, stats, ahora = Date.now()) {
  const ctx = contextoLogros(estado, stats, ahora);
  return LOGROS.filter((l) => !estado.logros?.[l.id] && l.ok(ctx));
}

export function xpHoy(estado, ahora = Date.now()) {
  const hoy = hoyClave(ahora);
  return (estado.xp?.historial || []).filter((h) => hoyClave(h.t) === hoy).reduce((x, h) => x + h.xp, 0);
}

export function diasDesde(t, ahora = Date.now()) { return diasEntre(t, ahora); }
