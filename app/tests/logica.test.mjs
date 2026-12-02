// Tests de la lógica de la app: node --test app/tests
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import * as F from "../js/fsrs.js";
import { puntuar, analizarEstrategia } from "../js/puntuacion.js";
import * as M from "../js/maestria.js";
import * as R from "../js/rpg.js";
import * as Mi from "../js/misiones.js";
import * as L from "../js/liga.js";
import * as Re from "../js/recordatorios.js";
import * as S from "../js/sesion.js";
import { resaltar } from "../js/articulos.js";
import { estadoInicial, exportar, importar, cargar, guardar, validarPrivado, cargarPrivado, guardarPrivado } from "../js/estado.js";
import { DIA } from "../js/util.js";
import * as O from "../js/oposicion.js";
import * as Mz from "../js/mazmorra.js";
import * as W from "../js/escritos.js";
import * as H from "../js/herramientas.js";
import * as G from "../js/guardado.js";
import * as Mu from "../js/mundo.js";
import * as Do from "../js/dominio.js";
import * as Pr from "../js/progresion.js";
import * as Co from "../js/consejos.js";
import * as Cl from "../js/clases.js";
import { pasos as pasosTutorial, debeMostrarse } from "../js/tutorial.js";

const aqui = dirname(fileURLToPath(import.meta.url));
const leer = (f) => JSON.parse(readFileSync(join(aqui, "..", "datos-demo", f), "utf8"));
const banco = leer("banco.json").preguntas;
const tarjetas = leer("tarjetas.json").tarjetas;
const conv = leer("convocatorias.json").convocatorias.dipucadiz_aux_44;
const articulos = leer("articulos.json").articulos;
const convId = "dipucadiz_aux_44";
const datos = S.normalizar(banco, tarjetas);
const T0 = new Date("2026-12-01T10:00:00").getTime();

test("FSRS: intervalos crecen con los aciertos y un fallo vuelve en 10 minutos", () => {
  let e = F.repasar(null, F.NOTA.BIEN, T0);
  assert.equal(Math.round((e.proximo - T0) / DIA), F.intervalo(F.W[2]));
  const e2 = F.repasar(e, F.NOTA.BIEN, e.proximo);
  assert.ok(e2.S > e.S);
  const e3 = F.repasar(e2, F.NOTA.OTRA_VEZ, e2.proximo);
  assert.ok(e3.S < e2.S && e3.proximo - e2.proximo === 10 * 60000 && e3.olvidos === 1);
  assert.ok(Math.abs(F.recuerdo(e2.S, e2.S) - 0.9) < 0.01); // al cabo de S días queda el 90 %
});

test("Puntuación oficial de la Diputación (+0,20 / -0,075)", () => {
  const ej = conv.ejercicios[0];
  const r = puntuar([...Array(30).fill({ ok: true }), ...Array(10).fill({ ok: false }), ...Array(10).fill({ ok: null })], ej);
  assert.deepEqual([r.aciertos, r.fallos, r.blancos, r.nota, r.aprobado], [30, 10, 10, 5.25, true]);
  assert.equal(puntuar(Array(50).fill({ ok: false }), ej).nota, 0);
  const a = analizarEstrategia([{ ok: true }, { ok: false, dudo: true }, { ok: false, dudo: true }], ej);
  assert.ok(a.sinDudas.nota > a.real.nota && a.consejo.includes("restó"));
});

test("Maestría: sin datos es baja y sube con aciertos; nota estimada y fortalezas", () => {
  const estado = estadoInicial();
  let st = M.estadisticasTemas({ conv, convId, items: datos.todos, estado, ahora: T0 });
  assert.equal(st.E03.nivel.nombre, "Sin explorar");
  assert.ok(Math.abs(st.E03.maestria - 0.25) < 1e-9);
  const p = datos.preguntas.filter((x) => x.temas[convId].includes("E03"));
  for (let i = 0; i < 20; i++) S.responder(estado, p[i % p.length], { letra: p[i % p.length].correcta, modo: "tema", convId, ahora: T0 + i * 1000 });
  for (let i = 0; i < 8; i++) S.responder(estado, datos.preguntas[0], { letra: "a", modo: "tema", convId, ahora: T0 + i * 1000 });
  st = M.estadisticasTemas({ conv, convId, items: datos.todos, estado, ahora: T0 + 60000 });
  assert.ok(st.E03.maestria > 0.6 && st.C01.maestria < st.E03.maestria);
  const { fuertes, debiles } = M.fuertesYDebiles(st, 1);
  assert.equal(fuertes[0].codigo, "E03");
  assert.equal(debiles[0].codigo, "C01");
  const est = M.notaEstimada(st, conv, 0);
  assert.ok(est.nota >= 0 && est.nota <= 10 && est.pAprobar >= 0 && est.pAprobar <= 1);
  assert.equal(M.pesoTema(conv, "E03"), 2);
  assert.equal(M.pesoTema(conv, "C01"), 1);
});

test("RPG: niveles, rachas, ramas y logros", () => {
  assert.equal(R.nivelDesdeXP(0).nivel, 1);
  assert.equal(R.nivelDesdeXP(100).nivel, 2);
  assert.equal(R.xpRespuesta({ ok: true, dificultad: 2 }), 20);
  assert.equal(R.xpRespuesta({ ok: null }), 0);
  assert.equal(R.xpRespuesta({ ok: false }), 0); // fallar no da XP: no se sube de nivel pulsando al azar
  assert.equal(R.xpRespuesta({ ok: true, vencida: true }), 15);
  assert.equal(R.xpRespuesta({ ok: true, repetidaHoy: true }), 5);
  const intentos = [0, 1, 2].map((d) => ({ t: T0 - d * DIA, ok: true }));
  assert.equal(R.rachaDias(intentos, T0), 3);
  assert.equal(R.rachaDias(intentos, T0 + DIA), 3); // hoy aún no ha estudiado: la racha sigue viva
  assert.equal(R.rachaDias(intentos, T0 + 2 * DIA), 0);
  const estado = estadoInicial();
  const st = M.estadisticasTemas({ conv, convId, items: datos.todos, estado, ahora: T0 });
  const ramas = R.ramas(conv, st);
  assert.equal(ramas.length, 7);
  assert.ok(ramas.find((r) => r.id === "procedimiento").temas.length === 5);
  S.responder(estado, datos.preguntas[0], { letra: datos.preguntas[0].correcta, modo: "tema", convId, ahora: T0 });
  assert.ok(R.logrosNuevos(estado, st, T0).some((l) => l.id === "primeros_pasos"));
});

test("Misiones: campaña ordenada por prioridad, diarias deterministas y recompensa única", () => {
  const estado = estadoInicial();
  const st = M.estadisticasTemas({ conv, convId, items: datos.todos, estado, ahora: T0 });
  const c = Mi.campana(estado, st, convId);
  assert.equal(c.capitulos.length, 24);
  assert.ok(c.actual && !c.actual.sinMaterial);
  assert.ok(conv.temas.especificos[c.capitulos[0].tema]); // los específicos (valen doble) van primero
  const d1 = Mi.diarias(estado, st, T0), d2 = Mi.diarias(estado, st, T0 + 3600000);
  assert.deepEqual(d1.map((x) => x.id), d2.map((x) => x.id));
  const sem = Mi.semanales(estado, T0);
  const m = { ...sem[0], completada: true };
  assert.equal(Mi.reclamar(estado, m, T0), Mi.RECOMPENSA.semanal);
  assert.equal(Mi.reclamar(estado, m, T0), 0);
});

