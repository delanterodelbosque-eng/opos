---
name: verificar
description: Verifica preguntas pendientes o por revisar en dos niveles (sonnet y opus para dudas) y las somete al alegante.
disable-model-invocation: true
argument-hint: [archivo.json | pendientes]
---
1. Si $ARGUMENTS es un archivo, solo ese. Si no, `python3 scripts/estadisticas.py --pendientes`.
2. **verificador** (uno por archivo, en paralelo hasta 4).
3. Las `escalar`, las `revisar` con alegaciones o reportes → **verificador** con modelo **opus**, nivel "experto".
4. **alegante** sobre las verificadas en este paso; lo que alegue → verificador opus.
5. `python3 scripts/validar_preguntas.py`.
6. Resumen: verificadas, rechazadas (motivos principales), obsoletas, escaladas, alegadas.
