// Dibujos del mundo de Gádir: paisajes de cada región, edificios de los enclaves y de la ciudad.
// Todo SVG generado por código (sin imágenes), ligero (decenas de nodos por escena) y decorativo: lleva aria-hidden.
// Los colores salen de las variables --r-* de cada región (ver css/app.css, capa «Gádir»), así el tema oscuro solo cambia variables.
import { h, sv } from "./ui.js";

const pol = (cls, puntos) => sv("polygon", { class: cls, points: puntos });
const ruta = (cls, d) => sv("path", { class: cls, d });
const rect = (cls, x, y, w, ht, rx = 0) => sv("rect", { class: cls, x, y, width: w, height: ht, rx: rx || null });
const circ = (cls, cx, cy, r) => sv("circle", { class: cls, cx, cy, r });
const elip = (cls, cx, cy, rx, ry) => sv("ellipse", { class: cls, cx, cy, rx, ry });

// Siluetas por región, en un lienzo de 360 × 64
const ESCENAS = {
  cordillera: () => [
    pol("pz-sil", "0,64 0,44 35,22 62,46 118,8 172,50 214,26 258,52 312,14 360,44 360,64"),
    pol("pz-nieve", "118,8 104,24 113,20 120,27 128,21"), pol("pz-nieve", "312,14 299,28 308,24 314,30 322,25"), pol("pz-nieve", "35,22 27,31 33,29 38,33 43,29"),
    pol("pz-suelo", "0,64 0,55 90,51 180,57 270,51 360,56 360,64"),
  ],
  archipielago: () => [
    ruta("pz-sil", "M0 46 Q30 40 60 46 T120 46 T180 46 T240 46 T300 46 T360 46 V64 H0Z"),
    elip("pz-suelo", 70, 47, 30, 8), rect("pz-pared", 62, 31, 16, 14), pol("pz-acento", "58,32 70,20 82,32"),
    elip("pz-suelo", 262, 48, 36, 8), rect("pz-pared", 258, 18, 8, 30), pol("pz-luz", "256,18 262,9 268,18"),
  ],
  valle: () => [
    ruta("pz-sil", "M0 40 Q70 18 150 38 T300 34 T360 40 V64 H0Z"),
    ruta("pz-suelo", "M0 52 Q90 38 190 52 T360 48 V64 H0Z"),
    ...[[30, 57], [80, 51], [140, 58], [210, 54], [270, 58], [335, 52]].map(([x, y]) => circ("pz-luz", x, y, 3)),
    rect("pz-pared", 300, 26, 10, 16), pol("pz-acento", "298,26 305,16 312,26"),
  ],
  rio: () => [
    ruta("pz-suelo", "M0 30 Q90 22 180 32 T360 28 V64 H0Z"),
    ruta("pz-sil", "M0 46 Q80 34 170 46 T360 40 V64 H0Z"),
    rect("pz-luz", 80, 38, 6, 18, 2), rect("pz-luz", 190, 38, 6, 18, 2), rect("pz-luz", 292, 33, 6, 18, 2),
  ],
  puerto: () => [
    rect("pz-sil", 18, 44, 62, 14, 5), rect("pz-sil", 92, 44, 62, 14, 5), rect("pz-sil", 166, 44, 40, 14, 5),
    ruta("pz-acento-suave", "M214 48 Q250 42 286 48 T360 48 V64 H214Z"),
    pol("pz-pared", "300,40 342,40 334,49 308,49"), pol("pz-luz", "320,38 320,18 336,38"),
  ],
  selva: () => [
    ...[20, 80, 140, 200, 260, 320].flatMap((x, i) => [rect("pz-tronco", x - 2, 30, 4, 34), circ("pz-sil", x, 24 + (i % 2) * 4, 15), circ("pz-suelo", x + 8, 32, 9)]),
    ruta("pz-trazo", "M50 0 Q58 18 50 36"), ruta("pz-trazo", "M230 0 Q222 16 230 34"),
    circ("pz-luz", 50, 17, 3), circ("pz-luz", 170, 12, 3), circ("pz-luz", 292, 20, 3),
  ],
  cuevas: () => [
    pol("pz-sil", "20,64 30,30 44,64"), pol("pz-sil", "60,64 78,14 98,64"), pol("pz-sil", "130,64 142,34 156,64"),
    pol("pz-sil", "200,64 224,10 246,64"), pol("pz-sil", "280,64 296,28 312,64"), pol("pz-sil", "322,64 336,36 352,64"),
    pol("pz-suelo", "0,64 0,57 360,57 360,64"), circ("pz-luz", 104, 20, 3), circ("pz-luz", 252, 16, 3), circ("pz-luz", 166, 30, 2.5),
  ],
  claro: () => [
    ruta("pz-suelo", "M0 46 Q90 32 190 46 T360 42 V64 H0Z"),
    ...[60, 170, 290].flatMap((x) => [rect("pz-tronco", x - 2, 34, 4, 22), circ("pz-sil", x, 28, 12)]),
  ],
  campamento: () => [
    ruta("pz-suelo", "M0 54 Q90 46 180 54 T360 52 V64 H0Z"),
    pol("pz-acento", "40,54 62,26 84,54"), pol("pz-pared", "56,54 62,40 68,54"),
    pol("pz-luz", "200,54 207,36 214,54"), pol("pz-acento", "203,54 207,45 211,54"),
  ],
  plaza: () => [
    ruta("pz-suelo", "M0 54 H360 V64 H0Z"), rect("pz-tronco", 40, 22, 5, 34), rect("pz-tronco", 105, 22, 5, 34), rect("pz-pared", 32, 10, 82, 26, 3), rect("pz-luz", 40, 15, 20, 14, 1), rect("pz-acento", 66, 15, 16, 18, 1), rect("pz-luz", 88, 15, 20, 14, 1),
    pol("pz-sil", "200,54 214,30 228,54"), pol("pz-acento", "240,54 258,22 276,54"), pol("pz-sil", "290,54 304,32 318,54"),
  ],
  almenas: () => [
    rect("pz-pared", 0, 30, 360, 34), ...[0, 40, 80, 120, 160, 200, 240, 280, 320].map((x) => rect("pz-pared", x, 22, 24, 10)), rect("pz-sil", 0, 56, 360, 8),
    ...[60, 180, 300].flatMap((x) => [linea("pz-poste", x, 22, x, 4), pol("pz-acento", `${x},4 ${x + 22},9 ${x},14`)]),
  ],
  gadir: () => [
    ruta("pz-suelo", "M0 56 H360 V64 H0Z"),
    ...[[14, 28, 34], [60, 20, 40], [112, 30, 30], [170, 12, 48], [232, 26, 34], [284, 18, 42], [326, 30, 30]]
      .flatMap(([x, y, w]) => [rect("pz-sil", x, y + 8, w, 56 - y - 8), pol("pz-acento", `${x - 3},${y + 9} ${x + w / 2},${y - 4} ${x + w + 3},${y + 9}`)]),
    elip("pz-luz", 195, 14, 7, 4),
  ],
};

