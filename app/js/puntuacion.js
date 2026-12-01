// Puntuación de simulacros con la fórmula de cada convocatoria y análisis de la estrategia de blancos.

export function puntuar(respuestas, ejercicio) {
  // respuestas: [{ok: true|false|null}]  (null = en blanco)
  const p = ejercicio.puntuacion || {};
  const a = p.acierto ?? 1, e = p.error ?? 0, b = p.blanco ?? 0;
  const n = respuestas.length;
  const aciertos = respuestas.filter((r) => r.ok === true).length;
  const fallos = respuestas.filter((r) => r.ok === false).length;
  const blancos = n - aciertos - fallos;
  const puntos = aciertos * a + fallos * e + blancos * b;
  const [, maxEscala] = ejercicio.escala || [0, 10];
  const maximo = a * n || 1;
  const nota = Math.max(0, (puntos / maximo) * maxEscala);
  const minima = ejercicio.nota_minima ?? maxEscala / 2;
  return { n, aciertos, fallos, blancos, puntos: +puntos.toFixed(3), nota: +nota.toFixed(2), aprobado: nota >= minima, minima };
}

// ¿Cuánto habrías sacado dejando en blanco las que marcaste como "dudo"? ¿y contestando las que dejaste en blanco?
export function analizarEstrategia(respuestas, ejercicio) {
  const real = puntuar(respuestas, ejercicio);
  const sinDudas = puntuar(respuestas.map((r) => (r.dudo && r.ok !== null ? { ok: null } : r)), ejercicio);
  const dudas = respuestas.filter((r) => r.dudo && r.ok !== null);
  const aciertoDudas = dudas.length ? dudas.filter((r) => r.ok).length / dudas.length : null;
  const est = ejercicio.estrategia;
  let consejo;
  if (!dudas.length) consejo = "No marcaste ninguna duda. Usa el botón «Dudo» para aprender cuándo te compensa arriesgar.";
  else if (sinDudas.nota > real.nota) consejo = `Arriesgar en las dudosas te restó ${(sinDudas.nota - real.nota).toFixed(2)} puntos: acertaste solo el ${Math.round(aciertoDudas * 100)} % de ellas.`;
  else if (sinDudas.nota < real.nota) consejo = `Arriesgar en las dudosas te sumó ${(real.nota - sinDudas.nota).toFixed(2)} puntos (acertaste el ${Math.round(aciertoDudas * 100)} %). Bien hecho.`;
  else consejo = "Arriesgar en las dudosas no cambió tu nota.";
  return { real, sinDudas, dudas: dudas.length, aciertoDudas, consejo, regla: est?.recomendacion || null };
}
