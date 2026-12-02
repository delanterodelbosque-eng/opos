# Gádir · el mundo de estudio (concepto)

Documento para el agente **disenador** (critica y construye). Autor: diseñador de experiencia de aprendizaje. Solo propone; no hay código.
Base leída: `app/DISENO.md`, `vistas.js` (inicio, estudiar, mapaVista, botonMazmorra, botonJefe), `config/convocatorias/dipucadiz_admin.yaml` (bloques y temas reales).

Principio rector: **el mundo es una capa de navegación y de progreso, no de contenido.** Cambia dónde pulsas y cómo ves tu avance; no cambia qué se pregunta ni cómo se lee. Si una pieza del mundo no ayuda a elegir, orientarse, ver progreso o volver mañana, sobra.

---

## 1. El mundo

**Nombre: Gádir** (nombre fenicio de Cádiz). El reino entero se llama **Las Tierras de Gádir**; su capital-puerto se llama **Gádir** a secas.

**Premisa (3 frases).** El Concejo de Gádir busca un nuevo Escribano Mayor y convoca la Gran Prueba, que se celebra el día del examen (la cuenta atrás es «la Luna de la Prueba»). Para presentarte debes recorrer las siete regiones del reino, donde cada enclave guarda un saber (un tema) y cada guardián te cede su Sello cuando demuestras que lo dominas. Tu casa es el Campamento a las afueras de Gádir y tu compañero es la Lámpara de la memoria, que se enciende con lo que repasas.

**Por qué funciona para opositar.** El opositor ya vive una «ruta» (temario por bloques, un examen con fecha, un tribunal). El mundo solo le pone paisaje a esa ruta: regiones = bloques, enclaves = temas, Gran Prueba = examen, Sello del guardián = jefe de bloque.

**Tono «aventura luminosa».** Luz diurna, colores vivos, formas redondeadas, bichos y guardianes simpáticos (golem, pulpo, ciervo, dragón de río…). Cero sangre, cero muerte, cero monstruos amenazantes. El fallo nunca es «derrota»: es «la niebla vuelve a ese rincón» o «la lámpara baja». Hay modo noche (ya existe el tema oscuro: «noche de aventura»), con cielos azul marino y las mismas siluetas; nunca una estética «mazmorra oscura».
Textos: humor suave y breve, nada épico largo. Máximo una frase de ambientación por pantalla.

---

## 2. Mapa del mundo: las 7 regiones

Orden del recorrido = orden del temario (de arriba abajo en el mapa vertical). Los bloques y sus temas son los de `bloques:` de cada convocatoria; el mundo no inventa agrupaciones.

| # | Bloque (clave) | Región | Bioma | Por qué ese bioma encaja |
|---|---|---|---|---|
| 1 | constitucional ⚖️ (C01-C03) | **Cordillera de los Cimientos** | Alta montaña de granito con nieve y un pico central | La Constitución es lo que sostiene todo lo demás: se sube una vez y desde arriba se ve el resto. Los tres temas son tres picos (Constitución, Corona/Cortes, Gobierno/Poder Judicial). |
| 2 | territorial 🏛️ (C04-C09) | **Archipiélago de los Niveles** | Islas turquesa unidas por puentes y faros | Estado, Comunidad, Provincia, Municipio y entidades menores son niveles que se contienen unos a otros: islas cada vez más pequeñas, conectadas. El mar da luz y variedad. |
| 3 | ciudadania 🤝 (C10-C12: hacienda general, prevención, igualdad) | **Valle de la Convivencia** | Pradera con flores, molino, casco de obra y balanza de plaza | Es el bloque «de las personas y el dinero común»: prados abiertos y gente. Prevención de riesgos = señales y cascos del camino, igualdad = la balanza de la plaza, hacienda = el molino-granero común. |
| 4 | procedimiento 📜 (E01-E12, E21: 13 temas) | **Río de las Esclusas** | Río navegable con esclusas y compuertas | El procedimiento es un flujo por fases con compuertas (iniciación → ordenación e instrucción → terminación → recursos) y con plazos que son niveles de agua. El río da orden de lectura natural. Es el bloque más grande, por eso tiene la región más alta. |
| 5 | gestion_local 💶 (E13-E15, E20, E22-E24) | **Puerto de las Salinas** | Puerto con muelles, almacenes, salinas rosadas y barcos | Contratos, bienes, presupuesto, tributos y subvenciones: comercio, almacén, cuentas anuales. Las salinas son Cádiz de verdad y dan color distinto al azul-verde de las demás. |
| 6 | empleo 👔 (E16-E19) | **Selva del Escalafón** | Jungla con árboles muy altos, puentes colgantes y lianas | Carrera profesional = trepar: copas por grupos y subgrupos, lianas de provisión y movilidad, puentes de situaciones administrativas. La jungla pedida por el usuario encaja aquí con sentido. |
| 7 | documentacion 💻 (E25-E28) | **Cuevas de Cristal** | Cueva luminosa de cristales violeta y turquesa, con raíles de luz | Archivo, datos, ofimática, transparencia: información que se guarda, se protege y se enseña. Cristales = datos, galerías = archivo, vitrinas iluminadas = transparencia. Luminosa, no oscura. |