// Paisaje decorativo de una región. alto: 64 por defecto (lienzo 360×64; se recorta por abajo con «slice»)
export function paisaje(clave) {
  const escena = ESCENAS[clave] || ESCENAS.claro;
  const sol = clave === "cuevas" ? [] : [circ("pz-luz", 300, 15, 9)];
  return sv("svg", { class: "paisaje", viewBox: "0 0 360 64", preserveAspectRatio: "xMidYMax slice", "aria-hidden": "true", focusable: "false" }, sol, escena());
}

// ---------- Enclaves: cada bioma tiene su terreno propio (<symbol>) y el edificio sube con tu maestría (0-5)
const linea = (cls, x1, y1, x2, y2) => sv("line", { class: cls, x1, y1, x2, y2 });
const TERRENOS = {
  cordillera: () => [elip("pz-suelo", 32, 49, 29, 6), pol("pz-sil", "3,49 24,14 38,33 46,22 61,49"), pol("pz-nieve", "24,14 16,27 22,24 26,29 32,25"), pol("pz-nieve", "46,22 40,32 45,30 48,33 52,30")],
  archipielago: () => [elip("pz-sil", 32, 50, 31, 6), elip("pz-suelo", 32, 46, 23, 7), ruta("pz-tronco-linea", "M51 46 Q54 34 49 23"),
    sv("ellipse", { class: "pz-hoja", cx: 44, cy: 22, rx: 8, ry: 3, transform: "rotate(-25 44 22)" }), sv("ellipse", { class: "pz-hoja", cx: 55, cy: 22, rx: 8, ry: 3, transform: "rotate(25 55 22)" }),
    sv("ellipse", { class: "pz-hoja", cx: 49, cy: 17, rx: 3, ry: 7 })],
  valle: () => [elip("pz-suelo", 32, 49, 29, 6), pol("pz-sil", "0,48 14,35 30,48"), ruta("pz-trigo", "M6 49 V38 M11 50 V36 M16 49 V38 M22 50 V37 M44 49 V38 M49 50 V36 M54 49 V38 M59 50 V37"), circ("pz-luz", 6, 36, 2), circ("pz-luz", 49, 35, 2)],
  rio: () => [elip("pz-suelo", 32, 48, 29, 7), ruta("pz-sil", "M0 46 Q16 41 32 46 T64 46 V56 H0Z"), rect("pz-luz", 49, 28, 4, 22, 1), rect("pz-luz", 58, 28, 4, 22, 1), rect("pz-acento", 52, 33, 7, 12)],
  puerto: () => [elip("pz-suelo", 32, 49, 29, 6), rect("pz-sil", 3, 44, 24, 9, 4), rect("pz-sil", 5, 35, 18, 7, 3), pol("pz-pared", "38,50 61,50 57,56 42,56"), linea("pz-poste", 49, 50, 49, 32), pol("pz-luz", "50,48 50,32 60,48")],
  selva: () => [elip("pz-suelo", 32, 49, 29, 6), rect("pz-tronco", 7, 26, 5, 24), circ("pz-sil", 10, 22, 12), circ("pz-suelo", 19, 28, 7), ruta("pz-trazo", "M26 3 Q33 20 26 36"), ruta("pz-trazo", "M56 3 Q50 16 56 30"), circ("pz-luz", 5, 40, 2)],
  cuevas: () => [elip("pz-suelo", 32, 49, 29, 6), pol("pz-sil", "4,50 11,24 18,50"), pol("pz-sil", "45,50 54,18 62,50"), pol("pz-sil", "51,50 57,33 62,50"), circ("pz-luz", 11, 30, 2), circ("pz-luz", 54, 25, 2)],
  claro: () => [elip("pz-suelo", 32, 49, 29, 6), rect("pz-tronco", 8, 30, 4, 20), circ("pz-sil", 10, 26, 10)],
};

