// Gádir, el mundo de estudio: lógica pura (sin DOM) que traduce tu temario y tu progreso a un paisaje.
//   bloque del temario  -> región (con su bioma)
//   tema                -> enclave (un lugar con su tipo)
//   cobertura (vistas)  -> niebla      · maestría (n0-n5) -> edificio      · retención -> farolillo
//   modo de estudio     -> edificio de la ciudad de Gádir
// Nada de aquí cambia qué se pregunta ni cómo se puntúa: es solo navegación y lectura del progreso.
import { niebla } from "./maestria.js";

// ---------- Regiones (una por bloque; el orden del mapa es el del temario de cada convocatoria)
export const REGIONES = {
  cordillera: { clave: "cordillera", bloque: "constitucional", nombre: "Cordillera de los Cimientos", bioma: "alta montaña", icono: "🏔️", tipoDefecto: "norma",
    guardian: { icono: "🗿", nombre: "el Golem de granito" }, frase: "Lo que sostiene todo lo demás: se sube una vez y desde arriba se ve el resto." },
  archipielago: { clave: "archipielago", bloque: "territorial", nombre: "Archipiélago de los Niveles", bioma: "islas y faros", icono: "🏝️", tipoDefecto: "organo",
    guardian: { icono: "🐙", nombre: "el Pulpo del faro" }, frase: "Estado, Comunidad, Provincia y Municipio: islas que se contienen unas a otras." },
  valle: { clave: "valle", bloque: "ciudadania", nombre: "Valle de la Convivencia", bioma: "pradera", icono: "🌾", tipoDefecto: "persona",
    guardian: { icono: "🦌", nombre: "el Ciervo del prado" }, frase: "Las personas y lo común: derechos, prevención e igualdad." },
  rio: { clave: "rio", bloque: "procedimiento", nombre: "Río de las Esclusas", bioma: "río con compuertas", icono: "🌊", tipoDefecto: "proceso",
    guardian: { icono: "🐉", nombre: "el Dragón del río" }, frase: "El procedimiento fluye por fases, con compuertas y plazos que son niveles de agua." },
  puerto: { clave: "puerto", bloque: "gestion_local", nombre: "Puerto de las Salinas", bioma: "puerto y salinas", icono: "⚓", tipoDefecto: "recurso",
    guardian: { icono: "🦀", nombre: "el Cangrejo del muelle" }, frase: "Contratos, bienes, presupuesto y tributos: comercio, almacén y cuentas." },
  selva: { clave: "selva", bloque: "empleo", nombre: "Selva del Escalafón", bioma: "jungla", icono: "🌴", tipoDefecto: "persona",
    guardian: { icono: "🐆", nombre: "el Jaguar de la copa" }, frase: "Carrera profesional: trepar por grupos, lianas de provisión y puentes de situaciones." },
  cuevas: { clave: "cuevas", bloque: "documentacion", nombre: "Cuevas de Cristal", bioma: "cueva de cristales", icono: "💎", tipoDefecto: "dato",
    guardian: { icono: "🦉", nombre: "el Búho de cristal" }, frase: "Información que se guarda, se protege y se enseña." },
  claro: { clave: "claro", bloque: null, nombre: "Claros del Camino", bioma: "claro del bosque", icono: "🧭", tipoDefecto: "organo",
    guardian: { icono: "🦊", nombre: "el Zorro del camino" }, frase: "Temas que tu convocatoria no ha agrupado en ningún bloque." },
};
const ORDEN_REGIONES = ["cordillera", "archipielago", "valle", "rio", "puerto", "selva", "cuevas"];

// Región de un bloque: por su clave conocida; si no, por posición (así una convocatoria con bloques propios o sin bloques también tiene mundo)
export function regionDeBloque(bloqueId, indice = 0) {
  const conocida = ORDEN_REGIONES.find((k) => REGIONES[k].bloque === bloqueId);
  return REGIONES[conocida || ORDEN_REGIONES[((indice % 7) + 7) % 7]];
}

