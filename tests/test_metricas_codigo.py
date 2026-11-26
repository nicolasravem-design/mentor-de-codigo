"""Tests del script de métricas (skill buenas-practicas)."""

import io
import json
import textwrap
import unittest
from contextlib import redirect_stdout
from pathlib import Path

from utilidades import EJEMPLOS, metricas


def funciones_py(codigo: str) -> dict:
    archivo = metricas.analizar_python(textwrap.dedent(codigo), "prueba.py")
    return {f.nombre: f for f in archivo.funciones}


class TestPython(unittest.TestCase):
    def test_funcion_simple(self):
        f = funciones_py('''
            def sumar(a, b):
                """Suma dos números."""
                return a + b
        ''')["sumar"]
        self.assertEqual(f.parametros, 2)
        self.assertEqual(f.complejidad, 1)
        self.assertEqual(f.anidacion, 0)
        self.assertTrue(f.tiene_docstring)
        self.assertEqual(f.avisos, [])

    def test_complejidad_y_anidacion(self):
        f = funciones_py('''
            def clasificar(x, y):
                if x > 0 and y > 0:
                    for i in range(x):
                        while y:
                            if i % 2:
                                y -= 1
                elif x < 0:
                    return -1
                return 0
        ''')["clasificar"]
        # 1 base + if + and + for + while + if + elif = 7
        self.assertEqual(f.complejidad, 7)
        self.assertEqual(f.anidacion, 4)
        self.assertTrue(any("anidación" in a for a in f.avisos))

    def test_elif_no_anade_anidacion(self):
        f = funciones_py('''
            def nota(n):
                if n >= 9:
                    return "Sobresaliente"
                elif n >= 7:
                    return "Notable"
                elif n >= 5:
                    return "Aprobado"
                return "Insuficiente"
        ''')["nota"]
        self.assertEqual(f.anidacion, 1)
        self.assertEqual(f.complejidad, 4)

    def test_self_no_cuenta_como_parametro(self):
        f = funciones_py('''
            class Carrito:
                def agregar(self, producto, cantidad):
                    pass
        ''')["agregar"]
        self.assertEqual(f.parametros, 2)

    def test_nombres(self):
        fs = funciones_py('''
            def CalcularTotal():
                pass
        ''')
        self.assertTrue(any("snake_case" in a for a in fs["CalcularTotal"].avisos))

    def test_error_de_sintaxis(self):
        archivo = metricas.analizar_python("def roto(:\n    pass\n", "roto.py")
        self.assertTrue(any("sintaxis" in a for a in archivo.avisos))


class TestOtrosLenguajes(unittest.TestCase):
    def test_javascript(self):
        codigo = textwrap.dedent('''
            function sumar(a, b) {
              return a + b;
            }

            const anidada = (x) => {
              if (x) {
                for (let i = 0; i < x; i++) {
                  if (i % 2 && x > 3) {
                    console.log(i);
                  }
                }
              }
            };
        ''')
        archivo = metricas.analizar_llaves(codigo, "prueba.js", "JavaScript")
        fs = {f.nombre: f for f in archivo.funciones}
        self.assertEqual(set(fs), {"sumar", "anidada"})
        self.assertEqual(fs["sumar"].parametros, 2)
        self.assertEqual(fs["sumar"].lineas, 3)
        self.assertEqual(fs["anidada"].anidacion, 3)
        self.assertGreaterEqual(fs["anidada"].complejidad, 5)


class TestEjemplos(unittest.TestCase):
    def test_tienda_detecta_problemas(self):
        [archivo] = metricas.analizar(EJEMPLOS / "tienda.py")
        envio = next(f for f in archivo.funciones if f.nombre == "calcular_envio")
        self.assertEqual(envio.parametros, 6)
        self.assertEqual(envio.anidacion, 4)
        self.assertTrue(any("parámetros" in a for a in envio.avisos))

    def test_login_js(self):
        [archivo] = metricas.analizar(EJEMPLOS / "login.js")
        nombres = {f.nombre for f in archivo.funciones}
        self.assertTrue({"hashPassword", "generarToken", "login", "calcular"} <= nombres, nombres)

    def test_cli_json(self):
        salida = io.StringIO()
        with redirect_stdout(salida):
            self.assertEqual(metricas.main([str(EJEMPLOS), "--json"]), 0)
        datos = json.loads(salida.getvalue())
        nombres = {Path(a["archivo"]).name for a in datos["archivos"]}
        self.assertTrue({"tienda.py", "login.js", "test_tienda.py", "04_envios.py"} <= nombres, nombres)


if __name__ == "__main__":
    unittest.main()
