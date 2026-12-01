"""Valida la configuración: leyes, convocatorias, mapas del temario y vigilancia.
Uso: python3 scripts/validar_config.py   (código 1 si hay errores)"""
from __future__ import annotations

import re
import sys

import yaml

from comun import CONFIG, CRITERIOS_NORMATIVA, cargar_yaml, codigos_tema, fecha_corte, token_valido

# Tipos de ejercicio que aparecen en bases de administración local. La app prepara los de TIPOS_CON_APP;
# el resto avisa para prepararlo aparte (ver docs/ROADMAP.md, fase 9).
TIPOS_EJERCICIO = {"test", "practico", "ortografia", "psicotecnico", "ofimatica_practica", "desarrollo", "oral", "idioma"}
TIPOS_CON_APP = {"test", "practico"}


def validar() -> tuple[list[str], list[str]]:
    err, avi = [], []

    def cargar(ruta):
        try:
            return cargar_yaml(ruta) or {}
        except yaml.YAMLError as e:
            err.append(f"{ruta.name}: YAML inválido ({str(e).splitlines()[0]})")
            return None

    # leyes
    leyes = (cargar(CONFIG / "leyes.yaml") or {}).get("leyes", [])
    claves = [l.get("clave") for l in leyes]
    for c in {c for c in claves if claves.count(c) > 1}:
        err.append(f"leyes.yaml: clave duplicada {c}")
    for l in leyes:
        if not l.get("clave") or not l.get("nombre"):
            err.append(f"leyes.yaml: entrada sin clave o nombre: {l}")
        bid = l.get("boe_id")
        if bid and not re.match(r"^BOE-A-\d{4}-\d+$", bid):
            err.append(f"leyes.yaml: boe_id con formato raro en {l.get('clave')}: {bid}")
        if bid and not l.get("titulo_contiene"):
            avi.append(f"leyes.yaml: {l['clave']} sin 'titulo_contiene' (no se podrá comprobar el identificador)")
    normas = set(claves)

    # convocatorias
    convs = {}
    for ruta in sorted((CONFIG / "convocatorias").glob("*.yaml")):
        if ruta.name.startswith("_"):
            continue
        c = cargar(ruta)
        if c is None:
            continue
        cid = c.get("id")
        if cid != ruta.stem:
            err.append(f"{ruta.name}: 'id' ({cid}) debe coincidir con el nombre del archivo")
        convs[cid] = c
        for ej in c.get("ejercicios") or []:
            if ej.get("tipo") == "test":
                if ej.get("opciones") not in (3, 4):
                    avi.append(f"{ruta.name} ej.{ej.get('id')}: 'opciones' sin definir (3 o 4)")
                p = ej.get("puntuacion") or {}
                for k in ("acierto", "error"):
                    if p.get(k) is None:
                        avi.append(f"{ruta.name} ej.{ej.get('id')}: puntuación '{k}' pendiente")
                if (p.get("error") or 0) > 0:
                    err.append(f"{ruta.name} ej.{ej.get('id')}: 'error' debe ser negativo o 0")
        temas_validos = codigos_tema(c) or set()
        vistos_b = {}
        for bid, b in (c.get("bloques") or {}).items():
            for tm in (b or {}).get("temas") or []:
                if temas_validos and tm not in temas_validos:
                    err.append(f"{ruta.name}: el bloque {bid} incluye el tema inexistente {tm}")
                if tm in vistos_b:
                    err.append(f"{ruta.name}: el tema {tm} está en dos bloques ({vistos_b[tm]} y {bid})")
                vistos_b[tm] = bid
        if c.get("bloques") and temas_validos - set(vistos_b):
            avi.append(f"{ruta.name}: temas sin bloque {sorted(temas_validos - set(vistos_b))}")
        norm = c.get("normativa") or {}
        if norm and norm.get("criterio") not in CRITERIOS_NORMATIVA:
            err.append(f"{ruta.name}: normativa.criterio debe ser uno de {sorted(CRITERIOS_NORMATIVA)}")
        elif norm.get("criterio") in ("vigente_publicacion", "vigente_examen", "fecha") and not fecha_corte(c):
            avi.append(f"{ruta.name}: normativa '{norm['criterio']}' sin fecha: se usará la vigente hoy")
        elif not norm:
            avi.append(f"{ruta.name}: sin 'normativa:' (qué redacción de las leyes vale según las bases); se usa la vigente hoy")
        for ej in c.get("ejercicios") or []:
            if ej.get("tipo") not in TIPOS_EJERCICIO:
                err.append(f"{ruta.name} ej.{ej.get('id')}: tipo '{ej.get('tipo')}' desconocido (usa {sorted(TIPOS_EJERCICIO)})")
            elif ej.get("tipo") not in TIPOS_CON_APP:
                avi.append(f"{ruta.name} ej.{ej.get('id')}: ejercicio de tipo '{ej['tipo']}' sin preparación en la app todavía (ver fase 9 del ROADMAP)")
        if not c.get("verificado_contra_bases"):
            avi.append(f"{ruta.name}: aún no comprobada contra las bases oficiales")

    # mapas
    for ruta in sorted((CONFIG / "mapa_temario").glob("*.yaml")):
        m = cargar(ruta)
        if m is None:
            continue
        cid = m.get("convocatoria")
        if cid not in convs:
            err.append(f"mapa {ruta.name}: convocatoria desconocida {cid}")
            continue
        validos = codigos_tema(convs[cid]) or set()
        for tema, info in (m.get("temas") or {}).items():
            if validos and tema not in validos:
                err.append(f"mapa {ruta.name}: tema {tema} no existe en {cid}")
            for n in (info or {}).get("normas") or []:
                if n.get("norma") not in normas:
                    err.append(f"mapa {ruta.name} {tema}: norma desconocida {n.get('norma')}")
                for t in n.get("articulos") or []:
                    if not token_valido(str(t)):
                        err.append(f"mapa {ruta.name} {tema}: artículo no reconocible {t!r}")
        faltan = validos - set((m.get("temas") or {}).keys())
        if faltan:
            avi.append(f"mapa {ruta.name}: temas sin mapear {sorted(faltan)}")
        if m.get("estado") != "revisado":
            avi.append(f"mapa {ruta.name}: estado '{m.get('estado')}' (revísalo contra el Anexo I)")

    if (CONFIG / "vigilancia.yaml").exists():
        cargar(CONFIG / "vigilancia.yaml")
    return err, avi


def main():
    err, avi = validar()
    for a in avi:
        print(f"AVISO  {a}")
    for e in err:
        print(f"ERROR  {e}")
    print(f"\nConfiguración: {len(err)} errores · {len(avi)} avisos")
    sys.exit(1 if err else 0)


if __name__ == "__main__":
    main()
