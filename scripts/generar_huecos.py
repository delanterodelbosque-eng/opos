"""Genera tarjetas de huecos (cloze) a partir del texto literal del BOE, sin usar ningún modelo.
Oculta plazos, mayorías, órganos y cantidades de los artículos del temario y añade distractores
del mismo tipo. Son exactas por construcción: la respuesta es el texto legal.

Uso: python3 scripts/generar_huecos.py [convocatoria] [--max-por-articulo 4]
Salida: datos/tarjetas/<convocatoria>.json
"""
from __future__ import annotations

import argparse
import hashlib
import random
import re
from collections import defaultdict

from comun import TARJETAS_DIR, articulos_de_tema, carpeta_norma, codigos_tema, convocatorias, guardar_json, mapa_temario, rel

NUM = (r"(?:\d+|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|"
       r"dieciséis|diecisiete|dieciocho|diecinueve|veinte|veinticinco|treinta|cuarenta|cuarenta y cinco|cincuenta|"
       r"sesenta|noventa|cien|ciento veinte)")
PATRONES = {
    "plazo": re.compile(rf"\b{NUM}\s+(?:días|día|meses|mes|años|año|horas|hora|semanas|semana)(?:\s+(?:hábiles|naturales))?\b", re.I),
    "mayoria": re.compile(r"\bmayoría\s+(?:absoluta|simple|cualificada)\b|\b(?:dos|tres)\s+(?:tercios|quintos)\b|\bun tercio\b", re.I),
    "organo": re.compile(r"\b(?:Pleno|Tenientes de Alcalde|(?<!Tenientes de )(?<!Teniente de )Alcalde|Junta de Gobierno Local|"
                         r"Teniente de Alcalde|Presidente de la Diputación|"
                         r"Junta de Gobierno|Consejo de Gobierno|Consejo de Ministros|Congreso de los Diputados|Senado|"
                         r"Cortes Generales|Tribunal Constitucional|Defensor del Pueblo|Tribunal de Cuentas|"
                         r"Consejo General del Poder Judicial|Parlamento de Andalucía|Comisión Especial de Cuentas|"
                         r"Diputación Permanente|Rey|Gobierno)\b"),
    "porcentaje": re.compile(r"\b\d+(?:,\d+)?\s*(?:por ciento|%)", re.I),
}
# Valores base para distractores cuando el texto no ofrece suficientes del mismo tipo
LOCALES = ["Pleno", "Alcalde", "Junta de Gobierno Local", "Teniente de Alcalde", "Presidente de la Diputación",
           "Comisión Especial de Cuentas", "Tenientes de Alcalde", "Secretario de la Corporación", "Concejal Delegado",
           "Interventor", "Vicepresidente de la Diputación", "Junta de Portavoces", "Comisión Informativa"]
ESTATALES = ["Consejo de Gobierno", "Consejo de Ministros", "Congreso de los Diputados", "Senado", "Tribunal Constitucional",
             "Defensor del Pueblo", "Tribunal de Cuentas", "Cortes Generales", "Gobierno", "Rey", "Parlamento de Andalucía",
             "Diputación Permanente", "Consejo General del Poder Judicial", "Junta de Gobierno"]
POOL_BASE = {
    "organo": LOCALES + ESTATALES,
    "mayoria": ["mayoría simple", "mayoría absoluta", "dos tercios", "tres quintos"],
}


def familia(organo: str) -> str:
    return "local" if organo.lower() in {o.lower() for o in LOCALES} else "estatal"


FEMENINOS = {"junta de gobierno local", "junta de gobierno", "comisión especial de cuentas", "diputación permanente",
             "junta de portavoces", "comisión informativa"}
PLURALES = {"cortes generales", "tenientes de alcalde"}


def genero(organo: str) -> str:
    o = organo.lower()
    return "pl" if o in PLURALES else ("f" if o in FEMENINOS else "m")


ABREV = r"(?:art|arts|núm|apdo|párr|Sr|Sra|Excmo|Ilmo|etc|cfr|pág|ss)"


def frases(texto: str) -> list[str]:
    cuerpo = texto.split("---", 2)[-1] if texto.startswith("---") else texto
    res = []
    for parrafo in re.split(r"\n\s*\n", cuerpo):  # párrafos: apartados y letras del artículo
        parrafo = re.sub(r"\s+", " ", parrafo).strip()
        if not parrafo or parrafo.startswith(("[Nota BOE]", "[DEMO")):
            continue
        parrafo = re.sub(r"\s*\[…\]\s*", " ", parrafo).strip()
        partes = re.split(r"(?<=[.;:])\s+(?=[A-ZÁÉÍÓÚÑ¿\d])", parrafo)
        unidas = []
        for parte in partes:  # no cortar tras abreviaturas ("art. 21", "núm. 3")
            if unidas and re.search(rf"\b{ABREV}\.$", unidas[-1]):
                unidas[-1] += " " + parte
            else:
                unidas.append(parte)
        res += [u.strip() for u in unidas if 40 <= len(u.strip()) <= 600]
    return res


