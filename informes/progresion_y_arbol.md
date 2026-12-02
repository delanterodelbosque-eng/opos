# Progresión por partida y Árbol del saber (propuesta de diseño)

Autor: diseñador de experiencia de aprendizaje. Solo propone; no hay código. Fecha: 2026-12-02.
Base leída: `app/js/maestria.js`, `fsrs.js`, `rpg.js`, `vistas.js` (estudiar, ramasVista), `mundo.js` (edificios), `mundovista.js`, `misiones.js`, `mazmorra.js`, `sesion.js` (responder), `estado.js`, `config/convocatorias/*.yaml`, `informes/mundo_mmorpg_concepto.md`, `informes/frecuencias.md`, `ideas/propuestas-2026-12-01.md` (no se repite nada de ahí).

Restricción respetada en todo el documento: nada toca la selección de preguntas, la puntuación del examen ni el FSRS. Todo es (a) una capa de lectura sobre `estado.intentos` y `estado.fsrs`, (b) presentación, (c) gating de acceso a pantallas ya existentes.

---------------------------------------------------------------------
## 0. Hallazgos previos que condicionan el diseño

Estos cuatro hechos salen de leer el código y justifican la parte 2.

1. **Tras fallar, el FSRS dice «recuerdo 100 %».** `repasar()` pone `ultimo = ahora` también cuando la nota es «Otra vez», y `recuerdoActual` devuelve `recuerdo(0, S) = 1`. En `maestria.js` la media `ret` sube justo después de un fallo. Un tema que acabas de fallar entero obtiene `0,2·cobertura + 0,3·ret` de maestría sin saber nada. Hay que corregirlo en la capa de lectura (parte 2, `phiFallo`).
2. **El «acierto reciente» no decae con el tiempo.** `accRec = pesoOk / pesoTot`: al envejecer los intentos se encogen numerador y denominador a la vez, y el cociente no cambia. Solo el encogimiento hacia el azar (`K = 6`) hace que baje, y despacio. Un tema respondido bien hace 4 meses sigue pesando casi igual que hoy. Es exactamente lo que el usuario no quiere.
3. **La maestría no es una probabilidad.** Mezcla 0,5·acierto + 0,3·retención + 0,2·cobertura: «70 %» no significa «acertarías el 70 %». No se puede proyectar ni validar contra respuestas futuras.
4. **Los pesos por tema son planos.** `pesoTema` cuenta en cuántos ejercicios de tipo test entra el tema; en `dipucadiz_admin`, `c1_general_cadiz` y `chiclana_aux` todos los tests son `temas: todos`, así que los 40 temas pesan 1. Solo `dipucadiz_aux_44` distingue (el ejercicio 2 es `especificos`). Agregar «por pesos del temario» con esos pesos no refleja el examen. Se propone un peso de examen basado en las preguntas oficiales del banco (`origen: oficial`) y, mientras no haya datos, plano (ver 2.4).

Además, las preguntas del examen real son nuevas: saber las del banco no es saber el tema. De ahí que el árbol use dos lecturas (dominio sobre el banco y saber esperado en preguntas nuevas), explicadas en 2.2.

---------------------------------------------------------------------
## 1. Dos modos de partida: Aventura y Libre

### 1.1 Reglas
- **Aventura**: los lugares de Gádir se abren al saber más. **Libre**: todo abierto desde el principio (equivale a la app de hoy).
- Se elige en la primera pantalla tras el nombre (dos tarjetas grandes, ver 1.5). Se cambia en Ajustes (Taller del Relojero) en cualquier momento, sin perder nada: es solo un campo de perfil y la lista de aperturas.
- **Lo ya abierto no se vuelve a cerrar.** El dominio baja si no repasas; si un edificio se cerrara por ello castigaría justo al que vuelve tras una pausa. Las aperturas se guardan con fecha.
- Pasar de Libre a Aventura: se «reconoce» de golpe lo que el estado actual ya cumple (un solo aviso: «Se te reconocen 7 lugares»); lo demás vuelve a obras. Pasar de Aventura a Libre: todo abierto; las aperturas ganadas se conservan por si se vuelve.
- **Usuarios con progreso previo**: al migrar, si `intentos.length > 0` y falta `perfil.modoPartida`, se pone `libre` y se enseña la elección una vez, sin forzar nada. Nunca se les quita algo que ya usaban.
- El «nivel» sigue siendo el de `nivelDesdeXP` y se enseña en cada requisito, pero **el requisito que manda es el hito de saber**, no el XP (el XP se obtiene acertando, pero se puede acumular repitiendo lo fácil durante semanas). Cada fila lleva «nivel mínimo» como suelo de ritmo: casi nunca es el factor limitante.

### 1.2 Tabla de desbloqueos (modo Aventura)
Los nombres de lugar son los de `mundo.edificios()`. Las medidas (cobertura, tema firme, dominio) son las de la parte 2. Los números son valores iniciales de `progresion.js`, ajustables tras probar con el tamaño real del banco (las coberturas son fracciones, así que escalan).

