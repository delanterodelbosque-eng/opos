# Propuestas de experiencia de aprendizaje (2026-12-01)

Foco del encargo: estudiar por ramas y temas completos, ambientación MMORPG, y técnicas con evidencia.
No he leído `informes/confusiones.md` ni `informes/anomalias_uso.md` (no existen todavía); las ideas que dependen de ellos lo dicen.

## Lo que ya existe (no se repite)
- `rpg.js`: XP, niveles, racha, 16 logros, ramas = bloques con poder 0-100, rangos y títulos de clase, radar.
- `misiones.js`: campaña de capítulos por tema (30 preguntas + maestría 70 %), diarias, semanales.
- `liga.js`: tarjeta semanal por código con poder por rama (`ra`), retos con semilla.
- `maestria.js`: maestría por tema (acierto reciente + FSRS + cobertura), prioridades, nota estimada.
- `sesion.js`: modos tema/bloque (muestreo ponderado de n preguntas), repaso FSRS, falladas, tarjetas, relámpago, simulacro, práctico.
- `vistas.js` Estudiar: bloques desplegables con «Todo el bloque» y un botón por tema (n = 10/15/25/40).
- `tambien_en` en el banco: solo son duplicados exactos fusionados entre convocatorias (`construir_banco.py:104`). No es lo mismo que «cayó otra pregunta sobre este artículo».

## Huecos detectados
1. No hay «test de un tema completo»: «Por tema» muestrea n preguntas con repetición ponderada, sin saber cuántas te quedan del tema ni terminarlo nunca.
2. No hay jefe de bloque: «Todo el bloque» es un muestreo sin la penalización ni el formato del examen.
3. El XP premia contestar, no recordar: fallar da 2 XP (`xpRespuesta`), así que pulsar al azar sube de nivel. Las misiones diarias se cumplen con volumen.
4. No se usa la fecha del examen (`perfil.fechaExamen`) para dirigir el espaciado: `intervalo()` usa siempre retención 0,9 sin tope.
5. Se guarda `resp` y `dudo` en cada intento, pero no se explota (errores con seguridad, confusiones).
6. El mapa es una lista de `details`; no hay sensación de territorio, de avance ni de lo que falta.

---

## Las 10 ideas, ordenadas por impacto/esfuerzo

