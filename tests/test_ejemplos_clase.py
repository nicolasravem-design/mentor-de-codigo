"""Comprueba que cada ejemplo de clase provoca lo que se cuenta en la exposición."""

import subprocess
import sys
import unittest

from utilidades import EJEMPLOS, escaner, metricas

CLASE = EJEMPLOS / "clase"


def ejecutar(archivo: str) -> str:
    resultado = subprocess.run(
        [sys.executable, "-I", "-X", "utf8", str(CLASE / archivo)],
        capture_output=True, cwd=CLASE,
    )
    return (resultado.stdout + resultado.stderr).decode("utf-8", errors="replace")


def ids(archivo: str) -> set[str]:
    hallazgos, _ = escaner.escanear(CLASE / archivo)
    return {h.id for h in hallazgos}


class TestEjemplosDeClase(unittest.TestCase):
    def test_01_notas_da_un_resultado_incorrecto(self):
        salida = ejecutar("01_notas.py")
        self.assertIn("Media de Ana: 4.66", salida)  # debería ser 7
        self.assertIn("Resultado: Suspenso", salida)  # debería aprobar
        self.assertEqual(ids("01_notas.py"), set(), "el ejemplo 1 es de bugs, no de seguridad")

    def test_02_login_se_salta_con_inyeccion_sql(self):
        salida = ejecutar("02_login.py")
        self.assertIn("Clave incorrecta: False", salida)
        self.assertIn("Clave rara:       True", salida)
        self.assertEqual(ids("02_login.py"), {"SEC001", "SEC006"})

    def test_03_carrito_tiene_xss(self):
        self.assertEqual(ids("03_carrito.js"), {"SEC009"})

    def test_04_envios_funciona_pero_es_mejorable(self):
        self.assertIn("Envío: 0", ejecutar("04_envios.py"))
        [archivo] = metricas.analizar(CLASE / "04_envios.py")
        [calc] = archivo.funciones
        self.assertEqual((calc.parametros, calc.anidacion), (6, 4))
        self.assertEqual(ids("04_envios.py"), set())

    def test_05_a_medias_no_hace_nada_todavia(self):
        self.assertIn("Pendientes: []", ejecutar("05_a_medias.py"))

    def test_06_corregido_no_tiene_avisos_y_sus_tests_pasan(self):
        self.assertIn("Resultado: Aprobado", ejecutar("06_notas_corregido.py"))
        self.assertEqual(ids("06_notas_corregido.py"), set())
        [archivo] = metricas.analizar(CLASE / "06_notas_corregido.py")
        self.assertTrue(all(not f.avisos for f in archivo.funciones))
        tests = subprocess.run(
            [sys.executable, "-m", "unittest", "-q", "test_06_notas_corregido"],
            capture_output=True, text=True, cwd=CLASE,
        )
        self.assertEqual(tests.returncode, 0, tests.stderr)


if __name__ == "__main__":
    unittest.main()
