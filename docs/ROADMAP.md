# Hoja de ruta completa

`/siguiente-tarea` lee este archivo, coge la primera tarea sin marcar de la fase más baja (respetando los criterios de aceptación), la hace y la marca con `[x]` y la fecha. Las tareas 👤 te las explica paso a paso.
Leyenda: 👤 la haces tú · 🤖 la hace Claude Code · 💰 gasta bastante uso del plan (se lanza con `scripts/lanzar.py`, que registra el coste) · 🔁 se repite.

---

## Fase 0 · Esqueleto (hecho en la conversación de diseño)
- [x] Agentes, skills, hooks, scripts deterministas, esquema de pregunta, tests (pytest + node + E2E) y CI
- [x] App completa: test, repaso FSRS, tarjetas, simulacros, supuestos, RPG, misiones, liga, recordatorios, .ics
- [x] Importación de tests de terceros al banco privado (`/importar`)
- [x] Normativa a la fecha que digan las bases (`normativa:`, `versiones.py`, texto por convocatoria en la app)
- [x] Fuentes no BOE verificables (`fuente_local.py`) y política para ofimática
- [x] Vigilancia de BOP/Diputación/Chiclana/BOJA (`vigilar_paginas.py`) y tareas programadas multiplataforma (`semanal.py`)
- [x] Control de costes y presupuesto (`lanzar.py`, `costes.py`, `config/presupuesto.yaml`)
- [x] Prueba de humo con datos reales (`prueba_humo.py`)
- [x] App: modo audio, simulacro en papel, protección del progreso, carga perezosa de artículos, novedades normativas, tema claro/oscuro, accesibilidad

---

## Fase 1 · Puesta en marcha 👤 (una tarde)
- [ ] F1.1 👤 Python 3.10+ y Node 20+ instalados; `pip install -r scripts/requirements.txt`
- [x] F1.2 👤 `git init`, `git config core.hooksPath .githooks` y primer commit
- [ ] F1.3 👤 Abrir la carpeta con `claude`, confiar en ella y ejecutar `python3 -m pytest -q tests`
- [ ] F1.4 👤 `pip install playwright && playwright install chromium` y `/probar-app`
- [ ] F1.5 🤖👤 `/prueba-humo`: Ley 39/2015, un examen de la Diputación y el RGPD reales. Tú comparas 3 preguntas con el PDF y el art. 21 con boe.es
- [ ] F1.6 👤 Windows: cambiar `python3` por `python` en `.claude/settings.json`, cabeceras de agentes y skills (pide a Claude que lo haga)
- [ ] F1.7 👤 Repositorio **privado** en GitHub y `git push` (el CI pasa los tests en cada push)
- [ ] F1.8 👤 Instalar la app ntfy en el móvil, elegir un tema secreto y definir `NTFY_TOPIC`
- [ ] F1.9 👤 Programar `semanal.py --diario` (cada día) y `semanal.py` (lunes) — ver README

**Aceptación:** tests, E2E y prueba de humo en verde en tu ordenador.

## Fase 2 · Configuración contra las bases 👤🤖
- [x] F2.1 🤖 Descargar las bases de las 44 plazas (BOP núm. 28 de 11/02/2026) y proponer el temario **literal** del Anexo I
- [ ] F2.2 👤 Confirmar temario, penalización (−0,075 o −0,05), tiempo y nº de preguntas → `verificado_contra_bases: true`
- [ ] F2.3 👤 Rellenar `normativa:` (qué fecha de la ley vale, con la cita literal de la base) en `dipucadiz_aux_44.yaml`
- [ ] F2.4 👤 Declarar el 3er ejercicio con su tipo y formato reales (cuestionario sobre supuesto, ¿ofimática práctica?)
- [ ] F2.5 🤖👤 Revisar `config/mapa_temario/dipucadiz_aux_44.yaml` tema a tema (Claude propone, tú decides) → `estado: revisado`
- [x] F2.6 🤖 Buscar las URL de `config/vigilancia.yaml → paginas:` (BOP, procesos de la Diputación, sede y tablón de Chiclana, BOJA) y probarlas con `vigilar_paginas.py --probar`
- [ ] F2.7 👤 Confirmar esas URL en `config/vigilancia.yaml`
- [ ] F2.8 👤 Ajustar `config/presupuesto.yaml` a tu plan (límite mensual y objetivo de preguntas por tema)

**Aceptación:** `python3 scripts/validar_config.py` sin avisos en la convocatoria principal (salvo Chiclana pendiente).