const EDIFICIOS_ENCLAVE = [
  () => [linea("pz-poste", 32, 26, 32, 46), pol("pz-gris", "32,26 46,31 32,36"), circ("pz-gris", 24, 46, 3)],
  () => [pol("pz-acento", "14,46 32,20 50,46"), pol("pz-puerta", "27,46 32,33 37,46"), linea("pz-poste", 32, 20, 32, 14)],
  () => [rect("pz-pared", 16, 30, 32, 16), pol("pz-acento", "11,31 32,12 53,31"), rect("pz-puerta", 28, 36, 8, 10), rect("pz-luz", 19, 34, 6, 6, 1)],
  () => [rect("pz-pared", 16, 30, 32, 16), pol("pz-acento", "11,31 32,12 53,31"), rect("pz-puerta", 28, 36, 8, 10), rect("pz-luz", 19, 34, 6, 6, 1), linea("pz-poste", 32, 12, 32, 1), pol("pz-bandera", "32,1 47,5 32,10")],
  () => [rect("pz-pared", 21, 14, 22, 32), rect("pz-acento", 19, 8, 7, 8), rect("pz-acento", 28.5, 8, 7, 8), rect("pz-acento", 38, 8, 7, 8), rect("pz-luz", 28, 21, 8, 11, 1), rect("pz-puerta", 28, 37, 8, 9), linea("pz-poste", 32, 8, 32, 0), pol("pz-bandera", "32,0 42,3 32,6")],
  () => [circ("pz-halo", 32, 12, 16), pol("pz-pared", "21,46 26,19 38,19 43,46"), pol("pz-acento", "24,33 40,33 41,39 23,39"), rect("pz-oro", 26, 10, 12, 9, 1.5), pol("pz-oro", "25,10 32,1 39,10"), rect("pz-puerta", 29, 38, 6, 8)],
];

export function spriteMundo() {
  return sv("svg", { class: "sprite", width: 0, height: 0, "aria-hidden": "true", focusable: "false", style: "position:absolute" },
    sv("defs",
      Object.entries(TERRENOS).map(([k, f]) => sv("symbol", { id: `en-base-${k}`, viewBox: "0 0 64 56" }, f())),
      EDIFICIOS_ENCLAVE.map((f, i) => sv("symbol", { id: `en-edif-${i}`, viewBox: "0 0 64 56" }, f()))));
}