### Paleta por bioma (modo claro; hex)
Cada región define 5 variables CSS en un `data-region` (`--r-cielo`, `--r-suelo`, `--r-silueta`, `--r-luz`, `--r-acento`). `--r-acento` admite texto blanco ≥ 4,5:1 (calculado a ojo, el diseñador debe medirlo).

| Región | `--r-cielo` | `--r-suelo` | `--r-silueta` | `--r-luz` | `--r-acento` |
|---|---|---|---|---|---|
| Cordillera de los Cimientos | `#cfe0ff` | `#8aa0c8` | `#6b7fa8` (nieve `#ffffff`) | `#fff3b0` | `#3f5a99` |
| Archipiélago de los Niveles | `#c8f1f4` | `#f4dfaa` (arena) | `#35b5c4` (mar) | `#fff3b0` | `#0b7f8c` (ya es el de «Mapa») |
| Valle de la Convivencia | `#e3f6d6` | `#8fd16f` | `#5fb04a` | `#ffd166` (flores) | `#2f7d32` |
| Río de las Esclusas | `#d6e8ff` | `#5fbf8f` (orilla) | `#4f9cf5` (agua) | `#ffe08a` | `#1d5fbf` |
| Puerto de las Salinas | `#ffe9cf` | `#fff7ef` (sal) | `#f4a7b9` (salina rosada) | `#ffd166` | `#b0491f` |
| Selva del Escalafón | `#d9f7e1` | `#2fa35b` | `#1b6b3f` | `#ff7aa8` (flores) | `#1b6b3f` |
| Cuevas de Cristal | `#e6dcff` | `#5b4bb8` | `#7ee7f0` (cristal) | `#fff3b0` | `#7c3aed` (ya es el de «Estadísticas») |

Modo noche: no se redefinen siete paletas. Regla: `--r-cielo` pasa a `color-mix(in srgb, var(--r-acento) 35%, #121633)`, `--r-suelo` y `--r-silueta` al 70 % de luminosidad, `--r-luz` se mantiene (las luces destacan). El diseñador puede ajustar.

Zonas de neutral: Campamento `#ffd8a8` / hoguera `#ff9f43`; Gádir (ciudad) arenisca `#f2e3c0` con tejados `#4361ee`.

### Cómo se ve tu dominio en el paisaje
Dos señales independientes, porque miden cosas distintas (los datos ya existen en `ctx.stats()`):

1. **Niebla = lo no visto (cobertura).** Reutiliza `niebla(vistos,total)`: una capa de 2-4 nubes SVG (óvalos blancos `#ffffff` a opacidad 0,85 / 0,55 / 0,25) sobre el enclave. `inexplorado`: nube densa y enclave en silueta gris (solo contorno). `niebla (<40 %)`: nube clara. `bruma (40-80 %)`: velo ligero. `despejado (≥80 %)`: sin nube.
2. **Edificación y vegetación = maestría (`nivel` n0-n5).** El enclave «crece»:
   - n0 solo el solar y una estaca con bandera gris
   - n1 tienda o cabaña
   - n2 casa
   - n3 casa con bandera de la región
   - n4 torre/edificio mayor con ventanas
   - n5 faro dorado o árbol florecido (según región), con halo `--oro`
   Alrededor, brotes y flores (círculos pequeños en `--r-luz` y `--r-silueta`) aumentan con `maestria`.
3. **Luz = retención (`ret`).** Un farolillo sobre cada enclave: encendido (halo amarillo) si `ret ≥ 0,7`, tenue si 0,4-0,7, apagado si menos. Es la señal de «esto se te está olvidando, vuelve» sin usar rojo. Con esto el mapa dice dónde ir hoy sin leer números.
4. **Tamaño = `peso`** (importancia en el examen): el enclave mide entre 44 y 60 px de lado visible según el peso, para que el ojo vaya primero a lo que más puntúa.
5. **Región completa:** cuando todos sus enclaves están a ≥ n3, el cielo de la región gana un arcoíris pequeño y se muestra el Sello del guardián.

Importante: no mostrar las tres señales como números en el mapa. El número exacto vive en el panel del enclave (ver §5).

### C1 vs C2
Mismas siete regiones, mismos biomas, mismo Campamento y misma ciudad. La diferencia es solo cuántos enclaves se dibujan: el mapa se genera a partir de `bloquesDe(conv)`, de modo que C2 (menos temas por bloque) tiene regiones más cortas. No se dibujan ranuras vacías ni enclaves «bloqueados»: el que opositora a C2 no debe ver lo que no entra. Si cambia de convocatoria en Ajustes, el mundo se regenera (el progreso de temas comunes se conserva por código de tema, como ya hace `stats()`).

---

## 3. Temas como lugares

**Cada tema es un enclave** (un botón en el mapa) con tres elementos: un tipo de lugar (la forma), un adorno de la región y su estado (niebla, nivel, luz).

### Reglas generales de asignación
1. **Tipo de lugar por función del tema** (no por azar). Cuatro familias, todas con variantes por región:
   - *Norma fundante / estructura de poder* → torre, pico, faro, fortaleza.
   - *Órgano o administración* → casa consistorial, isla con edificio, cabaña con bandera.
   - *Proceso / procedimiento / trámite* → esclusa, puente, muelle, compuerta, embarcadero.
   - *Recurso / dinero / bienes* → almacén, molino, salina, barco, mercado.
   - *Persona / empleo* → árbol, plataforma, cabaña-copa.
   - *Información / dato* → cristal, vitrina, galería.
