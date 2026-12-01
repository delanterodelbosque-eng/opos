// Recordatorios: avisos dentro de la app, notificaciones del navegador y calendario .ics
// (el calendario del móvil es la forma más fiable de recibir avisos aunque la app esté cerrada).
import { DIA, hoyClave, inicioDia, rng, diasEntre } from "./util.js";
import { vencidos } from "./fsrs.js";
import { rachaDias } from "./rpg.js";

export const TIPOS = {
  diario: "Sesión diaria de estudio a tu hora",
  racha: "Aviso si tu racha está en peligro",
  vencidos: "Repasos pendientes (repetición espaciada)",
  pildora: "Píldora del día: un artículo que cae mucho",
  simulacro: "Simulacro semanal (sábado)",
  examen: "Cuenta atrás del examen",
  copia: "Recordatorio semanal de copia del progreso",
};

export function avisosHoy(estado, { ahora = Date.now(), instalada = true, persistente = true } = {}) {
  const r = estado.perfil?.recordatorios || {};
  const lista = [];
  const hoy = (estado.intentos || []).filter((i) => i.t >= inicioDia(ahora) && i.ok !== null).length;
  const objetivo = estado.perfil?.objetivoDiario || 30;
  const racha = rachaDias(estado.intentos, ahora);
  const hora = new Date(ahora).getHours();
  if (r.racha !== false && racha > 0 && hoy === 0 && hora >= 17) lista.push({ tipo: "racha", nivel: "alto", texto: `🔥 Tu racha de ${racha} días se pierde a medianoche. Basta con 10 preguntas.`, accion: "estudiar" });
  const nv = vencidos(estado.fsrs, ahora).length;
  if (r.vencidos !== false && nv) lista.push({ tipo: "vencidos", nivel: nv > 30 ? "alto" : "medio", texto: `🧠 Tienes ${nv} repasos pendientes: es el momento óptimo para no olvidarlos.`, accion: "repaso" });
  if (r.diario !== false && hoy < objetivo) lista.push({ tipo: "diario", nivel: "bajo", texto: `🎯 Objetivo de hoy: ${hoy}/${objetivo} preguntas.`, accion: "estudiar" });
  const fecha = estado.perfil?.fechaExamen;
  if (r.examen !== false && fecha) {
    const d = diasEntre(ahora, new Date(fecha).getTime());
    if (d >= 0) lista.push({ tipo: "examen", nivel: d <= 14 ? "alto" : "bajo", texto: d === 0 ? "📅 ¡Hoy es el examen! Mucha suerte." : `📅 Quedan ${d} días para el examen.` });
  }
  const dia = new Date(ahora).getDay();
  const simuSemana = (estado.simulacros || []).some((s) => s.t >= inicioDia(ahora) - ((dia + 6) % 7) * DIA);
  if (r.simulacro !== false && (dia === 6 || dia === 0) && !simuSemana) lista.push({ tipo: "simulacro", nivel: "medio", texto: "📝 Fin de semana: toca simulacro en condiciones de examen.", accion: "simulacro" });
  // Proteger el progreso: vive solo en este navegador
  const respondidas = (estado.intentos || []).length;
  const sinCopia = !estado.ultimaCopia || ahora - estado.ultimaCopia > 7 * DIA;
  if (r.copia !== false && respondidas >= 50 && sinCopia) {
    const dias = estado.ultimaCopia ? diasEntre(estado.ultimaCopia, ahora) : null;
    lista.push({ tipo: "copia", nivel: persistente ? "bajo" : "medio", accion: "ajustes",
      texto: dias ? `💾 Hace ${dias} días de tu última copia del progreso. Haz una (Ajustes → Exportar).` : "💾 Aún no has hecho copia de tu progreso: si el navegador borra sus datos, lo pierdes. Ajustes → Exportar." });
  }
  if (!instalada && !persistente && respondidas >= 20) {
    lista.push({ tipo: "instalar", nivel: "medio", accion: "ajustes",
      texto: "📲 Instala la app en la pantalla de inicio: así el móvil no borra tu progreso si pasas unos días sin abrirla." });
  }
  return lista;
}

export function pildoraDelDia(articulos, tarjetas, ahora = Date.now()) {
  const claves = Object.keys(articulos || {});
  if (!claves.length) return null;
  // Preferimos artículos con tarjetas (los que tienen plazos, órganos o mayorías: los que más caen)
  const conTarjeta = [...new Set((tarjetas || []).flatMap((t) => t.bloques || []))].filter((k) => articulos[k]);
  const pool = conTarjeta.length ? conTarjeta.sort() : claves.sort();
  const clave = pool[Math.floor(rng(`pildora-${hoyClave(ahora)}`)() * pool.length)];
  return { clave, ...articulos[clave] };
}

// ---------- Calendario .ics
const fmt = (t) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");

function evento({ uid, inicio, minutos, titulo, descripcion, alarmas = [0] }) {
  const l = ["BEGIN:VEVENT", `UID:${uid}@oposiciones-cadiz`, `DTSTAMP:${fmt(Date.now())}`, `DTSTART:${fmt(inicio)}`,
    `DTEND:${fmt(inicio + minutos * 60000)}`, `SUMMARY:${esc(titulo)}`, `DESCRIPTION:${esc(descripcion)}`];
  for (const a of alarmas) l.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(titulo)}`, `TRIGGER:-PT${a}M`, "END:VALARM");
  l.push("END:VEVENT");
  return l;
}

export function generarICS({ perfil, temasPorDia = [], dias = 28, ahora = Date.now() }) {
  const [h, m] = (perfil.horaRecordatorio || "09:00").split(":").map(Number);
  const r = perfil.recordatorios || {};
  const l = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//oposiciones-cadiz//app//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Oposiciones"];
  for (let i = 0; i < dias; i++) {
    const d = new Date(inicioDia(ahora) + i * DIA + 12 * 3600000);
    d.setHours(h, m, 0, 0);
    const tema = temasPorDia[i % Math.max(temasPorDia.length, 1)];
    if (r.diario !== false) {
      l.push(...evento({ uid: `diario-${hoyClave(d.getTime())}`, inicio: d.getTime(), minutos: 60,
        titulo: tema ? `📚 Estudio: ${tema}` : "📚 Sesión de estudio",
        descripcion: `Objetivo: ${perfil.objetivoDiario || 30} preguntas + repasos pendientes en la app.`, alarmas: [0, 15] }));
    }
    if (r.simulacro !== false && d.getDay() === 6) {
      const s = new Date(d); s.setHours(10, 0, 0, 0);
      l.push(...evento({ uid: `simulacro-${hoyClave(s.getTime())}`, inicio: s.getTime(), minutos: 60, titulo: "📝 Simulacro de examen",
        descripcion: "60 minutos, sin consultar nada, con la penalización real.", alarmas: [30] }));
    }
  }
  if (r.examen !== false && perfil.fechaExamen) {
    const e = new Date(perfil.fechaExamen); e.setHours(9, 0, 0, 0);
    l.push(...evento({ uid: `examen-${perfil.fechaExamen}`, inicio: e.getTime(), minutos: 120, titulo: "🎯 EXAMEN",
      descripcion: "DNI, bolígrafo azul o negro y confianza.", alarmas: [60 * 24 * 7, 60 * 24, 120] }));
  }
  l.push("END:VCALENDAR");
  return l.join("\r\n") + "\r\n";
}