## Fase 3 · Fuentes 🤖
- [ ] F3.1 🤖 `/actualizar-fuentes`: las 21 normas descargadas y todos los `id_comprobado: true`
- [ ] F3.2 🤖 Versiones de corte guardadas si la convocatoria fija fecha (`versiones/` en las normas afectadas)
- [ ] F3.3 🤖 `/fuente-local rgpd` (EUR-Lex)
- [ ] F3.4 🤖👤 `/fuente-local plan-igualdad-dipucadiz` (PDF de la sede; si la web bloquea, lo descargas tú)
- [ ] F3.5 🤖 Ofimática: páginas de ayuda oficial que cubren E14 → `ofimatica-word`, `ofimatica-excel`, `ofimatica-correo-internet`
- [ ] F3.6 🤖 Mapa de E13 y E14 apuntando a esas fuentes locales (propuesta para ti)
- [ ] F3.7 🤖 Descargar los exámenes de `fuentes/examenes_urls.yaml`; listar los fallidos
- [ ] F3.8 👤 Bajar a mano los fallidos a `fuentes/examenes/` con el nombre indicado
- [ ] F3.9 🤖 Buscar más exámenes oficiales de ayuntamientos de la provincia (Chiclana, Jerez, San Fernando, El Puerto, Cádiz, Algeciras…) e IAAP

**Aceptación:** `/estado` sin normas ni fuentes locales pendientes; ≥ 8 exámenes oficiales con plantilla.

## Fase 4 · Exámenes oficiales 🤖
- [ ] F4.1 🤖 `/procesar-examenes` (nº de preguntas = plantilla en cada examen)
- [ ] F4.2 🤖💰 `/verificar` de las oficiales (con explicación por opción) y `versiones.py --marcar`
- [ ] F4.3 🤖 `informes/confusiones.md` (investigador) y `python3 scripts/perfil_estilo.py`
- [ ] F4.4 🤖 `/construir-banco` → la app ya funciona con preguntas reales

**Aceptación:** ≥ 300 oficiales verificadas y explicadas.

## Fase 5 · Calibración, coste y realismo 🤖💰
- [ ] F5.1 🤖💰 `/calibrar 60` → acierto del verificador ≥ 95 % (si no: ajustar `verificador.md` y repetir)
- [ ] F5.2 🤖💰 Piloto: `python3 scripts/lanzar.py "/generar-tema dipucadiz_aux_44 E03 20"` → `python3 scripts/costes.py` (coste por pregunta y proyección)
- [ ] F5.3 👤 Decidir con la proyección: ritmo de generación por semana dentro del presupuesto
- [ ] F5.4 🤖💰 `/realismo 40` con el piloto → el juez acierta ≤ 65 %
- [ ] F5.5 👤 `/muestra nueva` → revisas 10 preguntas; error ≤ 5 %

**Aceptación:** los tres umbrales cumplidos. Sin esto no se genera en masa.

## Fase 6 · Banco completo 🤖💰🔁
Orden: el que diga `/calidad` (los específicos valen doble en la Diputación). Objetivo: `config/presupuesto.yaml → objetivo_verificadas`.
- [ ] F6.1 🤖💰 Procedimiento y acto administrativo (E03–E06, E11)
- [ ] F6.2 🤖💰 Órganos, contratos, hacienda y bienes (E07–E10)
- [ ] F6.3 🤖💰 Empleo público (E01–E02)
- [ ] F6.4 🤖💰 Archivo, datos y ofimática (E12–E14) — ofimática solo con fuentes locales importadas
- [ ] F6.5 🤖💰 Temas comunes C01–C10
- [ ] F6.6 🤖 `/generar-huecos` (tarjetas literales, gratis)
- [ ] F6.7 🤖💰 `/generar-supuesto dipucadiz_aux_44 10` en el formato real del 3er ejercicio
- [ ] F6.8 👤🤖 `/importar` los tests que consigas (academias, compañeros, fotos)
- [ ] F6.9 🤖 `versiones.py`: 0 preguntas pendientes de revisar por fecha de normativa

**Aceptación:** `/calidad` con cobertura ponderada ≥ 80 % en todos los temas, 0 duplicados y muestra semanal ≤ 5 % de error.

