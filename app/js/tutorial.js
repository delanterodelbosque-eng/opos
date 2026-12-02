// Tutorial breve de la primera vez: 7 pasos sobre el propio mapa, señalando cada pieza (sin tapar la pantalla).
// Se ve una vez (perfil.tutorialVisto) y se puede repetir desde Ajustes. Solo usa ui.js para que la lista de pasos sea testeable.
import { h, mostrarHoja, cerrarHoja } from "./ui.js";

// sel: dónde está la pieza en el inicio (función sobre document para poder buscar por texto)
const porTexto = (selector, texto) => (doc) => [...doc.querySelectorAll(selector)].find((e) => e.textContent.includes(texto)) || null;

export function pasos(modoPartida = "libre") {
  const aventura = modoPartida === "aventura";
  return [
    { icono: "🗺️", titulo: "Bienvenido/a a Gádir", texto: "Esta app es un mundo: cada región es un bloque del temario y cada enclave del camino es un tema. Estudiar la oposición es recorrerlo.", sel: (d) => d.querySelector(".region:not(.plaza)") },
    { icono: "🧭", titulo: "Continuar", texto: "Cada día empieza aquí: te lleva a lo que más te conviene (repasos pendientes, el capítulo de la campaña o un tema sin pisar).", sel: (d) => d.querySelector(".continuar") },
    { icono: "🏕️", titulo: "Los temas son lugares", texto: "Toca un enclave para estudiar ese tema, entrar en su mazmorra o escribirlo de memoria. La niebla es lo que aún no has visto y el edificio crece con lo que sabes.", sel: (d) => d.querySelector("button.enclave") },
    { icono: "🪣", titulo: "El Pozo de la memoria", texto: "Es el repaso espaciado: te pregunta justo cuando ibas a olvidar. Es lo que más rinde; con 10 minutos al día basta para no perder lo estudiado.", sel: porTexto("button.lugar", "Pozo") },
    { icono: "🏙️", titulo: "Gádir, la ciudad de los modos", texto: aventura
      ? "Allí están los simulacros, el grimorio, el duelo… En modo Aventura se abren a medida que sabes más: los verás «en obras» con lo que falta (y una llave para abrirlos ya)."
      : "Allí están todos los modos: simulacros, grimorio, duelo de gemelos, inspector, Scriptorium…", sel: porTexto("button.lugar", "Gádir") },
    { icono: "🌳", titulo: "Tu árbol y tu clase", texto: "En el Atlas ves cuánto acertarías hoy de cada tema: baja con los días si no repasas y sube al repasar. Y tu clase de personaje según cómo estudias (¿Berserker que contesta a todo? ¿Centinela que duda de más?), con un consejo para el examen.", sel: (d) => d.querySelector('nav a[href="#ramas"]') },
    { icono: "💾", titulo: "Guarda la partida", texto: "El cofre de arriba guarda tu progreso en un archivo. Su punto te avisa: verde al día, ámbar pronto, rojo urgente. Así nunca lo pierdes.", sel: (d) => d.querySelector("#boton-guardar") },
    { icono: "⚔️", titulo: "¡A por la plaza!", texto: "Eso es todo. Puedes volver a ver este tutorial en Ajustes. Empieza por Continuar o por cualquier tema del mapa.", sel: null },
  ];
}

export const debeMostrarse = (perfil) => Boolean(perfil?.grupo && perfil.modoElegido && !perfil.tutorialVisto);

let foco = null;
function enfocar(el) {
  foco?.classList.remove("tuto-foco");
  foco = el;
  if (!el) return;
  el.classList.add("tuto-foco");
  const r = el.getBoundingClientRect();
  const fijo = getComputedStyle(el).position === "fixed" || el.closest("nav, header, .barra-superior");
  if (!fijo) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 120), behavior: "auto" });
}

export function iniciarTutorial(ctx) {
  ctx.estado.perfil.tutorialVisto = true;   // se ve una vez aunque se cierre a medias
  ctx.guardar();
  const lista = pasos(ctx.estado.perfil.modoPartida);
  const terminar = () => { enfocar(null); cerrarHoja(false); };
  const paso = (i) => {
    const p = lista[i];
    const ultimo = i === lista.length - 1;
    mostrarHoja({ idTitulo: "tuto-t", region: "gadir", clase: "tutorial", alCerrar: () => enfocar(null), hijos: [
      h("p.tuto-paso", { "aria-label": `Paso ${i + 1} de ${lista.length}` }, lista.map((_, k) => h("span", { class: k === i ? "activo" : k < i ? "hecho" : "" }))),
      h("h3", { id: "tuto-t" }, `${p.icono} ${p.titulo}`),
      h("p", p.texto),
      h("div.fila.tuto-botones",
        i > 0 && h("button.boton.secundario", { onclick: () => paso(i - 1) }, "← Atrás"),
        h("button.boton", { onclick: () => (ultimo ? terminar() : paso(i + 1)) }, ultimo ? "¡Empezar!" : "Siguiente →"),
        !ultimo && h("button.enlace-boton", { onclick: terminar }, "Saltar el tutorial"))] });
    enfocar(p.sel ? p.sel(document) : null);
  };
  paso(0);
}
