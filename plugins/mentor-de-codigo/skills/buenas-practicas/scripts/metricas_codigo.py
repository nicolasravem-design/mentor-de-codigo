#!/usr/bin/env python3
"""Métricas de calidad de código del Mentor de Código.

- Python: análisis preciso con el módulo `ast` (por función: líneas, parámetros,
  complejidad ciclomática, profundidad de anidación, docstring y nombre).
- Otros lenguajes (JS, TS, Java, C#, PHP...): estimación por llaves e indentación.

Uso:
    python metricas_codigo.py <archivo-o-carpeta> [--json]
"""

from __future__ import annotations

import argparse
import ast
import json
import os
import re
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

UMBRALES = {
    "lineas_funcion": 30,
    "complejidad": 10,
    "anidacion": 3,
    "parametros": 4,
    "longitud_linea": 100,
}
EXT_PYTHON = {".py"}
EXT_LLAVES = {".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".java", ".kt", ".cs",
              ".c", ".cpp", ".h", ".hpp", ".php", ".go", ".rs", ".swift", ".dart"}
CARPETAS_IGNORADAS = {".git", "node_modules", "venv", ".venv", "env", "__pycache__",
                      "dist", "build", ".idea", ".vscode", ".pytest_cache", "coverage"}

SNAKE_CASE = re.compile(r"^_{0,2}[a-z][a-z0-9_]*$|^__\w+__$")
PASCAL_CASE = re.compile(r"^_?[A-Z][A-Za-z0-9]*$")
CAMEL_CASE = re.compile(r"^[a-z_$][A-Za-z0-9_$]*$")


@dataclass
class MetricaFuncion:
    nombre: str
    linea: int
    lineas: int
    parametros: int
    complejidad: int | None
    anidacion: int
    tiene_docstring: bool | None
    avisos: list[str] = field(default_factory=list)


@dataclass
class MetricaArchivo:
    archivo: str
    lenguaje: str
    lineas_totales: int
    lineas_codigo: int
    lineas_comentario: int
    lineas_largas: list[int]
    todos: int
    funciones: list[MetricaFuncion]
    avisos: list[str] = field(default_factory=list)
    precision: str = "exacta"


# ---------------------------------------------------------------- Python (ast)

_RAMAS = (ast.If, ast.For, ast.AsyncFor, ast.While, ast.ExceptHandler, ast.IfExp, ast.Assert)
_BLOQUES = (ast.If, ast.For, ast.AsyncFor, ast.While, ast.With, ast.AsyncWith, ast.Try)
if hasattr(ast, "Match"):
    _BLOQUES = _BLOQUES + (ast.Match,)
if hasattr(ast, "TryStar"):
    _BLOQUES = _BLOQUES + (ast.TryStar,)
_DEFINICIONES = (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.Lambda)


def _hijos_sin_definiciones(nodo: ast.AST):
    """Recorre los descendientes sin entrar en funciones o clases anidadas."""
    for hijo in ast.iter_child_nodes(nodo):
        if isinstance(hijo, _DEFINICIONES):
            continue
        yield hijo
        yield from _hijos_sin_definiciones(hijo)


def complejidad_ciclomatica(funcion: ast.AST) -> int:
    total = 1
    for nodo in _hijos_sin_definiciones(funcion):
        if isinstance(nodo, _RAMAS):
            total += 1
        elif isinstance(nodo, ast.BoolOp):
            total += len(nodo.values) - 1
        elif isinstance(nodo, ast.comprehension):
            total += 1 + len(nodo.ifs)
        elif hasattr(ast, "match_case") and isinstance(nodo, ast.match_case):
            total += 1
    return total


def profundidad_anidacion(nodo: ast.AST, actual: int = 0) -> int:
    maximo = actual
    for hijo in ast.iter_child_nodes(nodo):
        if isinstance(hijo, _DEFINICIONES):
            continue
        es_elif = (isinstance(nodo, ast.If) and isinstance(hijo, ast.If)
                   and nodo.orelse == [hijo])  # un elif está al mismo nivel que su if
        siguiente = actual + 1 if isinstance(hijo, _BLOQUES) and not es_elif else actual
        maximo = max(maximo, profundidad_anidacion(hijo, siguiente))
    return maximo


def _contar_parametros(args: ast.arguments) -> int:
    nombres = [a.arg for a in args.posonlyargs + args.args + args.kwonlyargs]
    if nombres and nombres[0] in ("self", "cls"):
        nombres = nombres[1:]
    return len(nombres) + (1 if args.vararg else 0) + (1 if args.kwarg else 0)


