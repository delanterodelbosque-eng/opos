// Repaso espaciado con FSRS (versión 4.5 simplificada, parámetros por defecto del algoritmo de código abierto).
// Cada pregunta o tarjeta tiene estabilidad S (días hasta bajar al 90 % de recuerdo) y dificultad D (1-10).
import { DIA, clamp } from "./util.js";

export const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367,
  1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5;
const FACTOR = 19 / 81;
export const RETENCION = 0.9;
export const NOTA = { OTRA_VEZ: 1, DIFICIL: 2, BIEN: 3, FACIL: 4 };

export function recuerdo(diasTranscurridos, S) {
  return Math.pow(1 + FACTOR * Math.max(0, diasTranscurridos) / S, DECAY);
}

const dificultadInicial = (g) => clamp(W[4] - (g - 3) * W[5], 1, 10);

export function intervalo(S, retencion = RETENCION) {
  return Math.max(1, Math.round((S / FACTOR) * (Math.pow(retencion, 1 / DECAY) - 1)));
}

// Traduce una respuesta del test a una nota FSRS
export function notaDesde({ ok, dudo }) {
  if (!ok) return NOTA.OTRA_VEZ;
  return dudo ? NOTA.DIFICIL : NOTA.BIEN;
}

export function repasar(estado, g, ahora = Date.now()) {
  let S, D;
  if (!estado) {
    S = W[g - 1];
    D = dificultadInicial(g);
  } else {
    const t = (ahora - estado.ultimo) / DIA;
    const R = recuerdo(t, estado.S);
    const D1 = estado.D - W[6] * (g - 3);
    D = clamp(W[7] * dificultadInicial(4) + (1 - W[7]) * D1, 1, 10);
    if (g === NOTA.OTRA_VEZ) {
      S = Math.min(estado.S, W[11] * Math.pow(D, -W[12]) * (Math.pow(estado.S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R)));
    } else {
      const bonus = g === NOTA.DIFICIL ? W[15] : g === NOTA.FACIL ? W[16] : 1;
      S = estado.S * (Math.exp(W[8]) * (11 - D) * Math.pow(estado.S, -W[9]) * (Math.exp(W[10] * (1 - R)) - 1) * bonus + 1);
    }
  }
  S = Math.max(0.1, S);
  const proximo = g === NOTA.OTRA_VEZ ? ahora + 10 * 60000 : ahora + intervalo(S) * DIA;
  return {
    S, D, ultimo: ahora, proximo,
    repasos: (estado?.repasos || 0) + 1,
    olvidos: (estado?.olvidos || 0) + (g === NOTA.OTRA_VEZ ? 1 : 0),
  };
}

export function recuerdoActual(estado, ahora = Date.now()) {
  return estado ? recuerdo((ahora - estado.ultimo) / DIA, estado.S) : 0;
}

export function vencidos(mapa, ahora = Date.now()) {
  return Object.entries(mapa || {}).filter(([, e]) => e.proximo <= ahora).sort((a, b) => a[1].proximo - b[1].proximo).map(([id]) => id);
}
