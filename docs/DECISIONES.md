# Decisiones (ADR)

Registro corto de por qué el proyecto es como es. Antes de cambiar algo de esta lista, añade una decisión nueva que la sustituya.

## D01 · Fuente de verdad = BOE consolidado por artículo
Las preguntas se verifican contra `fuentes/leyes/`, descargado con la API de datos abiertos del BOE y troceado por bloque (artículo/disposición) con su fecha de versión. Ni academias ni memoria del modelo: se equivocan y se quedan desactualizadas.

## D02 · Lo mecánico lo hace el código
Descargar, trocear, parsear PDFs, cambiar estados, calcular huellas y construir el banco son scripts deterministas con tests. Los agentes solo deciden y lo dejan escrito en lotes que aplica `marcar.py`. Ahorra tokens y elimina errores de copia.

## D03 · Verificación en dos niveles + alegante + calibración
Sonnet verifica todo; lo dudoso (`escalar`) y lo corregido lo revisa opus. Un alegante ataca lo verificado como un opositor. La fiabilidad del verificador se mide con exámenes reales a ciegas (`/calibrar`), con la clave fuera del proyecto.

## D04 · Permisos por agente con hooks
Cada agente declara en su cabecera las carpetas donde puede escribir (`hook_limitar_escritura.py`); el calibrando además tiene bloqueado leer exámenes y preguntas (`hook_bloquear_lectura.py`). La independencia no depende de que el modelo «se porte bien».

## D05 · Material de terceros: importable pero privado
Los tests de academias se pueden importar (`/importar`) porque al opositor le sirven, pero: van a `datos/preguntas/importadas/` y `app/datos/privado.json` (ignorados por git), no se publican, no salen en retos de la liga, el redactor no los lee ni imita, y su clave se verifica contra la ley como cualquier otra (las academias fallan). Si la clave está mal se corrige (`corregir`) y necesita una segunda verificación independiente.

## D06 · App estática sin dependencias ni build
HTML + CSS + JS (módulos ES). Funciona sin conexión (PWA), se aloja gratis y no se rompe por actualizaciones de librerías. La lógica está separada de las vistas y tiene tests con `node --test`. Sin `innerHTML` (helper `h()`), sin `alert/confirm` (modal propio), rutas `#nombre`.

## D07 · Liga sin servidor
Códigos compartibles con checksum (XP semanal, retos con semilla, resultados). Cero coste y cero datos personales en servidores. Si un día hace falta tiempo real, `js/liga.js` es la interfaz que se sustituye.

## D08 · Repaso espaciado FSRS y maestría propia
FSRS-4.5 para cuándo repasar; la maestría por tema combina acierto reciente, recuerdo estimado y cobertura, ajustada por nº de intentos. La nota estimada usa la penalización real de la convocatoria y la estrategia óptima de blancos.

## D09 · Desarrollo de la app en la conversación principal
Programar la app necesita todo el contexto y ciclos rápidos de prueba; un subagente empezaría de cero cada vez. Los subagentes se reservan para trabajo repetitivo, independiente o con permisos restringidos (ideador, revisor-app, entrenador). Las pruebas E2E son un script (`app/tests/e2e.py`), no un agente.

## D10 · Configuración por convocatoria
Puntuación, tiempo, nº de opciones, temas, bloques y pesos salen de `config/convocatorias/*.yaml`. Añadir un ayuntamiento es añadir un YAML (`/nueva-convocatoria`), no tocar código.

## D11 · La normativa vale a la fecha que digan las bases
Cada convocatoria declara `normativa:` (vigente hoy, a la publicación, al examen o a una fecha). `boe_leyes.py` guarda la redacción de esa fecha cuando difiere (incluidas reformas publicadas que entrarán en vigor antes del examen), `versiones.py` marca las preguntas afectadas y el verificador las resuelve con `consultar_articulo.py --convocatoria`. La app muestra el artículo en la redacción de tu convocatoria.

## D12 · Fuentes no BOE troceadas igual que una ley
RGPD, planes, ordenanzas y la ayuda oficial de ofimática se importan con `fuente_local.py` a `fuentes/local/` con el mismo formato (bloques, índice, hash). Así se verifican, tienen huella y avisan de cambios igual que el BOE. WebFetch no sirve para esto porque resume: se descarga el texto literal.

## D13 · Vigilancia sin modelos
BOE (API de sumarios) y webs oficiales (BOP, sede de Chiclana, procesos de la Diputación, BOJA) se vigilan con scripts gratuitos a diario; los agentes solo intervienen cuando hay algo que leer. Avisos al móvil con ntfy.

## D14 · Presupuesto y pilotos antes de generar en masa
Toda tarea larga se lanza con `lanzar.py`, que registra coste y preguntas verificadas añadidas, y se detiene al superar `config/presupuesto.yaml`. Antes de generar un bloque se hace un piloto de 20 para conocer el coste por pregunta verificada y proyectar el total.

## D15 · Lo que no es test se declara, no se ignora
Los tipos de ejercicio (`ortografia`, `psicotecnico`, `ofimatica_practica`, `desarrollo`, `oral`, `idioma`) se declaran en la convocatoria; la validación avisa de los que la app aún no prepara para que entren en el ROADMAP.

## D16 · El progreso es tuyo y vive en tu navegador
Sin servidor: privacidad y coste cero. A cambio: almacenamiento persistente pedido al navegador, aviso para instalar la app y recordatorio semanal de copia. La sincronización automática con servidor queda como opción futura (tarea F11.1 del ROADMAP), con decisión explícita del usuario.
