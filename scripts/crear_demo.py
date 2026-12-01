"""Crea app/datos-demo/: un banco pequeño para probar la app antes de tener preguntas propias.
Usa la tubería real (marcar → generar_huecos → construir_banco) sobre una copia temporal.
Los textos son extractos de artículos del BOE tecleados para la demo: la app los marca como DEMO.
Cuando ejecutes /construir-banco, la app usará app/datos/ y dejará de mostrar la demo.

Uso: python3 scripts/crear_demo.py
"""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
AVISO = " [DEMO: extracto tecleado para la demostración; en el proyecto se usa el texto descargado del BOE]"

ARTICULOS = {
    "ce": {
        "a1": ("Artículo 1", "1. España se constituye en un Estado social y democrático de Derecho, que propugna como valores "
               "superiores de su ordenamiento jurídico la libertad, la justicia, la igualdad y el pluralismo político.\n\n"
               "2. La soberanía nacional reside en el pueblo español, del que emanan los poderes del Estado.\n\n"
               "3. La forma política del Estado español es la Monarquía parlamentaria."),
        "a140": ("Artículo 140", "La Constitución garantiza la autonomía de los municipios. Estos gozarán de personalidad jurídica "
                 "plena. Su gobierno y administración corresponden a sus respectivos Ayuntamientos, integrados por los Alcaldes y "
                 "los Concejales. Los Concejales serán elegidos por los vecinos del municipio mediante sufragio universal, igual, "
                 "libre, directo y secreto, en la forma establecida por la ley. Los Alcaldes serán elegidos por los Concejales o "
                 "por los vecinos. La ley regulará las condiciones en las que proceda el régimen del concejo abierto."),
    },
    "lbrl": {
        "a20": ("Artículo 20", "1. La organización municipal responde a las siguientes reglas:\n\n"
                "a) El Alcalde, los Tenientes de Alcalde y el Pleno existen en todos los ayuntamientos.\n\n"
                "b) La Junta de Gobierno Local existe en todos los municipios con población superior a 5.000 habitantes y en los "
                "de menos, cuando así lo disponga su reglamento orgánico o así lo acuerde el Pleno de su ayuntamiento.\n\n[…]"),
    },
    "trebep": {
        "a8": ("Artículo 8. Concepto y clases de empleados públicos", "[…]\n\n2. Los empleados públicos se clasifican en:\n\n"
               "a) Funcionarios de carrera.\n\nb) Funcionarios interinos.\n\nc) Personal laboral, ya sea fijo, por tiempo "
               "indefinido o temporal.\n\nd) Personal eventual."),
    },
    "ley39-2015": {
        "a21": ("Artículo 21. Obligación de resolver", "1. La Administración está obligada a dictar resolución expresa y a "
                "notificarla en todos los procedimientos cualquiera que sea su forma de iniciación. […]\n\n"
                "2. El plazo máximo en el que debe notificarse la resolución expresa será el fijado por la norma reguladora del "
                "correspondiente procedimiento. Este plazo no podrá exceder de seis meses salvo que una norma con rango de Ley "
                "establezca uno mayor o así venga previsto en el Derecho de la Unión Europea.\n\n"
                "3. Cuando las normas reguladoras de los procedimientos no fijen el plazo máximo, éste será de tres meses. […]"),
        "a30": ("Artículo 30. Cómputo de plazos", "[…]\n\n2. Siempre que por Ley o en el Derecho de la Unión Europea no se "
                "exprese otro cómputo, cuando los plazos se señalen por días, se entiende que éstos son hábiles, excluyéndose del "
                "cómputo los sábados, los domingos y los declarados festivos. […]\n\n"
                "4. Si el plazo se fija en meses o años, éstos se computarán a partir del día siguiente a aquel en que tenga lugar "
                "la notificación o publicación del acto de que se trate, o desde el siguiente a aquel en que se produzca la "
                "estimación o desestimación por silencio administrativo. El plazo concluirá el mismo día en que se produjo la "
                "notificación, publicación o silencio administrativo en el mes o el año de vencimiento. Si en el mes de "
                "vencimiento no hubiera día equivalente a aquel en que comienza el cómputo, se entenderá que el plazo expira el "
                "último día del mes. […]"),
        "a68": ("Artículo 68. Subsanación y mejora de la solicitud", "1. Si la solicitud de iniciación no reúne los requisitos "
                "que señala el artículo 66, y, en su caso, los que señala el artículo 67 u otros exigidos por la legislación "
                "específica aplicable, se requerirá al interesado para que, en un plazo de diez días, subsane la falta o acompañe "
                "los documentos preceptivos, con indicación de que, si así no lo hiciera, se le tendrá por desistido de su "
                "petición, previa resolución que deberá ser dictada en los términos previstos en el artículo 21. […]"),
        "a122": ("Artículo 122. Plazos", "1. El plazo para la interposición del recurso de alzada será de un mes, si el acto "
                 "fuera expreso. Transcurrido dicho plazo sin haberse interpuesto el recurso, la resolución será firme a todos los "
                 "efectos. […]\n\n2. El plazo máximo para dictar y notificar la resolución será de tres meses. Transcurrido este "
                 "plazo sin que recaiga resolución, se podrá entender desestimado el recurso, salvo en el supuesto previsto en el "
                 "artículo 24.1, tercer párrafo. […]"),
        "a124": ("Artículo 124. Plazos", "1. El plazo para la interposición del recurso de reposición será de un mes, si el acto "
                 "fuera expreso. Transcurrido dicho plazo, únicamente podrá interponerse recurso contencioso-administrativo, sin "
                 "perjuicio, en su caso, de la procedencia del recurso extraordinario de revisión. […]\n\n"
                 "2. El plazo máximo para dictar y notificar la resolución del recurso será de un mes. […]"),
    },
}


