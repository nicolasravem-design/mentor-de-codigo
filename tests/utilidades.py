"""Funciones auxiliares para cargar los scripts de las skills desde los tests."""

import importlib.util
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PLUGIN = RAIZ / "plugins" / "mentor-de-codigo"
SKILLS = PLUGIN / "skills"
EJEMPLOS = RAIZ / "ejemplos"


def cargar_modulo(nombre: str, ruta: Path):
    spec = importlib.util.spec_from_file_location(nombre, ruta)
    modulo = importlib.util.module_from_spec(spec)
    sys.modules[nombre] = modulo  # necesario para que funcionen las dataclasses
    spec.loader.exec_module(modulo)
    return modulo


escaner = cargar_modulo(
    "escanear_seguridad", SKILLS / "auditar-seguridad" / "scripts" / "escanear_seguridad.py"
)
metricas = cargar_modulo(
    "metricas_codigo", SKILLS / "buenas-practicas" / "scripts" / "metricas_codigo.py"
)
