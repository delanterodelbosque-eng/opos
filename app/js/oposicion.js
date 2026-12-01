// Elección de oposición (C1 Administrativo / C2 Auxiliar) y de convocatoria dentro de ella. Sin DOM.

export const GRUPOS = {
  C2: { codigo: "C2", nombre: "Auxiliar Administrativo/a", icono: "📘", desc: "Grupo C2 · título de ESO" },
  C1: { codigo: "C1", nombre: "Administrativo/a", icono: "📗", desc: "Grupo C1 · título de Bachillerato o FP de grado medio" },
};

// Convocatorias de un grupo, como [id, conv]
export function convocatoriasDeGrupo(convs, grupo) {
  return Object.entries(convs || {}).filter(([, c]) => c.grupo === grupo);
}

// Convocatoria activa: la preferida si es del grupo elegido; si no, la primera del grupo; si el grupo no tiene, la primera
export function convocatoriaActiva(convs, grupo, preferida) {
  const ids = Object.keys(convs || {});
  if (!grupo) return convs?.[preferida] ? preferida : ids[0];
  const delGrupo = convocatoriasDeGrupo(convs, grupo).map(([id]) => id);
  if (delGrupo.includes(preferida)) return preferida;
  return delGrupo[0] || (convs?.[preferida] ? preferida : ids[0]);
}

// Resumen para la pantalla de elección: cuántas convocatorias tiene cada grupo
export function resumenGrupos(convs) {
  return Object.values(GRUPOS).map((g) => ({ ...g, convocatorias: convocatoriasDeGrupo(convs, g.codigo) }));
}
