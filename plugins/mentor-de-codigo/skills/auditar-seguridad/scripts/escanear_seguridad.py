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


def _r(patron: str, flags: int = 0) -> re.Pattern:
    return re.compile(patron, flags)


REGLAS: list[Regla] = [
    Regla(
        "SEC001", "ALTA", "A07:2021 Fallos de autenticación",
        "Contraseña, token o clave API escrita en el código",
        _r(r"""\b\w*(password|passwd|pwd|contrase[ñn]a|secret|secreto|api[_-]?key|apikey|token|access[_-]?key|private[_-]?key)\w*["']?\s*[:=]\s*["'][^"'\s]{4,}["']""", re.I),
        "Mueve el secreto a una variable de entorno (os.environ / process.env) o a un "
        "archivo .env excluido en .gitignore, y revoca el valor expuesto.",
        revisa_comentarios=True, es_secreto=True,
    ),
    Regla(
        "SEC002", "ALTA", "A02:2021 Fallos criptográficos",
        "Clave de acceso de AWS en el código",
        _r(r"\bAKIA[0-9A-Z]{16}\b"),
        "Revoca la clave en la consola de AWS y usa roles o variables de entorno.",
        revisa_comentarios=True, es_secreto=True,
    ),
    Regla(
        "SEC003", "ALTA", "A02:2021 Fallos criptográficos",
        "Clave privada incluida en el código",
        _r(r"-----BEGIN (RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----"),
        "Elimina la clave del repositorio (también del historial de git) y genera una nueva.",
        revisa_comentarios=True, es_secreto=True,
    ),
    Regla(
        "SEC004", "ALTA", "A03:2021 Inyección",
        "Ejecución dinámica de código (eval / exec / new Function)",
        _r(r"(?<![\w.])(eval|exec)\s*\(|\bnew\s+Function\s*\("),
        "No ejecutes texto como código. Usa json.loads / ast.literal_eval / JSON.parse "
        "o un diccionario de funciones permitidas.",
    ),
    Regla(
        "SEC005", "ALTA", "A03:2021 Inyección",
        "Comando del sistema que puede permitir inyección de comandos",
        _r(r"\bos\.(system|popen)\s*\(|shell\s*=\s*True|\bexecSync\s*\(|child_process\.exec\s*\("),
        "Usa subprocess.run([...]) con una lista de argumentos y shell=False "
        "(o execFile en Node) y valida las entradas.",
    ),
    Regla(
        "SEC006", "ALTA", "A03:2021 Inyección",
        "Consulta SQL construida con f-string, concatenación o format (inyección SQL)",
        _r(
            r"""\b(execute|executemany|query|raw)\s*\(\s*f["']"""
            r"""|\bf["'][^"'\n]*\b(SELECT|INSERT|UPDATE|DELETE|DROP)\b[^"'\n]*\{"""
            r"""|(?P<q>["'])(?:(?!(?P=q)).)*\b(SELECT|INSERT|UPDATE|DELETE|DROP)\b(?:(?!(?P=q)).)*(?P=q)\s*(\+|%\s|\.format\s*\()"""
            r"""|`[^`\n]*\b(SELECT|INSERT|UPDATE|DELETE|DROP)\b[^`\n]*\$\{""",
            re.I,
        ),
        "Usa consultas parametrizadas: cursor.execute('... WHERE id = ?', (id,)).",
    ),
    Regla(
        "SEC007", "ALTA", "A08:2021 Fallos de integridad de datos",
        "Deserialización insegura (pickle / marshal / yaml.load sin SafeLoader)",
        _r(r"\b(pickle|cPickle|marshal)\.loads?\s*\(|\byaml\.load\s*\((?![^)]*SafeLoader)"),
        "No deserialices datos no confiables con pickle. Usa JSON o yaml.safe_load.",
    ),
    Regla(
        "SEC008", "MEDIA", "A02:2021 Fallos criptográficos",
        "Algoritmo de hash débil (MD5 / SHA-1)",
        _r(r"""hashlib\.(md5|sha1)\s*\(|createHash\(\s*["'](md5|sha1)["']|(?<![\w.])md5\s*\(""", re.I),
        "Para contraseñas usa bcrypt, scrypt o argon2. Para integridad, SHA-256 o superior.",
    ),
    Regla(
        "SEC009", "MEDIA", "A03:2021 Inyección (XSS)",
        "Inserción de HTML sin escapar (posible XSS)",
        _r(r"\.(innerHTML|outerHTML)\s*\+?=|document\.write(ln)?\s*\(|dangerouslySetInnerHTML|\|\s*safe\b|\{\{\{"),
        "Usa textContent / innerText o escapa el contenido antes de insertarlo en la página.",
    ),
    Regla(
        "SEC010", "MEDIA", "A02:2021 Fallos criptográficos",
        "Verificación de certificados TLS desactivada",
        _r(r"verify\s*=\s*False|rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED|CERT_NONE"),
        "Mantén la verificación TLS activa; si usas un certificado propio, indica su ruta.",
    ),
    Regla(
        "SEC011", "MEDIA", "A05:2021 Configuración de seguridad incorrecta",
        "Modo debug activado",
        _r(r"\bdebug\s*[=:]\s*true\b", re.I),
        "Desactiva el modo debug en producción y léelo de una variable de entorno.",
    ),
    Regla(
        "SEC012", "MEDIA", "A02:2021 Fallos criptográficos",
        "Generador aleatorio no criptográfico usado para tokens o contraseñas",
        _r(r"\b\w*(token|password|passwd|secret|clave|contrase[ñn]a|otp|session|codigo)\w*\s*=.*\b(random\.(random|randint|choice|choices|randrange)|Math\.random)\s*\(", re.I),
        "Usa el módulo secrets (Python) o crypto.randomUUID / crypto.getRandomValues (JS).",
    ),
    Regla(
        "SEC013", "BAJA", "A05:2021 Configuración de seguridad incorrecta",
        "CORS abierto a cualquier origen",
        _r(r"""Access-Control-Allow-Origin["']?\s*[:,]\s*["']\*|\borigins?\s*[:=]\s*["']\*["']""", re.I),
        "Limita CORS a los dominios que realmente necesitan acceder a la API.",
    ),
    Regla(
        "SEC014", "BAJA", "A09:2021 Fallos de registro y monitorización",
        "Posible registro de datos sensibles en logs o consola",
        _r(r"\b(print|console\.(log|info|debug)|log(ger|ging)?\.(info|debug|warning|error))\s*\(.*\b(password|passwd|contrase[ñn]a|token|secret|tarjeta)", re.I),
        "No muestres ni registres contraseñas, tokens ni datos de tarjetas.",
    ),
]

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
