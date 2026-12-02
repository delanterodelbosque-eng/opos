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