test("Liga: códigos, errores de copia, clasificación y retos reproducibles", () => {
  const estado = estadoInicial();
  estado.perfil.nombre = "Leo";
  const codigo = L.miTarjeta(estado, { nivel: 3, racha: 2, ramas: [{ id: "x", poder: 40 }] }, T0);
  const amigo = estadoInicial();
  amigo.perfil.nombre = "Ana";
  L.anadirAmigo(amigo, codigo);
  assert.equal(Object.keys(amigo.liga.amigos)[0], "Leo");
  assert.throws(() => L.decodificar(codigo.slice(0, -2) + "zz"), /copió mal/);
  assert.throws(() => L.anadirAmigo(estado, codigo), /propio/);
  const reto = L.decodificar(L.crearReto({ conv: convId, n: 5, versionBanco: "v" }), "RETO");
  const a = L.preguntasReto(reto, banco, convId).map((p) => p.id), b = L.preguntasReto(reto, [...banco].reverse(), convId).map((p) => p.id);
  assert.deepEqual(a, b);
  const res = L.codigoResultado(reto, "Ana", { aciertos: 4, fallos: 1, blancos: 0, nota: 7.9, ms: 60000 });
  assert.equal(L.registrarResultado(estado, res).a, 4);
});

test("Recordatorios: avisos e .ics válido", () => {
  const estado = estadoInicial();
  estado.perfil.fechaExamen = "2027-05-15";
  estado.intentos.push({ id: "x", t: T0 - DIA, ok: true });
  const tarde = new Date("2026-12-01T19:00:00").getTime();
  const avisos = Re.avisosHoy(estado, { ahora: tarde });
  assert.ok(avisos.some((a) => a.tipo === "racha") && avisos.some((a) => a.tipo === "examen"));
  const ics = Re.generarICS({ perfil: estado.perfil, temasPorDia: ["E03"], dias: 7, ahora: T0 });
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok((ics.match(/BEGIN:VEVENT/g) || []).length >= 8);
  assert.ok(Re.pildoraDelDia(articulos, tarjetas, T0).texto.length > 20);
});

test("Sesiones: simulacro reparte temas, respuestas actualizan repaso y XP", () => {
  const estado = estadoInicial();
  const sim = S.seleccionar("simulacro", { datos, conv, convId, estado, ahora: T0, semilla: 1 });
  assert.equal(sim.length, datos.preguntas.length);
  assert.equal(new Set(sim.map((p) => p.id)).size, sim.length);
  const tema = S.seleccionar("tema", { datos, conv, convId, estado, ahora: T0, temas: ["E04"], semilla: 2 });
  assert.ok(tema.length === 3 && tema.every((p) => p.temas[convId].includes("E04")));
  const r = S.responder(estado, tema[0], { letra: tema[0].correcta, modo: "tema", convId, ahora: T0 });
  assert.ok(r.ok && r.xp > 0 && estado.fsrs[tema[0].id]);
  S.responder(estado, tema[1], { letra: null, modo: "simulacro", convId, ahora: T0 });
  assert.equal(estado.fsrs[tema[1].id], undefined); // en blanco no programa repaso
  const rep = S.seleccionar("repaso", { datos, conv, convId, estado, ahora: T0 + 30 * DIA });
  assert.deepEqual(rep.map((x) => x.id), [tema[0].id]);
});

test("Artículo literal: se resalta la frase que resuelve la pregunta", () => {
  const art = articulos["ley39-2015:a21"];
  const frases = resaltar(art.texto, { respuesta: "Seis meses.", enunciado: "plazo máximo no podrá exceder" });
  const d = frases.find((f) => f.destacada);
  assert.ok(d && d.texto.includes("seis meses"));
});

test("Estado: guardar/cargar seguros y exportar/importar sin duplicar", () => {
  const roto = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => { throw new Error("lleno"); } };
  assert.equal(cargar(roto).version, 1);
  assert.equal(guardar(estadoInicial(), roto), false);
  const a = estadoInicial();
  S.responder(a, datos.preguntas[0], { letra: "a", modo: "tema", convId, ahora: T0 });
  a.reportes.push({ id: datos.preguntas[0].id, motivo: "dudosa", fecha: "2026-12-01" });
  const exp = exportar(a, T0);
  assert.equal(exp.estadisticas[0].vistas, 1);
  const b = importar(estadoInicial(), exp);
  importar(b, exp);
  assert.equal(b.intentos.length, 1);
  assert.equal(b.xp.total, a.xp.total);
  assert.equal(b.reportes.length, 1);
});

test("Banco privado: valida, se guarda aparte y nunca entra en los retos de la liga", () => {
  assert.throws(() => validarPrivado({ nada: 1 }));
  const priv = validarPrivado({ preguntas: [
    { id: "IMP-a-001", enunciado: "¿X?", opciones: { a: "1", b: "2", c: "3" }, correcta: "b", temas: { c1: ["E01"] } },
    { id: "IMP-a-002", enunciado: "sin clave", opciones: { a: "1", b: "2", c: "3" } },
  ] });
  assert.equal(priv.length, 1);
  assert.equal(priv[0].origen, "importada");
  const mem = new Map();
  const almacen = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  guardarPrivado(priv, almacen);
  assert.deepEqual(cargarPrivado(almacen).map((p) => p.id), ["IMP-a-001"]);
  assert.equal(cargar(almacen).intentos.length, 0); // el progreso no se mezcla con el banco privado
  const publica = { id: "GEN-1", enunciado: "¿Y?", opciones: { a: "1", b: "2", c: "3" }, correcta: "a", temas: { c1: ["E01"] } };
  const reto = L.preguntasReto({ s: 7, n: 10 }, [publica, ...priv], "c1");
  assert.deepEqual(reto.map((p) => p.id), ["GEN-1"]);
  guardarPrivado([], almacen);
  assert.deepEqual(cargarPrivado(almacen), []);
});

test("Simulacro en papel: lectura de marcas tecleadas", async () => {
  const { leerMarcas } = await import("../js/papel.js");
  assert.deepEqual(leerMarcas("ab-d c", 5), ["a", "b", null, "d", "c"]);
  assert.deepEqual(leerMarcas("1a 3c 4-", 4), ["a", null, "c", null]);
  assert.deepEqual(leerMarcas("1.b, 2) d", 2), ["b", "d"]);
});

test("Audio: texto adaptado al oído", async () => {
  const { paraOir, textoPregunta, textoRespuesta } = await import("../js/audio.js");
  assert.equal(paraOir("Según el art. 21 de la Ley 39/2015"), "Según el artículo 21 de la Ley 39 de 2015");
  const item = { enunciado: "¿Plazo?", opciones: { a: "Diez días", b: "Un mes" }, correcta: "b", explicacion: "Art. 30." };
  assert.match(textoPregunta(item), /A: Diez días\. B: Un mes\./);
  assert.match(textoRespuesta(item), /^Respuesta B: Un mes\. Artículo 30\./);
});

test("Avisos de copia de seguridad e instalación", () => {
  const ahora = new Date(2026, 11, 10, 12).getTime();
  const e = estadoInicial();
  e.intentos = Array.from({ length: 60 }, (_, i) => ({ id: `p${i}`, t: ahora - i * 1000, ok: true }));
  const tipos = (o) => Re.avisosHoy(e, { ahora, ...o }).map((a) => a.tipo);
  assert.ok(tipos({ instalada: false, persistente: false }).includes("copia"));
  assert.ok(tipos({ instalada: false, persistente: false }).includes("instalar"));
  assert.ok(!tipos({ instalada: true, persistente: true }).includes("instalar"));
  e.ultimaCopia = ahora - DIA;
  assert.ok(!tipos({}).includes("copia"));
  e.ultimaCopia = ahora - 9 * DIA;
  assert.ok(tipos({}).includes("copia"));
});

