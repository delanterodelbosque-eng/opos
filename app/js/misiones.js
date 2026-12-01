// Misiones: una campaña principal que ordena el estudio tema a tema y misiones secundarias diarias y semanales.
// El progreso se calcula siempre a partir del historial (no hay contadores que se puedan desincronizar).
import { hoyClave, rng, semanaISO, barajar, inicioDia, DIA } from "./util.js";
import { prioridades } from "./maestria.js";
import { vencidos } from "./fsrs.js";

export const RECOMPENSA = { capitulo: 300, diaria: 50, semanal: 200 };
const OBJ_PREGUNTAS_CAPITULO = 30;
const OBJ_MAESTRIA_CAPITULO = 0.7;

// Orden de la campaña: se fija la primera vez (los temas con más prioridad primero) y se guarda.
export function ordenCampana(estado, stats, convId) {
  if (estado.campana?.conv === convId && estado.campana.orden?.length) return estado.campana.orden;
  const orden = prioridades(stats).map((s) => s.codigo);
  estado.campana = { conv: convId, orden, inicio: Date.now() };
  return orden;
}

export function campana(estado, stats, convId) {
  const orden = ordenCampana(estado, stats, convId);
  const capitulos = orden.map((tema, i) => {
    const s = stats[tema];
    const objetivos = [
      { texto: `Responde ${OBJ_PREGUNTAS_CAPITULO} preguntas`, actual: Math.min(s?.n || 0, OBJ_PREGUNTAS_CAPITULO), meta: OBJ_PREGUNTAS_CAPITULO },
      { texto: `Alcanza nivel Experto (maestría ${Math.round(OBJ_MAESTRIA_CAPITULO * 100)} %)`, actual: Math.round((s?.maestria || 0) * 100), meta: Math.round(OBJ_MAESTRIA_CAPITULO * 100) },
    ];
    const completado = objetivos.every((o) => o.actual >= o.meta);
    return { id: `cap-${convId}-${tema}`, numero: i + 1, tema, titulo: s?.titulo || tema, objetivos, completado,
      sinMaterial: !s?.total, recompensa: RECOMPENSA.capitulo };
  });
  const actual = capitulos.find((c) => !c.completado && !c.sinMaterial) || null;
  return { capitulos, actual, completados: capitulos.filter((c) => c.completado).length };
}

function intentosDesde(estado, desde) {
  return (estado.intentos || []).filter((i) => i.t >= desde);
}

function mejorSerie(intentos) {
  let s = 0, m = 0;
  for (const i of intentos) { if (i.ok === null) continue; s = i.ok ? s + 1 : 0; m = Math.max(m, s); }
  return m;
}

export function diarias(estado, stats, ahora = Date.now()) {
  const clave = hoyClave(ahora);
  const hoy = intentosDesde(estado, inicioDia(ahora));
  const sesionesHoy = (estado.sesiones || []).filter((s) => s.t >= inicioDia(ahora));
  const debil = prioridades(stats).find((s) => s.total) || null;
  const nVenc = vencidos(estado.fsrs, ahora).length;
  const objetivo = estado.perfil?.objetivoDiario || 30;
  const pool = [
    { tipo: "objetivo", titulo: `Responde ${objetivo} preguntas hoy`, actual: hoy.filter((i) => i.ok !== null).length, meta: objetivo, accion: "estudiar" },
    { tipo: "tarjetas", titulo: "Completa 15 tarjetas de huecos", actual: hoy.filter((i) => i.tarjeta).length, meta: 15, accion: "tarjetas" },
    debil && { tipo: "debil", titulo: `Entrena tu punto débil: ${debil.codigo} (15 preguntas)`, actual: hoy.filter((i) => i.temas?.includes(debil.codigo)).length, meta: 15, accion: `tema:${debil.codigo}` },
    nVenc > 0 && { tipo: "repaso", titulo: `Haz ${Math.min(nVenc, 15)} repasos pendientes`, actual: hoy.filter((i) => i.modo === "repaso").length, meta: Math.min(Math.max(nVenc, 5), 15), accion: "repaso" },
    { tipo: "relampago", titulo: "Relámpago: 8 aciertos en 60 segundos", actual: Math.max(0, ...sesionesHoy.filter((s) => s.modo === "relampago").map((s) => s.aciertos)), meta: 8, accion: "relampago" },
    { tipo: "serie", titulo: "Encadena 10 aciertos seguidos", actual: Math.min(mejorSerie(hoy), 10), meta: 10, accion: "estudiar" },
  ].filter(Boolean);
  const r = rng(`diarias-${clave}`);
  const elegidas = [pool[0], ...barajar(pool.slice(1), r).slice(0, 2)];
  return elegidas.map((m) => ({ ...m, id: `dia-${clave}-${m.tipo}`, recompensa: RECOMPENSA.diaria, completada: m.actual >= m.meta,
    reclamada: Boolean(estado.misiones?.reclamadas?.[`dia-${clave}-${m.tipo}`]) }));
}

export function semanales(estado, ahora = Date.now()) {
  const semana = semanaISO(ahora);
  const lunes = inicioDia(ahora) - ((new Date(ahora).getDay() + 6) % 7) * DIA;
  const sem = intentosDesde(estado, lunes);
  const simus = (estado.simulacros || []).filter((s) => s.t >= lunes);
  const falladasAntes = new Set((estado.intentos || []).filter((i) => i.t < lunes && i.ok === false).map((i) => i.id));
  const lista = [
    { tipo: "simulacro", titulo: "Completa un simulacro oficial", actual: simus.length, meta: 1, accion: "simulacro" },
    { tipo: "volumen", titulo: "Responde 150 preguntas esta semana", actual: sem.filter((i) => i.ok !== null).length, meta: 150, accion: "estudiar" },
    { tipo: "redencion", titulo: "Redención: acierta 20 preguntas que habías fallado", actual: new Set(sem.filter((i) => i.ok && falladasAntes.has(i.id)).map((i) => i.id)).size, meta: 20, accion: "falladas" },
  ];
  return lista.map((m) => ({ ...m, id: `sem-${semana}-${m.tipo}`, recompensa: RECOMPENSA.semanal, completada: m.actual >= m.meta,
    reclamada: Boolean(estado.misiones?.reclamadas?.[`sem-${semana}-${m.tipo}`]) }));
}

export function reclamar(estado, mision, ahora = Date.now()) {
  if (!mision.completada || estado.misiones?.reclamadas?.[mision.id]) return 0;
  estado.misiones ||= { reclamadas: {} };
  estado.misiones.reclamadas[mision.id] = ahora;
  return mision.recompensa;
}