// La niebla son bandas de bruma a ras de suelo: dejan adivinar el lugar (la silueta sigue visible arriba)
const NUBES = {
  inexplorado: [[18, 40, 20, 6, 0.8], [46, 44, 21, 6, 0.75], [32, 33, 26, 5, 0.6]],
  niebla: [[20, 42, 21, 6, 0.65], [46, 46, 20, 5, 0.55]],
  bruma: [[32, 47, 26, 4, 0.45]],
  despejado: [],
};

export function iconoEnclave(e, region = "claro") {
  const v = e.estado;
  const nubes = (NUBES[v.niebla] || []).map(([cx, cy, rx, ry, op]) => sv("ellipse", { class: "pz-nube", cx, cy, rx, ry, opacity: op }));
  const lampara = v.luz.clase === "sin" ? [] : [
    v.luz.clase === "encendida" ? circ("pz-halo-luz", 8, 9, 8) : v.luz.clase === "tenue" ? circ("pz-halo-luz tenue", 8, 9, 6.5) : null,
    circ(`pz-lampara ${v.luz.clase}`, 8, 9, 3.6),
  ];
  const w = Math.round(v.tam * 1.15);
  return sv("svg", { class: `enc-svg ${v.niebla}`, viewBox: "0 0 64 56", width: w, height: Math.round((w * 56) / 64), "aria-hidden": "true", focusable: "false" },
    sv("g", { class: "pz-edificio" }, sv("use", { href: `#en-base-${TERRENOS[region] ? region : "claro"}` }), sv("use", { href: `#en-edif-${v.etapa}` }),
      sv("text", { class: "pz-adorno", x: 49, y: 14, "font-size": 12 }, e.tipo.emoji)),
    nubes, lampara);
}

