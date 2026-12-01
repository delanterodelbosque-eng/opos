# App de estudio

Aplicación web estática (HTML + CSS + JavaScript sin dependencias), instalable en el móvil como app (PWA) y que funciona sin conexión.

## Probarla
```
cd app
python3 -m http.server 8000      # o: npm start
```
Abre http://localhost:8000. Sin banco propio usa `datos-demo/` (14 preguntas de ejemplo, avisa con una franja amarilla).
Para usarla en el móvil: súbela a cualquier hosting estático con https (GitHub Pages, Netlify, Cloudflare Pages) y, desde el navegador del móvil, «Añadir a pantalla de inicio».

## Funciones
- **Modos**: test por tema y por bloque, repaso espaciado (FSRS), repaso de falladas, tarjetas de huecos del texto literal, relámpago de 60 s, simulacro oficial por ejercicio (tiempo, penalización y nota reales), supuestos prácticos y retos entre amigos.
- **Al fallar**: por qué falla la opción que marcaste (`explicacion_opciones`), cuál es la correcta y por qué, y el **artículo literal del BOE** con la frase clave resaltada, su versión y enlace al BOE. Botón para reportar errores.
- **Algoritmo de dominio** (`js/maestria.js`): maestría por tema = acierto reciente (vida media de 14 días) + recuerdo estimado por FSRS + cobertura, ajustado por nº de intentos. Detecta fortalezas, debilidades y tendencia, y estima tu **nota y probabilidad de aprobar hoy** con la penalización real y la estrategia óptima de blancos.
- **RPG** (`js/rpg.js`): XP por respuesta (más por dificultad y racha), niveles, 7 ramas = bloques del temario con su poder (0 = azar, 100 = dominio), rangos, clase del personaje según tu mejor rama, gráfico de radar y 16 logros.
- **Misiones** (`js/misiones.js`): campaña principal ordenada por tu algoritmo (primero lo que más vale y peor llevas) con capítulos por tema; 3 misiones diarias y 3 semanales con recompensa.
- **Liga sin servidor** (`js/liga.js`): cada uno comparte un código con su XP semanal y se pegan los de los amigos; **retos** con semilla para responder las mismas preguntas y comparar códigos de resultado. Los códigos detectan errores de copia, no trampas.
- **Recordatorios** (`js/recordatorios.js`): avisos en la app (racha en peligro, repasos pendientes, objetivo diario, simulacro del fin de semana, cuenta atrás), notificación diaria del navegador y **calendario .ics** con sesiones (tema de la campaña), simulacros y examen: es la forma más fiable de recibir avisos con la app cerrada. Píldora del día.
- **Estrategia de blancos**: marca «Dudo» y al terminar el simulacro verás si arriesgar te sumó o te restó.
- **Modo audio**: lee preguntas, pausa para pensar y lee la respuesta con su explicación (voz del navegador, gratis). Botón 🔊 en cada pregunta y artículo.
- **Simulacro en papel**: genera el examen y la hoja de respuestas para imprimir (o guardar en PDF); al terminar metes tus marcas (tocando o tecleando `abcd-…`) y se corrige con la puntuación oficial.
- **Normativa de tu convocatoria**: si las bases fijan la ley a una fecha y el artículo ha cambiado, al fallar ves la redacción que vale en tu examen.
- **Novedades normativas** en el inicio: artículos reformados hace poco o que entran en vigor pronto.
- **Tu progreso protegido**: pide almacenamiento permanente, avisa si conviene instalar la app y recuerda la copia semanal. Tema claro/oscuro en Ajustes.
- **Banco privado**: los tests que importas en Claude Code (`/importar`) llegan en `datos/privado.json` o se cargan en Ajustes → Banco privado; se marcan «No oficial» y nunca entran en los retos de la liga.
- **Progreso**: se guarda en el navegador; exportar/importar (archivo o copiar/pegar) sirve de copia, de sincronización entre dispositivos y para devolver reportes y estadísticas al proyecto (`/importar-reportes`).

## Datos (los genera `/construir-banco`)
`datos/banco.json`, `datos/tarjetas.json`, `datos/articulos.json`, `datos/convocatorias.json` y, solo en tu ordenador, `datos/privado.json`. La app nunca lee `../datos/` del proyecto.

## Tests
- Lógica: `node --test tests/*.test.mjs` (FSRS, puntuación, maestría, RPG, misiones, liga, recordatorios, sesiones, resaltado, estado, banco privado).
- Navegador real: `python3 tests/e2e.py [--escritorio]` recorre todas las pantallas, falla con cualquier error de JavaScript o diálogo nativo y guarda capturas en `../informes/capturas/`.

## Para crecer
- Liga en tiempo real: sustituir los códigos por una base de datos (p. ej. Supabase) manteniendo `js/liga.js` como interfaz.
- Avisos push con la app cerrada: necesitan un servidor de notificaciones; mientras tanto, el .ics.
