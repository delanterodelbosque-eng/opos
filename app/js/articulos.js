// Resalta en el artículo literal el fragmento que resuelve la pregunta.
import { sinTildes } from "./util.js";

const VACIAS = new Set("el la los las de del a al en y o u que se por para con un una su sus es son lo le les como este esta segun cual".split(" "));

function palabras(t) {
  return sinTildes(t).replace(/[^a-z0-9ñ ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !VACIAS.has(w));
}

export function frasesDe(texto) {
  return String(texto || "")
    .split(/\n\s*\n/)
    .flatMap((p) => {
      const trozos = p.replace(/\s+/g, " ").trim().split(/(?<=[.;:])\s+(?=[A-ZÁÉÍÓÚÑ¿\d])/);
      const res = [];
      for (const t of trozos) {
        // "1." o "a)" sueltos van con la frase siguiente
        if (res.length && /^(\d+|[a-zñ])[.)]$/i.test(res[res.length - 1])) res[res.length - 1] += " " + t;
        else res.push(t);
      }
      return res;
    })
    .filter((f) => f.trim());
}

// Devuelve [{texto, destacada}] marcando la frase que más comparte con la respuesta correcta (y el enunciado)
export function resaltar(texto, { respuesta = "", enunciado = "" } = {}) {
  const frases = frasesDe(texto);
  const clave = new Set(palabras(respuesta));
  const contexto = new Set(palabras(enunciado));
  let mejor = -1, puntos = 0;
  frases.forEach((f, i) => {
    const ws = palabras(f);
    const p = ws.filter((w) => clave.has(w)).length * 2 + ws.filter((w) => contexto.has(w)).length;
    if (p > puntos) { puntos = p; mejor = i; }
  });
  return frases.map((f, i) => ({ texto: f, destacada: i === mejor && puntos >= 2 }));
}