# Tema equivalente en el temario de Administrativo C1 (dipucadiz_admin), por pregunta de la demo
TEMA_C1 = {1: "C01", 2: "C01", 3: "C01", 4: "C08", 5: "C08", 6: "C08", 7: "E16", 8: "E06", 9: "E06",
           10: "E08", 11: "E08", 12: "E06", 13: "E09", 14: "E09"}


def P(i, tema, enun, ops, correcta, norma, art, apdo, expl, eo, dif=1):
    return {"id": f"DEMO-{i:03d}", "origen": "generada", "enunciado": enun, "opciones": dict(zip("abcd", ops)),
            "correcta": correcta, "explicacion": expl, "explicacion_opciones": eo,
            "referencias": [{"norma": norma, "articulo": art, "apartado": apdo}],
            "temas": {"dipucadiz_aux_44": [tema], "dipucadiz_admin": [TEMA_C1[i]]}, "dificultad": dif, "estado": "pendiente",
            "generacion": {"agente": "demo", "modelo": "-", "fecha": "2026-11-30", "modo": "normal"}}


PREGUNTAS = [
    P(1, "C01", "Según el artículo 1.2 de la Constitución Española, la soberanía nacional reside:",
      ["En las Cortes Generales.", "En el pueblo español.", "En el Rey.", "En la Nación española."], "b", "ce", "1", "2",
      "Art. 1.2 CE: «La soberanía nacional reside en el pueblo español, del que emanan los poderes del Estado».",
      {"a": "Las Cortes representan al pueblo español (art. 66), pero no son el titular de la soberanía.",
       "c": "El Rey es el Jefe del Estado; la soberanía no reside en él.",
       "d": "La CE habla de «Nación española» en el art. 2, pero sitúa la soberanía en el pueblo español."}),
    P(2, "C01", "La forma política del Estado español, según la Constitución, es:",
      ["La Monarquía constitucional.", "El Estado social y democrático de Derecho.", "La Monarquía parlamentaria.",
       "La Monarquía hereditaria."], "c", "ce", "1", "3", "Art. 1.3 CE.",
      {"a": "No es la expresión de la Constitución: dice «parlamentaria».",
       "b": "Así se constituye España (art. 1.1), pero no es la forma política del Estado.",
       "d": "La Corona es hereditaria (art. 57), pero la forma política es la Monarquía parlamentaria."}),
    P(3, "C01", "¿Cuál de los siguientes NO es un valor superior del ordenamiento jurídico según el artículo 1.1 de la Constitución?",
      ["La libertad.", "La seguridad jurídica.", "El pluralismo político.", "La igualdad."], "b", "ce", "1", "1",
      "Los valores superiores son la libertad, la justicia, la igualdad y el pluralismo político (art. 1.1 CE). "
      "La seguridad jurídica es un principio que garantiza el art. 9.3.",
      {"a": "Es valor superior (art. 1.1).", "c": "Es valor superior (art. 1.1).", "d": "Es valor superior (art. 1.1)."}, 2),
    P(4, "C05", "Según el artículo 140 de la Constitución, los Alcaldes serán elegidos:",
      ["Exclusivamente por los vecinos.", "Por los Concejales o por los vecinos.", "Por el Pleno de la Diputación Provincial.",
       "Exclusivamente por los Concejales."], "b", "ce", "140", "",
      "Art. 140 CE: «Los Alcaldes serán elegidos por los Concejales o por los vecinos».",
      {"a": "La CE admite las dos vías, no solo la de los vecinos.", "c": "La Diputación no interviene en la elección del Alcalde.",
       "d": "La CE admite también la elección por los vecinos."}),
    P(5, "C07", "Según la Ley 7/1985, de Bases del Régimen Local, la Junta de Gobierno Local existe obligatoriamente en los municipios con población superior a:",
      ["5.000 habitantes.", "10.000 habitantes.", "20.000 habitantes.", "50.000 habitantes."], "a", "lbrl", "20", "1",
      "Art. 20.1.b) LBRL: existe en los municipios de más de 5.000 habitantes y en los de menos si lo dispone su reglamento orgánico o lo acuerda el Pleno.",
      {"b": "No es la cifra de la ley: son 5.000.", "c": "20.000 es un umbral de otras competencias (art. 26), no de la Junta de Gobierno.",
       "d": "50.000 es un umbral de servicios obligatorios (art. 26), no de la Junta de Gobierno."}),
    P(6, "C07", "De acuerdo con el artículo 20.1.a) de la Ley 7/1985, existen en todos los ayuntamientos:",
      ["El Alcalde y el Pleno únicamente.", "El Alcalde, el Pleno y la Junta de Gobierno Local.",
       "El Alcalde, los Tenientes de Alcalde y el Pleno.", "El Pleno, la Junta de Gobierno Local y las Comisiones Informativas."],
      "c", "lbrl", "20", "1", "Art. 20.1.a) LBRL.",
      {"a": "Olvida a los Tenientes de Alcalde.", "b": "La Junta de Gobierno Local solo es obligatoria en municipios de más de 5.000 habitantes.",
       "d": "Ni la Junta de Gobierno ni las Comisiones existen en todos los ayuntamientos."}, 2),
    P(7, "E01", "Según el artículo 8.2 del TREBEP, ¿cuál de los siguientes NO figura como clase de empleado público?",
      ["Funcionarios interinos.", "Personal eventual.", "Personal directivo profesional.", "Personal laboral temporal."],
      "c", "trebep", "8", "2",
      "El art. 8.2 clasifica a los empleados públicos en funcionarios de carrera, interinos, personal laboral y personal eventual. "
      "El personal directivo profesional se regula aparte (art. 13).",
      {"a": "Figura en el art. 8.2.b).", "b": "Figura en el art. 8.2.d).", "d": "El personal laboral puede ser temporal (art. 8.2.c)."}, 2),
    P(8, "E03", "Según el artículo 30 de la Ley 39/2015, cuando los plazos se señalen por días, se entiende que son:",
      ["Naturales, salvo que una ley disponga otro cómputo.",
       "Hábiles, excluyéndose del cómputo los sábados, los domingos y los declarados festivos.",
       "Hábiles, excluyéndose del cómputo solo los domingos y los declarados festivos.",
       "Naturales cuando el plazo sea inferior a diez días."], "b", "ley39-2015", "30", "2", "Art. 30.2 Ley 39/2015.",
      {"a": "Invierte la regla general: son hábiles.", "c": "Era la regla de la Ley 30/1992; la Ley 39/2015 excluye también los sábados.",
       "d": "La ley no distingue según la duración del plazo."}),
    P(9, "E03", "Si un plazo fijado en meses empieza a computarse el 31 de enero y en el mes de vencimiento no hay día equivalente, el plazo expira:",
      ["El primer día del mes siguiente.", "El último día del mes de vencimiento.", "El día 30 del mes de vencimiento en todo caso.",
       "El siguiente día hábil."], "b", "ley39-2015", "30", "4",
      "Art. 30.4: si en el mes de vencimiento no hubiera día equivalente, el plazo expira el último día del mes.",
      {"a": "La ley no traslada el vencimiento al mes siguiente.", "c": "Depende del mes: es el último día (28, 29, 30…).",
       "d": "El traslado al siguiente día hábil es para cuando el último día es inhábil (art. 30.5), no para este caso."}, 3),
    P(10, "E04", "Cuando las normas reguladoras de un procedimiento no fijen el plazo máximo para resolver, este será de:",
      ["Un mes.", "Tres meses.", "Seis meses.", "Un año."], "b", "ley39-2015", "21", "3", "Art. 21.3 Ley 39/2015.",
      {"a": "Un mes es, por ejemplo, el plazo para resolver la reposición (art. 124.2), no el supletorio general.",
       "c": "Seis meses es el máximo que puede fijar una norma sin rango de ley (art. 21.2), no el supletorio.",
       "d": "No es el plazo de la ley."}),
    P(11, "E04", "El plazo máximo para resolver y notificar fijado por la norma reguladora de un procedimiento no podrá exceder, salvo que una norma con rango de ley establezca uno mayor o lo prevea el Derecho de la UE, de:",
      ["Tres meses.", "Seis meses.", "Un año.", "Dieciocho meses."], "b", "ley39-2015", "21", "2", "Art. 21.2 Ley 39/2015.",
      {"a": "Tres meses es el plazo supletorio (art. 21.3).", "c": "No es el límite de la ley.", "d": "No es el límite de la ley."}, 2),
    P(12, "E04", "Si la solicitud de iniciación no reúne los requisitos exigidos, se requerirá al interesado para que la subsane en un plazo de:",
      ["Cinco días.", "Diez días.", "Quince días.", "Un mes."], "b", "ley39-2015", "68", "1",
      "Art. 68.1 Ley 39/2015: diez días, con indicación de que, si no lo hiciera, se le tendrá por desistido.",
      {"a": "No es el plazo de subsanación.", "c": "Quince días no es el plazo del art. 68.1.", "d": "No es el plazo de subsanación."}),
    P(13, "E06", "El plazo para interponer el recurso de alzada contra un acto expreso es de:",
      ["Quince días.", "Un mes.", "Dos meses.", "Tres meses."], "b", "ley39-2015", "122", "1", "Art. 122.1 Ley 39/2015.",
      {"a": "No es el plazo de la ley.", "c": "Dos meses es el plazo general del recurso contencioso-administrativo, no de la alzada.",
       "d": "Tres meses es el plazo para resolver la alzada (art. 122.2), no para interponerla."}),
    P(14, "E06", "El plazo máximo para dictar y notificar la resolución del recurso de reposición es de:",
      ["Un mes.", "Dos meses.", "Tres meses.", "Seis meses."], "a", "ley39-2015", "124", "2", "Art. 124.2 Ley 39/2015.",
      {"b": "No es el plazo de la ley.", "c": "Tres meses es el plazo para resolver la alzada (art. 122.2).", "d": "No es el plazo de la ley."}, 2),
]


