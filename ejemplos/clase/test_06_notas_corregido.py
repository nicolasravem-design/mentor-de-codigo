"""Tests del ejemplo 6. Ejecutar desde esta carpeta: python -m unittest -v"""
import unittest

from importlib import import_module

notas = import_module("06_notas_corregido")


class TestNotas(unittest.TestCase):
    def test_media_caso_normal(self):
        self.assertEqual(notas.calcular_media([7, 8, 6]), 7)

    def test_media_lista_vacia(self):
        self.assertEqual(notas.calcular_media([]), 0)

    def test_aprobado_con_un_cinco(self):
        self.assertEqual(notas.esta_aprobado(5), "Aprobado")

    def test_suspenso(self):
        self.assertEqual(notas.esta_aprobado(4.9), "Suspenso")


if __name__ == "__main__":
    unittest.main()
