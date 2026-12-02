# App (se carga cuando trabajas en app/)

Web estática: HTML + CSS + JavaScript (módulos ES) **sin dependencias ni build**. Ver `docs/ARQUITECTURA.md` y `docs/DECISIONES.md` (D06, D07).

## Convenciones
- Lógica pura en módulos propios (`fsrs`, `puntuacion`, `maestria`, `rpg`, `misiones`, `liga`, `recordatorios`, `sesion`, `estado`): sin DOM, con `ahora`/`almacen` inyectables para testear. Vistas en `vistas.js` y `juego.js`; utilidades de interfaz en `ui.js`.
- DOM solo con `h("etiqueta.clase", props, ...hijos)` y `montar()`. **Nunca `innerHTML`** (el contenido viene de leyes y de terceros).
- **Nunca `alert`/`confirm`/`prompt`**: usa `confirmar()` y `toast()` de `ui.js` (los diálogos nativos están bloqueados cuando la app se publica como artifact y rompen el E2E).
- Rutas por hash sin barra: `#inicio`, `#sesion/tema/E04`. Añadir una vista = función en `vistas.js` + entrada en `RUTAS` de `app.js` + enlace en `index.html` si va en el menú.
- `localStorage` siempre con try/catch (`estado.js`). Progreso en `opos-cadiz-v1`; banco privado en `opos-cadiz-privado` (nunca se exporta ni entra en retos: `origen === "importada"`).
- Si cambias la forma del estado, hazlo compatible: `fusionarDefecto()` rellena campos nuevos; no renombres campos existentes.
- Textos en español, tono cercano y concreto. Accesible: botones de verdad, contraste, foco visible.
- **Aspecto**: guía visual en `DISENO.md` (tema «Aventura luminosa»: tokens, color por sección, componentes). Para rediseñar o pulir pantallas, el agente **disenador**. Colores siempre por variable.
- **Guardar partida** (`guardado.js`, vista `#guardar`): toda función que cambie el progreso llama a `ctx.guardar()`, que además autoguarda en el archivo vinculado.
- **Modos de partida** (`progresion.js`): en Aventura los lugares se abren al saber más. Un modo nuevo de estudio necesita su fila en `REQUISITOS` (o ninguna si es de nivel 1) y su entrada en `LUGAR_DE_MODO`/`LUGAR_DE_RUTA`: el gating central está en `iniciarSesion` y en `render()`. Lo abierto no se cierra nunca.
- **Dominio** (`dominio.js`): «cuánto acertarías hoy» por tema, con el olvido FSRS; es solo lectura (árbol del Atlas y desbloqueos). La maestría de `maestria.js` sigue mandando en prioridades, liga y logros.
- Datos: solo `datos/*.json` (los genera `scripts/construir_banco.py`) o `datos-demo/`. Si necesitas un campo nuevo en el banco, cámbialo en `construir_banco.py` y en `scripts/crear_demo.py`.
- Si cambias `sw.js` o añades archivos, actualiza la lista de caché y sube `VERSION`.

## Antes de dar por buena una mejora
1. Test de la lógica nueva en `tests/logica.test.mjs` → `node --test tests/*.test.mjs`
2. Paso nuevo en `tests/e2e.py` si añade pantalla o flujo → `python3 tests/e2e.py` (o `/probar-app`)
3. Mira las capturas de `../informes/capturas/` (móvil 390 px) y, si es grande, pide revisión al agente **revisor-app**.
El hook comprueba la sintaxis de cada `.js` al guardarlo.
