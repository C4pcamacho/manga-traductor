"""Nexo en Manga Traductor: memoria local que aprende de tus correcciones.

Basado en la idea de memoria y refuerzo de NEXO CODE (MIT, Jhan_Camacho).
No es un modelo de lenguaje: recuerda, busca parecidos y aplica tu glosario.
"""
import json
import re

estado = {"memoria": {}, "glosario": {}}


def _clave(texto):
    return "".join(re.findall(r"\w+", str(texto).lower()))


def _trozos(clave):
    return {clave[i:i + 2] for i in range(len(clave) - 1)} or {clave}


def cargar(datos):
    global estado
    try:
        nuevo = json.loads(datos)
        estado = {"memoria": dict(nuevo["memoria"]), "glosario": dict(nuevo["glosario"])}
    except (ValueError, KeyError, TypeError):
        estado = {"memoria": {}, "glosario": {}}
    return resumen()


def guardar():
    return json.dumps(estado, ensure_ascii=False)


def resumen():
    return json.dumps({"frases": len(estado["memoria"]), "nombres": len(estado["glosario"])})


def aprender(idioma, original, correccion):
    clave = _clave(original)
    if clave and correccion.strip():
        llave = idioma[:3] + "|" + clave
        estado["memoria"].pop(llave, None)
        estado["memoria"][llave] = correccion.strip()
        while len(estado["memoria"]) > 2000:
            estado["memoria"].pop(next(iter(estado["memoria"])))
    return resumen()


def recordar(idioma, original):
    clave, prefijo = _clave(original), idioma[:3] + "|"
    exacta = estado["memoria"].get(prefijo + clave)
    if exacta or len(clave) < 8:
        return exacta or ""
    buscados, mejor, puntos = _trozos(clave), "", 0.0
    for llave, correccion in estado["memoria"].items():
        if llave.startswith(prefijo):
            otros = _trozos(llave[len(prefijo):])
            parecido = len(buscados & otros) / len(buscados | otros)
            if parecido > puntos:
                mejor, puntos = correccion, parecido
    return mejor if puntos >= 0.9 else ""


def nombre(mal, bien):
    if mal.strip():
        if bien.strip():
            estado["glosario"][mal.strip()] = bien.strip()
        else:
            estado["glosario"].pop(mal.strip(), None)
    return resumen()


def aplicar(traduccion):
    for mal, bien in estado["glosario"].items():
        traduccion = re.sub(r"(?<!\w)" + re.escape(mal) + r"(?!\w)", lambda _: bien, traduccion, flags=re.IGNORECASE)
    return traduccion


def olvidar():
    estado["memoria"].clear()
    estado["glosario"].clear()
    return resumen()
