---
name: calidad
description: Informe de calidad del proyecto - configuración, formato, duplicados, cobertura del temario y orden recomendado de generación.
disable-model-invocation: true
---
Ejecuta y resume:
1. `python3 scripts/validar_config.py`
2. `python3 scripts/validar_preguntas.py`
3. `python3 scripts/duplicados.py`
4. `python3 scripts/cobertura.py`
5. `python3 scripts/perfil_estilo.py`
6. `python3 scripts/calibracion.py historial`, `python3 scripts/realismo.py historial` y `python3 scripts/muestra.py historial`
Termina con: errores a corregir, duplicados a decidir, los 5 temas que conviene generar ahora (con el comando `/generar-tema` listo para copiar) la fiabilidad actual del verificador y el realismo (desviaciones de estilo y % de detección del juez).
