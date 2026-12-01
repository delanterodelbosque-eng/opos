"""Coherencia del esqueleto de Claude Code: agentes, skills, scripts y documentos se referencian bien entre sí."""
import json
import re
from pathlib import Path

import yaml

RAIZ = Path(__file__).resolve().parent.parent
AGENTES = RAIZ / ".claude" / "agents"
SKILLS = RAIZ / ".claude" / "skills"


def frontmatter(ruta: Path) -> dict:
    texto = ruta.read_text(encoding="utf-8")
    assert texto.startswith("---\n"), f"{ruta} sin frontmatter"
    return yaml.safe_load(texto.split("---", 2)[1])


def test_agentes_bien_formados():
    nombres = set()
    for a in AGENTES.glob("*.md"):
        fm = frontmatter(a)
        assert fm["name"] == a.stem and fm.get("description") and fm.get("model") in ("sonnet", "opus", "haiku", "inherit"), a.name
        nombres.add(fm["name"])
    assert {"importador", "entrenador", "verificador", "redactor"} <= nombres


def test_skills_bien_formados_y_agentes_existentes():
    agentes = {a.stem for a in AGENTES.glob("*.md")}
    for s in SKILLS.glob("*/SKILL.md"):
        fm = frontmatter(s)
        assert fm["name"] == s.parent.name and fm.get("description"), s
        cuerpo = s.read_text(encoding="utf-8")
        for mencion in re.findall(r"\*\*([a-z][a-z\-]+)\*\*", cuerpo):
            if mencion in {"opus", "sonnet", "revisa", "sin"}:
                continue
            if "-" in mencion or mencion in {"importador", "entrenador", "verificador", "clasificador", "extractor",
                                             "redactor", "alegante", "calibrando", "ideador"}:
                assert mencion in agentes, f"{s.parent.name} menciona el agente inexistente {mencion}"


def test_scripts_citados_existen():
    citados = set()
    for md in [*RAIZ.glob(".claude/**/*.md"), RAIZ / "CLAUDE.md", RAIZ / "README.md", *RAIZ.glob("docs/*.md")]:
        citados |= set(re.findall(r"scripts/([a-z_]+\.(?:py|sh|ps1))", md.read_text(encoding="utf-8")))
    faltan = sorted(c for c in citados if not (RAIZ / "scripts" / c).exists())
    assert not faltan, f"scripts citados que no existen: {faltan}"


def test_hooks_de_agentes_apuntan_a_scripts_reales():
    for a in AGENTES.glob("*.md"):
        for script in re.findall(r"scripts/(hook_[a-z_]+\.py)", a.read_text(encoding="utf-8")):
            assert (RAIZ / "scripts" / script).exists(), f"{a.name}: {script}"
    ajustes = json.loads((RAIZ / ".claude" / "settings.json").read_text(encoding="utf-8"))
    assert "Bash(python3 scripts/*)" in ajustes["permissions"]["allow"]


def test_privado_nunca_en_git():
    ignorados = (RAIZ / ".gitignore").read_text(encoding="utf-8")
    for ruta in ("datos/preguntas/importadas/", "app/datos/privado.json", "fuentes/entrada/*", "fuentes/progreso/*"):
        assert ruta in ignorados