def frase_util(frase: str) -> bool:
    """Descarta frases que, con el hueco, no se entienden solas: encabezados, letras de una
    enumeración cortadas de su contexto y frases que terminan en dos puntos."""
    f = frase.strip()
    if f.endswith(":") or re.search(r"(Sección|Capítulo|Título)\s+\d|Sección\s+\w+ª", f):
        return False
    if re.match(r"^[a-zñ]\)\s", f) and len(f) < 90:
        return False
    return len(f.split()) >= 7


def variantes_plazo(valor: str) -> list[str]:
    m = re.match(rf"({NUM})\s+(\w+)(\s+(?:hábiles|naturales))?", valor, re.I)
    if not m:
        return []
    num, unidad, cal = m.group(1), m.group(2), m.group(3) or ""
    alternativas = {"días": ["cinco", "diez", "quince", "veinte", "treinta"], "meses": ["un", "dos", "tres", "seis"],
                    "mes": ["dos", "tres", "seis"], "años": ["dos", "tres", "cuatro", "cinco"], "horas": ["24", "48", "72"]}
    res = []
    for n in alternativas.get(unidad.lower(), []):
        if n.lower() != num.lower():
            u = "mes" if n == "un" and unidad.lower().startswith("mes") else ("meses" if unidad.lower() == "mes" else unidad)
            res.append(f"{n} {u}{cal}")
    if cal:
        res.append(f"{num} {unidad} {'naturales' if 'hábiles' in cal else 'hábiles'}")
    return res


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("convocatoria", nargs="?")
    ap.add_argument("--max-por-articulo", type=int, default=4)
    a = ap.parse_args()
    convs = convocatorias()
    ids = [a.convocatoria] if a.convocatoria else [c for c in convs if mapa_temario(c)]

    for cid in ids:
        # 1ª pasada: recoger frases y valores por tipo (pool de distractores)
        candidatos, pool = [], defaultdict(set, {k: set(v) for k, v in POOL_BASE.items()})
        for tema in sorted(codigos_tema(convs[cid]) or []):
            for norma, b in articulos_de_tema(cid, tema):
                c = carpeta_norma(norma)
                texto = (c / b["archivo"]).read_text(encoding="utf-8")
                for fr in frases(texto):
                    util = frase_util(fr)
                    for tipo, pat in PATRONES.items():
                        for m in pat.finditer(fr):
                            pool[tipo].add(m.group(0))
                            if util:
                                candidatos.append((tema, norma, b, fr, tipo, m))
        # 2ª pasada: construir tarjetas
        tarjetas, por_art = [], defaultdict(int)
        for tema, norma, b, fr, tipo, m in candidatos:
            clave = (norma, b["id"])
            if por_art[clave] >= a.max_por_articulo:
                continue
            valor = m.group(0)
            tid = "HUE-" + hashlib.sha1(f"{cid}{norma}{b['id']}{fr}{m.start()}".encode()).hexdigest()[:10]
            rnd = random.Random(tid)
            distract = variantes_plazo(valor) if tipo == "plazo" else []
            otros = [v for v in pool[tipo] if v.lower() != valor.lower() and v.lower() not in fr.lower()]
            if tipo == "organo":  # mismo género que la respuesta para no regalar la pista ("el _____")
                mismo_genero = [v for v in otros if genero(v) == genero(valor)]
                misma_familia = [v for v in mismo_genero if familia(v) == familia(valor)]
                otros = misma_familia if len(misma_familia) >= 3 else misma_familia + [v for v in mismo_genero if v not in misma_familia]
            rnd.shuffle(otros)
            distract = [d for d in distract if d.lower() != valor.lower() and d.lower() not in fr.lower()]
            distract = list(dict.fromkeys(distract + otros))[:3]
            if len(distract) < 3:
                continue
            opciones_lista = distract + [valor]
            rnd.shuffle(opciones_lista)
            letras = "abcd"
            tarjetas.append({
                "id": tid, "tipo": tipo, "norma": norma, "articulo": b["titulo"].split(".")[0], "bloque": b["id"],
                "version_boe": b.get("fecha_version"), "temas": {cid: [tema]},
                "frase": fr[:m.start()] + "_____" + fr[m.end():], "respuesta": valor,
                "opciones": {letras[i]: v for i, v in enumerate(opciones_lista)},
                "correcta": letras[opciones_lista.index(valor)],
            })
            por_art[clave] += 1
        destino = TARJETAS_DIR / f"{cid}.json"
        guardar_json(destino, tarjetas)
        tipos = defaultdict(int)
        for t in tarjetas:
            tipos[t["tipo"]] += 1
        print(f"{cid}: {len(tarjetas)} tarjetas ({dict(tipos)}) → {rel(destino)}"
              + ("" if tarjetas else "  (¿están descargadas las leyes? /actualizar-fuentes)"))


if __name__ == "__main__":
    main()