2. **Escena = región × tipo.** Cada región trae un juego de 4-6 símbolos SVG (`<symbol>`) reutilizables; el tema coge el que toca. Todo lo demás (posición, tamaño, adornos) se calcula.
3. **Variedad estable sin dibujar 40 a mano:** el símbolo se elige por regla de palabra clave del título del tema (tabla corta en `mundo.js`); si no hay coincidencia, por `índice mod nº de símbolos`. Un pequeño desplazamiento (±6 px) y un adorno (flor, roca, farol) se derivan de un hash del código (`C01`, `E04`…), de modo que el mapa se ve igual siempre pero no parece un tablero repetido.
4. **Orden del mapa = orden del temario** dentro de la región. Posiciones en cuadrícula de 4 columnas (80 px de celda) en recorrido serpenteante para que el camino que une los enclaves parezca un sendero natural (ver §5 para el lienzo).
5. **Nombre visible:** el código (`E04`) y un apodo de 1-3 palabras bajo el enclave (solo a ≥ 360 px y solo el código si no cabe). El título oficial completo del tema se ve al abrir el enclave. El apodo lo escribe una tabla en `mundo.js` para los temas del banco y, si falta, se usa el código solo. Nunca inventar un apodo que cambie el significado legal.

### Ejemplos (6-8 temas reales)
| Tema | Región | Lugar | Escena y por qué |
|---|---|---|---|
| C01 La Constitución | Cordillera | **Pico Mayor** con bandera en la cima y un tablón «1978» | Es el cimiento; el pico más alto y centrado de la región. |
| C03 Gobierno y Poder Judicial | Cordillera | **Mirador con dos torres** gemelas | Dos poderes que se miran. |
| C07 La Provincia (Diputación) | Archipiélago | **Isla mediana con casona y faro** | Nivel intermedio; es la Diputación de Cádiz, el faro es su guiño local. |
| C08 El Municipio | Archipiélago | **Isla pequeña con plaza y ayuntamiento** | El nivel más cercano al ciudadano. |
| E04 Invalidez del acto | Río | **Compuerta rota que se repara** | Nulidad y anulabilidad = fallos del acto; lesividad y rectificación = reparar la compuerta. |
| E06 Iniciación, registros y plazos | Río | **Esclusa de entrada con reloj de agua** | Primera esclusa del río y plazos como nivel del agua (alimenta el grimorio). |
| E09 Recursos administrativos | Río | **Embarcadero con barquitas que vuelven río arriba** | Recurrir = remontar. |
| E14 Contratos del sector público | Puerto | **Muelle con barco y balanza de cargas** | Licitar y adjudicar = cargar y descargar con reglas. |
| E22 Presupuesto local | Puerto | **Almacén de salinas con montones por año** | Ciclo anual, fases de ejecución. |
| E17 Provisión, situaciones y régimen disciplinario | Selva | **Puente colgante entre dos copas** | Movilidad = pasar de un árbol a otro. |
| E26 Protección de datos | Cuevas | **Cámara de cristal con candado de luz** | Datos protegidos. |
| E28 Transparencia | Cuevas | **Vitrina de cristal transparente** | Es literalmente transparente. |

### Dentro de cada enclave
Al pulsarlo se abre una **hoja inferior** (no una pantalla): título oficial, nivel, niebla %, `ret` y un cartel de la forma «Visitar» (sesión del tema), «Galería» (mazmorra por tema, hoy `botonMazmorra`), «Runas» (Scriptorium del tema, `#runas/tema`), «Lectura ante el tribunal» (`#tribunal/tema`). Esto cumple el «≤ 2 toques»: mapa → enclave → acción.

### Guardianes y sellos (jefe de bloque)
Al final de cada región hay un **portal con su guardián**, que sustituye a `botonJefe`. Es amistoso (golem de granito, pulpo, ciervo, dragón de río, cangrejo, jaguar, búho de cristal; emoji o SVG simple: 🗿 🐙 🦌 🐉 🦀 🐆 🦉). La «Prueba del guardián» es el examen del bloque con puntuación real; al aprobar, el guardián entrega el **Sello** de la región (se guarda con los logros existentes). Suspenderla no hace nada negativo salvo que la niebla suave sigue en el portal.

---

## 4. Modos como objetos y lugares

Dos sitios, con una regla: **lo que se hace a diario vive en el Campamento (accesible desde el mapa), lo que es herramienta de estudio profundo vive en la ciudad de Gádir, lo que depende de un tema vive en el enclave.**

### Campamento (parte superior del mapa; siempre visible al abrir la app)
| Objeto | Modo | Forma/icono | Significado |
|---|---|---|---|
| **Pozo de la memoria** | Repaso espaciado (FSRS) | Pozo de piedra con cubo, con un número de «gotas» = pendientes | Sacas del pozo lo que se estaba hundiendo en el olvido. Cuantas más gotas, más repaso pendiente. |
| **Hoguera con cofre** | Cofre (guardar partida, `#guardar`) | Cofre junto a una hoguera; punto verde/ámbar/rojo como hoy | Guardas tu equipaje antes de dormir. |
| **Tienda del Capitán** | Objetivo de hoy, racha, cuenta atrás | Tienda con bandera numerada | Resumen del día; la Luna de la Prueba (cuenta atrás) sale como una luna creciente sobre la tienda. |
| **Estandarte de la campaña** | Campaña (capítulo actual) | Bandera clavada en el enclave del capítulo | Marca en el mapa «hoy toca aquí» (también aparece sobre el enclave). |

