# Scripts (se carga cuando trabajas en scripts/ o tests/)

Código determinista: todo lo que no necesita criterio se hace aquí, no con agentes (D02 en `docs/DECISIONES.md`).

## Convenciones
- Rutas y utilidades comunes **siempre** desde `comun.py` (`RAIZ`, `PREGUNTAS_DIR`, `cargar_json`, `guardar_json` atómico, `cargar_preguntas`, `indice_norma`, `huella`…). `RAIZ` se puede cambiar con la variable `OPOS_RAIZ` (los tests la usan para trabajar en una copia).
- Escrituras atómicas con `guardar_json`; nunca dejar un JSON a medias.
- Cambios de estado/verificación/clasificación **solo** a través de `marcar.py` (lotes). Añadir un tipo de decisión = nueva acción en `marcar.py` + test.
- Un script = una tarea, con docstring de uso al principio, `argparse`, salida legible en español y código de salida ≠ 0 si algo va mal.
- Sin red en los tests. Si un script descarga, separa «descargar» de «procesar» para poder testear lo segundo.
- Dependencias: solo las de `requirements.txt`; si añades una, impórtala dentro de la función que la usa con un mensaje claro si falta.
- Compatibilidad Windows: `pathlib`, `encoding="utf-8"` explícito, nada de comandos de shell dentro de Python salvo `pdftotext` opcional.

## Tests
- `python3 -m pytest -q tests` · fixture `proy` (copia temporal del proyecto con `OPOS_RAIZ`), `proy.instalar_ley()`, `proy.escribir_preguntas()`, helper `pregunta(**kw)`.
- Cada script nuevo lleva al menos un test del camino feliz y uno del error más probable.
- El hook valida al guardar: JSON de preguntas, YAML de config y que el `.py` compile.
