#!/usr/bin/env python3
"""Escáner de seguridad por patrones del Mentor de Código.

Busca en el código fuente patrones asociados a vulnerabilidades habituales
(OWASP Top 10): secretos escritos en el código, inyección SQL y de comandos,
eval/exec, XSS, criptografía débil, TLS desactivado, modo debug, etc.

Es un análisis estático por expresiones regulares: rápido y sin dependencias,
pero puede dar falsos positivos. El agente debe verificar cada hallazgo.

Uso:
    python escanear_seguridad.py <archivo-o-carpeta> [--json] [--estricto]
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

EXTENSIONES = {
    ".py", ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".java", ".kt", ".php",
    ".rb", ".go", ".cs", ".c", ".cpp", ".html", ".htm", ".vue", ".sql", ".sh",
    ".env", ".yml", ".yaml", ".json", ".ini", ".cfg", ".toml", ".properties",
}
CARPETAS_IGNORADAS = {
    ".git", "node_modules", "venv", ".venv", "env", "__pycache__", "dist",
    "build", ".idea", ".vscode", ".pytest_cache", "coverage",
}
TAMANO_MAXIMO = 1_000_000  # bytes; los archivos más grandes se omiten
ORDEN_GRAVEDAD = {"ALTA": 0, "MEDIA": 1, "BAJA": 2}


@dataclass(frozen=True)
class Regla:
    id: str
    gravedad: str
    owasp: str
    titulo: str
    patron: re.Pattern
    recomendacion: str
    revisa_comentarios: bool = False  # los secretos importan aunque estén comentados
    es_secreto: bool = False  # enmascarar el valor en la salida


@dataclass
class Hallazgo:
    id: str
    gravedad: str
    owasp: str
    titulo: str
    archivo: str
    linea: int
    codigo: str
    recomendacion: str


RUTA_REGLAS = Path(__file__).resolve().parent.parent / "reglas.json"


def traducir_patron(patron: str) -> str:
    """Convierte la sintaxis de JavaScript de reglas.json a la del módulo re de Python."""
    patron = re.sub(r"\(\?<(?=[A-Za-z_])", "(?P<", patron)  # (?<nombre>  ->  (?P<nombre>
    return re.sub(r"\\k<(\w+)>", r"(?P=\1)", patron)  # \k<nombre>  ->  (?P=nombre)


def cargar_reglas(ruta: Path = RUTA_REGLAS) -> list[Regla]:
    datos = json.loads(ruta.read_text(encoding="utf-8"))
    reglas = []
    for r in datos["reglas"]:
        flags = re.I if "i" in r.get("flags", "") else 0
        reglas.append(Regla(
            r["id"], r["gravedad"], r["owasp"], r["titulo"],
            re.compile(traducir_patron(r["patron"]), flags), r["recomendacion"],
            revisa_comentarios=r.get("revisaComentarios", False),
            es_secreto=r.get("esSecreto", False),
        ))
    return reglas


REGLAS: list[Regla] = cargar_reglas()

_COMENTARIO = re.compile(r"^\s*(#|//|/\*|\*|<!--|--)")
_CADENA = re.compile(r"""(["'])([^"'\n]{0,})\1""")


def enmascarar(linea: str) -> str:
    """Oculta el valor de las cadenas de una línea, dejando solo los 3 primeros caracteres."""

    def _ocultar(m: re.Match) -> str:
        comillas, valor = m.group(1), m.group(2)
        if len(valor) <= 3:
            return m.group(0)
        return f"{comillas}{valor[:3]}****{comillas}"

    linea = _CADENA.sub(_ocultar, linea)
    return re.sub(r"(AKIA[0-9A-Z]{2})[0-9A-Z]{14}", r"\1****", linea)


def archivos_a_analizar(ruta: Path) -> list[Path]:
    if ruta.is_file():
        return [ruta]
    resultado = []
    for raiz, carpetas, archivos in os.walk(ruta):
        carpetas[:] = sorted(c for c in carpetas if c not in CARPETAS_IGNORADAS)
        for nombre in sorted(archivos):
            p = Path(raiz) / nombre
            if p.suffix.lower() in EXTENSIONES or nombre.startswith(".env"):
                resultado.append(p)
    return resultado


def escanear_texto(texto: str, nombre_archivo: str = "<texto>") -> list[Hallazgo]:
    hallazgos = []
    for num, linea in enumerate(texto.splitlines(), start=1):
        es_comentario = bool(_COMENTARIO.match(linea))
        for regla in REGLAS:
            if es_comentario and not regla.revisa_comentarios:
                continue
            if regla.patron.search(linea):
                codigo = linea.strip()
                if regla.es_secreto:
                    codigo = enmascarar(codigo)
                hallazgos.append(Hallazgo(
                    regla.id, regla.gravedad, regla.owasp, regla.titulo,
                    nombre_archivo, num, codigo[:160], regla.recomendacion,
                ))
    return hallazgos


def escanear(ruta: Path) -> tuple[list[Hallazgo], int]:
    hallazgos: list[Hallazgo] = []
    archivos = archivos_a_analizar(ruta)
    analizados = 0
    for archivo in archivos:
        try:
            if archivo.stat().st_size > TAMANO_MAXIMO:
                continue
            texto = archivo.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        analizados += 1
        hallazgos.extend(escanear_texto(texto, archivo.as_posix()))
    hallazgos.sort(key=lambda h: (ORDEN_GRAVEDAD[h.gravedad], h.archivo, h.linea))
    return hallazgos, analizados


def resumen(hallazgos: list[Hallazgo]) -> dict[str, int]:
    conteo = {g: 0 for g in ORDEN_GRAVEDAD}
    for h in hallazgos:
        conteo[h.gravedad] += 1
    return conteo


def imprimir_texto(hallazgos: list[Hallazgo], analizados: int) -> None:
    c = resumen(hallazgos)
    print("Escáner de seguridad · Mentor de Código")
    print(f"Archivos analizados: {analizados} · Hallazgos: {len(hallazgos)} "
          f"(Alta: {c['ALTA']}, Media: {c['MEDIA']}, Baja: {c['BAJA']})")
    if not hallazgos:
        print("\nNo se han encontrado patrones inseguros conocidos. "
              "Recuerda revisar manualmente el control de acceso y la validación de entradas.")
        return
    for h in hallazgos:
        print(f"\n[{h.gravedad}] {h.id} {h.owasp} — {h.archivo}:{h.linea}")
        print(f"  {h.titulo}")
        print(f"  > {h.codigo}")
        print(f"  Recomendación: {h.recomendacion}")
    print("\nAviso: análisis por patrones. Verifica cada hallazgo manualmente (puede haber falsos positivos).")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Escáner de seguridad del Mentor de Código.")
    parser.add_argument("ruta", help="Archivo o carpeta a analizar")
    parser.add_argument("--json", action="store_true", help="Salida en formato JSON")
    parser.add_argument("--estricto", action="store_true",
                        help="Devuelve código de salida 1 si hay hallazgos de gravedad ALTA")
    args = parser.parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    ruta = Path(args.ruta)
    if not ruta.exists():
        print(f"Error: no existe la ruta '{ruta}'", file=sys.stderr)
        return 2

    hallazgos, analizados = escanear(ruta)
    if args.json:
        print(json.dumps({
            "archivos_analizados": analizados,
            "resumen": resumen(hallazgos),
            "hallazgos": [asdict(h) for h in hallazgos],
        }, ensure_ascii=False, indent=2))
    else:
        imprimir_texto(hallazgos, analizados)

    if args.estricto and resumen(hallazgos)["ALTA"] > 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
