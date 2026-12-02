// Guardar partida: que el progreso no se pierda nunca.
// · Lógica pura (testeable): estado del guardado, nombre del archivo, resumen de una partida a cargar.
// · Canales (navegador): compartir el archivo (Android/iPhone: Drive, WhatsApp, Archivos/iCloud), descargarlo,
//   o escribir solo en un archivo vinculado del ordenador (File System Access), que se reescribe tras cada cambio.
// · Punto de restauración: antes de cargar una partida se guarda la actual para poder deshacer.
import { exportar } from "./estado.js";
import { DIA } from "./util.js";

export const DIAS_PRONTO = 3;   // a partir de aquí el cofre se pone amarillo
export const DIAS_URGENTE = 7;  // y aquí, rojo
export const MIN_RESPUESTAS = 20;

// nivel: "nuevo" (aún no hay nada que perder) · "ok" · "pronto" · "urgente"
export function estadoGuardado(estado, { ahora = Date.now(), vinculado = false } = {}) {
  const ultima = estado.ultimaCopia || 0;
  const pendientes = (estado.intentos || []).filter((i) => i.t > ultima).length;
  const dias = ultima ? Math.floor((ahora - ultima) / DIA) : null;
  let nivel;
  if (vinculado && ultima && pendientes === 0) nivel = "ok";
  else if (!ultima) nivel = (estado.intentos || []).length < MIN_RESPUESTAS ? "nuevo" : "urgente";
  else if (dias >= DIAS_URGENTE) nivel = "urgente";
  else if (dias >= DIAS_PRONTO || pendientes >= 300) nivel = "pronto";
  else nivel = "ok";
  return { nivel, dias, pendientes, ultima };
}

export const TEXTO_NIVEL = {
  nuevo: { icono: "🧳", texto: "Partida nueva: guárdala cuando lleves un rato." },
  ok: { icono: "🟢", texto: "Partida a salvo." },
  pronto: { icono: "🟡", texto: "Toca guardar la partida." },
  urgente: { icono: "🔴", texto: "¡Guarda la partida! Si el navegador borra sus datos, perderías tu progreso." },
};

export function nombreArchivo(ahora = Date.now()) {
  const d = new Date(ahora);
  const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return `partida-oposiciones-${f}.json`;
}

export function contenidoPartida(estado, ahora = Date.now()) {
  return JSON.stringify(exportar(estado, ahora));
}

// Lo que se enseña antes de cargar una partida (para no cargar la equivocada)
export function resumenPartida(datos) {
  const e = datos?.estado;
  if (!e) throw new Error("Este archivo no es una partida de la app.");
  return {
    guardada: datos.exportado ? new Date(datos.exportado) : null,
    respuestas: (e.intentos || []).length,
    xp: e.xp?.total || 0,
    nombre: e.perfil?.nombre || "",
    grupo: e.perfil?.grupo || "",
  };
}

// ---------- Punto de restauración (antes de cargar otra partida)
const CLAVE_ANTERIOR = "opos-cadiz-v1-anterior";

export function guardarPuntoRestauracion(estado, almacen = globalThis.localStorage) {
  try { almacen?.setItem(CLAVE_ANTERIOR, JSON.stringify({ t: Date.now(), estado })); return true; } catch { return false; }
}

export function leerPuntoRestauracion(almacen = globalThis.localStorage) {
  try { return JSON.parse(almacen?.getItem(CLAVE_ANTERIOR) || "null"); } catch { return null; }
}

export function borrarPuntoRestauracion(almacen = globalThis.localStorage) {
  try { almacen?.removeItem(CLAVE_ANTERIOR); } catch { /* nada */ }
}

// ---------- Canales del navegador (no se testean en node)
export const puedeCompartirArchivos = () => {
  try {
    return typeof navigator !== "undefined" && typeof File !== "undefined" && Boolean(navigator.canShare)
      && navigator.canShare({ files: [new File(["{}"], "x.json", { type: "application/json" })] });
  } catch { return false; }
};
export const puedeVincularArchivo = () => typeof window !== "undefined" && typeof window.showSaveFilePicker === "function";
const esMovil = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

// Devuelve "compartido" | "descargado" | "archivo" | "cancelado"
export async function guardarPartida(estado, { vinculo = null, preferir = "auto" } = {}) {
  const ahora = Date.now();
  const nombre = nombreArchivo(ahora);
  const texto = contenidoPartida(estado, ahora);
  if (vinculo && preferir !== "compartir") {
    await escribirEnArchivo(vinculo, texto);
    return "archivo";
  }
  if (preferir !== "descargar" && (preferir === "compartir" || esMovil()) && puedeCompartirArchivos()) {
    try {
      await navigator.share({ files: [new File([texto], nombre, { type: "application/json" })], title: "Partida de Oposiciones Cádiz" });
      return "compartido";
    } catch (e) {
      if (e?.name === "AbortError") return "cancelado";
      // si compartir falla por otra razón, se descarga
    }
  }
  const url = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = nombre;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "descargado";
}

// ---------- Archivo vinculado (ordenador): el «handle» se guarda en IndexedDB
const BD = "opos-cadiz-guardado";
function bd() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BD, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("vinculos");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}
async function bdOp(modo, fn) {
  const db = await bd();
  return new Promise((ok, mal) => {
    const tx = db.transaction("vinculos", modo);
    const r = fn(tx.objectStore("vinculos"));
    tx.oncomplete = () => ok(r?.result);
    tx.onerror = () => mal(tx.error);
  });
}

export async function vincularArchivo() {
  const handle = await window.showSaveFilePicker({ suggestedName: "partida-oposiciones.json",
    types: [{ description: "Partida de la app", accept: { "application/json": [".json"] } }] });
  await bdOp("readwrite", (s) => s.put(handle, "partida"));
  return handle;
}

export async function leerVinculo() {
  if (!puedeVincularArchivo() || typeof indexedDB === "undefined") return null;
  try { return (await bdOp("readonly", (s) => s.get("partida"))) || null; } catch { return null; }
}

export async function desvincularArchivo() {
  try { await bdOp("readwrite", (s) => s.delete("partida")); } catch { /* nada */ }
}

// "granted" | "prompt" | "denied"; con pedir=true (solo tras un toque) solicita el permiso
export async function permisoVinculo(handle, pedir = false) {
  if (!handle?.queryPermission) return "denied";
  const op = { mode: "readwrite" };
  const p = await handle.queryPermission(op);
  return p === "granted" || !pedir ? p : handle.requestPermission(op);
}

export async function escribirEnArchivo(handle, texto) {
  const w = await handle.createWritable();
  await w.write(texto);
  await w.close();
}