// ---------- Tipo de lugar según de qué trata el tema (por palabras del título; si no hay pista, el de la región)
export const TIPOS = {
  norma: { clave: "norma", nombre: "Pico", emoji: "⛰️" },
  organo: { clave: "organo", nombre: "Casa consistorial", emoji: "🏛️" },
  proceso: { clave: "proceso", nombre: "Esclusa", emoji: "🌉" },
  recurso: { clave: "recurso", nombre: "Almacén", emoji: "💰" },
  persona: { clave: "persona", nombre: "Árbol", emoji: "🌳" },
  dato: { clave: "dato", nombre: "Cristal", emoji: "💎" },
};
const REGLAS_TIPO = [
  ["persona", /funcionari|empleado|personal|retribu|disciplin|carrera|sindical|incompatib|provision|laboral/],
  ["dato", /archivo|dato|ofimat|transparen|informat|firma electr|administracion electr|word|excel|outlook|access/],
  ["recurso", /contrat|presupuest|hacienda|tribut|subvenc|bienes|patrimonio|gasto|ingreso|financ|economic/],
  ["proceso", /procedimiento|acto administrativo|recursos administrativ|plazo|notificacion|revision de oficio|responsabilidad patrimonial|expropiaci|invalidez|silencio/],
  ["norma", /constituci|corona|cortes|poder (legislativo|judicial|ejecutivo)|gobierno|estatuto/],
  ["organo", /municipi|provincia|diputaci|ayuntamiento|comunidad aut|organ|administracion (publica|local)|regimen local|entidades|pleno|alcald/],
];
const sinAcentos = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function tipoDeTema(titulo, region) {
  const t = sinAcentos(titulo);
  const regla = REGLAS_TIPO.find(([, re]) => re.test(t));
  return TIPOS[regla ? regla[0] : (region?.tipoDefecto || "organo")];
}

// Hash estable de un código: da el pequeño desplazamiento de cada enclave (el mapa no parece un tablero, y es siempre igual)
export function hashCodigo(codigo) {
  let x = 2166136261;
  for (const c of String(codigo)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; }
  return x >>> 0;
}

// ---------- Estado visual de un tema a partir de sus estadísticas (ctx.stats()[tema])
const ETAPAS = { n0: 0, n1: 1, n2: 2, n3: 3, n4: 4, n5: 5 };
const EDIFICIO = ["solar con estaca", "tienda", "casa", "casa con bandera", "torre", "faro dorado"];

export function luzDe(ret, vistos) {
  if (!vistos) return { clase: "sin", nombre: "sin encender (aún sin repasar)" };
  if (ret >= 0.7) return { clase: "encendida", nombre: "encendido (lo recuerdas bien)" };
  if (ret >= 0.4) return { clase: "tenue", nombre: "tenue (conviene repasar pronto)" };
  return { clase: "apagada", nombre: "apagado (se te está olvidando: repasa)" };
}

export function estadoVisual(s) {
  const nb = niebla(s.vistos || 0, s.total || 0);
  const etapa = ETAPAS[s.nivel?.clase] ?? 0;
  return {
    nivel: s.nivel?.clase || "n0", nivelNombre: s.nivel?.nombre || "Sin explorar", etapa, edificio: EDIFICIO[etapa],
    niebla: nb.clase, nieblaNombre: nb.nombre, cobertura: nb.fraccion,
    luz: luzDe(s.ret || 0, s.vistos || 0),
    tam: 44 + 8 * Math.min(2, Math.max(0, (s.peso || 1) - 1)), // 44-60 px: más grande lo que más puntúa
  };
}

const recortar = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

export function etiquetaEnclave(e, regionNombre) {
  const v = e.estado;
  const vistas = e.total ? `${Math.min(e.vistos, e.total)} de ${e.total} preguntas vistas` : "sin preguntas todavía";
  return `${e.codigo}, ${recortar(e.titulo, 90)}. ${regionNombre}. Edificio: ${v.edificio}, nivel ${v.nivelNombre}. Niebla: ${v.nieblaNombre.toLowerCase()}, ${vistas}. Farolillo ${v.luz.nombre}.`;
}