test("Oposición: la convocatoria activa respeta el grupo elegido (C1/C2)", () => {
  const convs = { a2: { grupo: "C2" }, b2: { grupo: "C2" }, c1: { grupo: "C1" } };
  assert.deepEqual(O.convocatoriasDeGrupo(convs, "C2").map(([id]) => id), ["a2", "b2"]);
  assert.equal(O.convocatoriaActiva(convs, "C2", "b2"), "b2");
  assert.equal(O.convocatoriaActiva(convs, "C1", "b2"), "c1", "si la guardada es de otro grupo, toma la del grupo elegido");
  assert.equal(O.convocatoriaActiva(convs, "", "b2"), "b2", "sin grupo elegido se mantiene la guardada");
  assert.equal(O.convocatoriaActiva({ a2: { grupo: "C2" } }, "C1", "x"), "a2", "grupo sin convocatorias: no rompe");
  const r = O.resumenGrupos(leer("convocatorias.json").convocatorias);
  assert.deepEqual(r.map((g) => g.codigo), ["C2", "C1"]);
  assert.ok(r[0].convocatorias.length >= 1);
  assert.equal(estadoInicial().perfil.grupo, "", "la primera vez hay que elegir");
});

test("Mazmorra: recorre todo el tema una vez, por salas, reanudable y con preguntas nuevas al final", () => {
  const estado = estadoInicial();
  const ids = Array.from({ length: 23 }, (_, i) => `P${i}`);
  const m = Mz.abrirMazmorra(estado, "c", "E01", ids, T0);
  assert.equal(Mz.progresoMazmorra(m).salas, 3);
  const vistas = new Set();
  let sala = Mz.salaActual(m);
  assert.equal(sala.length, 10);
  sala.forEach((id) => vistas.add(id));
  // Solo responde 7 de la sala: las otras 3 vuelven en la siguiente
  let r = Mz.avanzarMazmorra(m, sala.map((id, i) => (i < 7 ? { ok: i % 2 === 0 } : undefined)), T0);
  assert.equal(r.hechas, 7);
  assert.equal(Mz.salaActual(m)[0], sala[7]);
  // Llegan 2 preguntas nuevas al banco y desaparece una ya vista
  const m2 = Mz.abrirMazmorra(estado, "c", "E01", [...ids.filter((id) => id !== sala[0]), "N1", "N2"], T0 + DIA);
  assert.equal(m2.orden.length, 24);
  assert.equal(m2.cursor, 6);
  assert.deepEqual(m2.orden.slice(-2).sort(), ["N1", "N2"]);
  while (!(r = Mz.avanzarMazmorra(m2, Mz.salaActual(m2).map(() => ({ ok: true })), T0 + DIA)).acabada) Mz.salaActual(m2).forEach((id) => vistas.add(id));
  assert.ok(r.limpiada && r.pct === 1);
  assert.equal(new Set(m2.orden).size, m2.orden.length); // nunca repite dentro de una vuelta
  assert.equal(Mz.reiniciarMazmorra(estado, "c", "E01", T0).cursor, 0);
});

test("Jefe de bloque: simulacro acotado al bloque y registro de la victoria", () => {
  const estado = estadoInicial();
  const temasBloque = ["E03", "E04"];
  const items = S.seleccionar("jefe", { datos, conv, convId, estado, ahora: T0, temas: temasBloque, n: 6 });
  assert.ok(items.length > 0 && items.length <= 6);
  assert.ok(items.every((p) => p.temas[convId].some((t) => temasBloque.includes(t))));
  Mz.registrarJefe(estado, convId, "procedimiento", { nota: 4, aprobado: false, minima: 5 }, T0);
  const j = Mz.registrarJefe(estado, convId, "procedimiento", { nota: 6, aprobado: true, minima: 5 }, T0 + DIA);
  assert.equal(j.intentos, 2);
  assert.equal(j.mejor, 6);
  assert.equal(j.derrotado, T0 + DIA);
});

test("Mazmorra: tiempo sin cronómetro (tope por pregunta), registro de vueltas y récord", () => {
  const estado = {};
  const ids = Array.from({ length: 12 }, (_, i) => `T${i}`);
  const m = Mz.abrirMazmorra(estado, "c", "E02", ids, T0);
  // 10 preguntas de 20 s, una de 10 min (cuenta solo el tope de 3 min)
  Mz.avanzarMazmorra(m, [...Array(9).fill({ ok: true, ms: 20000 }), { ok: false, ms: 600000 }], T0);
  assert.equal(m.tiempoMs, 9 * 20000 + Mz.TOPE_PREGUNTA_MS);
  assert.equal(Mz.registroMazmorras(estado, "c").length, 0); // aún no limpiada
  let r = Mz.avanzarMazmorra(m, [{ ok: true, ms: 30000 }, { ok: true, ms: 30000 }], T0 + DIA);
  assert.ok(r.acabada && r.record);
  assert.equal(r.tiempoMs, 9 * 20000 + Mz.TOPE_PREGUNTA_MS + 60000);
  assert.equal(Mz.registroMazmorras(estado, "c")[0].vuelta, 1);
  // Segunda vuelta más rápida: nuevo récord; el registro guarda las dos
  Mz.reiniciarMazmorra(estado, "c", "E02", T0 + 2 * DIA);
  assert.equal(m.tiempoMs, 0);
  r = Mz.avanzarMazmorra(m, ids.map(() => ({ ok: true, ms: 5000 })), T0 + 3 * DIA);
  assert.ok(r.record && m.mejorMs === 60000);
  const reg = Mz.registroMazmorras(estado, "c");
  assert.equal(reg.length, 2);
  assert.ok(reg[0].mejor && reg[0].vuelta === 2 && !reg[1].mejor);
});

test("Errores seguros: fallos sin «Dudo» en la última respuesta; mapa con niebla", () => {
  const e = estadoInicial();
  const it = (id, correcta = "a") => ({ id, correcta, opciones: { a: "1", b: "2", c: "3", d: "4" }, temas: { cv: ["T1"] }, tipo: "pregunta" });
  const [p1, p2, p3, p4] = ["p1", "p2", "p3", "p4"].map((id) => it(id));
  S.responder(e, p1, { letra: "b", dudo: false, convId: "cv", ahora: 1 });   // seguro y mal → entra
  S.responder(e, p2, { letra: "b", dudo: true, convId: "cv", ahora: 2 });    // dudaba → no
  S.responder(e, p3, { letra: "-", dudo: false, convId: "cv", ahora: 3 });   // «No lo sé» → no
  S.responder(e, p4, { letra: "c", dudo: false, convId: "cv", ahora: 4 });
  S.responder(e, p4, { letra: "a", dudo: false, convId: "cv", ahora: 5 });   // luego acertó → sale
  assert.deepEqual([...S.erroresSeguros(e)], ["p1"]);
  const datos = { preguntas: [p1, p2, p3, p4], cartas: [], todos: [p1, p2, p3, p4] };
  assert.deepEqual(S.seleccionar("seguros", { datos, convId: "cv", estado: e, semilla: 1 }).map((x) => x.id), ["p1"]);
  assert.equal(M.niebla(0, 10).clase, "inexplorado");
  assert.equal(M.niebla(1, 10).clase, "niebla");
  assert.equal(M.niebla(5, 10).clase, "bruma");
  assert.equal(M.niebla(9, 10).clase, "despejado");
  assert.equal(M.niebla(3, 0).clase, "inexplorado");
});