### Ciudad de Gádir (pestaña propia: un plano de la ciudad con edificios)
| Edificio / objeto | Modo | Forma | Significado |
|---|---|---|---|
| **Coliseo de la Gran Prueba** (arena de arena, con gradas) | Simulacro (cada ejercicio es una puerta; con penalización real) | Anfiteatro arenisca | El día del examen será ahí: ensayo con reglas reales. Es lo más sobrio de la ciudad (sin adornos en la sesión, ver §6). |
| **Sala del Caso** (anexo del Coliseo) | Supuesto práctico | Mesa de piedra con pergamino | Casos con varias preguntas. |
| **Mesa de pergamino** (anexo) | Simulacro en papel | Mesa con pluma | Se imprime y se corrige aquí. |
| **Torre del Sabio** | **Grimorio** (plazos, mayorías, órganos) | Torre alta con libro abierto en la ventana | El libro de consulta, con el artículo. |
| **Salón de los Espejos** (planta baja de la torre) | **Duelo de gemelos** | Dos estatuas idénticas frente a frente | Plazos y órganos parecidos: se comparan como gemelos. |
| **Escribanía del Gremio** | **Scriptorium** (runas, encargos, tribunal) | Casa con pluma y tintero | La prueba escrita. Tres puertas: Runas, Encargos, Tribunal. |
| **Fragua** | Repaso de falladas | Yunque con una pieza | Forjas de nuevo lo que se rompió. |
| **Balanza del Aduanero** | Errores seguros | Balanza inclinada | Lo que pesabas bien y estaba mal; es lo que más resta. |
| **Garita del Inspector** | Inspector (auditar preguntas) | Lupa sobre garita | Revisas el trabajo del banco. |
| **Taller del Mosaico** | Tarjetas de huecos | Mosaico con teselas sueltas | Rellenas la pieza que falta del texto literal. |
| **Campanario de las Tormentas** | Relámpago 60 s | Campanario con rayo y reloj de arena | Rapidez, 60 segundos. |
| **Caracola del Juglar** (o Taberna) | Modo audio | Caracola con ondas | Te lo cuentan mientras caminas. |
| **Tablón del Gremio** (plaza) | Misiones diarias/semanales | Tablón con pergaminos | Encargos del día. |
| **Sala de Trofeos** | Logros | Estantería con copas | Logros y Sellos. |
| **Muralla de Honor** | Liga | Muralla con banderas por posición | La clasificación. |
| **Observatorio** | Estadísticas y estimación de nota | Cúpula con telescopio | Mirar tu rendimiento desde lejos. |
| **Rosa de los Vientos** | Ramas (radar de poder por bloque) | Rosa de 7 puntas | Orientación por bloque. |
| **Taller del Relojero** | Ajustes | Rueda dentada y reloj | Se afina el reloj de la campaña. |

### En el propio mapa del mundo
| Objeto | Modo | Notas |
|---|---|---|
| **Enclave** | Por tema (sesión), Galería (mazmorra), Runas, Tribunal | Ver §3. |
| **Portal del guardián** | Jefe de bloque | Al final de cada región. |
| **«Ruta de la región»** (cartel al inicio de la región) | Por bloque («Todo el bloque») | Un cartel con flecha y el nombre de la región. |
| **Catalejo** (botón del mapa) | Mapa con niebla: ver solo la capa de niebla | Activa/desactiva el dibujo de nubes para contrastar lo no visto; `mapaVista` queda como vista de lista accesible alternativa. |

Reglas: cada metáfora ayuda a entender para qué sirve el modo; los nombres existentes (Grimorio, Scriptorium, Inspector, Duelo de gemelos, Mazmorra) se conservan visibles en la etiqueta de texto para no romper la memoria del usuario. **El nombre de siempre va siempre debajo del icono** (`Pozo · Repaso`).

### Qué NO entra
- Mascotas, tiendas, monedas o cosméticos para vestir: no mejoran recuerdo ni nota. Se descartan en las primeras fases.
- Combate, PvP, sangre, «vidas» que se pierden. El duelo de gemelos y la prueba del guardián son tests, no peleas.
- Eventos de cuenta atrás tipo «vuelve hoy o pierdes X» (mecánica de ansiedad). La racha ya existe; no se amplía.

---

## 5. Navegación

### Inicio = el Mundo
La pantalla de inicio pasa a ser el **mapa de Gádir** (el actual `inicio` se reparte: el resto de tarjetas pasan a un panel plegable arriba). De arriba abajo, en 360 px:

