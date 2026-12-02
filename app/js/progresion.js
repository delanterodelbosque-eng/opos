// Modos de partida («Aventura» y «Libre») y desbloqueo de los lugares de Gádir. Lógica pura, sin DOM.
// Aventura: desde el nivel 1 están abiertos todos los temas y bloques, la Escribanía (desarrollo) y el Pozo (repaso);
// lo demás se abre al SABER más (hitos medidos con dominio.js), con el nivel como suelo de ritmo.
// Libre: todo abierto, como siempre. Lo abierto no se vuelve a cerrar. Diseño: informes/progresion_y_arbol.md (parte 1).
import { DIA } from "./util.js";
import { nivelDesdeXP } from "./rpg.js";

export const DIAS_RECTA_FINAL = 45;
export const FIRME = { dominio: 0.6, vistas: 5, cobertura: 0.4 };

// Tabla declarativa. «hitos»: todos se deben cumplir. Cada hito: [medida, mínimo, texto].
export const REQUISITOS = {
  fragua: { nivel: 2, hitos: [["falladas", 5, "preguntas distintas falladas"]] },
  balanza: { nivel: 2, hitos: [["respuestas", 30, "respuestas"], ["seguros", 1, "error dado por bueno"]] },
  torre: { nivel: 3, hitos: [["cobertura", 0.15, "del temario visto"]] },
  caracola: { nivel: 3, hitos: [["firmes", 1, "tema firme"]] },
  mosaico: { nivel: 3, hitos: [["temasMitad", 2, "temas vistos a la mitad"]] },
  garita: { nivel: 4, hitos: [["firmes", 3, "temas firmes"]] },
  guardian: { nivel: 4, hitos: [["coberturaBloque", 0.6, "del bloque visto"]] },
  espejos: { nivel: 5, hitos: [["firmes", 4, "temas firmes"], ["bloquesFirmes", 2, "bloques con un tema firme"]] },
  sala: { nivel: 5, hitos: [["firmes", 4, "temas firmes"]] },
  coliseo: { nivel: 5, hitos: [["cobertura", 0.35, "del temario visto"]] },
  mesa: { nivel: 5, hitos: [["cobertura", 0.35, "del temario visto"]] },
  campanario: { nivel: 7, hitos: [["dominio", 0.4, "de dominio global"]] },
};

// Los coliseos son uno por ejercicio («coliseo-0», «coliseo-1»…) y comparten requisito
export const claveRequisito = (id) => (id?.startsWith("coliseo") ? "coliseo" : id?.startsWith("guardian") ? "guardian" : id);

// Qué lugar hace falta para cada modo de sesión y cada ruta
export const LUGAR_DE_MODO = { falladas: "fragua", seguros: "balanza", tarjetas: "mosaico", relampago: "campanario", practico: "sala", simulacro: "coliseo", jefe: "guardian" };
export const LUGAR_DE_RUTA = { duelo: "espejos", grimorio: "torre", inspector: "garita", audio: "caracola", papel: "mesa" };

export const esFirme = (x) => x.dominio >= FIRME.dominio && x.vistas >= FIRME.vistas && x.cobertura >= FIRME.cobertura;

// Medidas que usan los hitos, a partir del árbol (dominio.arbol) y del estado
export function metricas(estado, arb, { seguros = 0 } = {}) {
  const contestadas = (estado.intentos || []).filter((i) => i.ok !== null && i.ok !== undefined && !i.tarjeta);
  const firmes = arb.hojas.filter(esFirme);
  const bloquesFirmes = new Set(arb.ramas.filter((r) => r.temas.some(esFirme)).map((r) => r.id)).size;
  return {
    nivel: nivelDesdeXP(estado.xp?.total || 0).nivel,
    respuestas: contestadas.length,
    falladas: new Set(contestadas.filter((i) => i.ok === false).map((i) => i.id)).size,
    seguros,
    cobertura: arb.global.cobertura,
    dominio: arb.global.dominio,
    firmes: firmes.length,
    bloquesFirmes,
    temasMitad: arb.hojas.filter((x) => x.cobertura >= 0.5).length,
    coberturaBloque: Object.fromEntries(arb.ramas.filter((r) => r.id).map((r) => [r.id, r.cobertura])),
  };
}

const formato = (medida, v) => (["cobertura", "dominio", "coberturaBloque"].includes(medida) ? `${Math.round(v * 100)} %` : String(v));