test("Scriptorium: artículos citados, runas del tema con repaso espaciado", () => {
  assert.deepEqual([...W.articulosCitados("art. 21, 47 y 48 de la Ley")].sort(), ["21", "47", "48"]);
  assert.deepEqual([...W.articulosCitados("arts. 106-111")].length, 6);
  assert.deepEqual([...W.articulosCitados("el artículo 21.3 y el Art. 52 bis")].sort(), ["21", "52"]);
  assert.equal(W.articulosCitados("sin citas, plazo de 10 días").size, 0);
  const esq = { titulo: "El acto administrativo. Eficacia. Notificación.", epigrafes: ["El acto administrativo", "Eficacia", "Notificación"],
    calientes: [{ norma: "ley39-2015", nombre: "Ley 39/2015", bloque: "a40", etiqueta: "art. 40", examenes: 3 },
      { norma: "ley39-2015", nombre: "Ley 39/2015", bloque: "a47", etiqueta: "art. 47", examenes: 2 }],
    datos: [{ frase: "en el plazo de _____ días", respuesta: "diez", nombre: "Ley 39/2015", articulo: "art. 40" }] };
  const r = W.evaluarRunas("Acto administrativo y su eficacia.\nNotificaciones (art. 40): plazo de 10 días.", esq);
  assert.deepEqual(r.epigrafes.map((e) => e.ok), [true, true, true]);
  assert.deepEqual(r.calientes.map((c) => c.ok), [true, false]);
  assert.equal(r.datos[0].ok, true);                      // «diez» y «10» cuentan igual
  assert.ok(Math.abs(r.cobertura - (0.5 + 0.3 * 0.5 + 0.2)) < 1e-9);
  assert.equal(W.coberturaDe({ epigrafes: [{ ok: true }, { ok: false }] }), 0.5);   // sin otros grupos se renormaliza
  const e = estadoInicial();
  const t0 = Date.UTC(2026, 11, 1);
  const g = W.registrarRunas(e, "cv", "E05", r, t0, 1000);
  assert.equal(g.nivel.clase, "ardiente");
  assert.equal(g.record, false);                          // la primera invocación no es récord
  assert.ok(g.xp > 20 && e.escritos.runas.cv.E05.fsrs);
  assert.deepEqual(g.agujeros, ["Ley 39/2015 art. 47"]);
  const lista = W.temasRunas(e, "cv", { E05: esq, E06: esq }, t0 + 1000);
  assert.equal(W.runaSugerida(lista).tema, "E06");       // la nunca escrita antes que la recién hecha
  const luego = W.temasRunas(e, "cv", { E05: esq }, t0 + 400 * DIA);
  assert.equal(luego[0].vencida, true);
  assert.equal(W.nivelRuna(0.1).clase, "apagada");
});

test("Scriptorium: encargos escritos, rúbrica y calibración «Ojo de halcón»", () => {
  const caso = { id: "C1", texto: "El ayuntamiento…" };
  const q = (id, correcta, art) => ({ id, caso, enunciado: `¿${id}?`, correcta: "a", tipo: "pregunta", temas: { cv: ["E05"] },
    opciones: { a: correcta, b: "otra", c: "otra", d: "otra" }, referencias: [{ norma: "ley39-2015", articulo: art }] });
  const preguntas = [q("q1", "Recurso de reposición en un mes", "124"), q("q2", "Silencio administrativo estimatorio", "24"),
    q("q3", "Notificación electrónica obligatoria", "41"), { id: "suelta", temas: { cv: ["E05"] } },
    { ...q("x1", "a", "1"), caso: { id: "C2", texto: "corto" } }];
  const casos = W.casosEscritos(preguntas, "cv");
  assert.deepEqual(casos.map((c) => c.id), ["C1"]);          // C2 solo tiene una cuestión
  const ev = W.evaluarEncargo(["Cabe recurso de reposición en el plazo de un mes (art. 124 Ley 39/2015).",
    "Estimatorio por silencio administrativo.", ""], casos[0]);
  assert.deepEqual(ev.cuestiones.map((c) => c.ok), [true, true, false]);
  assert.deepEqual(ev.cuestiones.map((c) => c.articulos[0].ok), [true, false, false]);
  assert.ok(Math.abs(ev.auto - (1 + 0.8 + 0) / 3) < 1e-9);
  assert.equal(W.notaRubrica({ cuestiones: 2, norma: 1, conclusion: 1 }), 4 / 6);
  const e = estadoInicial();
  const r = W.registrarEncargo(e, "cv", "C1", { auto: ev.auto, propia: 4 / 6 }, 1);
  assert.equal(r.ojoDeHalcon, true);
  assert.equal(r.sello.clase, "plata");
  W.registrarEncargo(e, "cv", "C1", { auto: 0.2, propia: 0.8 }, 2);
  const cal = W.calibracion(e, "cv");
  assert.equal(cal.n, 2);
  assert.ok(cal.sesgo > 0.2);
  assert.equal(W.mejorSello(e, "cv", "C1").clase, "plata");
});

test("Inspector: muestra sin repetir y los fallos salen como reportes", () => {
  const e = estadoInicial();
  const ps = ["a", "b", "c", "d"].map((id) => ({ id, tipo: "pregunta", bloques: ["ce:a1"], temas: { cv: ["T1"] } }));
  ps.push({ id: "priv", tipo: "pregunta", origen: "importada", bloques: ["ce:a1"], temas: { cv: ["T1"] } });
  ps.push({ id: "sinart", tipo: "pregunta", bloques: [], temas: { cv: ["T1"] } });
  assert.deepEqual(H.candidatasInspeccion(ps, e, "cv").map((p) => p.id), ["a", "b", "c", "d"]);
  H.registrarInspeccion(e, "a", "bien", "", Date.UTC(2026, 11, 2));
  H.registrarInspeccion(e, "b", "fallo", "la c también vale", Date.UTC(2026, 11, 2));
  H.registrarInspeccion(e, "c", "duda");
  assert.equal(H.seleccionarInspeccion(ps, e, "cv", 20).length, 1);
  assert.deepEqual(e.reportes, [{ id: "b", motivo: "Inspector: la c también vale", fecha: "2026-12-02" }]);
  assert.deepEqual(H.resumenInspeccion(e), { revisadas: 3, fallos: 1, dudas: 1, tasa: 0.5 });
});

test("Duelo de gemelos: empareja datos que se confunden, no la misma frase con otro hueco", () => {
  const t = (id, frase, respuesta, bloque, tipo = "plazo") => ({ id, tipo, norma: "ley39-2015", bloque, articulo: `Artículo ${bloque.slice(1)}`,
    frase, respuesta, temas: { cv: ["T1"] }, bloques: [`ley39-2015:${bloque}`] });
  const ts = [
    t("r1", "El plazo para interponer el recurso de alzada será de _____ si el acto fuera expreso.", "un mes", "a122"),
    t("r2", "El plazo para la interposición del recurso de reposición será de _____ si el acto fuera expreso.", "dos meses", "a124"),
    t("x1", "El órgano _____ resolverá la solicitud presentada por el interesado conforme a derecho.", "competente", "a21", "organo"),
    t("x2", "El órgano competente resolverá la _____ presentada por el interesado conforme a derecho.", "solicitud", "a21", "organo"),
    t("u1", "La contratación de servicios cuya duración exceda de _____ requiere acuerdo del Pleno de la Corporación.", "1 año", "a70"),
    t("u2", "La contratación de servicios cuya duración excedan de _____ requiere acuerdo del Pleno de la Entidad.", "un año", "a50"),
    t("otro", "Los ciudadanos tienen derecho a ser asistidos en el uso de medios electrónicos en _____.", "todo caso", "a13"),
  ];
  const pares = H.gemelos(ts, "cv");
  assert.deepEqual(pares.map((p) => p.id), ["r1~r2"]);
  const qs = H.preguntasDuelo(pares, () => 0.1);
  assert.equal(qs.length, 2);
  for (const q of qs) {
    assert.deepEqual(Object.values(q.opciones).sort(), ["dos meses", "un mes"]);
    assert.equal(q.opciones[q.correcta], q.respuesta);
  }
  const e = estadoInicial();
  e.intentos.push({ id: "r2", ok: false, t: 1 });
  assert.equal(H.paresDelDia([...pares, { id: "z", a: { id: "z1" }, b: { id: "z2" } }], e, 1)[0].id, "r1~r2");
});

