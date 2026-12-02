# Guía visual · «Aventura luminosa»

Estudiar como en un MMORPG luminoso y amable: colores vivos, piezas con relieve que se «pulsan», iconos grandes y celebraciones pequeñas. Siempre legible: la ley se lee sobre fondo liso.

Todo vive en `css/app.css`: arriba los **tokens** (variables) y al final la **capa «Aventura luminosa»**, que manda sobre lo anterior. El tema oscuro («noche de aventura») solo cambia variables.

## Tokens
| Variable | Claro | Oscuro | Uso |
|---|---|---|---|
| `--fondo` | `#eef4ff` | `#121633` | fondo (con dos halos suaves violeta y turquesa) |
| `--superficie` | `#ffffff` | `#1d2250` | tarjetas, opciones, barra inferior |
| `--texto` / `--suave` | `#1d2140` / `#5b6285` | `#eef0ff` / `#a9afd8` | texto principal y secundario |
| `--borde` / `--borde-fuerte` | `#dfe5f5` / `#c7d0ee` | `#2e3572` / `#10143a` | bordes y **relieve** (sombra sólida inferior) |
| `--primario` | `#4361ee` | `#8b9cff` | enlaces, letras de opción, cifras (como texto) |
| `--boton-a` → `--boton-b`, `--boton-sombra` | `#5b78ff` → `#4361ee`, `#2f47c9` | `#5b6ef5` → `#4252d8`, `#2a3596` | degradado y relieve del botón principal (texto blanco) |
| `--ok` / `--ko` / `--oro` (+ `-claro`, `-vivo`) | verde, rojo, ámbar | más claros | acierto, fallo, recompensa |
| `--acento` | según sección | según sección | cartel del título y hueco activo de la barra inferior (texto blanco) |
| `--relieve` | `0 4px 0 var(--borde-fuerte)` | igual | sombra de «pieza de juego» |
| `--radio` | `18px` | | esquinas de tarjeta |
| `--fuente` | `ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI", system-ui…` | | redondeada si el sistema la tiene; sin fuentes externas |

## Color por sección (`body[data-ruta]`)
Inicio y sesiones `#4361ee` · Estudiar/Mapa `#0b7f8c` · Ramas `#15803d` · Misiones `#c2410c` · Liga y Cofre `#b45309` · Estadísticas `#7c3aed` · Ajustes `#64748b` · Scriptorium, Runas, Encargos, Tribunal `#a8641a` · Grimorio `#92570f` · Mazmorra y Duelo `#6d28d9` · Inspector `#0f766e`.
Todos admiten texto blanco (≥ 4,5:1). Una sección nueva = una línea en la capa con su `--acento`.

## Componentes
- **HUD superior** (`.barra-superior`): degradado azul → violeta, esquinas inferiores redondeadas. Chip de nivel y racha, barra de XP dorada (`#xp-cabecera`), botones cuadrados translúcidos. **💾 Cofre** (`#boton-guardar`) con punto de estado: verde `ok`, ámbar `pronto`, rojo latiendo `urgente`, sin punto `nuevo`.
- **Barra de habilidades** (`nav`): flotante, redondeada, con sombra. El hueco activo se rellena con `--acento` y sube 4 px.
- **Cartel de título**: todo `h2` de pantalla (fuera de tarjetas) es un cartel de color `--acento` con texto blanco.
- **Tarjeta** (`.tarjeta`): borde de 2 px, `--radio`, `--relieve`. Entra con un `aparecer` de 0,28 s.
- **Botón** (`.boton`): degradado, relieve de 4 px y se hunde 3 px al pulsarlo. `.secundario`: fondo `--primario-claro`. `.gigante`: el dorado de las acciones importantes (Guardar partida), con icono grande y dos líneas.
- **Losetas de inicio** (`.accion`): cuatro degradados (azul, ámbar, turquesa, rosa) con texto blanco.
- **Modos** (`.modo`): tarjeta blanca con el icono en un medallón pastel que va rotando de color.
- **Opción de test** (`.opcion`): letra en círculo. Al corregir, el círculo y el relieve se vuelven verdes o rojos.
- **Barras** (`.barra`): 12 px. La de XP es dorada con rayas.
- **Avatar** (`.personaje .avatar`): anillo dorado y azul.
- **Toast**: redondeado, con rebote al aparecer.
- **Scriptorium**: pergamino (`.pergamino`), runas por nivel (`.runa.apagada…maestra`), sellos (`.runa-grande.oro/plata/bronce`).
- **Cofre** (`.cofre-estado.ok|pronto|urgente`, `.aviso-guardar`): verde, ámbar o rojo según `estadoGuardado()`.