// ---------- Disposición del mapa
// bloques: lo que devuelve bloquesDe(conv) · stats: ctx.stats() · devuelve las regiones con sus enclaves en orden de temario
export function disposicion(bloques, stats, { columnas = 4 } = {}) {
  const usados = new Set();
  const regiones = [];
  const montarRegion = (region, bloque, temas) => {
    const enclaves = [];
    for (const codigo of temas) {
      const s = stats[codigo];
      if (!s || usados.has(codigo)) continue;
      usados.add(codigo);
      const i = enclaves.length;
      enclaves.push({
        codigo, titulo: s.titulo, fila: Math.floor(i / columnas), col: i % columnas, colV: Math.floor(i / columnas) % 2 ? columnas - 1 - (i % columnas) : i % columnas, dy: (hashCodigo(codigo) % 13) - 6,
        tipo: tipoDeTema(s.titulo, region), vistos: s.vistos, total: s.total, ret: s.ret, estado: estadoVisual(s),
      });
    }
    if (!enclaves.length) return;
    const vistos = enclaves.reduce((x, e) => x + Math.min(e.vistos, e.total), 0);
    const total = enclaves.reduce((x, e) => x + e.total, 0);
    regiones.push({
      clave: region.clave, region, bloqueId: bloque?.id || null, bloqueNombre: bloque?.nombre || region.nombre, bloqueIcono: bloque?.icono || region.icono,
      enclaves, filas: Math.ceil(enclaves.length / columnas), vistos, total, cobertura: total ? vistos / total : 0,
      completa: enclaves.every((e) => e.estado.etapa >= 3), // todos a «Oficial» o más: el cielo gana un arcoíris
      temas: enclaves.map((e) => e.codigo),
    });
  };
  bloques.forEach((b, i) => montarRegion(regionDeBloque(b.id, i), b, b.temas));
  const sueltos = Object.keys(stats).filter((c) => !usados.has(c)).sort();
  if (sueltos.length) montarRegion(REGIONES.claro, null, sueltos);
  return { regiones, columnas, enclaves: regiones.reduce((x, r) => x + r.enclaves.length, 0) };
}

// Sendero único que recorre el mapa: une los enclaves en orden de temario con curvas de Bézier (lienzo de 100 unidades por columna).
// Cada región trae un tramo de entrada (desde el borde superior, donde acabó la anterior) y uno de salida (hacia la siguiente).
// Un tramo está «hecho» si ya has pisado el enclave al que llega. Pura: devuelve cadenas `d` de SVG y el x por donde sale.
export function trazarCamino(enclaves, { columnas = 4, ancho = 100, alto = 112, centro = 38, top = 48, bottom = 56, entradaX = null, hechoEntrada = false, hechoSalida = false } = {}) {
  const f = (n) => Math.round(n * 10) / 10;
  const pt = (e) => [(e.colV + 0.5) * ancho, top + e.fila * alto + centro + e.dy];
  const total = top + Math.max(1, Math.ceil(enclaves.length / columnas)) * alto + bottom;
  const tramos = [];
  if (!enclaves.length) return { tramos, entradaX: null, salidaX: entradaX, alto: total };
  const [px0, py0] = pt(enclaves[0]);
  if (entradaX != null) tramos.push({ d: `M${f(entradaX)} 0 C${f(entradaX)} ${f(py0 * 0.45)} ${f(px0)} ${f(py0 * 0.55)} ${f(px0)} ${f(py0)}`, hecho: hechoEntrada, desde: null, hasta: enclaves[0].codigo });
  for (let i = 0; i + 1 < enclaves.length; i++) {
    const a = enclaves[i], b = enclaves[i + 1];
    const [x0, y0] = pt(a), [x1, y1] = pt(b);
    let c1, c2;
    if (a.fila === b.fila) { // mismo tramo recto: ondula arriba o abajo
      const dx = (x1 - x0) / 2, ond = i % 2 ? -16 : 16;
      c1 = [x0 + dx * 0.7, y0 + ond]; c2 = [x1 - dx * 0.7, y1 - ond];
    } else {                 // giro del serpenteo: sale hacia el borde más cercano
      const lado = x0 > (columnas * ancho) / 2 ? 1 : -1;
      c1 = [x0 + lado * 46, y0 + 6]; c2 = [x1 + lado * 46, y1 - 6];
    }
    tramos.push({ d: `M${f(x0)} ${f(y0)} C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(x1)} ${f(y1)}`, hecho: b.vistos > 0, desde: a.codigo, hasta: b.codigo });
  }
  const ultimo = enclaves[enclaves.length - 1];
  const [xl, yl] = pt(ultimo);
  tramos.push({ d: `M${f(xl)} ${f(yl)} C${f(xl)} ${f(yl + 34)} ${f(xl)} ${f(total - 24)} ${f(xl)} ${f(total)}`, hecho: hechoSalida, desde: ultimo.codigo, hasta: null });
  return { tramos, entradaX: px0, salidaX: xl, alto: total };
}