1. **HUD** (ya existe): nivel/XP/racha + 💾.
2. **Franja «Hoy»** (altura 72 px, fija bajo el HUD solo al volver al inicio; después, scroll normal): `🎯 12/30` y una barra, `🌙 Faltan 41 días`, y un botón grande **«Continuar»** que lleva a donde dicen las reglas actuales (pozo vencido si hay > 0 pendientes; si no, capítulo de campaña). Equivale a hoy `camp.actual` + `repaso`.
3. **Fichero de regiones** (chips con 7 iconos, sticky bajo el HUD al hacer scroll): ⚖️🏛️🤝📜💶👔💻; tocar uno hace scroll suave a la región (1 toque).
4. **Campamento** (≈ 170 px): pozo (con gotas), cofre, tienda, estandarte.
5. **Las 7 regiones** una tras otra. Cada región = una banda con su cielo/suelo, un cartel con nombre y bloque, los enclaves y el portal del guardián.
6. **Pie:** puerta de Gádir (acceso a la ciudad) y la novedad normativa (la píldora del día pasa a un cartel en el Campamento: 💊; las novedades normativas, a un pergamino en la Escribanía o en el tablón; no se pierden).

### Lienzo (SVG `viewBox` de 360 de ancho, alto variable)
- Campamento 170 + región 1 (1 fila, ≈ 150) + 2 (2 filas, 230) + 3 (150) + 4 (4 filas, 400) + 5 (2 filas, 230) + 6 (150) + 7 (150) + pie 60 ≈ **1 700 px** de alto, unos 2,5 pantallas.
- Cuadrícula de **4 columnas × 80 px**. Cada enclave: icono visible 44-60 px, **área táctil mínima 64 × 64** (transparente), separación suficiente para no tocar dos a la vez.
- Camino sinuoso (`<path>` con trazo `--r-luz`, 6 px, `stroke-linecap: round`) que une los enclaves en orden; en el río, el camino ES el río y las esclusas son las separaciones entre enclaves.
- Cada banda se separa de la siguiente con una **transición de bioma** (degradado de 24 px y una silueta: la montaña se funde con la costa, etc.).
- Altura de región: `36 (cartel) + filas × 84 + 24 + 36 (portal)`. El código calcula el total; no hay alturas fijas.

### Barra inferior
Cinco huecos, con nombre y color de sección (como hoy, el `--acento` activo):

| Hueco | Icono | Antes | Contenido |
|---|---|---|---|
| **Mundo** | 🗺️ | Inicio | Mapa de Gádir (inicio) |
| **Gádir** | 🏙️ | Estudiar | Plano de la ciudad con todos los edificios-modo, más un «Lista de modos» alternativa (la lista actual de `estudiar()` queda como vista plana accesible) |
| **Tablón** | 📋 | Misiones | Campaña, diarias y logros, ahora ubicados en el Tablón/Trofeos |
| **Atlas** | 🧭 | Ramas | Rosa de los Vientos (radar) + Observatorio (estadísticas) |
| **Muralla** | 🏆 | Liga | Liga |

Ajustes y Cofre se mantienen en el HUD (iconos ⚙️ y 💾) como ahora.

### Llegar a todo en ≤ 2 toques
- **1 toque:** Pozo (repaso), Cofre (guardar), Continuar, chips de región.
- **2 toques:** Mundo → enclave → Visitar/Galería/Runas/Tribunal; Mundo → portal del guardián → empezar; Gádir → cualquier edificio (grimorio, duelo, scriptorium, simulacro, relámpago, tarjetas, audio, inspector, falladas, errores seguros); Tablón; Atlas.
- **Atajo siempre disponible:** botón «⚡ Rápido» en el HUD (mantiene hoy la acción más habitual) o el pozo. No hay ninguna función a 3 toques.
- **Edificios con varias puertas** (Coliseo, Escribanía): el segundo toque abre una hoja con las opciones; el tercero sería empezar. Para no pasar de 2 toques, el edificio abre directamente su opción **más usada** (Coliseo → simulacro del ejercicio 1; Escribanía → Scriptorium principal) y las otras puertas son botones pequeños dentro de la misma hoja con la opción por defecto ya resaltada. Fórmula: toque 1 = edificio, toque 2 = «Empezar» (opción principal) o elegir otra.

### Un día típico en el mundo
1. **7:30, abres en el Campamento.** La tienda dice «Faltan 41 días · 0/30». El pozo tiene 18 gotas. Tocas **Continuar** → entras al repaso espaciado con el paisaje de *Campamento*: sesión de 18 preguntas, cada acierto sube una gota de luz al cubo. (1 toque)
2. **Campaña.** Terminada la sesión el mapa te lleva solo al Río: el estandarte está sobre E06 con la lámpara débil. Pulsas la esclusa → hoja «E06 · Iniciación, registros y plazos» → «Visitar» (2 toques). Sesión de 15 preguntas con la franja del río.
3. **Un hueco de 60 s en el autobús.** Mundo → Campanario (relámpago) o Caracola del Juglar con auriculares.
4. **Tarde.** Plazos que confundes: Gádir → Salón de los Espejos (duelo de gemelos) o Torre del Sabio (grimorio). Se vuelve y se ve que el farolillo de E06 está más brillante.
5. **Sábado: la Gran Prueba de ensayo.** Gádir → Coliseo → «Simulacro ejercicio 1». Sesión sobria (sin franja de paisaje, solo el reloj), igual que el examen. Después, el Observatorio muestra la estimación y el mapa baja la luz de los enclaves que fallaste.
6. **Fin de semana largo:** Portal del guardián del Río: Prueba del guardián. Aprobada, el cielo del Río gana el arcoíris y el Sello pasa a la Sala de Trofeos.
7. **Noche:** 💾 el cofre (punto verde) antes de cerrar.