def analizar_python(texto: str, nombre: str) -> MetricaArchivo:
    lineas = texto.splitlines()
    archivo = MetricaArchivo(
        archivo=nombre, lenguaje="Python", lineas_totales=len(lineas),
        lineas_codigo=sum(1 for l in lineas if l.strip() and not l.strip().startswith("#")),
        lineas_comentario=sum(1 for l in lineas if l.strip().startswith("#")),
        lineas_largas=[i for i, l in enumerate(lineas, 1) if len(l) > UMBRALES["longitud_linea"]],
        todos=sum(1 for l in lineas if re.search(r"\b(TODO|FIXME|XXX)\b", l)),
        funciones=[],
    )
    try:
        arbol = ast.parse(texto)
    except SyntaxError as e:
        archivo.avisos.append(f"Error de sintaxis en la línea {e.lineno}: {e.msg}")
        return archivo

    for nodo in ast.walk(arbol):
        if isinstance(nodo, ast.ClassDef) and not PASCAL_CASE.match(nodo.name):
            archivo.avisos.append(f"Clase '{nodo.name}' (línea {nodo.lineno}) no usa PascalCase")
        if not isinstance(nodo, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        m = MetricaFuncion(
            nombre=nodo.name,
            linea=nodo.lineno,
            lineas=(nodo.end_lineno or nodo.lineno) - nodo.lineno + 1,
            parametros=_contar_parametros(nodo.args),
            complejidad=complejidad_ciclomatica(nodo),
            anidacion=profundidad_anidacion(nodo),
            tiene_docstring=ast.get_docstring(nodo) is not None,
        )
        _avisos_funcion(m)
        if not SNAKE_CASE.match(m.nombre):
            m.avisos.append("el nombre no usa snake_case (PEP 8)")
        if not m.tiene_docstring and m.lineas > 5:
            m.avisos.append("sin docstring")
        archivo.funciones.append(m)
    archivo.funciones.sort(key=lambda f: f.linea)
    return archivo


# ------------------------------------------------- Lenguajes con llaves (estimado)

_INICIO_FUNCION = re.compile(
    r"""^\s*(?:export\s+)?(?:async\s+)?function\s*\*?\s*(?P<n1>[\w$]+)\s*\((?P<p1>[^)]*)\)"""
    r"""|^\s*(?:export\s+)?(?:const|let|var)\s+(?P<n2>[\w$]+)\s*=\s*(?:async\s*)?\((?P<p2>[^)]*)\)\s*=>"""
    r"""|^\s*(?:public|private|protected|static|final|async|override|\s)*[\w<>\[\],?]+\s+(?P<n3>[A-Za-z_]\w*)\s*\((?P<p3>[^)]*)\)\s*(?:throws\s+[\w., ]+)?\s*\{"""
)
_PALABRAS_RESERVADAS = {"if", "for", "while", "switch", "catch", "return", "else", "new", "do"}
_RAMAS_LLAVES = re.compile(r"\b(if|for|while|case|catch)\b|&&|\|\||\?(?!\.)")


def _sin_cadenas(linea: str) -> str:
    return re.sub(r"""(["'`])(?:\\.|(?!\1).)*\1""", '""', linea.split("//")[0])


def analizar_llaves(texto: str, nombre: str, lenguaje: str) -> MetricaArchivo:
    lineas = texto.splitlines()
    archivo = MetricaArchivo(
        archivo=nombre, lenguaje=lenguaje, lineas_totales=len(lineas),
        lineas_codigo=sum(1 for l in lineas if l.strip() and not l.strip().startswith(("//", "/*", "*"))),
        lineas_comentario=sum(1 for l in lineas if l.strip().startswith(("//", "/*", "*"))),
        lineas_largas=[i for i, l in enumerate(lineas, 1) if len(l) > UMBRALES["longitud_linea"]],
        todos=sum(1 for l in lineas if re.search(r"\b(TODO|FIXME|XXX)\b", l)),
        funciones=[], precision="estimada",
    )
    i = 0
    while i < len(lineas):
        m = _INICIO_FUNCION.match(lineas[i])
        nombre_f = m and (m.group("n1") or m.group("n2") or m.group("n3"))
        if not m or nombre_f in _PALABRAS_RESERVADAS:
            i += 1
            continue
        params = (m.group("p1") or m.group("p2") or m.group("p3") or "").strip()
        n_params = len([p for p in params.split(",") if p.strip()]) if params else 0

        profundidad, max_prof, complejidad, fin, abierta = 0, 0, 1, i, False
        for j in range(i, len(lineas)):
            limpia = _sin_cadenas(lineas[j])
            complejidad += len(_RAMAS_LLAVES.findall(limpia)) if j > i else 0
            for ch in limpia:
                if ch == "{":
                    profundidad += 1
                    abierta = True
                    max_prof = max(max_prof, profundidad)
                elif ch == "}":
                    profundidad -= 1
            fin = j
            if abierta and profundidad <= 0:
                break
            if not abierta and j > i and "=>" in lineas[i]:  # flecha de una sola expresión
                fin = i
                break
        f = MetricaFuncion(
            nombre=nombre_f, linea=i + 1, lineas=fin - i + 1, parametros=n_params,
            complejidad=complejidad, anidacion=max(0, max_prof - 1), tiene_docstring=None,
        )
        _avisos_funcion(f)
        if lenguaje in ("JavaScript", "TypeScript", "Java") and not CAMEL_CASE.match(f.nombre):
            f.avisos.append("el nombre no usa camelCase")
        archivo.funciones.append(f)
        i += 1
    return archivo


# ------------------------------------------------------------------- Común

def _avisos_funcion(m: MetricaFuncion) -> None:
    if m.lineas > UMBRALES["lineas_funcion"]:
        m.avisos.append(f"demasiado larga ({m.lineas} líneas > {UMBRALES['lineas_funcion']})")
    if m.complejidad is not None and m.complejidad > UMBRALES["complejidad"]:
        m.avisos.append(f"complejidad alta ({m.complejidad} > {UMBRALES['complejidad']})")
    if m.anidacion > UMBRALES["anidacion"]:
        m.avisos.append(f"anidación profunda ({m.anidacion} > {UMBRALES['anidacion']})")
    if m.parametros > UMBRALES["parametros"]:
        m.avisos.append(f"demasiados parámetros ({m.parametros} > {UMBRALES['parametros']})")


LENGUAJES = {".js": "JavaScript", ".jsx": "JavaScript", ".mjs": "JavaScript", ".cjs": "JavaScript",
             ".ts": "TypeScript", ".tsx": "TypeScript", ".java": "Java", ".kt": "Kotlin",
             ".cs": "C#", ".c": "C", ".cpp": "C++", ".h": "C", ".hpp": "C++", ".php": "PHP",
             ".go": "Go", ".rs": "Rust", ".swift": "Swift", ".dart": "Dart"}


def analizar_archivo(ruta: Path) -> MetricaArchivo | None:
    ext = ruta.suffix.lower()
    if ext not in EXT_PYTHON | EXT_LLAVES:
        return None
    texto = ruta.read_text(encoding="utf-8", errors="replace")
    if ext in EXT_PYTHON:
        return analizar_python(texto, ruta.as_posix())
    return analizar_llaves(texto, ruta.as_posix(), LENGUAJES.get(ext, ext))


def analizar(ruta: Path) -> list[MetricaArchivo]:
    if ruta.is_file():
        resultado = analizar_archivo(ruta)
        return [resultado] if resultado else []
    resultados = []
    for raiz, carpetas, archivos in os.walk(ruta):
        carpetas[:] = sorted(c for c in carpetas if c not in CARPETAS_IGNORADAS)
        for nombre in sorted(archivos):
            r = analizar_archivo(Path(raiz) / nombre)
            if r:
                resultados.append(r)
    return resultados


def imprimir_texto(resultados: list[MetricaArchivo]) -> None:
    print("Métricas de calidad · Mentor de Código")
    print("Umbrales: " + ", ".join(f"{k}={v}" for k, v in UMBRALES.items()))
    if not resultados:
        print("\nNo se han encontrado archivos de código compatibles.")
        return
    total_avisos = 0
    for a in resultados:
        print(f"\n== {a.archivo} ({a.lenguaje}, precisión {a.precision}) ==")
        print(f"Líneas: {a.lineas_totales} · código: {a.lineas_codigo} · "
              f"comentarios: {a.lineas_comentario} · funciones: {len(a.funciones)} · TODO/FIXME: {a.todos}")
        for aviso in a.avisos:
            print(f"  ! {aviso}")
            total_avisos += 1
        if a.lineas_largas:
            lista = ", ".join(map(str, a.lineas_largas[:10])) + (" …" if len(a.lineas_largas) > 10 else "")
            print(f"  ! {len(a.lineas_largas)} líneas de más de {UMBRALES['longitud_linea']} caracteres: {lista}")
            total_avisos += 1
        if a.funciones:
            print(f"  {'función':<28}{'línea':>6}{'líneas':>8}{'params':>8}{'complej.':>10}{'anidac.':>9}  avisos")
            for f in a.funciones:
                comp = "-" if f.complejidad is None else str(f.complejidad)
                avisos = "; ".join(f.avisos) if f.avisos else "OK"
                total_avisos += len(f.avisos)
                print(f"  {f.nombre[:27]:<28}{f.linea:>6}{f.lineas:>8}{f.parametros:>8}{comp:>10}{f.anidacion:>9}  {avisos}")
    print(f"\nTotal de avisos: {total_avisos}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Métricas de calidad del Mentor de Código.")
    parser.add_argument("ruta", help="Archivo o carpeta a analizar")
    parser.add_argument("--json", action="store_true", help="Salida en formato JSON")
    args = parser.parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    ruta = Path(args.ruta)
    if not ruta.exists():
        print(f"Error: no existe la ruta '{ruta}'", file=sys.stderr)
        return 2
    resultados = analizar(ruta)
    if args.json:
        print(json.dumps({"umbrales": UMBRALES, "archivos": [asdict(r) for r in resultados]},
                         ensure_ascii=False, indent=2))
    else:
        imprimir_texto(resultados)
    return 0


if __name__ == "__main__":
    sys.exit(main())