Definiciones: **tema firme** = dominio del tema ≥ 0,60 con ≥ 5 preguntas vistas y cobertura ≥ 40 %. **Cobertura global** = fracción de preguntas vistas, ponderada por peso de examen. **Dominio global** = dominio ponderado de toda la convocatoria.

| Lugar (modo de estudio) | Nivel mín. | Hito de saber | Por qué ahí |
|---|---|---|---|
| Todos los enclaves: cualquier tema y cualquier bloque (sesión de tema, «Todo el bloque»), Mazmorra de cada tema | 1 | ninguno | Pedido literal del usuario. Es la práctica de recuerdo, la técnica de mayor utilidad. |
| Escribanía del Gremio: Runas, Encargos, Tribunal (desarrollo y práctica) | 1 | ninguno | Interpretación de «modo de desarrollo y práctica»: prueba escrita (ejercicio de desarrollo de las bases) y práctica por tema. |
| Pozo de la memoria (repaso espaciado) | 1 | ninguno, nunca tapiado | Es la base. Vacío al principio (0 gotas); ceremonia suave con la primera gota (ver 1.4). |
| Catalejo (mapa con niebla), Atlas (árbol y ramas), Tablón (misiones), Muralla (liga), Cofre, Relojero | 1 | ninguno | Son lectura o gestión, no estudio. |
| Observatorio (estadísticas) | 1 | ninguno; la nota estimada se muestra cuando la fiabilidad es ≥ 25 % (ya ocurre hoy) | Ya se gradúa solo. |
| Fragua (repaso de falladas) | 2 | ≥ 5 preguntas distintas falladas | Nada que forjar antes. Pronto: corregir errores es lo más rentable. |
| Balanza del Aduanero (errores seguros) | 2 | ≥ 30 respuestas y ≥ 1 error seguro | Los errores con alta confianza son los que mejor se corrigen con feedback (hipercorrección). No tiene sentido retrasarlo. |
| Torre del Sabio (Grimorio) | 3 | cobertura global ≥ 15 % | Un listado de plazos y mayorías sin haber pisado los temas es releer, técnica de baja utilidad. |
| Caracola del Juglar (audio) | 3 | ≥ 1 tema firme | Escuchar preguntas y respuestas rinde cuando ya hay algo que fijar. |
| Taller del Mosaico (tarjetas de huecos) | 3 | ≥ 2 temas con cobertura ≥ 50 % | Rellenar texto literal presupone haber leído el tema. |
| Garita del Inspector | 4 | ≥ 3 temas firmes | Auditar contra el artículo exige conocer la materia. |
| Portal del guardián de un bloque (Prueba del guardián) | 4 | cobertura de ese bloque ≥ 60 % | Examen de bloque con penalización: antes mide azar. |
| Salón de los Espejos (duelo de gemelos) | 5 | ≥ 4 temas firmes repartidos en ≥ 2 bloques | Discriminar plazos u órganos parecidos solo sirve si se conoce cada uno. |
| Sala del Caso (supuesto práctico) | 5 | ≥ 4 temas firmes | El supuesto es sin textos legales. |
| Coliseo: simulacro por ejercicio y Mesa de pergamino (en papel) | 5 | cobertura global ≥ 35 % | Con menos, la nota es ruido y desmotiva. Ver válvula (1.3). |
| Campanario de las Tormentas (relámpago 60 s) | 7 | dominio global ≥ 40 % | Entrena fluidez; sin base es adivinar con prisa. Es el modo que más entretiene y menos nota aporta: tapiado tarde no cuesta nada. |

Cada fila se evalúa como `nivel >= nivelMin && hito(m)`; la tabla vive declarativa en `progresion.js` para poder ajustarla y testearla.

Cómo se conecta con tu petición: nivel 1 abre «bloques y temas» y «desarrollo y práctica»; de ahí en adelante se abre al saber más. Si prefieres que el nivel mande literalmente, basta con subir `nivelMin` y quitar los hitos; la tabla lo permite, pero el desbloqueo dejaría de decir «sabes lo suficiente para esto».