---

## 6. Pantalla de estudio

Regla: **el paisaje enmarca; nunca compite con el enunciado.**

- **Franja de bioma** de 48 px de alto (56 en ≥ 400 px) pegada bajo la cabecera de sesión, ancho completo, `aria-hidden="true"`. Contiene: cielo con `--r-cielo` degradado, silueta de la región en `--r-silueta` (montaña/isla/prado/río…), y la lámpara/avatar sobre un pequeño sendero que avanza con el progreso de la sesión (`n/total`).
- **Pregunta y opciones sobre fondo liso** `--superficie` (como hoy), sin textura, sin gradiente, sin ilustraciones dentro de la tarjeta. El artículo literal sigue en serif (`.articulo-texto`).
- **Etiqueta textual de lugar** en la cabecera: «Río de las Esclusas · E06» (accesible, y la franja es solo decoración).
- **Feedback temático, sin tocar la corrección existente** (los círculos verde/rojo de `.opcion` siguen mandando):
  - **Acierto:** una luz del sendero se enciende y el avatar da un paso (≤ 0,3 s). Una racha larga hace aparecer una flor del bioma en la franja.
  - **Fallo:** una nube pequeña cruza la franja (≤ 0,3 s), sin sonido ni sacudida. El texto de la explicación sigue igual de visible; el feedback del mundo no sustituye a la explicación.
  - **Fin de sesión:** el resumen existente más una línea: «La niebla se ha despejado un 12 % en E06» o «La lámpara de E06 brilla más». La recompensa es *información de progreso*, no confeti.
- **Excepciones:**
  - **Simulacro y Gran Prueba:** franja neutra de arena, sin avatar ni animación (entrenar en condiciones de examen y no distraer).
  - **Scriptorium y Tribunal** (escritura/lectura): sin franja; lo escrito necesita toda la pantalla.
  - **Modo audio, grimorio, duelo, inspector:** franja opcional, solo estática.
- **Ajuste «Intensidad del mundo»** en Ajustes: *Completa* (franja + feedback), *Sobria* (franja estática, sin animación), *Mínima* (sin franja; el mapa sigue). `prefers-reduced-motion` fuerza Sobria. Esto es no negociable (Puerta de «estudio intacto»).

---

## 7. Contraste con evidencia

Fuentes consultadas hoy (los resultados de búsqueda dan resumen; el diseñador debe contrastar con el original antes de citarlas en la app):