### 1. Mazmorra de tema: test completo, sin repetir, reanudable (M) — HACER YA
- **Qué es.** Cada tema es una mazmorra con N salas. Entras y recorres todas las preguntas verificadas del tema una sola vez, en tandas de 10 (sala), con barra de vida (fallos tolerados) y una sala final de «jefe» con las 5 preguntas de artículos que más caen. Puedes salir y reanudar. Al acabar ves «mazmorra limpiada al X %» y la lista de falladas para repasarlas.
- **Problema.** Hoy no puedes hacer «todo el tema» ni saber si has pasado por todo; el muestreo ponderado reenvía lo conocido y puede dejar preguntas sin ver.
- **Evidencia.** Recuperación activa: practicar con test supera a releer (Roediger y Karpicke 2006; Dunlosky et al. 2013, utilidad alta: https://doi.org/10.1177/1529100612453266). Cobertura completa con feedback inmediato. La estructura por salas fracciona la sesión matutina en bloques de 10 y reduce el abandono.
- **Datos.** Existentes: `temas[conv]`, `dificultad`, `estado.fsrs`, `intentos`. Nuevo en estado (compatible con `fusionarDefecto`): `mazmorras[conv][tema] = {orden:[ids], cursor, vida, aciertos, limpiada_t}`. Para el jefe: frecuencia de artículo (ver idea 2).
- **Esfuerzo y encaje.** M. Modo `mazmorra` en `sesion.js:seleccionar` (orden fijado con semilla, sin `ponderar`), `iniciarSesion` en `juego.js` con cursor persistido, botón junto a cada tema en `estudiar()` con «Sala 3/9». Cuenta para la campaña y para `maestria`.
- **Impacto.** Alto: es exactamente «tests de temas completos» y lleva el objetivo semanal por bloque.

### 2. «También cayó en…» a nivel de artículo y peso real (S) — HACER YA
- **Qué es.** En la explicación y en la tarjeta del tema: «Este artículo (ley 39/2015, art. 14) ha caído 17 veces en exámenes de la provincia; la última vez en X 2024». Además un indicador de calor (1-3 llamas) por artículo y una lista «Los 10 artículos que más caen» de cada tema.
- **Problema.** El tema se estudia como bloque homogéneo, aunque `informes/frecuencias.md` muestra concentración (ley39 a14, a5, a41, a68 con 15-17 apariciones). El opositor no sabe qué priorizar y `tambien_en` solo cubre duplicados exactos.
- **Evidencia.** Priorizar por valor esperado (la práctica distribuida y el repaso se asignan mejor a lo que más rinde); dar contexto al feedback y elaborar (Dunlosky 2013, elaboración). No es mnemotecnia: es dirección del esfuerzo.
- **Datos.** Nuevo en `construir_banco.py`: `frecuencias_articulo[clave] = {n, convocatorias:[{organismo, anio}]}` calculado con las referencias de las preguntas oficiales (la lógica ya existe en el informe). Nada en el esquema de pregunta.
- **Esfuerzo y encaje.** S-M. Se pinta en `panelExplicacion` (junto a `fuente`) y en `panelArticulo`; sirve de dato para el jefe de la idea 1 y para ordenar `prioridades()`.
- **Impacto.** Alto. Con solo oficiales verificadas, honesto.

### 3. Jefe de bloque: examen intercalado con penalización real (S) — HACER YA
- **Qué es.** Cada rama tiene un «jefe»: un mini-simulacro del bloque (20-30 preguntas de todos sus temas mezclados) con el tiempo y la puntuación del examen (`conv.ejercicios[i].puntuacion`), incluido «Dudo/blanco». Se desbloquea al llegar a Oficial en los temas del bloque y derrotarlo da rango de la rama y título.
- **Problema.** «Todo el bloque» no tiene presión ni penalización; entrenar sin penalización crea malos hábitos de blanco.
- **Evidencia.** Práctica intercalada (Rohrer y Taylor 2007; Kornell y Bjork 2008: mezclar temas mejora la discriminación y el recuerdo a largo plazo aunque se sienta más difícil). Práctica en condiciones del examen (efecto de contexto y transferencia).
- **Datos.** Existentes. Reutiliza `seleccionar("simulacro")` acotando `enAlcance` a `b.temas` y `puntuacion.js`. Resultado guardado en `estado.simulacros` con campo `bloque`.
- **Esfuerzo y encaje.** S. `iniciarSesion(ctx, "simulacro", {temas: b.temas, n: 25, bloque: id})` y un botón en cada `details.rama`. `rpg.js` marca «Jefe derrotado» y lo pone como logro.
- **Impacto.** Medio-alto. Cubre el foco de ramas y la ambientación casi gratis.

### 4. Errores seguros: la cola de la hipercorrección (S)
- **Qué es.** Si fallas una pregunta sin haber marcado «Dudo», se trata como «error con confianza»: vuelve a aparecer a los 10 min, a 1 día y a 3 días, con la explicación resaltada. Vista «Tus creencias falsas» con las 10 más persistentes. En el resumen: «Fallaste 7 con seguridad: son las que más cuestan en el examen».
- **Problema.** Hoy fallar con o sin duda recibe la misma nota FSRS 1 (`notaDesde`), y las creencias firmes erróneas son las que se llevan al examen con penalización.
- **Evidencia.** Efecto de hipercorrección: los errores cometidos con alta confianza se corrigen mejor cuando se dan feedback y se repasan (Butterfield y Metcalfe 2001: https://doi.org/10.1037/0278-7393.27.6.1491).
- **Datos.** Existentes: `intentos[].dudo`, `ok`, `resp`. Nuevo: `estado.fsrs[id].seguro: true` (opcional).
- **Esfuerzo y encaje.** S. Cambio en `sesion.js:responder` y `ponderar` (peso 6 para `seguro`); lista en `statsVista`.
- **Impacto.** Medio-alto en nota real, sin coste de datos.

### 5. Botín con sentido y anti-farmeo (S) — HACER YA
- **Qué es.** Rehacer el XP para que premie recordar y no volumen: respuesta correcta en el momento de vencimiento FSRS = bonus; acierto de una falladada = bonus; XP decreciente por la misma pregunta el mismo día; fallo = 0 si ha sido en menos de 3 s (ruido). El botín de cada mazmorra es una «reliquia»: el artículo literal del BOE de las preguntas que más fallaste, que entra en el grimorio (coleccionable y repasable con `panelArticulo`).
- **Problema.** Fallar da 2 XP: se puede subir de nivel pulsando al azar; las diarias se cumplen por volumen. El juego recompensa lo que no mejora el recuerdo.
- **Evidencia.** La gamificación funciona si las recompensas están alineadas con la conducta objetivo (revisión de Hamari et al. 2014: https://doi.org/10.1109/HICSS.2014.377); si no, solo da motivación pasajera. Aquí se alinea con repaso espaciado (Cepeda et al. 2006: https://doi.org/10.1037/0033-2909.132.3.354).
- **Datos.** Existentes. Nuevo opcional: `estado.reliquias[claveArticulo] = {t, tema}`.
- **Esfuerzo y encaje.** S. `xpRespuesta` en `rpg.js` (recibe ahora `vencida`, `repetidaHoy`), pasar contexto desde `responder`, un `details` «Grimorio» en `ramasVista`.
- **Impacto.** Medio-alto; evita que el RPG engañe al propio opositor.

### 6. Mapa de zonas con niebla (M) — HACER YA (MMORPG)
- **Qué es.** Sustituir la lista de «Tus ramas» por un mapa SVG/rejilla por zonas (una por bloque: «Reino Constitucional», «Tierras de los Municipios»…) con nodos de mazmorra por tema. Niebla en lo no explorado (n < 3), color por nivel, camino desbloqueado según el orden de campaña, icono de jefe en cada zona y brillo en lo que vence en FSRS.
- **Problema.** La visión actual es de lista; no se ve qué falta ni qué toca. Un mapa da una imagen mental del temario completo.
- **Evidencia.** Honesto: el mapa no mejora por sí mismo el recuerdo. Sí ayuda en metacognición (ver lo que no sabes) y en planificación, y refuerza la motivación (autodeterminación: competencia y progreso visible, Ryan y Deci 2000). Se justifica solo si cada nodo lleva directo a la mazmorra o al jefe, y si muestra cobertura real.
- **Datos.** Existentes (`ramas()`, `stats`, `vencidos`, `campana`). Posiciones fijas por convocatoria en `config` o generadas por rejilla.
- **Esfuerzo y encaje.** M. Nueva función en `vistas.js`, reutiliza el patrón del `radar()` (SVG con `createElementNS`, sin `innerHTML`); la ruta `#ramas` sigue y el radar queda como tarjeta secundaria. Táctil de 44 px mínimo.
- **Impacto.** Medio (motivación y orientación). Imprescindible para el foco MMORPG, pero hazlo después de 1 y 3.

### 7. Calendario hacia el examen: espaciado con fecha tope (S-M)
- **Qué es.** Con `fechaExamen` puesta, el repaso ajusta la retención objetivo (0,9 → 0,95 en las últimas semanas) y limita los intervalos (ninguna tarjeta se aleja más del 25 % de los días que quedan). Panel «Hoy te quedan X días: llevas el 62 % del temario visto; para llegar con 2 pasadas completas necesitas N preguntas diarias». Fase final «Recta final»: solo repaso y jefes.
- **Problema.** El FSRS actual puede asignar intervalos de meses cuando el examen está a 3 semanas, y el opositor no sabe si su ritmo diario llega.
- **Evidencia.** El intervalo óptimo entre repasos depende del tiempo hasta la prueba (Cepeda et al. 2008: https://doi.org/10.1111/j.1467-9280.2008.02209.x, óptimo del 10-20 % del plazo de retención). FSRS admite retención objetivo configurable.
- **Datos.** Existentes: `perfil.fechaExamen`, `total` de preguntas por tema. Parametrizar `intervalo(S, retencion, tope)` en `fsrs.js`.
- **Esfuerzo y encaje.** S-M. Lógica pura en `fsrs.js` y un cálculo en `recordatorios.js`/`misiones.js`; la diaria «objetivo» pasa de 30 fijas a lo necesario.
- **Impacto.** Medio-alto cuando se acerque el examen; nulo si no pone fecha.

### 8. Trampas personales y gemelos: práctica de discriminación (M)
- **Qué es.** Detecta con `resp` los pares de opciones o conceptos que confundes (10 vs 15 días, Pleno vs Alcalde, 1 mes vs 3) y los presenta como duelo: dos tarjetas lado a lado con el literal del BOE y una pregunta de contraste. Se alimenta de `informes/confusiones.md` cuando exista, y de los intentos propios mientras tanto.
- **Problema.** Las preguntas de plazos y órganos fallan por confusión entre candidatos parecidos; estudiar cada uno por separado no lo arregla.
- **Evidencia.** El aprendizaje por contraste entre categorías similares mejora la discriminación (Kornell y Bjork 2008; Carvalho y Goldstone 2014: https://doi.org/10.3758/s13421-013-0371-0). Las tarjetas de huecos ya cubren el literal; falta el contraste.
- **Datos.** Existentes para la versión personal (`intentos.resp`, `opciones`, `explicacion_opciones`). Para la versión curada, nuevo `datos/confusiones.json` (pares con claves de artículo) generado por script.
- **Esfuerzo y encaje.** M. Modo `gemelos` en `sesion.js`; solo preguntas verificadas y tarjetas del BOE. Mezclado con idea 4 (misma fuente de datos).
- **Impacto.** Medio-alto en preguntas de plazos, que son las que más puntos se pierden.

### 9. Gremio: matriz de ramas e incursión por bloque (S-M)
- **Qué es.** Un «Gremio» es el grupo de amigos de la liga: tabla de roles (quién domina cada rama según `ra` en la tarjeta) y una incursión semanal: un reto con semilla (`RETO`) acotado a un bloque, con total de aciertos de todos para desbloquear un cofre común. Sin servidor, como hoy.
- **Problema.** Hoy la liga compara XP total, que premia volumen. Un reto por bloque dirige el estudio y da razón para intercambiar códigos.
- **Evidencia.** El apoyo social y la responsabilidad ante el grupo aumentan la adherencia (Hamari 2014; metaanálisis de aprendizaje cooperativo). No mejora el recuerdo por sí mismo; si el opositor estudia en solitario, es de valor bajo y se puede aplazar.
- **Datos.** Existentes (`liga.amigos[].ra`, `crearReto`). Nuevo: campo `b` (bloque) en el código `RETO` (compatible: opcional).
- **Esfuerzo y encaje.** S-M. `liga.js` (`preguntasReto` acepta temas), una sección en `ligaVista`.
- **Impacto.** Bajo-medio; depende de si el usuario tiene compañeros.

### 10. Pre-test «exploración» al entrar en una mazmorra (S)
- **Qué es.** La primera vez que entras en un tema, 5 preguntas de exploración antes de leer nada (sin XP ni efecto en maestría), seguidas de los 3 artículos que más caen en ese tema con el literal. Es el «briefing» de la mazmorra.
- **Problema.** Estudiar un tema nuevo por lectura es lo que menos retiene; empezar probando aunque falles prepara la atención.
- **Evidencia.** El efecto de pretest: intentar responder antes de estudiar mejora el aprendizaje posterior, aun con respuestas erróneas (Richland, Kornell y Kao 2009: https://doi.org/10.1037/a0016417).
- **Datos.** Existentes + frecuencias de la idea 2.
- **Esfuerzo y encaje.** S. Primera sala de la mazmorra (idea 1) marcada como `exploracion`.
- **Impacto.** Medio, sobre todo en temas nuevos.

---

## Otras ideas descartadas o aplazadas
- **Grimorio de mnemotecnias propias** (el usuario escribe su regla para cada lista o plazo): la generación propia ayuda (Bellezza 1981), pero cuesta mucho tiempo y el estudio de mañana es corto. Aplazar.
- **Hueco escrito** (teclear la cifra del plazo en vez de elegir opción): la producción retiene más que el reconocimiento (Kang, McDermott y Roediger 2007), pero exige normalizar respuestas. Valorar después de 8.
- **Monstruos con vida infinita, tienda de cosméticos, avatar con equipo, mascotas**: entretienen pero no mejoran el recuerdo; solo si no restan tiempo de estudio. No recomendados ahora.
- **Gremios con servidor o ranking global**: contra la restricción de web estática; la liga por código ya cubre lo viable.

## Qué hacer ya para el foco del usuario
Ramas y temas completos: ideas 1 (mazmorra), 3 (jefe de bloque) y 2 (frecuencia por artículo, que da la sala del jefe). MMORPG: idea 5 (botín alineado con recordar, y arregla un riesgo real del XP), después idea 6 (mapa). Orden de construcción sugerido: 2, 1, 3, 5, 6.

## Top 5 por impacto/esfuerzo
1. **También cayó en… por artículo (S, alto)**: dirige el estudio a lo que más rinde y alimenta el jefe.
2. **Jefe de bloque (S, medio-alto)**: intercalado y penalización real con casi todo el código hecho.
3. **Mazmorra de tema (M, alto)**: el test de tema completo que falta y el eje de la ambientación.
4. **Botín con sentido y anti-farmeo (S, medio-alto)**: evita que el RPG premie pulsar al azar.
5. **Errores seguros (S, medio-alto)**: aprovecha `dudo` y `resp` ya guardados para corregir creencias falsas.

Siguen: 6 mapa de zonas (M), 7 calendario al examen (S-M), 8 trampas y gemelos (M), 9 gremio (S-M), 10 pre-test de mazmorra (S).