export function regionDeTema(bloques, codigo) {
  const i = bloques.findIndex((b) => b.temas.includes(codigo));
  return i < 0 ? null : regionDeBloque(bloques[i].id, i);
}

// A qué enclave mandar el botón «Continuar»: repasos vencidos > capítulo de campaña > el tema más prioritario sin pisar
export function destinoContinuar({ vencidos = 0, tema = null, sinPisar = [] } = {}) {
  if (vencidos > 0) return { tipo: "repaso", n: vencidos };
  if (tema) return { tipo: "tema", tema };
  if (sinPisar.length) return { tipo: "tema", tema: sinPisar[0] };
  return { tipo: "estudiar" };
}

// ---------- Gádir: los modos de estudio como edificios
// Cada edificio conserva el nombre de siempre del modo (campo «modo»), que va siempre visible bajo el nombre del mundo.
// accion: «sesion:<modo>» inicia esa sesión · «simulacro:<n>» el ejercicio n · «ir:#ruta» abre la pantalla
export function edificios({ vencidos = 0, seguros = 0, hayCasos = false, ejercicios = [] } = {}) {
  const lista = [
    { id: "pozo", corto: "Pozo", nombre: "Pozo de la memoria", modo: "Repaso espaciado", icono: "🪣", forma: "pozo", accion: "sesion:repaso", desc: `${vencidos} pendientes hoy (FSRS)`, zona: "Campamento" },
    { id: "fragua", nombre: "Fragua", modo: "Repaso de falladas", icono: "🔨", forma: "fragua", accion: "sesion:falladas", desc: "Forjas de nuevo lo último que fallaste", zona: "Campamento" },
    { id: "balanza", nombre: "Balanza del Aduanero", modo: "Errores seguros", icono: "⚖️", forma: "balanza", accion: "sesion:seguros", desc: `${seguros} fallos que diste por buenos (sin marcar «Dudo»): los que más restan`, zona: "Campamento" },
    { id: "catalejo", nombre: "Catalejo", modo: "Mapa con niebla", icono: "🔭", forma: "catalejo", accion: "ir:#mapa", desc: "Qué temas aún no has pisado", zona: "Campamento" },
    { id: "espejos", nombre: "Salón de los Espejos", modo: "Duelo de gemelos", icono: "🪞", forma: "espejos", accion: "ir:#duelo", desc: "Plazos y órganos que se parecen tanto que el tribunal los usa de trampa", zona: "Barrio del Saber" },
    { id: "torre", nombre: "Torre del Sabio", modo: "Grimorio", icono: "📖", forma: "torre", accion: "ir:#grimorio", desc: "Todos los plazos, mayorías y órganos del temario, con su artículo", zona: "Barrio del Saber" },
    { id: "escribania", nombre: "Escribanía del Gremio", modo: "Scriptorium", icono: "📜", forma: "escribania", accion: "ir:#scriptorium", desc: "Prueba escrita: runas, encargos por escrito y lectura ante el tribunal", zona: "Barrio del Saber" },
    { id: "garita", nombre: "Garita del Inspector", modo: "Inspector", icono: "🔍", forma: "garita", accion: "ir:#inspector", desc: "Audita 20 preguntas contra el artículo: si ves un fallo, se revisa", zona: "Barrio del Saber" },
    { id: "mosaico", corto: "Mosaico", nombre: "Taller del Mosaico", modo: "Tarjetas de huecos", icono: "🧩", forma: "mosaico", accion: "sesion:tarjetas", desc: "Plazos, órganos y mayorías del texto literal", zona: "Barrio del Saber" },
    { id: "campanario", corto: "Campanario", nombre: "Campanario de las Tormentas", modo: "Relámpago", icono: "⚡", forma: "campanario", accion: "sesion:relampago", desc: "60 segundos, todo vale", zona: "Plaza" },
    { id: "caracola", nombre: "Caracola del Juglar", modo: "Modo audio", icono: "🎧", forma: "caracola", accion: "ir:#audio", desc: "Te lee preguntas y respuestas: para caminar o conducir", zona: "Plaza" },
  ];
  const coliseos = ejercicios.map((e) => ({
    id: `coliseo-${e.i}`, corto: "Coliseo", nombre: ejercicios.length > 1 ? `Coliseo · ejercicio ${e.id}` : "Coliseo de la Gran Prueba", modo: `Simulacro · ejercicio ${e.id}`, icono: "🏟️", forma: "coliseo",
    accion: `simulacro:${e.i}`, desc: `${e.preguntas} preguntas · ${e.minutos} min · +${e.puntuacion?.acierto ?? "?"}/${e.puntuacion?.error ?? "?"}`, zona: "Plaza",
  }));
  const otros = [
    hayCasos && { id: "sala", nombre: "Sala del Caso", modo: "Supuesto práctico", icono: "📂", forma: "sala", accion: "sesion:practico", desc: "Casos con varias preguntas", zona: "Plaza" },
    { id: "mesa", nombre: "Mesa de pergamino", modo: "Simulacro en papel", icono: "🖨️", forma: "mesa", accion: "ir:#papel", desc: "Imprímelo, hazlo con boli y corrígelo aquí", zona: "Plaza" },
    { id: "observatorio", nombre: "Observatorio", modo: "Estadísticas", icono: "📊", forma: "observatorio", accion: "ir:#stats", desc: "Mira tu rendimiento desde lejos", zona: "Plaza" },
    { id: "relojero", nombre: "Taller del Relojero", modo: "Ajustes", icono: "⚙️", forma: "relojero", accion: "ir:#ajustes", desc: "Fecha del examen, apariencia, recordatorios", zona: "Plaza" },
  ].filter(Boolean);
  return [...lista.slice(0, 4), ...coliseos, ...lista.slice(4), ...otros];
}