## Reglas
1. Colores siempre por variable. Excepción: los degradados de componente definidos aquí.
2. Contraste ≥ 4,5:1 en texto normal y ≥ 3:1 en texto grande o negrita, en claro y en oscuro.
3. Zonas táctiles ≥ 44 px. Sin scroll horizontal a 360 px.
4. Movimiento corto (≤ 0,35 s) y siempre desactivado con `prefers-reduced-motion`.
5. Ley y enunciados sobre fondo liso. El artículo literal va en serif (`.articulo-texto`).
6. Sin imágenes ni fuentes externas (la app funciona sin conexión): emoji, CSS y SVG en línea.
7. Si cambias CSS o JS, sube `VERSION` en `sw.js`.

## El mundo de Gádir
Estudiar es recorrer un reino: el mapa es la navegación y el paisaje es tu progreso. No cambia qué se pregunta ni cómo se puntúa.
Lógica pura en `js/mundo.js` (con test), dibujos SVG en `js/paisaje.js`, vistas en `js/mundovista.js`, estilos en la capa «Gádir» del final de `css/app.css`.

### Rutas y menú
`#inicio` = Mundo (mapa) · `#estudiar` = Gádir (modos como edificios) · `#lista` = la lista de modos y temas de siempre · `#ramas` = Atlas · `#misiones` = Tablón · `#liga` = Muralla. Cada hueco del menú lleva `aria-label` con nombre del mundo + función.

### Regiones (un bloque = una región; clave de bloque conocida o, si no, por posición)
| Región | Bloque | Bioma | `--r-acento` |
|---|---|---|---|
| Cordillera de los Cimientos | constitucional | montaña | `#3f5a99` |
| Archipiélago de los Niveles | territorial | islas y faros | `#0b7f8c` |
| Valle de la Convivencia | ciudadania | pradera | `#2f7d32` |
| Río de las Esclusas | procedimiento | río | `#1d5fbf` |
| Puerto de las Salinas | gestion_local | puerto y salinas | `#b0491f` |
| Selva del Escalafón | empleo | jungla | `#1b6b3f` |
| Cuevas de Cristal | documentacion | cristales | `#7c3aed` |
Además: Claros del Camino (temas sin bloque), Campamento y Gádir (neutras). Todos los acentos admiten texto blanco ≥ 4,5:1. Cada `[data-region]` define `--r-cielo/suelo/sil/tierra/luz/acento`; el oscuro solo cambia las paletas `--<región>-*`.

### Qué significa lo que ves (enclave = tema)
- **Niebla** (nubes sobre el enclave) = preguntas vistas: sin explorar, niebla, bruma, despejado.
- **Edificio** = maestría n0-n5: estaca, tienda, casa, casa con bandera, torre, faro dorado. Más flores cuanto más nivel.
- **Farolillo** (esquina) = retención: encendido, tenue, apagado, ninguno si no hay nada visto.
- **Tamaño** 44-60 px = peso del tema en el examen. **Adorno** emoji = tipo de lugar por palabras del título (pico, casa consistorial, esclusa, almacén, árbol, cristal).
- Región con todos los temas a nivel 3 o más: borde dorado y «región dominada». Portal del guardián = Jefe del bloque.
- Nada depende solo del color: forma, nube y texto en el `aria-label`.

### Componentes
`.mundo` (inicio) · `.tarjeta.hoy` (Continuar, objetivo, Luna de la Prueba = cuenta atrás, avisos) · `.chips-region` (sticky, 44 px) · `.region` + `.region-cab` + `.enclaves` + `button.enclave` · `.portal` · `.rejilla-objetos` / `.objeto` (Campamento: Pozo, Campanario, Mosaico, Coliseo) · `.hoja` (panel inferior con foco atrapado, Escape y retorno de foco) · `.edificio` (Gádir, símbolos `<use>`) · `.franja-bioma` (sesión).
Franja de bioma: solo en estudio por tema, bloque o mazmorra; nunca en simulacro, jefe, relámpago, Scriptorium ni Tribunal. Decorativa (`aria-hidden`), fuera de la tarjeta de pregunta, sin animación. Se apaga en Ajustes (`perfil.franjaBioma`, ausente = activa).