test("Grimorio, ritmo por tema y cuenta atrás", () => {
  const ts = [
    { id: "1", tipo: "plazo", norma: "ley39-2015", bloque: "a30", articulo: "Artículo 30", frase: "Plazo de _____.", respuesta: "diez días", temas: { cv: ["T1"] } },
    { id: "2", tipo: "plazo", norma: "ley39-2015", bloque: "a30", articulo: "Artículo 30", frase: "Plazo de _____.", respuesta: "diez días", temas: { cv: ["T1"] } },
    { id: "3", tipo: "plazo", norma: "ley39-2015", bloque: "a124", articulo: "Artículo 124", frase: "Reposición: _____.", respuesta: "un mes", temas: { cv: ["T2"] } },
    { id: "4", tipo: "plazo", norma: "ley39-2015", bloque: "a8", articulo: "Artículo 8", frase: "Otro _____.", respuesta: "dos días", temas: { cv: ["T1"] } },
    { id: "5", tipo: "mayoria", norma: "lbrl", bloque: "a47", articulo: "Artículo 47", frase: "Mayoría _____.", respuesta: "absoluta", temas: { otra: ["T1"] } },
  ];
  assert.deepEqual(H.grimorio(ts, "cv").map((x) => x.id), ["4", "1", "3"]);    // sin duplicados, por artículo
  assert.deepEqual(H.grimorio(ts, "cv", { tema: "T2" }).map((x) => x.id), ["3"]);
  assert.deepEqual(H.grimorio(ts, "cv", { texto: "REPOSICION" }).map((x) => x.id), ["3"]);
  assert.equal(H.grimorio(ts, "cv")[0].frase, "Otro [dos días].");

  const conv = { ejercicios: [{ tipo: "test", preguntas: 100, minutos: 120 }] };
  assert.equal(H.ritmoExamen(conv), 72);
  const e = estadoInicial();
  for (let i = 0; i < 6; i++) e.intentos.push({ id: `p${i}`, ok: true, ms: 90000, temas: ["T1"], t: i });
  for (let i = 0; i < 6; i++) e.intentos.push({ id: `q${i}`, ok: true, ms: 40000, temas: ["T2"], t: i });
  e.intentos.push({ id: "z", ok: true, ms: 3600000, temas: ["T2"], t: 9 });   // app olvidada abierta: no cuenta
  const r = H.ritmoPorTema(e, conv, "cv");
  assert.equal(r.T1.lento, true);
  assert.equal(r.T2.lento, false);
  assert.equal(r.T2.n, 6);

  const ahora = new Date("2026-12-02T10:00:00").getTime();
  const temas = [{ total: 10, vistos: 0 }, { total: 10, vistos: 2 }, { total: 10, vistos: 9 }];
  const lejos = H.planExamen("2027-06-01", temas, ahora);
  assert.equal(lejos.fase.id, "aprender");
  assert.equal(lejos.sinEmpezar, 1);
  assert.equal(lejos.aMedias, 1);
  assert.ok(lejos.temasPorSemana > 0 && lejos.simulacros === 42);
  assert.equal(H.planExamen("2026-12-20", temas, ahora).fase.id, "simulacros");
  assert.equal(H.planExamen("2026-12-20", temas, ahora).apretado, true);
  assert.equal(H.planExamen("2026-12-05", temas, ahora).fase.id, "final");
  assert.equal(H.planExamen("2026-11-01", temas, ahora).pasado, true);
  assert.equal(H.planExamen("", temas, ahora), null);
});

test("Scriptorium: encargos largos troceados y lectura ante el Tribunal", () => {
  const caso = { id: "LARGO", texto: "Caso" };
  const ps = Array.from({ length: 20 }, (_, i) => ({ id: `q${i}`, caso, temas: { cv: ["E05"] }, opciones: { a: "x" }, correcta: "a" }));
  const casos = W.casosEscritos(ps, "cv");
  assert.deepEqual(casos.map((c) => c.cuestiones.length), [5, 5, 5, 5]);
  assert.deepEqual(casos.map((c) => c.id), ["LARGO#1", "LARGO#2", "LARGO#3", "LARGO#4"]);
  assert.deepEqual(casos[3].parte, { n: 4, de: 4 });
  assert.equal(W.minutosDesarrollo({ ejercicios: [{ tipo: "desarrollo", minutos: 120, descripcion: "Desarrollo de dos temas elegidos" }] }), 60);
  assert.equal(W.minutosDesarrollo({ ejercicios: [{ tipo: "test" }] }), 60);
  assert.equal(W.palabras("El acto administrativo, art. 34."), 5);
  const e = estadoInicial();
  const res = { epigrafes: [{ ok: true }, { ok: true }], calientes: [], datos: [] };
  const r = W.registrarDesarrollo(e, "cv", "E02", { res, texto: "uno dos tres cuatro", msEscritura: 1000, msLectura: 30000 }, 5);
  assert.equal(r.ppm, 8);
  assert.equal(r.nivel.clase, "maestra");
  assert.equal(e.escritos.desarrollos.cv.E02.length, 1);
});

test("Guardar partida: estado del cofre, nombre del archivo, resumen y punto de restauración", () => {
  const ahora = new Date("2026-12-02T10:00:00").getTime();
  const e = estadoInicial();
  assert.equal(G.estadoGuardado(e, { ahora }).nivel, "nuevo");
  for (let i = 0; i < 25; i++) e.intentos.push({ id: `p${i}`, t: ahora - 1000, ok: true });
  assert.equal(G.estadoGuardado(e, { ahora }).nivel, "urgente");            // 25 respuestas y nunca guardada
  e.ultimaCopia = ahora - 500;
  assert.deepEqual(G.estadoGuardado(e, { ahora }), { nivel: "ok", dias: 0, pendientes: 0, ultima: ahora - 500 });
  e.ultimaCopia = ahora - 4 * DIA;
  assert.equal(G.estadoGuardado(e, { ahora }).nivel, "pronto");
  assert.equal(G.estadoGuardado(e, { ahora }).pendientes, 25);
  e.ultimaCopia = ahora - 8 * DIA;
  assert.equal(G.estadoGuardado(e, { ahora }).nivel, "urgente");
  e.ultimaCopia = ahora;                                                       // archivo vinculado y al día
  assert.equal(G.estadoGuardado(e, { ahora, vinculado: true }).nivel, "ok");
  assert.equal(G.nombreArchivo(ahora), "partida-oposiciones-2026-12-02.json");
  const datos = JSON.parse(G.contenidoPartida(e, ahora));
  assert.deepEqual(G.resumenPartida(datos), { guardada: new Date(ahora), respuestas: 25, xp: 0, nombre: "", grupo: "" });
  assert.throws(() => G.resumenPartida({ hola: 1 }));
  const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  assert.ok(G.guardarPuntoRestauracion(e, mem));
  assert.equal(G.leerPuntoRestauracion(mem).estado.intentos.length, 25);
  G.borrarPuntoRestauracion(mem);
  assert.equal(G.leerPuntoRestauracion(mem), null);
});

// ---------- Gádir: el mundo
const convsReales = (() => { try { return JSON.parse(readFileSync(join(aqui, "..", "datos", "convocatorias.json"), "utf8")).convocatorias; } catch { return null; } })();
const statsVacias = (c, id) => M.estadisticasTemas({ conv: c, convId: id, items: datos.todos, estado: estadoInicial(), ahora: T0 });