// ¿Se cumple el requisito? Devuelve cada condición con lo que llevas y lo que falta (para la hoja «en obras»)
export function evaluar(id, m, { bloque = null } = {}) {
  const req = REQUISITOS[claveRequisito(id)];
  if (!req) return { cumplido: true, partes: [] };
  const partes = [{ texto: `nivel ${req.nivel}`, actual: m.nivel, meta: req.nivel, ok: m.nivel >= req.nivel, progreso: Math.min(1, m.nivel / req.nivel), lleva: `nivel ${m.nivel}` }];
  for (const [medida, min, texto] of req.hitos) {
    const actual = medida === "coberturaBloque" ? (m.coberturaBloque?.[bloque] ?? 0) : (m[medida] ?? 0);
    partes.push({ texto: `${formato(medida, min)} ${texto}`, actual, meta: min, ok: actual >= min - 1e-9, progreso: Math.min(1, min ? actual / min : 1),
      lleva: formato(medida, actual) + (["cobertura", "dominio", "coberturaBloque"].includes(medida) ? "" : ` de ${min}`) });
  }
  return { cumplido: partes.every((p) => p.ok), partes };
}

export function textoRequisito(ev) {
  const faltan = ev.partes.filter((p) => !p.ok);
  if (!faltan.length) return "Listo para abrir";
  return `Se abre con ${ev.partes.map((p) => p.texto).join(" y ")}. Llevas ${faltan.map((p) => p.lleva).join(" y ")}.`;
}

export function rectaFinal(perfil, ahora = Date.now()) {
  if (!perfil?.fechaExamen) return false;
  const dias = (new Date(`${perfil.fechaExamen}T09:00:00`).getTime() - ahora) / DIA;
  return dias >= 0 && dias <= DIAS_RECTA_FINAL;
}

export const modoPartida = (perfil) => (perfil?.modoPartida === "aventura" ? "aventura" : "libre");

// Estado de un lugar: abierto o en obras, y por qué
export function estadoLugar(estado, id, m, { ahora = Date.now(), bloque = null } = {}) {
  const clave = claveRequisito(id);
  const idGuardado = clave === "guardian" && bloque ? `guardian:${bloque}` : clave;
  if (!REQUISITOS[clave]) return { abierto: true, via: "siempre" };
  if (modoPartida(estado.perfil) === "libre") return { abierto: true, via: "libre" };
  if (estado.perfil.desbloqueos?.[idGuardado]) return { abierto: true, via: estado.perfil.desbloqueos[idGuardado].via };
  if (rectaFinal(estado.perfil, ahora)) return { abierto: true, via: "recta" };
  const ev = evaluar(clave, m, { bloque });
  return { abierto: ev.cumplido, via: ev.cumplido ? "hito" : null, ev, idGuardado };
}

// Registra las aperturas que se acaban de ganar (modo Aventura) y las devuelve para la ceremonia.
// bloques: ids de bloque (para los portales de guardián). No abre nada en modo Libre ni por la recta final.
export function aperturasNuevas(estado, m, { ahora = Date.now(), bloques = [] } = {}) {
  if (modoPartida(estado.perfil) !== "aventura") return [];
  const d = (estado.perfil.desbloqueos ||= {});
  const nuevas = [];
  for (const id of Object.keys(REQUISITOS)) {
    const objetivos = id === "guardian" ? bloques.map((b) => ({ clave: `guardian:${b}`, bloque: b })) : [{ clave: id, bloque: null }];
    for (const o of objetivos) {
      if (d[o.clave]) continue;
      if (evaluar(id, m, { bloque: o.bloque }).cumplido) { d[o.clave] = { t: ahora, via: "hito" }; nuevas.push(o.clave); }
    }
  }
  return nuevas;
}

// Abrir ya un lugar con la llave (sin requisito, sin penalización)
export function abrirConLlave(estado, idGuardado, ahora = Date.now()) {
  (estado.perfil.desbloqueos ||= {})[idGuardado] = { t: ahora, via: "llave" };
}

// Cambiar de modo sin perder nada. Al pasar a Aventura se reconoce de golpe lo que ya cumples.
export function cambiarModo(estado, modo, m, { ahora = Date.now(), bloques = [] } = {}) {
  estado.perfil.modoPartida = modo === "aventura" ? "aventura" : "libre";
  estado.perfil.modoElegido = true;
  if (modo !== "aventura") return [];
  const nuevas = aperturasNuevas(estado, m, { ahora, bloques });
  for (const k of nuevas) estado.perfil.desbloqueos[k].via = "reconocido";
  return nuevas;
}

// Partidas anteriores a los modos: siguen en Libre (nunca se les cierra nada) y ven la elección una vez
export function migrar(perfil, hayProgreso) {
  if (perfil.modoPartida) return false;
  perfil.modoPartida = hayProgreso ? "libre" : "aventura";
  perfil.modoElegido = false;
  return true;
}