### 1.3 Qué no bloquear, qué abrir pronto, válvulas (con evidencia)
- **Repaso espaciado: nunca tapiado.** La práctica espaciada y la práctica de recuerdo son las dos únicas técnicas con utilidad «alta» en la revisión de Dunlosky et al. (2013). Retrasar el repaso no ahorra nada: [Dunlosky et al., 2013, PSPI](https://www.pubmed.gov/26173288/) (resumen en [Duke Scholars](https://scholars.duke.edu/publication/954654)). La separación óptima entre repasos crece con el plazo hasta el examen: [Cepeda et al., 2008](https://pubmed.ncbi.nlm.nih.gov/19076480/). El Pozo está abierto pero vacío: «el Pozo se llena» al empezar a responder.
- **Fragua y Balanza abren pronto** (nivel 2): corregir errores cometidos con alta confianza da más ganancia que corregir los dudosos ([Butterfield y Metcalfe, hipercorrección](https://link.springer.com/article/10.1007/s11409-006-6894-z)). La Balanza ya existe como idea de la propuesta del 12-01; aquí solo cambia su momento de apertura.
- **Simulacros**: la restricción es defendible solo por utilidad de la nota (con 10 % de cobertura el resultado no informa y puede desanimar), no porque la evidencia pida retrasarlos. Probar antes de saber sí puede ayudar a aprender (pretest), pero esa evidencia no la he contrastado hoy y la dejo sin citar. Por eso hay válvulas abajo.
- **Honestidad sobre el gating**: no he encontrado evidencia de que bloquear modos mejore el aprendizaje. Lo que sí hay es que dar elección favorece la autonomía percibida ([meta-análisis de gamificación 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7), efecto global pequeño; [Sailer y Homner 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w), efectos inestables en motivación). Conclusión: el gating vale para **reducir la sobrecarga inicial y marcar un camino**, no para «aprender más». Por eso:
  1. El modo Libre es una opción de primera categoría, no escondida.
  2. Cada lugar tapiado tiene **llave**: botón «Abrir ya» (con `confirmar()`), que guarda `via: "llave"` y no penaliza nada. Si el usuario usa la llave en la mayoría de lugares, el diseño está mal calibrado y la señal es útil (se registra para `informes/anomalias_uso.md`).
  3. **Recta final**: si hay `fechaExamen` y quedan ≤ 45 días, todo se abre (banner «Recta final: todo abierto»). Es dinámico (no se guarda). Si no hay fecha, no hay válvula automática.
  4. Los modos de solo lectura (mapa, árbol, observatorio, tablón) nunca se bloquean.
- **Puntos de entrada**: el gating debe aplicarse en un único `puedeEntrar(ctx, id)` usado por `ejecutar()` de `mundovista.js`, la lista plana `estudiar()` (la de `modo(...)`), el router (`#duelo`, `#grimorio`, `#inspector`, `#audio`, `#papel`, `#scriptorium`, `iniciarSesion` de `tarjetas`, `relampago`, `simulacro`, `practico`) y el botón de jefe. Si no, la URL por hash lo salta. En la lista plana, el modo bloqueado se ve igual pero con su requisito; no desaparece (para no esconder funciones).

### 1.4 Cómo se ve en Gádir
- **Lugar cerrado = «en obras»**: el edificio se dibuja con un andamio (dos tablones cruzados, `--r-silueta`), sin color de acento (escala de grises por CSS `filter: grayscale(.8)`), con un cartel de madera: «En obras. Se abre con 3 temas firmes (llevas 1)». Sin candados rojos, sin la palabra «bloqueado»: el tono es de construcción, no de prohibición. En la lista plana: texto equivalente.
- **Accesible**: el botón no lleva `disabled` (el lector debe poder leerlo): `aria-disabled="true"` y `aria-label` completo: «Torre del Sabio, Grimorio, en obras. Se abre con el nivel 3 y el 15 % del temario visto: llevas nivel 3 y el 9 %». El estado no depende solo del color.
- **Al tocarlo** se abre una hoja inferior (misma patrón que las hojas de enclave): requisito con barras de progreso por condición, y un botón **«Ir a abrirlo»** que lleva a la acción útil usando lo que ya existe: p. ej. «Te falta 1 tema firme: E06 está a 52 % de 60 %» con botón «Entrenar E06» (sesión de tema normal). Segundo botón pequeño: «Abrir ya (llave)». Cumple el 2 toques.
- **Ceremonia de apertura** (breve, nunca en mitad de una sesión): al terminar la sesión (en el resumen) o al volver al inicio, una hoja de 3 pasos: caen los tablones (0,3 s), se enciende el farol del edificio (0,3 s), texto de una línea («La Torre del Sabio abre sus puertas: Grimorio») con botones «Visitar» y «Luego». Si hay varias aperturas, se encola la primera y las demás van en un `toast`. Con `prefers-reduced-motion` o intensidad Mínima: estática y sin pasos. Se guarda en Trofeos. La primera gota del Pozo es la ceremonia más pequeña: el cubo sube una gota (sin hoja, `toast`).
- Región completa («Sello del guardián») ya existe en el concepto; aquí solo se añade que el portal de un bloque con cobertura < 60 % aparece en obras.

### 1.5 Pantalla de elección (primer arranque)
Dos tarjetas a pantalla completa en móvil, una bajo otra:
- **Aventura (recomendado si empiezas)**: «Gádir se abre a medida que sabes más. Desde el principio tienes todos los temas, todos los bloques y la escritura».
- **Libre**: «Todo abierto desde el primer minuto. Para quien ya lleva un tiempo estudiando».
Línea común: «Puedes cambiar cuando quieras en Ajustes. No pierdes progreso».

### 1.6 Datos y módulos
- Nuevos campos (con `fusionarDefecto`): `perfil.modoPartida` (`"aventura"|"libre"`), `perfil.modoElegido` (bool), `perfil.desbloqueos` (`{id: {t, via}}`, `via`: `"hito"|"llave"|"reconocido"`).
- Módulo puro `app/js/progresion.js`: `REQUISITOS` (tabla declarativa), `metricas(estado, arbol, ahora)`, `evaluar(req, m)` devolviendo `{cumplido, progreso, falta}`, `estadoLugares(estado, m, ahora)`, `aperturasNuevas(estado, m, ahora)` (muta `desbloqueos` y devuelve la cola de ceremonias), `cambiarModo(estado, modo, m, ahora)`.
- Esfuerzo: M (módulo S, vistas y router M, ceremonia S, tests S). Impacto: medio-alto en orientación inicial; bajo en nota por sí mismo. Encaje: total con `mundo.edificios()` (los ids ya existen).

---------------------------------------------------------------------
## 2. Árbol de habilidades = lo que de verdad sabes

### 2.1 Qué mide cada magnitud (tres, separadas)
| Magnitud | Pregunta que responde | Cómo cambia | Unidad |
|---|---|---|---|
| **Dominio** (hoy) | Si hoy te saliera una pregunta de este tema del banco, ¿cuánto acertarías? | Baja con el tiempo sin repasar; sube al repasar; baja de golpe tras un fallo | fracción 0-1 (≥ azar) |
| **Solidez** | ¿Cuánto aguantas sin repasar? | Sube con cada repaso bien espaciado | días (mediana de la estabilidad S del FSRS) |
| **Cobertura** | ¿Cuánto has visto? | Solo sube | fracción vistas/total |

La proyección («si no repasas, a 7 y 30 días») es el dominio evaluado en `ahora + Δ`. Es lo que enseña con claridad que el árbol es honesto: un mapa que solo sube miente.

### 2.2 Dominio por tema (modelo)
Modelo estándar «sabe o adivina» para tests de opción múltiple: con probabilidad `R` recuerdas y aciertas; si no, aciertas por azar `g = 1/opciones`.

Para cada pregunta vista `i` del tema (solo preguntas, no tarjetas), a fecha `t`:
```
R_i   = recuerdo(dias(t - fs_i.ultimo), fs_i.S)     // FSRS tal cual (decae con el tiempo)
si ultimo_i.ok === false:   R_i *= phiFallo         // 0.40: fallaste la última vez
si no si ultimo_i.dudo:     R_i *= phiDudo          // 0.85: acertaste dudando
p_i   = g + (1 - g) * R_i
```
`phiFallo` corrige el hallazgo 1: FSRS dice 100 % justo tras fallar. `phiDudo` es solo un recorte suave (el FSRS ya la trata como «Difícil»). Son parámetros calibrables (2.6).

Para el tema, con `N` preguntas en el banco, `n` vistas:
```
m      = n ? media(p_i) : g                         // lo medido, sin encoger
mEnc   = (n*m + K*g) / (n + K)                      // K=4: pocos datos se parecen al azar
pNueva = g + tau * (mEnc - g)                       // tau=0.70: transferencia a preguntas no vistas
cob    = N ? n / N : 0
dominio = cob * m + (1 - cob) * pNueva              // fracción esperada de preguntas del tema acertadas HOY
examen  = pNueva                                    // saber esperado en una pregunta NUEVA (el examen trae nuevas)
solidez = mediana(S_i de las vistas)  (días)
fiabilidad = n / (n + K)                            // para atenuar hojas con pocos datos
```
Notas de diseño:
- `dominio` es lo pedido (fracción esperada del tema acertada hoy). Cuando `cob → 1`, tiende a `m`, que puede incluir memoria de preguntas concretas. Por eso hay `examen`: la nota proyectada y `notaEstimada` deben usar `examen`. La hoja del árbol muestra `dominio` y, en la hoja de detalle, «con preguntas nuevas: X %». Decisión abierta para el usuario: si quiere que la hoja muestre `examen` por defecto (más duro, más fiel al día del examen). Mi recomendación: dominio en la hoja, examen en la nota.
- `tau` se aprende de los datos: las primeras respuestas a preguntas nunca vistas del tema son un experimento natural de transferencia (2.6).
- Los fallos recientes están corregidos por `phiFallo` a nivel de pregunta; no hace falta un parche aparte a nivel de tema.
- Preguntas de caso (`caso`) y tarjetas: las tarjetas (huecos literales) quedan fuera del dominio de test; `estadisticasTemas` hoy las cuenta en `total`. El módulo nuevo filtra `tipo !== "tarjeta"`. Medir «literal» (tarjetas) como cuarta magnitud opcional es posible, pero no se recomienda mostrarla ahora.

### 2.3 Proyección y valor del repaso
```
dominioEn(tema, dias)   = dominioTema(..., t = ahora + dias*DIA)       // mismo código
proy7, proy30           = dominioEn(7), dominioEn(30)
olvidoEn(tema, umbral)  = bisección del menor Δ en [0, 365] con dominioEn(Δ) < umbral
conRepasoHoy(tema)      = dominioTema con R_i = max(R_i, 0.9) y sin phi, para i con proximo <= ahora
```
Con `conRepasoHoy - dominio` se puede decir «limpiar el Pozo hoy suma +X puntos al árbol». Es información de lectura; el repaso en sí lo decide el FSRS de siempre.

### 2.4 Agregación por bloque y convocatoria
Peso de examen por tema, `w_t`:
```
f_t  = nº de preguntas oficiales (origen === "oficial") del banco con ese tema en esta convocatoria
w_t  = (f_t + a) / Σ_u (f_u + a)         // a = 1 (suavizado de Laplace)
si no hay oficiales con tema: w_t = 1/#temas
// si el ejercicio solo cubre un grupo (p. ej. «especificos» en dipucadiz_aux_44), se renormaliza dentro de ese grupo
```
Esto sustituye al `pesoTema` actual para ponderar (que queda para `prioridades`, sin cambiar). Importante: los pesos oficiales vienen de convocatorias pasadas del mismo cuerpo; documentarlo en la tarjeta («peso estimado por los exámenes oficiales del banco»).
```
dominioBloque   = Σ_{t en bloque} w_t * dominio_t / Σ w_t
coberturaGlobal = Σ w_t * cob_t
dominioGlobal   = Σ w_t * dominio_t
solidezGlobal   = mediana de S de todas las preguntas vistas (no media de medianas)
notaEstimada(ej): se mantiene la fórmula actual con p = examen_t (en lugar de pAcierto) y los pesos w_t restringidos al alcance del ejercicio.
```
`notaEstimada` conserva su cálculo de blancos y desviación; solo cambia de dónde saca `p`. Se añade una propiedad `pExamen` a las estadísticas y `notaEstimada` la usa si existe (compatible hacia atrás).

### 2.5 Forma del árbol: «El Ficus de Gádir»
Metáfora local: el ficus gigante de la Alameda Apodaca y de la plaza de la Candelaria, con raíces aéreas. Encaja con el mundo (árbol que da sombra, mirador de Gádir) y con el tono luminoso.
- **Tronco** = la convocatoria. Grosor = cobertura global. Debajo, el texto de tres cifras: dominio, solidez, cobertura.
- **Ramas principales** = los bloques (en el orden del temario, igual que las regiones). Color de la rama = `--r-acento` de su región. Grosor = suma de `w_t` (lo que pesan en el examen).
- **Hojas** = temas (una por tema, 44 px táctiles en cuadrícula de 5 por fila para los 13 temas de procedimiento). Relleno = dominio. Contorno discontinuo = parte no vista (cobertura). Sin datos suficientes (< 3 vistas): yema cerrada, no se dibuja un porcentaje.
- **Flores** = solidez del tema: una flor si la solidez ≥ 21 días, dos si ≥ 90 días, ninguna si menos. Es la parte «a prueba de olvido».
- **Marchitamiento**: una hoja se inclina y se tiñe de ocre cuando `proy7 - dominio < -0,05`. Es la señal de «esto se te olvida». Sin rojo.
- **Raíces** (debajo del tronco) = solidez por bloque (longitud ∝ log de los días). «Raíces hondas aguantan la sequía».
- **Control «Pasar el tiempo»**: tres botones `Hoy | +7 días | +30 días`. Al pulsar, las hojas se recolorean según `dominioEn(Δ)` (sin animación continua). Es la proyección hecha visible.
- **Modo noche** = constelación: mismo dato, las hojas son estrellas (brillo = dominio, aro = cobertura, tamaño = peso). Cambia la capa de dibujo, no el cálculo.
- **Vista lista alternativa** (tabla accesible, ordenable): código, título, dominio, +7 d, +30 d, solidez, cobertura, botón «Entrenar». Siempre disponible; es la vista de referencia si el SVG falla.
- Accesibilidad: cada hoja es un `<button>` con etiqueta completa: «E06, Iniciación, registros y plazos. Dominio 62 %. En 7 días bajará al 55 %. Aguanta 12 días sin repasar. 18 de 40 preguntas vistas». Orden de tabulación = orden del temario.
- Al tocar una hoja: la hoja del enclave existente (`Visitar`, `Galería`, `Runas`, `Tribunal`) más una línea con la proyección.
- Vive en el Atlas (hoy `#ramas`): arriba el árbol, debajo el radar (se mantiene como resumen) y las tarjetas actuales. Rendimiento: un solo SVG, ≤ 150 nodos (40 hojas, 7 ramas, 2 flores máximo cada una, raíces).

### 2.6 ¿Sustituir o convivir con la maestría actual?
Recomendación en dos pasos:
1. **Convivir** (fase 1). `dominio.js` es nuevo; `estadisticasTemas` añade `dominio`, `examen`, `solidez` sin quitar `maestria`. El árbol y los desbloqueos usan solo `dominio`. `NIVELES` (Novato...Maestro), la radar y las prioridades siguen con `maestria`.
2. **Sustituir** (fase 2), si el backtest lo respalda: `maestria := dominio`, reescalando `NIVELES` a umbrales sobre probabilidad (por ejemplo 0,45 / 0,60 / 0,75 / 0,88) y los `poder` de `rpg.js` (`(media - azar)/(1 - azar)` ya está normalizado respecto al azar, vale tal cual). `prioridades` pasa a usar `peso*(1 - dominio)`. Se conserva el nombre `maestria` en las firmas para no romper `liga.js`, logros y tests.
Criterio de sustitución: ver validación.

Qué cambia frente a la maestría:
| Aspecto | Maestría actual | Dominio |
|---|---|---|
| Significado | índice mezclado | probabilidad de acertar |
| Efecto del tiempo | casi nulo en el acierto; solo `ret` decae | decae por pregunta con el FSRS |
| Tras un fallo | `ret` sube a 1 | se multiplica por 0,40 |
| Cobertura | suma 0,2 aunque falles | entra como mezcla con prior de preguntas nuevas |
| Proyectable | no | sí (+7, +30 días) |
| Validable contra aciertos futuros | no con sentido | sí (Brier, calibración) |

### 2.7 Validación: calibración contra las respuestas siguientes
Como `repasar(estado, nota, ahora)` es determinista y `intentos` (con `t`, `ok`, `dudo`) se guarda completo y sin tope, se puede **reproducir toda la historia** sin añadir campos al estado:
```
backtest(intentos, items, convId, g, par):
  fs = {}; ult = Map(); filas = []
  para cada intento it en orden de t, con it.ok !== null:
     previo = fs[it.id]
     si previo:  p = pVista(previo, ult.get(it.id), it.t, g, par); tipo = (it.t >= previo.proximo) ? "vencida" : "adelantada"
     si no:      p = pNueva(tema de it con el estado reconstruido en it.t); tipo = "primera"
     filas.push({ p, y: it.ok ? 1 : 0, tipo, t: it.t })
     fs[it.id] = repasar(previo, notaDesde(it), it.t); ult.set(it.id, it)
  devolver { brier, logloss, auc, tablaCalibracion(10 deciles: p media vs acierto observado), porTipo }
```
- Se evalúa por tipo (`vencida`, `adelantada`, `primera`) porque el FSRS programa repasos cerca del 90 %: mezclar los tipos sesga.
- **Línea base** a batir: `pAcierto` actual (acierto reciente encogido). Criterio de sustitución: menor Brier que la línea base, pendiente de calibración en [0,8; 1,2] y ≥ 300 respuestas. Si no, se queda el modo «convivir».
- **Ajuste de parámetros** (`ajustarParametros(filas)`): búsqueda en rejilla de `phiFallo` ∈ {0,25..0,7}, `phiDudo` ∈ {0,7..1}, `tau` ∈ {0,4..0,9} que minimiza el log-loss, con un a priori que tira hacia los valores por defecto cuando hay pocas filas (mínimo 150 para tocar `phiFallo`, 60 `primera` para tocar `tau`). Se guarda en `perfil.paramsDominio` (campo opcional). Corre bajo demanda (botón en Observatorio) o al abrir el árbol si ha pasado una semana, no en cada render.
- **Visible para el usuario**: una línea en el árbol, «El árbol acertó el 78 % de las veces que predijo ≥ 70 %» (solo con ≥ 100 respuestas evaluadas). Es la prueba de que no es decoración; también sirve para ti de aviso si el modelo falla.
- **Limitaciones honestas**: `diferido` y los modos sin penalización pueden alterar `ok`; las respuestas con «Dudo» mezclan duda y acierto; los parámetros por defecto del FSRS no están ajustados a este usuario; el banco generado y el oficial pueden diferir en dificultad.

### 2.8 Módulo puro y pruebas
Archivo `app/js/dominio.js` (sin DOM, `ahora` inyectable), funciones: `ultimos`, `pVista`, `dominioTema`, `dominioEn`, `olvidoEn`, `conRepasoHoy`, `pesosExamen`, `agregar`, `arbol(conv, items, estado, ahora)` (devuelve bloques → temas con las tres magnitudes y proyecciones), `backtest`, `ajustarParametros`. Pruebas mínimas en `tests/logica.test.mjs`:
1. Sin datos: dominio = azar; con 1 pregunta vista bien: apenas por encima del azar.
2. Tras un fallo, el dominio baja respecto a antes (corrige el fallo de FSRS a 100 %).
3. Monotonía: sin repasar, `dominioEn(30) <= dominioEn(7) <= dominio`.
4. Un repaso bien hecho sube la solidez (mediana de S) y no baja el dominio.
5. Cobertura 100 % con `m` alta: `dominio >= examen`.
6. Pesos: sin oficiales → planos; con oficiales suman 1.
7. `backtest` de una historia sintética con respuestas generadas por el propio modelo: Brier cercano al teórico y pendiente ≈ 1.
8. Reproducción: el `fs` reconstruido coincide con `estado.fsrs` (comprueba que `repasar` replica el estado real).
Esfuerzo: M. Impacto: alto (es la base para desbloqueos, árbol, nota, marchitamiento y crónica). Encaje: total con el hecho de que el estado ya contiene todo lo necesario.

---------------------------------------------------------------------
## 3. Ideas nuevas (6)

### 3.1 Marchitamiento y misión de rescate («riego de la mañana»)
- **Qué**: las hojas con `proy7 - dominio < -0,05` se marchitan; una misión diaria opcional «Riega las 3 hojas más secas» abre una sesión de tema normal (el modo `tema` existente) sobre ellas. No cambia qué pregunta sale; solo recomienda a dónde ir. En el Campamento, el pozo muestra «Hoy se secan: E06, E04, C07».
- **Base**: el repaso a tiempo se aprovecha mejor que el tardío ([Cepeda et al., 2008](https://pubmed.ncbi.nlm.nih.gov/19076480/)); la práctica de recuerdo y la distribuida son de utilidad alta ([Dunlosky et al., 2013](https://www.pubmed.gov/26173288/)). Para el estudio de mañanas, el pozo o la misión se presentan al abrir la app.
- **Cuidado**: nada de «vuelve o pierdes X»; la racha no se toca; sin rojo ni sonidos. Si el usuario pospone, la hoja solo se queda marchita sin penalización (ya lo dice el concepto del mundo).
- **Coste**: S-M (`dominioEn`, una misión en `misiones.js` y un cartel en el Campamento). **Beneficio**: alto: da a la cola de FSRS una cara visible y una meta que no es «cantidad».

### 3.2 Calibración de la confianza y decisión de blancos
- **Qué**: panel en el Observatorio: «Cuando marcas seguro aciertas el 91 %; cuando marcas Dudo, el 58 %» y «Dejarías en blanco tales temas». Se calcula con `intentos` (campo `dudo`) por tema y global. Recomienda cuándo contestar según la penalización de cada convocatoria: con `acierto 0,20`, `error -0,075` (aux_44 según bases) el punto de equilibrio es p ≈ 0,27, mayor que el azar de 4 opciones (0,25): un test a ciegas pierde puntos, y solo compensa contestar si has descartado al menos una opción. Con `-0,05` (dipucadiz_admin) el equilibrio es 0,20 y siempre compensa contestar.
- **Base**: errores con alta confianza se corrigen más con feedback ([Butterfield y Metcalfe](https://link.springer.com/article/10.1007/s11409-006-6894-z)); los modelos del aprendiz abiertos que enseñan el acuerdo entre confianza y rendimiento ayudan a la monitorización del conocimiento (hallazgos de estudios individuales, no un meta-análisis: [síntesis 2025 de 26 estudios](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2025.1760183/full)).
- **Datos**: `intentos[].dudo`, `ok`, `resp` y `config` de puntuación. Sin campos nuevos.
- **Coste**: S. **Beneficio**: alto y directo en la nota del test con penalización; no entretiene, sirve.

### 3.3 Crónica del árbol (serie temporal del dominio)
- **Qué**: gráfico de líneas con el dominio global de los últimos 60 días (y por bloque), reconstruido con la misma repetición del historial que usa `backtest`. Muestra las bajadas por no repasar y las subidas por estudiar; «ganancia neta de la semana».
- **Base**: ver el progreso real y sus fluctuaciones es lo que hace útil un modelo del aprendiz abierto ([síntesis 2025 sobre OLM](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2025.1760183/full)); además es la mejor defensa contra el efecto novedad de la gamificación, porque el valor está en la información ([Sailer y Homner 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w)).
- **Coste**: S-M (reutiliza `dominioTema` con `t` pasado; un SVG de líneas). **Beneficio**: medio-alto: honestidad y motivación sin trucos.

### 3.4 Anillos del tronco (prestigio sin reinicio): las vueltas del temario
- **Qué**: cada vez que un tema pasa de «flojo» a «firme y sólido» (dominio ≥ 0,60 y solidez ≥ 21 días) y se mantiene 14 días, suma un anillo en el corte del tronco y en la hoja. Un opositor real habla de «primera vuelta, segunda vuelta, repaso final»; esto lo refleja sin reiniciar datos ni borrar nada. «Vuelta 2» de un bloque = todos sus temas con anillo.
- **Base**: ciclos de reestudio espaciados ([Dunlosky et al., 2013](https://www.pubmed.gov/26173288/)); la idea de «anillos» como medida de constancia no tiene base empírica propia: es presentación, no técnica.
- **Datos**: se deriva del historial reconstruido; nuevo campo opcional `perfil.anillos` para no recalcular. **Coste**: M. **Beneficio**: medio (adherencia y lectura del progreso). Si no mejora el uso medido, se descarta.

### 3.5 Estaciones del opositor
- **Qué**: la fecha del examen reparte la preparación en tres estaciones que cambian el aspecto del ficus y las sugerencias del «Continuar»: **Siembra** (> 120 días: cobertura primero), **Crecimiento** (120-45 días: dominio y solidez) y **Cosecha** (≤ 45 días: simulacros, todo abierto, repaso final). La estación Cosecha es la válvula de la parte 1. Complementa, no repite, la idea 7 del 12-01 (calendario de espaciado con fecha tope).
- **Base**: el intervalo óptimo entre repasos depende del tiempo que falta ([Cepeda et al., 2008](https://pubmed.ncbi.nlm.nih.gov/19076480/)). La cosmética estacional frena la caída por novedad (≈ 4 semanas en la literatura, [Sailer y Homner 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w)), pero no mejora el recuerdo por sí misma: es presentación.
- **Coste**: S. **Beneficio**: bajo-medio; vale sobre todo por la válvula y por el texto «hoy toca esto».

### 3.6 Sello vivo del guardián
- **Qué**: el Sello de una región (hoy se gana al aprobar la Prueba del guardián) se «empaña» si el dominio ponderado de esa rama cae por debajo de 0,55 (se pule repasando; no se pierde). Evita que un aprobado puntual haga de insignia permanente. No cambia el examen del jefe ni su nota.
- **Base**: premiar la retención y no la cantidad, como ya pide el concepto del mundo (riesgo «gamificar el comportamiento equivocado»); base indirecta en práctica distribuida ([Dunlosky et al., 2013](https://www.pubmed.gov/26173288/)).
- **Coste**: S. **Beneficio**: medio; alinea el trofeo con el saber real.

### Qué NO añadiría (entretiene pero no mejora recuerdo ni nota)
- Más animación en el árbol o fuegos artificiales en las aperturas: el valor está en la información de progreso (cuando la novedad pase, queda el dato).
- Rankings en la Muralla que usen el dominio: expone al usuario y puede desincentivar el repaso (no he visto datos; riesgo a observar con `anomalias_uso`).
- Monedas o puntos por abrir lugares: el XP por acertar ya premia recordar.

---------------------------------------------------------------------
## 4. Entregable por fases y esfuerzo

| Fase | Contenido | Esfuerzo | Riesgo |
|---|---|---|---|
| 1 | `dominio.js` + 8 tests + backtest (consola o botón en Observatorio) | M | bajo (solo lectura) |
| 2 | Vista del Árbol en el Atlas (SVG + lista accesible + «pasar el tiempo») y `notaEstimada` con `pExamen` opcional | M | medio (SVG móvil) |
| 3 | `progresion.js`, elección de modo, `puedeEntrar` en router, lista y mundo | M | medio (hay que cubrir todos los puntos de entrada) |
| 4 | Edificios en obras, hoja de requisito y ceremonia de apertura | S-M | bajo |
| 5 | Ideas 3.1 y 3.2 primero; 3.3 después; 3.4-3.6 solo si el uso lo pide | S cada una | bajo |

Cambios de estado (todos con `fusionarDefecto`, sin renombrar nada): `perfil.modoPartida`, `perfil.modoElegido`, `perfil.desbloqueos`, `perfil.paramsDominio` (opcional), `perfil.anillos` (opcional). Subir `VERSION` en `sw.js` y añadir `dominio.js`, `progresion.js` y la vista nueva a la caché. Prueba E2E: elegir Aventura, ver un edificio en obras, abrir su hoja, cambiar a Libre en Ajustes y ver todo abierto; árbol a 390 px con la proyección +30 días.

Dudas abiertas para el usuario:
1. ¿La hoja del árbol muestra `dominio` (banco) o `examen` (preguntas nuevas)? Recomendado: dominio en la hoja, examen en la nota.
2. ¿Los umbrales de la tabla (15 %, 35 %, 3 y 4 temas firmes) se ajustan tras probar con el banco real? Hay que fijarlos con datos de tu ritmo.
3. ¿La llave por lugar se queda o solo se admite el modo Libre? Recomendado: las dos.
4. ¿Aplicar el peso de examen oficial por defecto o dejarlo plano hasta que haya suficientes preguntas oficiales por tema? Recomendado: oficial con suavizado.

## Fuentes
- [Dunlosky et al. (2013), PSPI, vía PubMed](https://www.pubmed.gov/26173288/) · [Duke Scholars](https://scholars.duke.edu/publication/954654)
- [Cepeda et al. (2008), espaciado y plazo óptimo](https://pubmed.ncbi.nlm.nih.gov/19076480/)
- [Butterfield y Metcalfe (2006), corrección de errores con alta confianza](https://link.springer.com/article/10.1007/s11409-006-6894-z)
- [Meta-análisis de gamificación y autonomía (2023)](https://link.springer.com/article/10.1007/s11423-023-10337-7) · [Sailer y Homner (2020)](https://link.springer.com/article/10.1007/s10648-019-09498-w)
- [Síntesis de modelos abiertos del aprendiz (2025)](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2025.1760183/full)
- Sin enlace contrastado y dejado sin afirmar: efecto de «pretest» y transferencia de práctica a condiciones de examen.