test("Mundo: cada bloque conocido tiene su región y los desconocidos se reparten por posición", () => {
  assert.equal(Mu.regionDeBloque("procedimiento").clave, "rio");
  assert.equal(Mu.regionDeBloque("empleo", 3).clave, "selva");
  assert.equal(Mu.regionDeBloque("loquesea", 1).clave, "archipielago");
  assert.equal(Mu.regionDeBloque("otro", 8).clave, "archipielago"); // da la vuelta a las 7 regiones
  assert.equal(Mu.tipoDeTema("Contratos del Sector Público").clave, "recurso");
  assert.equal(Mu.tipoDeTema("La Constitución Española de 1978").clave, "norma");
  assert.equal(Mu.tipoDeTema("Tema sin pistas", Mu.REGIONES.rio).clave, "proceso"); // por defecto, el de la región
  assert.equal(Mu.hashCodigo("E04"), Mu.hashCodigo("E04"));
});

test("Mundo: disposición con los bloques de la C2 (demo), sin tocar el progreso", () => {
  const st = statsVacias(conv, convId);
  const d = Mu.disposicion(R.bloquesDe(conv), st);
  assert.equal(d.regiones.length, 7);
  assert.deepEqual(d.regiones.map((r) => r.clave), ["cordillera", "archipielago", "valle", "selva", "rio", "puerto", "cuevas"]); // el orden es el del temario
  const codigos = d.regiones.flatMap((r) => r.enclaves.map((e) => e.codigo));
  assert.equal(new Set(codigos).size, codigos.length);                 // ningún tema repetido
  assert.equal(codigos.length, Object.keys(st).length);                // y ninguno perdido
  const e = d.regiones[0].enclaves[0];
  assert.deepEqual([e.fila, e.col], [0, 0]);
  assert.ok(e.dy >= -6 && e.dy <= 6);
  assert.equal(e.estado.niebla, "inexplorado");
  assert.equal(e.estado.luz.clase, "sin");
  assert.equal(e.estado.etapa, 0);
});

test("Mundo: disposición con los bloques de la C1 general de Cádiz y de la Diputación (si están construidos)", { skip: !convsReales }, () => {
  for (const id of ["c1_general_cadiz", "dipucadiz_aux_44"]) {
    const c = convsReales[id];
    const d = Mu.disposicion(R.bloquesDe(c), M.estadisticasTemas({ conv: c, convId: id, items: [], estado: estadoInicial(), ahora: T0 }));
    assert.equal(d.regiones.length, 7, id);
    assert.equal(d.regiones.find((r) => r.clave === "rio").bloqueId, "procedimiento");
    assert.equal(d.enclaves, M.temasDeConvocatoria(c).length, id);
  }
});

test("Mundo: un tema sin bloque va a los Claros del Camino y una convocatoria sin bloques también tiene mundo", () => {
  const st = statsVacias(conv, convId);
  const parcial = R.bloquesDe(conv).slice(0, 2);
  const d = Mu.disposicion(parcial, st);
  const claro = d.regiones.find((r) => r.clave === "claro");
  assert.ok(claro && claro.bloqueId === null && claro.enclaves.length > 0);
  assert.equal(d.enclaves, Object.keys(st).length);
  assert.equal(Mu.regionDeTema(parcial, claro.enclaves[0].codigo), null);
  const sinBloques = { ...conv, bloques: undefined };
  const d2 = Mu.disposicion(R.bloquesDe(sinBloques), st);
  assert.equal(d2.regiones.length, 2);                                  // comunes y específicas
  assert.notEqual(d2.regiones[0].clave, d2.regiones[1].clave);
});

test("Mundo: niebla = cobertura, edificio = maestría, farolillo = retención", () => {
  const estado = estadoInicial();
  const p = datos.preguntas.filter((x) => x.temas[convId].includes("E03"));
  for (let i = 0; i < 20; i++) S.responder(estado, p[i % p.length], { letra: p[i % p.length].correcta, modo: "tema", convId, ahora: T0 + i * 1000 });
  const st = M.estadisticasTemas({ conv, convId, items: datos.todos, estado, ahora: T0 + 60000 });
  const v = Mu.estadoVisual(st.E03);
  assert.notEqual(v.niebla, "inexplorado");
  assert.ok(v.etapa >= 1 && v.nivel === `n${v.etapa}`);
  assert.equal(v.luz.clase, "encendida");                               // acabas de repasarlo
  assert.ok(Mu.estadoVisual({ ...st.E03, vistos: 3, total: 3, ret: 0.5 }).luz.clase === "tenue");
  assert.ok(Mu.estadoVisual({ ...st.E03, ret: 0.1 }).luz.clase === "apagada");
  assert.ok([44, 52, 60].includes(v.tam));
  assert.equal(Mu.estadoVisual({ ...st.E03, peso: 3 }).tam, 60);
  const e = Mu.disposicion(R.bloquesDe(conv), st).regiones.flatMap((r) => r.enclaves).find((x) => x.codigo === "E03");
  const etiqueta = Mu.etiquetaEnclave(e, "Río de las Esclusas");
  assert.ok(etiqueta.startsWith("E03,") && etiqueta.includes("Niebla") && etiqueta.includes("Farolillo") && etiqueta.includes("Río de las Esclusas"));
});

test("Mundo: Gádir ofrece todos los modos de estudio de siempre y la franja respeta los exámenes", () => {
  const ejercicios = conv.ejercicios.map((e, i) => ({ ...e, i })).filter((e) => e.tipo === "test");
  const acciones = Mu.edificios({ ejercicios, hayCasos: true }).map((x) => x.accion);
  for (const a of ["sesion:repaso", "sesion:falladas", "sesion:seguros", "ir:#mapa", "ir:#duelo", "ir:#grimorio", "ir:#scriptorium", "ir:#inspector",
    "sesion:tarjetas", "sesion:relampago", "sesion:practico", "ir:#audio", "ir:#papel", "simulacro:0"]) assert.ok(acciones.includes(a), a);
  assert.ok(!Mu.edificios({ ejercicios }).some((x) => x.accion === "sesion:practico"));   // sin casos no hay Sala del Caso
  assert.ok(Mu.edificios({ ejercicios }).every((x) => x.modo && x.nombre && Mu.ZONAS.includes(x.zona)));
  assert.ok(Mu.hayFranja("tema") && Mu.hayFranja("mazmorra") && Mu.hayFranja("bloque"));
  for (const m of ["simulacro", "jefe", "relampago", "reto", "practico"]) assert.ok(!Mu.hayFranja(m), m);
  assert.ok(!Mu.hayFranja("tema", { franjaBioma: false }));
  assert.equal(Mu.destinoContinuar({ vencidos: 3, tema: "E01" }).tipo, "repaso");
  assert.equal(Mu.destinoContinuar({ tema: "E01" }).tema, "E01");
  assert.equal(Mu.destinoContinuar({ sinPisar: ["C02"] }).tema, "C02");
});

