// Liga con amigos sin servidor: cada uno comparte un código con su puntuación semanal y se pegan los de los demás.
// Retos: un código con una semilla para que todos respondáis las mismas preguntas y comparéis resultado.
// Nota: el código lleva una suma de control contra errores al copiar, no protege contra trampas.
import { hash32, rng, semanaISO, barajar } from "./util.js";

const b64 = (s) => (typeof btoa === "function" ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, "utf8").toString("base64"))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deb64 = (s) => {
  const t = s.replace(/-/g, "+").replace(/_/g, "/");
  return typeof atob === "function" ? decodeURIComponent(escape(atob(t))) : Buffer.from(t, "base64").toString("utf8");
};

export function codificar(tipo, datos) {
  const json = JSON.stringify(datos);
  return `${tipo}1.${b64(json)}.${hash32(tipo + json).toString(36)}`;
}

export function decodificar(codigo, tipoEsperado) {
  const m = String(codigo).trim().match(/^([A-Z]+)1\.([A-Za-z0-9_-]+)\.([a-z0-9]+)$/);
  if (!m) throw new Error("El código no tiene el formato correcto.");
  const [, tipo, cuerpo, chk] = m;
  if (tipoEsperado && tipo !== tipoEsperado) throw new Error(`Este código es de tipo ${tipo}, no ${tipoEsperado}.`);
  const json = deb64(cuerpo);
  if (hash32(tipo + json).toString(36) !== chk) throw new Error("El código está incompleto o se copió mal.");
  return JSON.parse(json);
}

export function xpSemana(estado, ahora = Date.now()) {
  const s = semanaISO(ahora);
  return (estado.xp?.historial || []).filter((h) => semanaISO(h.t) === s).reduce((x, h) => x + h.xp, 0);
}

export function miTarjeta(estado, { nivel, racha, ramas }, ahora = Date.now()) {
  return codificar("LIGA", {
    n: estado.perfil?.nombre || "Opositor/a", sem: semanaISO(ahora), xs: xpSemana(estado, ahora), xt: estado.xp?.total || 0,
    nv: nivel, r: racha, ra: Object.fromEntries((ramas || []).map((x) => [x.id, x.poder])), t: ahora,
  });
}

export function anadirAmigo(estado, codigo) {
  const d = decodificar(codigo, "LIGA");
  if (d.n === estado.perfil?.nombre) throw new Error("Ese es tu propio código.");
  estado.liga ||= { amigos: {}, retos: {} };
  estado.liga.amigos[d.n] = d;
  return d;
}

export function clasificacion(estado, yo, ahora = Date.now()) {
  const sem = semanaISO(ahora);
  const filas = [yo, ...Object.values(estado.liga?.amigos || {})].map((d) => ({
    nombre: d.n, xpSemana: d.sem === sem ? d.xs : 0, xpTotal: d.xt, nivel: d.nv, racha: d.r, actualizado: d.t, yo: d === yo,
  }));
  return filas.sort((a, b) => b.xpSemana - a.xpSemana || b.xpTotal - a.xpTotal);
}

// ---- Retos
export function crearReto({ conv, n = 20, versionBanco, nombre }) {
  const semilla = Math.floor(Math.random() * 2 ** 31);
  return codificar("RETO", { c: conv, n, s: semilla, v: versionBanco, de: nombre || "Opositor/a" });
}

export function preguntasReto(reto, banco, convId) {
  const candidatas = banco.filter((p) => p.temas?.[convId]?.length && !p.caso && p.origen !== "importada").sort((a, b) => a.id.localeCompare(b.id));
  return barajar(candidatas, rng(reto.s)).slice(0, reto.n);
}

export function codigoResultado(reto, nombre, res) {
  return codificar("RES", { s: reto.s, n: nombre || "Opositor/a", a: res.aciertos, f: res.fallos, b: res.blancos, nota: res.nota, ms: res.ms });
}

export function registrarResultado(estado, codigo) {
  const r = decodificar(codigo, "RES");
  estado.liga ||= { amigos: {}, retos: {} };
  const reto = (estado.liga.retos[r.s] ||= { resultados: {} });
  reto.resultados[r.n] = r;
  return r;
}
