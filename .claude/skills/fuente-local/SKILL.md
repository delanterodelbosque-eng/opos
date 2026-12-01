---
name: fuente-local
description: Importa como fuente verificable un documento oficial que no está en el BOE (RGPD, Plan de Igualdad, ordenanzas, reglamento orgánico, ayuda oficial de ofimática).
disable-model-invocation: true
argument-hint: <clave> [archivo o url]
---
1. Si la clave no existe en `config/leyes.yaml`, propón la entrada (`tipo: local`, nombre, autoridad, url, temas) y espera a que el usuario la acepte.
2. `python3 scripts/fuente_local.py importar $ARGUMENTS` (con url o archivo). Para ofimática, prepara antes un `.md` con `# Título` por página de ayuda oficial y su texto literal (descarga con Bash/python, no con WebFetch, que resume).
3. `python3 scripts/consultar_articulo.py <clave> --indice` y revisa 3 bloques al azar: texto completo y sin menús ni pies de página.
4. Si el tema ya tenía mapa, añade la clave a `config/mapa_temario/` (propuesta para el usuario).
5. Resumen: bloques creados, cambios respecto a la versión anterior y preguntas marcadas `revisar`.