test("Mundo: un solo camino serpenteante y continuo entre regiones, con tramos hechos y pendientes", () => {
  const st = statsVacias(conv, convId);
  const d = Mu.disposicion(R.bloquesDe(conv), st);
  const r0 = d.regiones[0];
  assert.equal(r0.enclaves[0].colV, 0);
  const grande = d.regiones.find((r) => r.enclaves.length > 4);
  assert.equal(grande.enclaves[4].colV, 3);                              // la segunda fila va de derecha a izquierda (serpenteo)
  const a = Mu.trazarCamino(r0.enclaves, { entradaX: null });
  assert.equal(a.tramos.length, r0.enclaves.length);                     // n-1 entre enclaves + la salida
  assert.ok(a.tramos.every((t) => /^M[\d. -]+ C/.test(t.d) && !t.hecho));
  const b = Mu.trazarCamino(d.regiones[1].enclaves, { entradaX: a.salidaX });
  assert.ok(b.tramos[0].d.startsWith(`M${a.salidaX} 0 `));              // la entrada de una región continúa donde salió la anterior
  const hecho = r0.enclaves.map((e, i) => (i === 1 ? { ...e, vistos: 3 } : e));
  assert.deepEqual(Mu.trazarCamino(hecho).tramos.map((t) => t.hecho).slice(0, 2), [true, false]);
  assert.equal(Mu.trazarCamino([]).tramos.length, 0);
  const lug = Mu.lugares(Mu.edificios({ ejercicios: [{ i: 0, id: 1, preguntas: 50, minutos: 60 }] }));
  for (const x of ["gadir", "pozo", "campanario", "mosaico", "cofre", "tablon", "muralla", "atalaya"]) assert.ok(lug.some((l) => l.id === x), x);
  assert.ok(lug.some((l) => l.id.startsWith("coliseo")));
});

// ---------- Dominio real (árbol del saber) y modos de partida
const contestar = (estado, id, ok, t, dudo = false) => {
  estado.intentos.push({ id, t, ok, dudo, resp: ok ? "a" : "b" });
  estado.fsrs[id] = F.repasar(estado.fsrs[id], F.notaDesde({ ok, dudo }), t);
};
const arbolDe = (estado, ahora = T0) => Do.arbol({ conv, convId, items: datos.todos, estado, ahora });
const temaConPreguntas = () => {
  const ids = Do.idsPorTema(datos.todos, convId);
  const t = Object.keys(ids).find((k) => ids[k].length >= 2);
  return { tema: t, ids: ids[t] };
};

test("Dominio: sin datos es el azar; un fallo baja y un acierto sube", () => {
  const a0 = arbolDe(estadoInicial());
  assert.ok(Math.abs(a0.global.dominio - a0.azar) < 1e-9);
  assert.ok(a0.hojas.every((x) => x.yema && x.vistas === 0));
  const { tema, ids } = temaConPreguntas();
  const bien = estadoInicial(), mal = estadoInicial();
  contestar(bien, ids[0], true, T0 - DIA);
  contestar(mal, ids[0], false, T0 - DIA);
  const db = arbolDe(bien).hojas.find((x) => x.codigo === tema), dm = arbolDe(mal).hojas.find((x) => x.codigo === tema);
  assert.ok(db.dominio > a0.azar, "acertar sube del azar");
  assert.ok(dm.dominio < db.dominio, "fallar deja el tema por debajo de acertar (el FSRS solo diría 100 % tras el fallo)");
  assert.equal(db.vistas, 1);
});

test("Dominio: baja con el tiempo si no repasas y la solidez sube al repasar bien", () => {
  const { tema, ids } = temaConPreguntas();
  const e = estadoInicial();
  contestar(e, ids[0], true, T0 - 3 * DIA);
  contestar(e, ids[1], true, T0 - 3 * DIA);
  const x = arbolDe(e).hojas.find((h) => h.codigo === tema);
  assert.ok(x.proy[30] <= x.proy[7] + 1e-12 && x.proy[7] <= x.dominio + 1e-12, "monótono sin repasar");
  assert.ok(x.proy[30] < x.dominio, "30 días sin repasar se nota");
  const antes = x.solidez;
  contestar(e, ids[0], true, T0); contestar(e, ids[1], true, T0);
  const y = arbolDe(e).hojas.find((h) => h.codigo === tema);
  assert.ok(y.solidez > antes, "repasar a tiempo sube la solidez");
  assert.ok(y.dominio >= x.dominio - 1e-9);
  assert.ok(y.examen <= y.dominio + 1e-9 || y.cobertura < 1, "con preguntas nuevas no se sabe más que con las vistas");
});