// ---------- Ciudad de Gádir: cada modo tiene su silueta (símbolos reutilizables en 48 × 48)
const arco = (x, y, w, ht) => sv("path", { class: "ed-puerta", d: `M${x} ${y + ht} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + ht}Z` });
const EDIFICIOS_SVG = {
  casa: () => [rect("ed-pared", 8, 24, 32, 20), pol("ed-tejado", "4,25 24,8 44,25"), rect("ed-puerta", 20, 32, 8, 12), rect("ed-ventana", 11, 28, 6, 6, 1), rect("ed-ventana", 31, 28, 6, 6, 1)],
  pozo: () => [rect("ed-pared", 10, 30, 28, 14, 3), rect("ed-puerta", 12, 14, 3, 17), rect("ed-puerta", 33, 14, 3, 17), pol("ed-tejado", "8,15 24,5 40,15"), linea("ed-trazo", 24, 15, 24, 24), rect("ed-chispa", 20, 24, 8, 7, 2)],
  fragua: () => [rect("ed-pared", 6, 32, 36, 12, 2), rect("ed-puerta", 30, 12, 8, 20), pol("ed-metal", "8,26 34,26 34,29 28,31 27,36 17,36 16,31 8,29"), pol("ed-chispa", "38,6 40,12 46,13 41,16 43,22 37,18 31,21 34,15 29,11 35,11")],
  balanza: () => [rect("ed-puerta", 22, 8, 4, 32), rect("ed-metal", 6, 10, 36, 3, 1), rect("ed-puerta", 14, 40, 20, 4, 1), pol("ed-tejado", "6,14 2,26 18,26"), pol("ed-tejado", "42,14 30,26 46,26"), circ("ed-chispa", 24, 8, 3)],
  catalejo: () => [pol("ed-metal", "6,32 10,37 40,14 36,8"), circ("ed-ventana", 38, 11, 6), linea("ed-trazo", 22, 26, 14, 44), linea("ed-trazo", 24, 26, 32, 44), linea("ed-trazo", 22, 26, 24, 44)],
  espejos: () => [rect("ed-tejado", 5, 8, 17, 34, 4), rect("ed-tejado", 26, 8, 17, 34, 4), rect("ed-ventana", 8, 11, 11, 28, 3), rect("ed-ventana", 29, 11, 11, 28, 3), linea("ed-brillo", 10, 18, 15, 13), linea("ed-brillo", 31, 18, 36, 13), rect("ed-pared", 4, 42, 40, 3, 1)],
  torre: () => [rect("ed-pared", 15, 10, 18, 34), pol("ed-tejado", "12,11 24,0 36,11"), pol("ed-ventana", "17,20 24,23 31,20 31,31 24,34 17,31"), linea("ed-trazo", 24, 23, 24, 34), rect("ed-puerta", 20, 36, 8, 8)],
  escribania: () => [rect("ed-pared", 6, 26, 32, 18), pol("ed-tejado", "3,27 22,12 41,27"), rect("ed-puerta", 18, 33, 8, 11), pol("ed-pluma", "44,4 46,12 36,28 33,26"), linea("ed-trazo", 33, 26, 31, 31), rect("ed-chispa", 9, 32, 6, 6, 1)],
  garita: () => [rect("ed-pared", 10, 22, 20, 22), rect("ed-tejado", 7, 17, 26, 6, 2), rect("ed-ventana", 14, 27, 12, 8, 1), circ("ed-lupa", 37, 15, 7), linea("ed-trazo", 42, 20, 46, 26)],
  mosaico: () => [rect("ed-tejado", 6, 6, 11, 11, 2), rect("ed-ventana", 19, 6, 11, 11, 2), rect("ed-chispa", 32, 6, 11, 11, 2), rect("ed-ventana", 6, 19, 11, 11, 2), rect("ed-chispa", 19, 19, 11, 11, 2),
    rect("ed-tejado", 32, 19, 11, 11, 2), rect("ed-pared", 6, 32, 11, 11, 2), rect("ed-tejado", 19, 32, 11, 11, 2), pol("ed-chispa", "34,36 41,34 43,41 36,43")],
  campanario: () => [rect("ed-pared", 15, 16, 16, 28), pol("ed-tejado", "12,17 23,6 34,17"), circ("ed-chispa", 23, 25, 5), rect("ed-puerta", 19, 35, 8, 9), pol("ed-chispa", "42,2 34,14 39,14 35,26 46,10 40,10")],
  caracola: () => [ruta("ed-ola", "M2 42 Q10 37 18 42 T34 42 T46 42 V47 H2Z"), elip("ed-tejado", 22, 26, 16, 13), circ("ed-pared", 30, 22, 7), ruta("ed-trazo", "M30 22 m-3 0 a3 3 0 1 1 3 3"), pol("ed-pared", "6,28 14,22 12,36"), ruta("ed-trazo", "M38 10 Q44 14 40 20 M42 4 Q50 10 44 18")],
  coliseo: () => [rect("ed-pared", 3, 14, 42, 30, 4), rect("ed-tejado", 3, 10, 42, 6, 3), arco(7, 22, 7, 22), arco(16.5, 22, 7, 22), arco(26, 22, 7, 22), arco(35.5, 22, 7, 22), circ("ed-chispa", 24, 6, 2.5)],
  sala: () => [rect("ed-tejado", 7, 20, 34, 22, 4), ruta("ed-trazo", "M17 20 V15 Q17 11 21 11 H27 Q31 11 31 15 V20"), rect("ed-chispa", 21, 27, 6, 6, 1), linea("ed-trazo", 7, 30, 41, 30)],
  mesa: () => [rect("ed-puerta", 4, 28, 40, 4, 1), rect("ed-puerta", 8, 32, 3, 12), rect("ed-puerta", 37, 32, 3, 12), rect("ed-pared", 10, 14, 26, 14, 2), linea("ed-trazo", 14, 19, 32, 19), linea("ed-trazo", 14, 23, 28, 23), pol("ed-pluma", "44,4 46,10 36,24 34,22")],
  observatorio: () => [rect("ed-pared", 9, 28, 30, 16), ruta("ed-tejado", "M9 28 A15 15 0 0 1 39 28Z"), pol("ed-metal", "27,10 33,6 39,16 33,19"), circ("ed-chispa", 8, 8, 1.8), circ("ed-chispa", 14, 14, 1.4), rect("ed-puerta", 20, 34, 8, 10)],
  ciudad: () => [rect("ed-pared", 3, 22, 13, 22), pol("ed-tejado", "1,23 9.5,13 18,23"), rect("ed-pared", 18, 12, 14, 32), pol("ed-tejado", "16,13 25,2 34,13"), rect("ed-pared", 34, 24, 11, 20), pol("ed-tejado", "32,25 39.5,16 47,25"),
    rect("ed-ventana", 22, 20, 6, 7, 1), rect("ed-puerta", 22, 34, 6, 10), rect("ed-ventana", 6, 28, 5, 6, 1), rect("ed-ventana", 38, 30, 4, 6, 1)],
  cofre: () => [rect("ed-puerta", 5, 22, 38, 20, 3), ruta("ed-lid", "M5 22 A19 13 0 0 1 43 22Z"), rect("ed-metal", 5, 26, 38, 3), rect("ed-chispa", 20, 24, 8, 9, 1.5), circ("ed-puerta", 24, 28, 1.5)],
  tablon: () => [rect("ed-puerta", 10, 20, 4, 24), rect("ed-puerta", 34, 20, 4, 24), rect("ed-pared", 4, 6, 40, 24, 3), rect("ed-chispa", 8, 10, 10, 8, 1), rect("ed-ventana", 20, 10, 9, 14, 1), rect("ed-tejado", 31, 10, 10, 8, 1), circ("ed-puerta", 13, 11, 1.2), circ("ed-puerta", 25, 11, 1.2), circ("ed-puerta", 36, 11, 1.2), linea("ed-trazo", 11, 22, 17, 22)],
  muralla: () => [rect("ed-pared", 2, 20, 44, 24), ...[2, 11, 20, 29, 38].map((x) => rect("ed-pared", x, 13, 8, 8)), arco(19, 28, 10, 16), linea("ed-poste", 8, 13, 8, 2), pol("ed-tejado", "8,2 20,6 8,10"), linea("ed-poste", 40, 13, 40, 2), pol("ed-tejado", "40,2 28,6 40,10")],
  atalaya: () => [rect("ed-pared", 18, 16, 12, 28), rect("ed-tejado", 12, 10, 24, 6, 2), pol("ed-tejado", "14,10 24,0 34,10"), circ("ed-ventana", 24, 26, 5), linea("ed-trazo", 24, 21, 24, 31), linea("ed-trazo", 19, 26, 29, 26), rect("ed-puerta", 21, 36, 6, 8)],
  relojero: () => [circ("ed-tejado", 24, 24, 15), rect("ed-tejado", 21, 5, 6, 38, 1), rect("ed-tejado", 5, 21, 38, 6, 1), sv("rect", { class: "ed-tejado", x: 21, y: 5, width: 6, height: 38, rx: 1, transform: "rotate(45 24 24)" }), sv("rect", { class: "ed-tejado", x: 21, y: 5, width: 6, height: 38, rx: 1, transform: "rotate(-45 24 24)" }),
    circ("ed-pared", 24, 24, 9), linea("ed-trazo", 24, 24, 24, 17), linea("ed-trazo", 24, 24, 29, 27)],
};