## Fase 7 · App en el móvil 👤
- [ ] F7.1 👤 Publicar `app/` (workflow `deploy-app.yml`, Netlify o Cloudflare Pages). Nunca incluye `privado.json`
- [ ] F7.2 👤 Abrirla en el móvil y **Añadir a pantalla de inicio** (imprescindible en iPhone para no perder el progreso)
- [ ] F7.3 👤 Ajustes: nombre, convocatoria, fecha del examen, objetivo diario, notificaciones y **Descargar calendario (.ics)**
- [ ] F7.4 👤 Cargar el banco privado (Ajustes → Banco privado) si importaste tests
- [ ] F7.5 👤 Primera copia del progreso (Ajustes → Exportar) y guardarla en la nube (Drive/iCloud)
- [ ] F7.6 👤 Invitar a 2-3 compañeros a la liga y lanzar el primer reto

**Aceptación:** una semana usándola a diario sin errores (lo que falle, con el botón «Reportar»).

## Fase 8 · Bucle semanal 🔁
- [ ] F8.1 👤🔁 Domingo: Exportar progreso → `fuentes/progreso/` → `/informe-semanal` (entrenador + reportes)
- [ ] F8.2 👤🔁 `/muestra` (10 preguntas revisadas por ti)
- [ ] F8.3 👤🔁 Leer avisos de `informes/vigilancia/` (BOE y webs). Si sale la **fecha del examen**: ponla en `normativa.fecha_examen` y en la app, y ejecuta `boe_leyes.py descargar` + `versiones.py --marcar`
- [ ] F8.4 👤🔁 `python3 scripts/costes.py`: ¿vamos dentro del presupuesto?
- [ ] F8.5 👤🔁 Novedades normativas (`informes/novedades_normativas.md` y tarjeta de la app): estudiarlas

## Fase 9 · Ejercicios que no son test (solo si las bases los piden)
- [ ] F9.1 🤖 Revisar las bases de cada convocatoria y declarar todos los ejercicios con su `tipo`
- [ ] F9.2 🤖 Supuesto práctico en el formato exacto del tribunal (nº de preguntas, extensión del caso, tiempo) con exámenes reales de ejemplo
- [ ] F9.3 🤖 Si hay **ofimática práctica**: banco de ejercicios con archivos de Word/Excel de partida, enunciado y solución comprobable (script que corrige el archivo)
- [ ] F9.4 🤖 Si hay **ortografía**: modo de la app con palabras y reglas de la RAE (fuente local) y dictado por audio
- [ ] F9.5 🤖 Si hay **psicotécnicos**: generador determinista (series, analogías, cálculo) en la app, sin modelos
- [x] F9.6 🤖 **Scriptorium** (prueba escrita, MVP): «Runas del tema» (esqueleto de memoria contra Anexo I + artículos que más caen + datos del BOE, con FSRS) y «Encargos del Gremio» (supuesto por escrito, rúbrica antes del veredicto, calibración «Ojo de halcón»). Datos: `scripts/generar_esqueletos.py` → `/construir-banco`. Ideas: `informes/ideas_prueba_escrita.md`
- [x] F9.7 🤖 Scriptorium: supuestos oficiales largos troceados en encargos de 4-6 cuestiones, supuestos C1 cortos redactados para escribir (`SUP-dipucadiz_admin-*`) y «Lectura ante el Tribunal» (sorteo de 4 temas, desarrollo cronometrado, lectura en voz alta y comparación con el esqueleto)
- [ ] F9.8 👤 Cuando salga una convocatoria C1 (prioridad Chiclana): darla de alta con `/nueva-convocatoria` en lugar de `c1_general_cadiz` (modelo de estudio que hereda de la Diputación)

## Fase 10 · Más convocatorias 🤖
- [ ] F10.1 🤖 `/nueva-convocatoria chiclana_aux_<año>` en cuanto se publiquen las bases (aviso de la vigilancia)
- [x] F10.2 🤖 `/nueva-convocatoria dipucadiz_admin` (Administrativo C1): YAML con ejercicios y temario literal de las bases oficiales (copia en `fuentes/local/bases/`), 4 normas nuevas en `leyes.yaml` y mapa en borrador
  - [ ] F10.2a 👤 Revisar `config/mapa_temario/dipucadiz_admin.yaml` tema a tema y comprobar en la web de la Diputación la fase actual del proceso y el BOP de las bases
  - [ ] F10.2b 🤖 `python3 scripts/boe_leyes.py` para ley19-2013, ley1-2014-and, lgs y rd128-2018, y **clasificador** de las preguntas existentes también en dipucadiz_admin
  - [ ] F10.2c 🤖 `/generar-tema` de los temas C1 sin equivalente en C2 (C02, C03, C09, C10, E10, E11, E12, E19, E20, E24, E28…)