test("Dominio: pesos de examen suman 1 (planos sin oficiales) y el backtest replica el FSRS", () => {
  const cods = M.temasDeConvocatoria(conv).map((t) => t.codigo);
  const { pesos } = Do.pesosExamen(cods, datos.todos, convId);
  assert.ok(Math.abs(Object.values(pesos).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  const planos = Do.pesosExamen(cods, datos.todos.map((p) => ({ ...p, origen: "generada" })), convId).pesos;
  assert.ok(Object.values(planos).every((w) => Math.abs(w - 1 / cods.length) < 1e-9));
  const { ids } = temaConPreguntas();
  const e = estadoInicial();
  contestar(e, ids[0], true, T0 - 10 * DIA); contestar(e, ids[0], false, T0 - 4 * DIA); contestar(e, ids[1], true, T0 - 2 * DIA);
  const bt = Do.backtest({ intentos: e.intentos, items: datos.todos, convId, g: 0.25 });
  assert.equal(bt.n, 3);
  assert.ok(bt.brier >= 0 && bt.brier <= 1);
  assert.deepEqual(bt.porTipo, { primera: 2, vencida: 1, adelantada: 0 });
  assert.equal(Do.olvidoEn((d) => 0.9 - d / 100, 0.5), 41);   // el día 40 aún está en 0,5
  assert.equal(Do.olvidoEn(() => 0.9, 0.5), null);
});

test("Partida: Aventura abre al saber más, Libre lo abre todo, lo abierto no se cierra", () => {
  const e = estadoInicial();
  assert.equal(Pr.migrar(e.perfil, false), true);
  assert.equal(e.perfil.modoPartida, "aventura");
  const viejo = estadoInicial(); Pr.migrar(viejo.perfil, true);
  assert.equal(viejo.perfil.modoPartida, "libre", "quien ya tenía progreso no pierde nada");
  let m = Pr.metricas(e, arbolDe(e));
  for (const id of ["pozo", "escribania", "catalejo", "observatorio"]) assert.ok(Pr.estadoLugar(e, id, m).abierto, id);
  for (const id of ["fragua", "torre", "coliseo-0", "campanario"]) assert.equal(Pr.estadoLugar(e, id, m).abierto, false, id);
  assert.ok(Pr.estadoLugar(viejo, "campanario", m).abierto);
  // Recta final: con el examen a menos de 45 días, todo abierto
  e.perfil.fechaExamen = new Date(T0 + 20 * DIA).toISOString().slice(0, 10);
  assert.ok(Pr.estadoLugar(e, "campanario", m, { ahora: T0 }).abierto);
  e.perfil.fechaExamen = "";
  // Hito: 5 falladas distintas y nivel 2 abren la Fragua (y solo una vez)
  const ids = datos.preguntas.slice(0, 5).map((p) => p.id);
  ids.forEach((id, i) => contestar(e, id, false, T0 - (10 - i) * 60000));
  e.xp.total = 150;
  m = Pr.metricas(e, arbolDe(e));
  assert.equal(m.falladas, 5);
  assert.equal(Pr.evaluar("fragua", m).cumplido, true);
  const nuevas = Pr.aperturasNuevas(e, m, { ahora: T0 });
  assert.ok(nuevas.includes("fragua"));
  assert.deepEqual(Pr.aperturasNuevas(e, m, { ahora: T0 }), []);
  e.xp.total = 0;   // aunque bajen las cifras, lo ganado sigue abierto
  assert.ok(Pr.estadoLugar(e, "fragua", Pr.metricas(e, arbolDe(e))).abierto);
  // Llave y guardián por bloque
  Pr.abrirConLlave(e, "torre", T0);
  assert.equal(Pr.estadoLugar(e, "torre", m).via, "llave");
  const b = R.bloquesDe(conv)[0].id;
  assert.equal(Pr.estadoLugar(e, "guardian", m, { bloque: b }).abierto, false);
  assert.match(Pr.textoRequisito(Pr.evaluar("guardian", m, { bloque: b })), /del bloque visto/);
  // Cambiar a Libre y volver: se conserva lo ganado
  Pr.cambiarModo(e, "libre", m);
  assert.ok(Pr.estadoLugar(e, "campanario", m).abierto);
  Pr.cambiarModo(e, "aventura", m);
  assert.ok(Pr.estadoLugar(e, "fragua", m).abierto && !Pr.estadoLugar(e, "campanario", m).abierto);
});

test("Consejos: umbral de contestar, calibración de las dudas y exceso de confianza", () => {
  assert.ok(Math.abs(Co.umbralContestar({ puntuacion: { acierto: 0.2, error: -0.075 } }) - 0.075 / 0.275) < 1e-9);
  assert.equal(Co.umbralContestar({ puntuacion: { acierto: 1, error: 0 } }), 0);
  const [a, b] = Co.wilson(8, 10);
  assert.ok(a > 0.4 && a < 0.8 && b > 0.9 && b <= 1);
  const ej = { puntuacion: { acierto: 0.2, error: -0.075 } };
  const mk = (n, ok, dudo) => Array.from({ length: n }, (_, i) => ({ id: `x${dudo}${ok}${i}`, t: T0 - i * 60000, ok, dudo }));
  assert.equal(Co.calibracion(mk(5, true, true), ej, { ahora: T0 }).veredicto, "pocos");
  assert.equal(Co.calibracion([...mk(16, true, true), ...mk(4, false, true)], ej, { ahora: T0 }).veredicto, "contesta");
  assert.equal(Co.calibracion([...mk(2, true, true), ...mk(28, false, true)], ej, { ahora: T0 }).veredicto, "blanco");
  const c = Co.calibracion([...mk(12, true, false), ...mk(10, false, false)], ej, { ahora: T0 });
  assert.equal(c.exceso, true, "acertar poco sin marcar «Dudo» es exceso de confianza");
  assert.equal(c.azarCompensa, false);        // al azar (25 %) no llega al 27 %
  assert.equal(c.descartarCompensa, true);    // descartando una opción (33 %) sí
});

test("Consejos: riego de los temas marchitos, crónica semanal y sello vivo", () => {
  const { tema, ids } = temaConPreguntas();
  const e = estadoInicial();
  contestar(e, ids[0], true, T0 - 2 * DIA);
  contestar(e, ids[1], true, T0 - 2 * DIA);
  const arb = arbolDe(e);
  const mar = Co.marchitas(arb);
  assert.ok(mar.some((x) => x.codigo === tema), "un tema recién aprendido se marchita si no se repasa");
  const r = Co.riego(e, arb, convId, datos.todos, T0);
  assert.ok(r.hay && r.temas.includes(tema) && !r.completo);
  Co.fijarRiego(e, convId, r);
  assert.deepEqual(Co.riego(e, arbolDe(estadoInicial()), convId, datos.todos, T0).temas, r.temas, "los temas del riego no cambian a mitad del día");
  const vacia = Co.cronica({ conv, convId, items: datos.todos, intentos: [], ahora: T0 });
  assert.deepEqual(vacia, []);
  const e2 = estadoInicial();
  contestar(e2, ids[0], true, T0 - 20 * DIA); contestar(e2, ids[1], true, T0 - 3 * DIA);
  const cr = Co.cronica({ conv, convId, items: datos.todos, intentos: e2.intentos, ahora: T0, semanas: 4 });
  assert.equal(cr.length, 3, "desde la semana de la primera respuesta");
  assert.ok(cr.every((p) => p.dominio > 0 && p.cobertura > 0));
  assert.ok(cr[2].cobertura > cr[0].cobertura);
  const rama = arb.ramas.find((x) => x.temas.some((t) => t.codigo === tema));
  assert.equal(Co.selloVivo(false, rama).estado, "sin");
  assert.equal(Co.selloVivo(true, rama).estado, "empanado");
  assert.equal(Co.selloVivo(true, { temas: [] }).estado, "brillante");
});

test("Tutorial: pasos con texto, adaptados al modo, y solo la primera vez", () => {
  const av = pasosTutorial("aventura"), li = pasosTutorial("libre");
  assert.equal(av.length, li.length);
  assert.ok(av.length >= 6 && av.length <= 9, "breve");
  assert.ok(av.every((p) => p.titulo && p.texto && p.icono));
  assert.ok(av.some((p) => /clase/.test(p.texto)), "el tutorial presenta la clase de personaje");
  assert.ok(/en obras/.test(av.find((p) => /ciudad/.test(p.titulo)).texto) && !/en obras/.test(li.find((p) => /ciudad/.test(p.titulo)).texto));
  assert.equal(debeMostrarse({ grupo: "C2", modoElegido: true }), true);
  assert.equal(debeMostrarse({ grupo: "C2", modoElegido: false }), false, "primero se elige el modo de partida");
  assert.equal(debeMostrarse({ grupo: "C2", modoElegido: true, tutorialVisto: true }), false);
});

test("Clases: aprendiz al principio y la clase sale de cómo contestas", () => {
  const ej = { puntuacion: { acierto: 0.2, error: -0.075 }, minutos: 60, preguntas: 50 };
  const conIntentos = (lista) => ({ ...estadoInicial(), intentos: lista });
  const mk = (n, f) => Array.from({ length: n }, (_, i) => ({ id: `q${i}`, t: T0 - (n - i) * 60000, ms: 30000, modo: "tema", temas: ["E01"], ...f(i) }));
  assert.equal(Cl.clase(conIntentos(mk(10, () => ({ ok: true, dudo: false }))), { ej }).principal.id, "aprendiz");
  // Contestón: nunca duda y falla el 40 % de lo que da por seguro
  const b = Cl.clase(conIntentos(mk(60, (i) => ({ ok: i % 5 > 1, dudo: false }))), { ej, totalTemas: 40 });
  assert.equal(b.principal.id, "berserker");
  assert.match(b.principal.porque, /«Dudo» en el 0 %/);
  assert.match(b.principal.consejo, /27 %/);
  // Seguro y certero
  assert.equal(Cl.clase(conIntentos(mk(60, (i) => ({ ok: i % 10 !== 0, dudo: false }))), { ej, totalTemas: 40 }).principal.id, "paladin");
  // Duda mucho pero acierta las dudas
  assert.equal(Cl.clase(conIntentos(mk(60, (i) => ({ ok: i % 2 === 0 ? i % 4 === 2 : i % 3 !== 0, dudo: i % 2 === 0 }))), { ej, totalTemas: 40 }).principal.id, "centinela");
  // Falla mucho sin mejorar
  assert.equal(Cl.clase(conIntentos(mk(60, (i) => ({ ok: i % 3 === 0, dudo: i % 2 === 0 }))), { ej, totalTemas: 40 }).principal.id, "herrero");
  // Mejora clara entre la primera y la segunda mitad
  assert.equal(Cl.clase(conIntentos(mk(60, (i) => ({ ok: i < 30 ? i % 3 === 0 : i % 4 !== 0, dudo: i % 2 === 0 }))), { ej, totalTemas: 40 }).principal.id, "fenix");
  // Rápido y fallón
  assert.equal(Cl.clase(conIntentos(mk(60, (i) => ({ ok: i % 2 === 0, dudo: i % 3 === 0, ms: 6000 }))), { ej, totalTemas: 40 }).principal.id, "picaro");
  assert.ok(Cl.CLASES.every((c) => c.icono && c.nombre && c.requisito && typeof c.puntuacion === "function"));
});