def main():
    with tempfile.TemporaryDirectory() as tmp:
        dst = Path(tmp) / "p"
        shutil.copytree(RAIZ, dst, ignore=shutil.ignore_patterns("__pycache__", ".git", "tests", "app", "*.zip"))
        for carpeta in ("datos/preguntas", "datos/tarjetas", "fuentes/leyes"):
            shutil.rmtree(dst / carpeta, ignore_errors=True)
        for norma, arts in ARTICULOS.items():
            c = dst / "fuentes" / "leyes" / norma
            c.mkdir(parents=True)
            bloques = []
            for bid, (titulo, texto) in arts.items():
                texto = texto + "\n\n" + AVISO.strip()
                (c / f"{bid}.md").write_text(f"---\nnorma: {norma}\nbloque: {bid}\ntitulo: {titulo}\nfecha_version: demo\n---\n{texto}\n",
                                             encoding="utf-8")
                bloques.append({"id": bid, "titulo": titulo, "archivo": f"{bid}.md", "fecha_version": "demo",
                                "hash": hashlib.sha256(texto.encode()).hexdigest()[:16]})
            (c / "_indice.json").write_text(json.dumps({"clave": norma, "bloques": bloques}), encoding="utf-8")
        destino = dst / "datos" / "preguntas" / "generadas" / "demo.json"
        destino.parent.mkdir(parents=True)
        destino.write_text(json.dumps(PREGUNTAS, ensure_ascii=False, indent=2), encoding="utf-8")
        lote = dst / "lote.json"
        lote.write_text(json.dumps([{"id": p["id"], "verificacion": {"resultado": "verificada",
                        "motivo": "DEMO: revisada por Claude, no por el verificador del proyecto"}} for p in PREGUNTAS]))
        env = {**os.environ, "OPOS_RAIZ": str(dst)}
        for cmd in (["marcar.py", "aplicar", str(lote)], ["generar_huecos.py", "dipucadiz_aux_44", "--max-por-articulo", "3"],
                    ["generar_huecos.py", "dipucadiz_admin", "--max-por-articulo", "3"],
                    ["construir_banco.py", "--salida", str(RAIZ / "app" / "datos-demo")]):
            r = subprocess.run([sys.executable, str(dst / "scripts" / cmd[0]), *cmd[1:]], env=env, capture_output=True, text=True)
            print(r.stdout.strip() or r.stderr.strip())
            if r.returncode:
                sys.exit(r.stderr)


if __name__ == "__main__":
    main()
