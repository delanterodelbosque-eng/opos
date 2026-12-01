// Utilidades puras (sin DOM): fechas, azar con semilla, hashes y normalización.

export const DIA = 86400000;

export function hoyClave(t = Date.now()) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function inicioDia(t = Date.now()) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// Semana ISO "2026-W49"
export function semanaISO(t = Date.now()) {
  const d = new Date(t);
  const dia = (d.getDay() + 6) % 7;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - dia + 3);
  const primerJueves = new Date(d.getFullYear(), 0, 4);
  const semana = 1 + Math.round(((d - primerJueves) / DIA - 3 + ((primerJueves.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-W${String(semana).padStart(2, "0")}`;
}

export function diasEntre(a, b) {
  return Math.round((inicioDia(b) - inicioDia(a)) / DIA);
}

// Generador pseudoaleatorio reproducible (mulberry32) para retos y misiones del día
export function rng(semilla) {
  let a = typeof semilla === "number" ? semilla >>> 0 : hash32(String(semilla));
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash32(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function barajar(lista, aleatorio = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sinTildes(t) {
  return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function clamp(x, min, max) {
  return Math.min(max, Math.max(min, x));
}

// Función de distribución normal (aproximación de Abramowitz-Stegun)
export function phi(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
