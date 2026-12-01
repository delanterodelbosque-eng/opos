"""Cada test trabaja sobre una copia temporal del proyecto (OPOS_RAIZ), nunca sobre tus datos."""
import hashlib
import importlib
import json
import shutil
import sys
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parent.parent
MODULOS = {p.stem for p in (RAIZ / "scripts").glob("*.py")}

ARTICULOS = {
    "a29": ("Artículo 29. Obligatoriedad de términos y plazos.",
            "Los términos y plazos establecidos en esta u otras leyes obligan a las autoridades y personal al servicio "
            "de las Administraciones Públicas competentes para la tramitación de los asuntos."),
    "a30": ("Artículo 30. Cómputo de plazos.",
            "2. Siempre que por Ley o en el Derecho de la Unión Europea no se exprese otro cómputo, cuando los plazos "
            "se señalen por días, se entiende que éstos son hábiles, excluyéndose del cómputo los sábados, los domingos "
            "y los declarados festivos. 4. Si el plazo se fija en meses o años, estos se computarán a partir del día "
            "siguiente a aquel en que tenga lugar la notificación. El plazo de recurso será de un mes."),
    "a30bis": ("Artículo 30 bis. Prueba.", "Texto de prueba de un artículo bis con diez días naturales de plazo para alegar."),
    "a47": ("Artículo 47. Nulidad de pleno derecho.",
            "1. Los actos de las Administraciones Públicas son nulos de pleno derecho cuando así lo acuerde el Pleno "
            "por mayoría absoluta en el plazo de quince días hábiles desde la propuesta del Alcalde."),
    "da2": ("Disposición adicional segunda. Adhesión.", "Las Comunidades Autónomas y las Entidades Locales podrán adherirse "
            "voluntariamente en el plazo de tres meses a las plataformas del Estado, según acuerde la Junta de Gobierno Local."),
}


class Proyecto:
    def __init__(self, raiz: Path):
        self.raiz = raiz

    def mod(self, nombre):
        return importlib.import_module(nombre)

    def instalar_ley(self, clave="ley39-2015", articulos=ARTICULOS, fecha="20151002"):
        carpeta = self.raiz / "fuentes" / "leyes" / clave
        carpeta.mkdir(parents=True, exist_ok=True)
        bloques = []
        for bid, (titulo, texto) in articulos.items():
            (carpeta / f"{bid}.md").write_text(
                f"---\nnorma: {clave}\nbloque: {bid}\ntitulo: {titulo}\nfecha_version: {fecha}\n---\n{texto}\n", encoding="utf-8")
            bloques.append({"id": bid, "titulo": titulo, "fecha_actualizacion": fecha, "archivo": f"{bid}.md",
                            "fecha_version": fecha, "hash": hashlib.sha256(texto.encode()).hexdigest()[:16]})
        (carpeta / "_indice.json").write_text(json.dumps({"clave": clave, "fecha_actualizacion": fecha, "bloques": bloques}),
                                              encoding="utf-8")

    def escribir_preguntas(self, nombre, preguntas, carpeta="generadas"):
        ruta = self.raiz / "datos" / "preguntas" / carpeta / nombre
        ruta.parent.mkdir(parents=True, exist_ok=True)
        ruta.write_text(json.dumps(preguntas, ensure_ascii=False, indent=2), encoding="utf-8")
        return ruta

    def leer(self, ruta):
        return json.loads(Path(ruta).read_text(encoding="utf-8"))


def pregunta(**kw):
    base = {
        "id": "GEN-T-E03-001", "origen": "generada",
        "enunciado": "Según el artículo 30 de la Ley 39/2015, cuando los plazos se señalen por días, son:",
        "opciones": {"a": "Naturales.", "b": "Hábiles, excluidos sábados, domingos y festivos.",
                     "c": "Hábiles, excluidos solo domingos y festivos.", "d": "Naturales si son menos de diez."},
        "correcta": "b", "explicacion": "Art. 30.2.",
        "referencias": [{"norma": "ley39-2015", "articulo": "30", "apartado": "2"}],
        "temas": {"dipucadiz_aux_44": ["E03"]}, "dificultad": 1, "estado": "pendiente",
        "generacion": {"agente": "test", "modelo": "-", "fecha": "2026-11-30"},
    }
    base.update(kw)
    return base


@pytest.fixture
def proy(tmp_path, monkeypatch):
    destino = tmp_path / "proyecto"
    patrones = shutil.ignore_patterns("__pycache__", ".git", "tests", "*.zip")
    # Los datos reales del proyecto no se copian (las carpetas quedan vacías): cada test crea lo que necesita
    # (instalar_ley, escribir_preguntas) y así no depende de lo que haya descargado o generado el usuario.
    vacias = {(RAIZ / c).resolve() for c in (
        "fuentes/leyes", "fuentes/local", "fuentes/examenes", "fuentes/progreso", "datos/borradores", "datos/tarjetas",
        "datos/preguntas/oficiales", "datos/preguntas/generadas", "datos/preguntas/importadas", "app/datos")}

    def ignorar(carpeta, nombres):
        if Path(carpeta).resolve() in vacias:
            return set(nombres)
        return patrones(carpeta, nombres)

    shutil.copytree(RAIZ, destino, ignore=ignorar)
    ejemplo = destino / "datos" / "preguntas" / "generadas" / "_ejemplo.json"
    if ejemplo.exists():
        ejemplo.unlink()
    monkeypatch.setenv("OPOS_RAIZ", str(destino))
    monkeypatch.setenv("OPOS_CLAVES", str(tmp_path / "claves"))
    monkeypatch.syspath_prepend(str(destino / "scripts"))
    for m in MODULOS:
        sys.modules.pop(m, None)
    yield Proyecto(destino)
    for m in MODULOS:
        sys.modules.pop(m, None)
