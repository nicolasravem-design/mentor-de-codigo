"""Valida que el plugin tiene la estructura que espera Claude Code."""

import json
import re
import unittest

from utilidades import PLUGIN, RAIZ, SKILLS

NOMBRE_VALIDO = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def leer_frontmatter(ruta) -> dict:
    texto = ruta.read_text(encoding="utf-8")
    m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n", texto, re.S)
    if not m:
        raise AssertionError(f"{ruta} no tiene frontmatter YAML")
    datos = {}
    for linea in m.group(1).splitlines():
        if ":" in linea and not linea.startswith(" "):
            clave, valor = linea.split(":", 1)
            datos[clave.strip()] = valor.strip().strip('"')
    return datos


class TestManifiestos(unittest.TestCase):
    def test_marketplace(self):
        datos = json.loads((RAIZ / ".claude-plugin" / "marketplace.json").read_text(encoding="utf-8"))
        self.assertTrue(NOMBRE_VALIDO.match(datos["name"]))
        self.assertIn("name", datos["owner"])
        [plugin] = datos["plugins"]
        self.assertEqual(plugin["name"], "mentor-de-codigo")
        self.assertTrue((RAIZ / plugin["source"]).is_dir())

    def test_plugin_json(self):
        datos = json.loads((PLUGIN / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
        self.assertEqual(datos["name"], "mentor-de-codigo")
        self.assertRegex(datos["version"], r"^\d+\.\d+\.\d+$")


class TestSkills(unittest.TestCase):
    def test_al_menos_cinco_skills(self):
        skills = [d for d in SKILLS.iterdir() if d.is_dir()]
        self.assertGreaterEqual(len(skills), 5)

    def test_cada_skill_es_valida(self):
        for carpeta in SKILLS.iterdir():
            with self.subTest(skill=carpeta.name):
                skill_md = carpeta / "SKILL.md"
                self.assertTrue(skill_md.is_file(), f"falta {skill_md}")
                fm = leer_frontmatter(skill_md)
                self.assertEqual(fm.get("name"), carpeta.name, "name debe coincidir con la carpeta")
                self.assertTrue(NOMBRE_VALIDO.match(fm["name"]))
                self.assertGreater(len(fm.get("description", "")), 50, "description demasiado corta")
                self.assertLessEqual(len(fm["description"]), 1024)


class TestAgenteYComandos(unittest.TestCase):
    def test_agente(self):
        agente = PLUGIN / "agents" / "mentor-de-codigo.md"
        fm = leer_frontmatter(agente)
        self.assertEqual(fm["name"], "mentor-de-codigo")
        self.assertTrue(fm.get("description"))
        skills_agente = {s.strip() for s in fm["skills"].split(",")}
        skills_plugin = {d.name for d in SKILLS.iterdir() if d.is_dir()}
        self.assertEqual(skills_agente, skills_plugin, "el agente debe usar todas las skills del plugin")

    def test_comando_revisar(self):
        fm = leer_frontmatter(PLUGIN / "commands" / "revisar.md")
        self.assertTrue(fm.get("description"))


if __name__ == "__main__":
    unittest.main()