- [ ] F10.3 🤖 Otros ayuntamientos de la provincia según la vigilancia
- [ ] F10.4 🤖 Clasificar las preguntas existentes en cada convocatoria nueva (muchas sirven para varias)

## Fase 11 · Mejoras de la app (cartera de ideas)
Cada mejora: código + test de lógica + paso en `e2e.py` + `/probar-app` + revisión del agente revisor-app.
- [ ] F11.1 👤 Decidir si quieres **liga y sincronización automáticas** (base de datos gratuita tipo Supabase: más cómodo, pero tus datos salen de tu móvil). Si sí:
  - [ ] F11.1a 🤖 Inicio de sesión con enlace mágico, tabla de XP semanal y de retos (`js/liga.js` mantiene la interfaz)
  - [ ] F11.1b 🤖 Sincronización del progreso entre dispositivos con fusión (ya existe `importar()`)
- [x] F11.2 🤖 Ritmo por tema en la app (🐢 cuando vas más lento que el examen) usando los tiempos que ya se guardan
- [x] F11.8 🤖 Inspector (auditas 20 preguntas contra el artículo; los fallos salen como reportes para `/importar-reportes`), Duelo de gemelos (pares de datos del BOE que se confunden), Grimorio (plazos, mayorías y órganos filtrables) y Cuenta atrás con fases hasta la fecha del examen
- [x] F11.10 🤖 Rediseño «Aventura luminosa» (HUD, barra de habilidades, carteles por sección, botones con relieve; guía `app/DISENO.md` y agente **disenador**) y Cofre de la partida (guardar con un toque: compartir en móvil, archivo vinculado con autoguardado en ordenador, indicador en el HUD, punto de restauración)
- [x] F11.11 🤖 Mundo de Gádir: el inicio es un mapa continuo (región por bloque, enclave por tema, niebla/edificio/farolillo) y Gádir reúne los modos como edificios (concepto `informes/mundo_mmorpg_concepto.md`)
- [x] F11.12 🤖 Modos de partida Aventura/Libre (`progresion.js`: los modos se abren al saber más, con llave y recta final) y Árbol del saber en el Atlas (`dominio.js`: dominio de hoy con olvido FSRS, solidez, cobertura, proyección a +7/+30 días y backtest). Diseño: `informes/progresion_y_arbol.md`
- [x] F11.13 🤖 `consejos.js`: riego de la mañana (temas marchitos, misión +40 XP), calibración de la confianza («¿contestar o dejar en blanco?» con el umbral de la penalización), crónica semanal del árbol y sellos vivos del guardián; tutorial de primera vez (`tutorial.js`, repetible en Ajustes)
- [x] F11.15 🤖 Clases de personaje según cómo estudias (`clases.js`: Berserker, Centinela prudente, Paladín, Pícaro veloz, Erudito, Herrero de la Fragua, Fénix, Monje del Pozo, Guerrero, Explorador, Escriba), cada una con su porqué y su consejo
- [ ] F11.14 🤖 Con datos reales (≥ 300 respuestas): ajustar umbrales de desbloqueo y parámetros del dominio (`backtest`) y decidir si el dominio sustituye a la maestría
- [ ] F11.9 👤 Pasar el Inspector una vez al mes y traer el export con `/importar-reportes`: es la medida real de fiabilidad del banco
- [ ] F11.3 🤖 Prueba de rendimiento con 5.000 preguntas sintéticas (carga < 2 s en un móvil medio; si no, partir también el banco por tema)
- [ ] F11.4 🤖 Modo «examen real» en pantalla: sin feedback, orden fijo, solo hoja de respuestas al final (como el papel)
- [ ] F11.5 🤖 Avisos con la app cerrada (Web Push con un servidor mínimo) — solo si el .ics no basta
- [ ] F11.6 🤖 Auditoría de accesibilidad (lector de pantalla, contraste, tamaño de texto) con revisor-app
- [ ] F11.7 🤖 `/ideas-app` y priorizar contigo las 3 siguientes

## Fase 12 · Recta final (últimas 6 semanas)
- [ ] F12.1 👤 Un simulacro en papel por semana, con reloj y en el horario del examen
- [ ] F12.2 🤖 Plan de las 6 semanas con `/plan-estudio` y el entrenador (prioridad: lo que más puntúa y peor llevas)
- [ ] F12.3 🤖 Comprobar la fecha de corte normativa con la fecha real del examen y repasar las novedades
- [ ] F12.4 👤 Congelar el banco la última semana (solo repaso, nada nuevo)
- [ ] F12.5 👤 Día anterior: repaso de falladas y tarjetas, nada de temas nuevos
