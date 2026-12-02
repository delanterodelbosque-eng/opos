// Estado del usuario: progreso, repasos, experiencia, misiones, liga. Se guarda en el navegador.
// Exportar/importar sirve para copia de seguridad, para pasar el progreso a otro dispositivo
// y para devolver reportes y estadísticas al proyecto (scripts/importar_reportes.py).

const CLAVE = "opos-cadiz-v1";

export function estadoInicial() {
  return {
    version: 1,
    perfil: {
      nombre: "", grupo: "", convocatoria: "dipucadiz_aux_44", fechaExamen: "", objetivoDiario: 30, horaRecordatorio: "09:00",
      recordatorios: { diario: true, racha: true, vencidos: true, pildora: true, simulacro: true, examen: true },
    },
    intentos: [], fsrs: {}, xp: { total: 0, historial: [] }, misiones: { reclamadas: {} }, logros: {},
    simulacros: [], sesiones: [], liga: { amigos: {}, retos: {} }, reportes: [], campana: null,
    escritos: { runas: {}, encargos: {}, desarrollos: {} }, inspecciones: {}, ultimaCopia: 0,
  };
}

function fusionarDefecto(base, datos) {
  const r = { ...base, ...datos };
  r.perfil = { ...base.perfil, ...(datos.perfil || {}), recordatorios: { ...base.perfil.recordatorios, ...(datos.perfil?.recordatorios || {}) } };
  return r;
}

export function cargar(almacen = globalThis.localStorage) {
  try {
    const crudo = almacen?.getItem(CLAVE);
    return crudo ? fusionarDefecto(estadoInicial(), JSON.parse(crudo)) : estadoInicial();
  } catch {
    return estadoInicial();
  }
}

export function guardar(estado, almacen = globalThis.localStorage) {
  try {
    almacen?.setItem(CLAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false; // almacenamiento lleno o bloqueado: la app sigue funcionando en memoria
  }
}

// Banco privado (tests de academias importados con /importar): va aparte del progreso y nunca se exporta.
const CLAVE_PRIVADO = "opos-cadiz-privado";

export function validarPrivado(datos) {
  const lista = Array.isArray(datos) ? datos : datos?.preguntas;
  if (!Array.isArray(lista)) throw new Error("No es un banco privado (falta la lista de preguntas)");
  const ok = lista.filter((p) => p?.id && p.enunciado && p.opciones?.[p.correcta]);
  if (!ok.length) throw new Error("El archivo no contiene preguntas válidas");
  return ok.map((p) => ({ ...p, origen: "importada" }));
}

export function cargarPrivado(almacen = globalThis.localStorage) {
  try { return JSON.parse(almacen?.getItem(CLAVE_PRIVADO) || "[]"); } catch { return []; }
}

export function guardarPrivado(preguntas, almacen = globalThis.localStorage) {
  try {
    if (preguntas?.length) almacen?.setItem(CLAVE_PRIVADO, JSON.stringify(preguntas));
    else almacen?.removeItem(CLAVE_PRIVADO);
    return true;
  } catch {
    return false;
  }
}

export function sumarXP(estado, xp, motivo, ahora = Date.now()) {
  if (!xp) return 0;
  estado.xp.total += xp;
  estado.xp.historial.push({ t: ahora, xp, motivo });
  return xp;
}

// Estadísticas por pregunta en el formato de scripts/importar_reportes.py
export function estadisticasPorPregunta(estado) {
  const m = {};
  for (const i of estado.intentos) {
    if (i.tarjeta) continue;
    const e = (m[i.id] ||= { id: i.id, vistas: 0, aciertos: 0, fallos: 0, blancos: 0, ms: 0, respuestas: {} });
    e.vistas++;
    if (i.ok === true) e.aciertos++;
    else if (i.ok === false) e.fallos++;
    else e.blancos++;
    e.ms += i.ms || 0;
    if (i.resp && i.resp !== "-") e.respuestas[i.resp] = (e.respuestas[i.resp] || 0) + 1;
  }
  return Object.values(m).map(({ ms, ...e }) => ({ ...e, tiempo_medio_s: Math.round(ms / e.vistas / 1000) }));
}

export function exportar(estado, ahora = Date.now()) {
  return { exportado: new Date(ahora).toISOString(), reportes: estado.reportes, estadisticas: estadisticasPorPregunta(estado), estado };
}

export function importar(estado, datos) {
  const otro = datos?.estado;
  if (!otro) throw new Error("El archivo no contiene progreso de la app.");
  const claveI = (i) => `${i.id}|${i.t}`;
  const vistos = new Set(estado.intentos.map(claveI));
  estado.intentos.push(...(otro.intentos || []).filter((i) => !vistos.has(claveI(i))));
  estado.intentos.sort((a, b) => a.t - b.t);
  for (const [id, f] of Object.entries(otro.fsrs || {})) if (!estado.fsrs[id] || estado.fsrs[id].ultimo < f.ultimo) estado.fsrs[id] = f;
  const claveX = (h) => `${h.t}|${h.motivo}|${h.xp}`;
  const vx = new Set(estado.xp.historial.map(claveX));
  estado.xp.historial.push(...(otro.xp?.historial || []).filter((h) => !vx.has(claveX(h))));
  estado.xp.total = estado.xp.historial.reduce((x, h) => x + h.xp, 0);
  Object.assign(estado.logros, otro.logros || {});
  Object.assign(estado.misiones.reclamadas, otro.misiones?.reclamadas || {});
  const vs = new Set(estado.simulacros.map((s) => s.t));
  estado.simulacros.push(...(otro.simulacros || []).filter((s) => !vs.has(s.t)));
  Object.assign(estado.liga.amigos, otro.liga?.amigos || {});
  const vr = new Set(estado.reportes.map((r) => r.id + r.fecha));
  estado.reportes.push(...(otro.reportes || []).filter((r) => !vr.has(r.id + r.fecha)));
  return estado;
}
