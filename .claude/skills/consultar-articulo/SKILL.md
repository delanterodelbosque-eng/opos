---
name: consultar-articulo
description: Muestra el texto vigente de un artículo de una norma del temario (desde fuentes/leyes) o busca un término dentro de una norma. Úsalo cuando haga falta el texto literal de un artículo.
argument-hint: <norma> <artículo> | <norma> --buscar "<texto>"
---
Ejecuta `python3 scripts/consultar_articulo.py $ARGUMENTS` y muestra el resultado tal cual, con la fecha de versión.
Si la norma no está descargada, indica que hay que ejecutar `/actualizar-fuentes`.
Claves de norma disponibles: `python3 scripts/consultar_articulo.py --listar`.