| Qué apoya o qué advierte | Fuente |
|---|---|
| El **método de los loci** (anclar contenidos a lugares imaginados) mejora el recuerdo respecto al repaso simple. Meta-análisis de 13 ensayos aleatorizados, mayoría universitarios: efecto medio (g ≈ 0,65). Una revisión posterior en adultos halló efecto grande en recuerdo serial inmediato (d ≈ 0,88). La mayoría de estudios son de memoria de listas ordenadas a corto plazo, no de transferencia a texto legal. | [Twomey y Kroneisen (2021), meta-análisis del método de loci](https://ouci.dntb.gov.ua/works/4EgEGRB9) · [Revisión y meta-análisis en adultos (2025)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12514325/) |
| El **mecanismo** del método de loci pasa por memoria espacial (hipocampo, retroesplenial); hay debate sobre si lo decisivo es lo espacial o la imaginería. | [Caplan et al., mecanismos](https://www.psych.ualberta.ca/~cml/papers/CaplanEtAl_QJEP_R1_clean.pdf) |
| **Detalles seductores** (adornos atractivos pero irrelevantes) perjudican el aprendizaje con efecto pequeño-medio, más cuanto menor es el tiempo de estudio y la capacidad de memoria de trabajo. Es el principal riesgo de este concepto. | [Meta-análisis de detalles seductores](https://link.springer.com/article/10.1007/s11251-023-09632-w) · [Resumen de la literatura (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6755318) |
| **Gamificación** en educación: efectos positivos en resultados cognitivos y más inestables en motivación/conducta; el diseño y la duración importan. Un estudio longitudinal de 756 estudiantes observó caída de la implicación tras ~4 semanas (novedad), con parte de recuperación por familiarización. | [Sailer y Homner (2020), meta-análisis](https://link.springer.com/article/10.1007/s10648-019-09498-w) · [Meta-análisis 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10591086/) |
| Evidencia no consultada hoy y conocida (citar tras verificar): práctica de recuerdo y espaciado como técnicas de alta utilidad (Dunlosky et al., 2013, *Psychological Science in the Public Interest*); principio de coherencia de Mayer (eliminar material extraño). | Pendiente de enlace verificado |

### Qué partes del mundo apoyan el aprendizaje (y qué no)
**Apoyan (con motivo):**
- **Meta visible y progreso** (niebla, edificios, sellos): el estudiante sabe qué le falta y qué ha cubierto. Ayuda a la planificación, a no repetir lo ya dominado y a empezar por lo no pisado (ya lo hace el mapa con niebla). Es el efecto más defendible.
- **Luz = retención:** convierte el dato de olvido en una señal de *a dónde ir hoy*; refuerza el repaso espaciado, que es lo que más rinde.
- **Orientación espacial estable:** que E06 esté siempre en el mismo sitio del río crea un «dónde estaba eso» fiable. Esto es memoria de ubicación del *tema*, útil para navegar; **no es** un palacio de la memoria y no debemos venderlo como tal.
- **Metáfora de modo:** «pozo = repaso», «espejos = gemelos» ayudan a recordar para qué sirve cada modo (menos fricción de elección).
- **Curiosidad moderada:** regiones nuevas por descubrir motivan la primera vuelta de temario.

**Entretienen pero no mejoran el recuerdo (se dice claro):**
- Las animaciones de ambiente, los guardianes y el humor son motivación, no aprendizaje. Se admiten solo si el coste cognitivo es casi nulo (franja fuera de la tarjeta de pregunta) y se pueden apagar.
- El **método de loci real** (poner el plazo de 10 días «en la esclusa 3») solo funcionaría si el opositor construye *él* la asociación; el mapa no lo hace por él. Se ofrece solo como fase experimental y opcional (§8, fase 4).

### Riesgos y cómo se evitan
| Riesgo | Mitigación |
|---|---|
| **Distracción / detalles seductores** durante la lectura | Nada en la tarjeta de pregunta; la franja es estática salvo 0,3 s en el feedback; simulacro sin franja; interruptor «Intensidad del mundo». |
| **Carga cognitiva extra por navegar** (más a que decidir) | Botón «Continuar» y pozo a 1 toque; lista plana accesible siempre (Estudiar → Gádir lista). El mapa no sustituye al flujo de estudio, lo acorta. |
| **Novedad que se gasta** (≈ 4 semanas) | El valor sostenido debe estar en la información de progreso (niebla/luz/sellos), no en el efecto visual. Cambios pequeños periódicos (estaciones del mapa: flores en primavera, luces de feria en Navidad) solo como cosmética ligera, sin mecánicas nuevas. Medir uso por semana (ver abajo). |
| **Estética que infantiliza al adulto** | Tono sobrio, textos breves, humor suave; el simulacro y el Scriptorium son serios. Modo «Mínima». |
| **Mapa largo = scroll tedioso** | Chips de región con scroll directo, recuerda la posición, y «Continuar» te lleva solo. |
| **Coste de rendimiento/offline** | Todo SVG procedural (ver §9). Sin imágenes. |
| **Gamificar el comportamiento equivocado** (ir a por Sellos fáciles) | Recompensas ligadas al repaso y al acierto en retención, no a la cantidad bruta de preguntas; la luz (retención) se enciende repasando, no repitiendo. |

### Cómo comprobarlo (con los datos que la app ya guarda)
Comparar durante 4-6 semanas **minutos de estudio por semana, nº de sesiones de repaso por día, % de temas pisados y acierto de simulacros** antes y después del cambio de inicio. Indicador de alarma: si bajan las sesiones de repaso o aumentan los tiempos por pregunta en modo Completa frente a Sobria, se baja la intensidad por defecto. Anomalías ya se vigilan en `informes/anomalias_uso.md`.

---

## 8. Entregable por fases

### MVP (lo que el diseñador puede construir ya)
1. **Módulo puro `app/js/mundo.js`** (sin DOM; testeable en `tests/logica.test.mjs`): `disposicion(conv, stats) → {regiones:[{clave, bloque, y, alto, enclaves:[{codigo, x, y, simbolo, nivel, nieblaClase, luz, tamano}], portal}], altoTotal}`. Entradas: `bloquesDe(conv)`, `ctx.stats()`, `niebla()`. Función `simboloDe(codigoTema, tituloTema, region)` con la tabla de palabras clave y el hash determinista.
2. **Vista `#inicio` = mundo**: HUD + franja Hoy + chips de región + Campamento (pozo, cofre, tienda, estandarte) + 7 regiones con enclaves-botón + portal del guardián. Se mantiene el contenido actual del inicio (estimación, píldora, novedades, avisos) en un panel plegable «Tu día» bajo la franja Hoy.
3. **Hoja de enclave** (bottom sheet accesible) con título, nivel, niebla y los botones Visitar/Galería/Runas/Tribunal que ya existen.
4. **Barra inferior renombrada y reordenada** (Mundo, Gádir, Tablón, Atlas, Muralla) apuntando a las rutas actuales (`#inicio`, `#estudiar`, `#misiones`, `#ramas`, `#liga`).
5. **Gádir (vista `#estudiar`)**: plano de la ciudad con los edificios-modo (tabla de §4) y botón «Lista» con la vista actual. El plano son tarjetas-edificio (SVG pequeño + etiqueta) en rejilla de 2 columnas a 360 px: no hace falta una vista isométrica.
6. **Franja de bioma en la sesión** (`sesion` de tema/bloque/mazmorra/repaso), con acierto/fallo temático y ajuste «Intensidad del mundo».
7. Color por sección: añadir `--acento` por región al tema (las 7 de §2) y las nuevas rutas en `body[data-ruta]`.
8. Subir `VERSION` en `sw.js` y actualizar caché de archivos nuevos. Test E2E: abrir mapa a 360 px, pulsar un enclave, empezar sesión, comprobar franja y accesibilidad de teclado.

### Fase 2 (valor, poco riesgo)
- Transiciones de bioma entre regiones, nubes animadas ≤ 0,35 s al abrir, cielo día/noche según hora/ajuste.
- Sellos de guardián en Sala de Trofeos, arcoíris al completar región.
- Plano de Gádir ilustrado en SVG (en vez de tarjetas) y apodos por tema.
- «Catalejo» (capa de niebla).
- Sonidos opcionales sintetizados con WebAudio (desactivados por defecto; sin archivos).

### Fase 3
- Estaciones y fiestas (cosmética suave); nuevos encuentros en el mapa por temas con novedades normativas (un pergamino parpadeante en el enclave, enlace a la novedad).
- Recorridos temáticos: «Ruta del procedimiento» (todas las esclusas en orden) como sesión intercalada entre los temas de una región.
- Progresión de región con «cartas del guardián» (resúmenes oficiales del BOE por región; solo contenido verificado).

### Fase 4 (experimental, solo si los datos del §7 lo piden)
- **Anclas del opositor:** en cada enclave puede escribir/dibujar una asociación personal (p. ej. «10 días = 10 farolillos de la esclusa»). Se mide la retención de esos temas frente a los demás con los datos existentes. Si no mejora, se retira.

Lo que no se hace ni ahora ni después: moneda, tienda, avatar vestible, chat, combate.

---

## 9. Restricciones técnicas para el diseñador

1. **Todo en SVG generado por código y CSS.** Sin imágenes, sin fuentes externas, sin librerías (regla 6 de `DISENO.md`). Usar emoji solo para iconos pequeños donde un `<symbol>` no compense.
2. **DOM sin `innerHTML`** (regla de `app/CLAUDE.md`): crear nodos SVG con `document.createElementNS` (añadir un helper `s()` análogo a `h()` en `ui.js`) o con `h` si ya soporta namespaces. Prohibido inyectar texto de leyes como HTML.
3. **Un solo SVG por región** (7 en total, más Campamento) y `<symbol>/<use>` para los tipos de enclave (≈ 30 símbolos), de modo que 40 enclaves no son 40 árboles de nodos pesados. Meta: menos de 600 nodos SVG en el mapa y render < 100 ms en un móvil de gama media.
4. **Accesibilidad:** cada objeto es un `<button>` (o un `<a>` con `role="button"` dentro de `<foreignObject>` **no**: preferir botones HTML posicionados en absoluto encima del SVG, para teclado y lector de pantalla). `aria-label` completo: «E06, Iniciación, registros y plazos. Río de las Esclusas. Nivel 3, niebla despejada, luz tenue. 14 de 40 preguntas vistas». Orden de tabulación = orden del temario. Foco visible (anillo de 3 px `--primario`). El SVG decorativo lleva `aria-hidden="true"`. Estado no solo por color: niebla = forma de nube, nivel = forma del edificio, luz = icono de llama con texto en el label.
5. **Objetivos táctiles ≥ 44 px** (en el diseño, 64 px); sin scroll horizontal a 360 px; todo el lienzo `width: 100%` con `viewBox` fijo de ancho 360 y `preserveAspectRatio="xMidYMin meet"`.
6. **Contraste:** texto sobre paisaje siempre sobre una etiqueta/cartel con fondo sólido (`--r-acento` + texto blanco o `--superficie` + `--texto`), nunca directamente sobre el cielo. Medir cada `--r-acento` en claro y oscuro (≥ 4,5:1).
7. **Movimiento:** ≤ 0,35 s, solo en feedback y apertura; todo detrás de `@media (prefers-reduced-motion: reduce)` y del ajuste «Intensidad del mundo». Nada de animación continua (ni nubes ni agua en bucle) en el MVP.
8. **Colores por variable** (`--r-*` en `[data-region]`), no hex sueltos en componentes; la paleta de §2 vive en los tokens y el tema oscuro solo cambia variables.
9. **Estudio intacto:** la tarjeta de pregunta, las opciones y la explicación no cambian de estructura ni de color; la franja es un hermano anterior en el DOM. Si algún `iniciarSesion` o test E2E se rompe, el MVP no se entrega.
10. **Datos:** no tocan el banco ni `datos/*.json`. Nuevos campos de estado (p. ej. `perfil.intensidadMundo`, última región abierta) se añaden con `fusionarDefecto()`; no se renombra ningún campo existente. Los apodos de temas viven en `config` o en una tabla de `mundo.js`, nunca en las preguntas.
11. **Rendimiento offline:** actualizar la lista de caché en `sw.js` y subir `VERSION`; `mundo.js` carga como módulo ES como el resto.
12. **Lista plana siempre disponible** (Gádir → «Lista», `#mapa` con niebla): garantiza acceso si el SVG falla y a quien prefiera lo sobrio.
13. **Crítica abierta:** el diseñador debe decirme si 7 bandas con transición de bioma sobrecargan el scroll; alternativa válida: pantalla de «mundo» con 7 islas-región (una pantalla) y mapa de región al pulsar (segundo nivel). En ese caso el 2 toques se mantiene pero hay que dibujar 14 en vez de 8 vistas. Mi recomendación es empezar con el scroll único, que cuesta menos.
