"""Tests generados por el Mentor de Código (skill generar-tests) para ejemplos/tienda.py.

Los tests `test_bug_*` reproducen los bugs del informe y FALLAN a propósito con el
código actual: cuando el estudiante corrija cada bug, su test pasará.

Ejecutar desde la raíz del repositorio:
    python -m unittest discover -s ejemplos/tests -v
"""

import sqlite3
import sys
import unittest
import warnings
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
with warnings.catch_warnings():
    warnings.simplefilter("ignore", SyntaxWarning)  # tienda.py usa `is` con un literal (bug B4)
    import tienda  # noqa: E402


class TestCalcularMedia(unittest.TestCase):
    def test_bug_b1_media_caso_normal(self):
        """B1: range(len(precios) + 1) se sale de la lista -> IndexError."""
        self.assertEqual(tienda.calcular_media([10, 20, 30]), 20)

    def test_bug_b2_media_lista_vacia(self):
        """B2: con una lista vacía, una vez corregido B1, se divide entre cero."""
        self.assertEqual(tienda.calcular_media([]), 0)


class TestCarrito(unittest.TestCase):
    def test_bug_b3_carritos_independientes(self):
        """B3: el argumento por defecto carrito=[] se comparte entre llamadas."""
        carrito_ana = tienda.agregar_al_carrito("libro")
        carrito_luis = tienda.agregar_al_carrito("lápiz")
        self.assertEqual(carrito_luis, ["lápiz"])
        self.assertEqual(carrito_ana, ["libro"])


class TestDescuentos(unittest.TestCase):
    def test_black_friday(self):
        self.assertEqual(tienda.aplicar_descuento(100, "BLACKFRIDAY"), 50)

    def test_bug_b4_codigo_leido_del_usuario(self):
        """B4: `is` compara identidad, no contenido. Falla con textos creados en ejecución."""
        codigo = "".join(["VER", "ANO"])  # como si viniera de input() o de un formulario
        self.assertEqual(tienda.aplicar_descuento(100, codigo), 90)

    def test_bug_b5_codigo_desconocido(self):
        """B5: con un código no válido la función devuelve None en vez del precio."""
        self.assertEqual(tienda.aplicar_descuento(100, "NOEXISTE"), 100)


class TestPedidos(unittest.TestCase):
    def test_pedido_normal(self):
        pedido = {"productos": [{"precio": 10, "cantidad": 2}, {"precio": 5.5, "cantidad": 1}]}
        self.assertEqual(tienda.procesar_pedido(pedido), 25.5)

    def test_bug_b6_pedido_mal_formado_avisa(self):
        """B6: `except: pass` oculta el error y devuelve None sin avisar."""
        with self.assertRaises((KeyError, ValueError)):
            tienda.procesar_pedido({})


class TestSeguridad(unittest.TestCase):
    def setUp(self):
        self.conexion = sqlite3.connect(":memory:")
        self.conexion.execute("CREATE TABLE productos (nombre TEXT, precio REAL)")
        self.conexion.executemany("INSERT INTO productos VALUES (?, ?)",
                                  [("libro", 15.0), ("lápiz", 1.2)])

    def tearDown(self):
        self.conexion.close()

    def test_buscar_producto_existente(self):
        self.assertEqual(tienda.buscar_producto(self.conexion, "libro"), [("libro", 15.0)])

    def test_s2_inyeccion_sql(self):
        """S2: una búsqueda maliciosa no debe devolver todos los productos."""
        resultado = tienda.buscar_producto(self.conexion, "x' OR '1'='1")
        self.assertEqual(resultado, [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