// Lugares de la plaza de entrada del mapa: Gádir, el Campamento, el cofre y los demás apartados, todos pulsables.
// edif: lo que devuelve edificios(). El orden es el del foco (de la ciudad hacia el campamento y los apartados).
export function lugares(edif, { guardado = "" } = {}) {
  const de = (id) => edif.find((x) => x.id === id);
  const coliseo = edif.find((x) => x.id.startsWith("coliseo"));
  const tomar = (x, corto, modo) => x && { id: x.id, nombre: corto, modo, forma: x.forma, accion: x.accion, desc: `${x.nombre}: ${x.modo}. ${x.desc}` };
  return [
    { id: "gadir", nombre: "Gádir", modo: "Modos", forma: "ciudad", accion: "ir:#estudiar", desc: "Gádir: la ciudad de los modos de estudio" },
    tomar(de("pozo"), "Pozo", "Repaso"), tomar(de("campanario"), "Campanario", "Relámpago"), tomar(de("mosaico"), "Mosaico", "Tarjetas"), tomar(coliseo, "Coliseo", "Simulacro"),
    { id: "cofre", nombre: "Cofre", modo: "Guardar", forma: "cofre", accion: "ir:#guardar", desc: `Cofre: guardar o cargar la partida. ${guardado}` },
    { id: "tablon", nombre: "Tablón", modo: "Misiones", forma: "tablon", accion: "ir:#misiones", desc: "Tablón: misiones, campaña y logros" },
    { id: "muralla", nombre: "Muralla", modo: "Liga", forma: "muralla", accion: "ir:#liga", desc: "Muralla: liga con amigos" },
    { id: "atalaya", nombre: "Atlas", modo: "Ramas", forma: "atalaya", accion: "ir:#ramas", desc: "Atlas: el poder de cada rama desde la atalaya" },
  ].filter(Boolean);
}

export const ZONAS = ["Campamento", "Barrio del Saber", "Plaza"];

// Nombre de región y lugar para la franja de la sesión
export function lugarDeSesion(bloques, temas = []) {
  for (const t of temas || []) {
    const r = regionDeTema(bloques, t);
    if (r) return { region: r, tema: t };
  }
  return null;
}

// La franja solo acompaña a las sesiones de estudio por tema o bloque: nunca a simulacro, jefe, relámpago ni lectura/escritura
export const MODOS_CON_FRANJA = new Set(["tema", "bloque", "mazmorra"]);
export const hayFranja = (modo, perfil = {}) => MODOS_CON_FRANJA.has(modo) && perfil.franjaBioma !== false;
