---
name: probar-app
description: Prueba la app completa (tests de lógica + recorrido en navegador real con capturas) y revisa las capturas.
argument-hint: [--escritorio]
---
1. `cd app && node --test tests/*.test.mjs`
2. `python3 app/tests/e2e.py $ARGUMENTS` (si falta Playwright: `pip install playwright && playwright install chromium`).
3. Si falla, lee el error, corrige y repite. No desactives comprobaciones del E2E para que pase.
4. Mira 3-4 capturas de `informes/capturas/` (inicio, feedback, resultado y la pantalla que hayas cambiado): textos cortados, solapes, contraste, botones fuera de pantalla a 390 px.
5. Resumen: tests, pasos E2E y problemas visuales encontrados.