### Segunda pasada: el mapa continuo
- **El inicio es un solo mapa vertical**, no una pila de tarjetas. Arriba, la pieza flotante «Hoy» (sticky): botón Continuar (pozo con repasos pendientes, si no campaña, si no primer tema sin pisar) con la cuenta atrás («Luna de la Prueba»), y un botón 🎯 que abre la hoja «Tu día» (objetivo, avisos, campaña, estimación, píldora, novedades, enlace a la lista).
- **Plaza de entrada** (Gádir y el Campamento): lugares pulsables Gádir, Pozo, Campanario, Mosaico, Coliseo, Cofre, Tablón, Muralla y Atlas, cada uno con su silueta y su nombre de siempre debajo. Siguen en la barra inferior y el 💾 sigue en el HUD.
- **Regiones fundidas**: sin borde ni tarjeta; el fondo baja desde el color de la región anterior (`--prev`) con horizonte del bioma y textura de puntos. El nombre es un estandarte. El guardián (Jefe del bloque) es una pastilla compacta junto al último enclave.
- **Un solo camino** (`mundo.trazarCamino`): curvas de Bézier que serpentean (filas alternas de izquierda a derecha y al revés, `colV`), continuas entre regiones; tramo recorrido = dorado y sólido, pendiente = a puntos. El orden de foco sigue el camino.
- **Enclaves por bioma**: `<symbol>` de terreno por región (picos nevados, isla con palmera, trigal, compuertas, salinas y barca, árbol con lianas, cristales) y de edificio por maestría (estaca, tienda, casa, casa con bandera, torre, faro dorado). La niebla son bandas de bruma a ras de suelo con la silueta visible; sin explorar = gris.
- **Gádir**: 16 siluetas propias (pozo con cubo, fragua con yunque y chispa, balanza, catalejo, espejos, torre con libro, escribanía con pluma, garita con lupa, mosaico, campanario con rayo, caracola, coliseo con arcos, maletín del caso, mesa de pergamino, observatorio, engranaje), en barrios con cartel y calle empedrada. Tablón y Muralla llevan escena de cabecera (plaza, almenas); su contenido sigue sobre fondo liso.
- Contraste comprobado por el e2e (≥ 4,5:1 en etiquetas) en claro y oscuro; capturas `14b_inicio_oscuro` y `14c_gadir_oscuro`.

## Progresión y Árbol del saber
- **Elección de partida** (`#partida`, `.tarjeta-partida.aventura|.libre`): dos tarjetas grandes; se ve una vez tras elegir oposición y se cambia en Ajustes.
- **En obras** (`.en-obras` en `.edificio`, `.lugar`, `.modo`, `.portal`): el mismo botón en gris con rayas diagonales, borde discontinuo y el cartel «🚧 En obras · requisito». Sin candados ni rojo. Es `aria-disabled`, no `disabled`: se puede pulsar y abre la hoja de obras (requisitos con barra, «Entrenar X», «Abrir ya (llave)»).
- **Ceremonia** (`.ceremonia`): hoja con el edificio que se alza (0,3 s; estática con movimiento reducido). Nunca en mitad de una sesión.
- **Árbol del saber** (Atlas, `.arbol`): tronco marrón, una copa por bloque con el borde del color de su región, una hoja (`button.hoja-arbol`, ≥ 44 px) por tema. Color de la hoja = dominio sobre el azar (`h1` pálido → `h5` verde intenso con borde dorado); `yema` = menos de 3 preguntas vistas; `marchita` (ocre, inclinada) = bajará más de 5 puntos en 7 días; 🌸 = solidez ≥ 21 días, 🌸🌸 ≥ 90. El código va en una pastilla sobre `--superficie` (contraste del texto garantizado). Botones «Hoy / +7 / +30 días» y tabla alternativa.
- **Riego de la mañana** (`.riego`, Tablón; botón compacto en el Atlas y en «Tu día»), **calibración** (`.calibracion` en Estadísticas, `.veredicto.contesta|blanco|limite|pocos`), **crónica** (`.cronica`: una sola línea `--ok`, puntos de 8 px con `<title>`, eje del azar discontinuo, tabla de datos) y **sello empañado** (`.portal.empanado`, `🌫️`).
- **Tutorial** (`.hoja-fondo.tutorial`): hoja sin velo para que se vea lo que se explica; la pieza señalada lleva `.tuto-foco` (anillo dorado que late 3 veces; quieto con movimiento reducido) y puntos de paso arriba.
- **Clase de personaje** (`.clase-personaje`, Atlas y Estadísticas): medallón dorado con el icono de la clase, lema en cursiva, «Por qué» con tus cifras y «💡 Consejo» sobre `--primario-claro`; facetas plegables y la lista de todas las clases (`clases.js`).