export function spriteEdificios() {
  return sv("svg", { class: "sprite", width: 0, height: 0, "aria-hidden": "true", focusable: "false", style: "position:absolute" },
    sv("defs", Object.entries(EDIFICIOS_SVG).map(([k, f]) => sv("symbol", { id: `ed-${k}`, viewBox: "0 0 48 48" }, f()))));
}

export function iconoEdificio(forma, tam = 56) {
  return sv("svg", { class: "ed-svg", viewBox: "0 0 48 48", width: tam, height: tam, "aria-hidden": "true", focusable: "false" },
    sv("use", { href: `#ed-${EDIFICIOS_SVG[forma] ? forma : "casa"}` }));
}

// Camino curvo que une los enclaves de una región (tramos recorridos en sólido, pendientes a trazos)
export function caminoRegion(tramos, alto) {
  return sv("svg", { class: "camino", viewBox: `0 0 400 ${alto}`, preserveAspectRatio: "none", style: `height:${alto}px`, "aria-hidden": "true", focusable: "false" },
    tramos.map((t) => [ruta("camino-borde", t.d), ruta(t.hecho ? "camino-hecho" : "camino-pendiente", t.d)]));
}

// Franja de la sesión de preguntas: fina, decorativa, arriba. El enunciado y las opciones quedan fuera, sobre fondo liso.
//   progreso 0..1 mueve la lámpara por el sendero · estado «ok»/«ko» pone un destello o una nube pequeña (estático)
export function franjaBioma(region, lugar, progreso = 0, estado = null) {
  const p = Math.max(0, Math.min(1, progreso));
  return h("div.franja-bioma", { "data-region": region.clave, "aria-hidden": "true" },
    paisaje(region.clave),
    h("span.franja-sendero"),
    h("span.franja-lugar", lugar),
    h("span.franja-lampara", { style: { left: `${4 + p * 84}%` } }, estado === "ko" ? "☁️" : estado === "ok" ? "✨" : "🏮"));
}
