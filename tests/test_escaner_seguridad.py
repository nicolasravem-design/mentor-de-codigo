"""Tests del escáner de seguridad (skill auditar-seguridad)."""

import io
import json
import unittest
from contextlib import redirect_stdout

from utilidades import EJEMPLOS, escaner


def ids(texto: str) -> set[str]:
    return {h.id for h in escaner.escanear_texto(texto)}


class TestReglas(unittest.TestCase):
    def test_secreto_en_codigo(self):
        self.assertIn("SEC001", ids('DB_PASSWORD = "hunter2-seguro"'))
        self.assertIn("SEC001", ids('const apiKey = "abcd1234efgh";'))

    def test_secreto_desde_variable_de_entorno_no_es_hallazgo(self):
        self.assertNotIn("SEC001", ids('DB_PASSWORD = os.environ["DB_PASSWORD"]'))

    def test_clave_aws(self):
        clave = "AKIA" + "ABCDEFGHIJKLMNOP"  # se construye para no subir una clave con formato real
        self.assertIn("SEC002", ids(f'aws = "{clave}"'))

    def test_eval_y_exec(self):
        self.assertIn("SEC004", ids("resultado = eval(entrada)"))
        self.assertIn("SEC004", ids("exec(codigo)"))
        self.assertNotIn("SEC004", ids("coincidencia = patron.exec(texto)"))

    def test_inyeccion_de_comandos(self):
        self.assertIn("SEC005", ids('os.system("ping " + host)'))
        self.assertIn("SEC005", ids("subprocess.run(cmd, shell=True)"))
        self.assertNotIn("SEC005", ids('subprocess.run(["ping", host])'))

    def test_inyeccion_sql(self):
        self.assertIn("SEC006", ids("cursor.execute(f\"SELECT * FROM t WHERE id = {id}\")"))
        self.assertIn("SEC006", ids("q = \"SELECT * FROM t WHERE n = '\" + nombre + \"'\""))
        self.assertIn("SEC006", ids("db.query(`SELECT * FROM t WHERE id = ${id}`)"))
        # f-string guardada en una variable, con comillas simples dentro
        self.assertIn("SEC006", ids("consulta = f\"SELECT * FROM u WHERE nombre = '{usuario}'\""))
        self.assertNotIn("SEC006", ids("mensaje = f\"Hola {nombre}, selecciona una opción\""))
        self.assertNotIn("SEC006", ids('cursor.execute("SELECT * FROM t WHERE id = ?", (id,))'))

    def test_deserializacion(self):
        self.assertIn("SEC007", ids("datos = pickle.loads(payload)"))
        self.assertIn("SEC007", ids("cfg = yaml.load(f)"))
        self.assertNotIn("SEC007", ids("cfg = yaml.load(f, Loader=yaml.SafeLoader)"))

    def test_hash_debil(self):
        self.assertIn("SEC008", ids("h = hashlib.md5(pw.encode())"))
        self.assertIn("SEC008", ids('crypto.createHash("sha1")'))

    def test_xss(self):
        self.assertIn("SEC009", ids("el.innerHTML = datos;"))
        self.assertIn("SEC009", ids("document.write(nombre)"))
        self.assertNotIn("SEC009", ids("el.textContent = datos;"))

    def test_tls_debug_y_random(self):
        self.assertIn("SEC010", ids("requests.get(url, verify=False)"))
        self.assertIn("SEC011", ids("app.run(debug=True)"))
        self.assertIn("SEC012", ids("token = random.randint(1000, 9999)"))
        self.assertNotIn("SEC012", ids("token = secrets.token_hex(16)"))

    def test_comentarios_se_ignoran_salvo_secretos(self):
        self.assertNotIn("SEC004", ids("# no uses eval(x)"))
        self.assertIn("SEC001", ids('# password = "antigua-clave"'))

    def test_secretos_enmascarados(self):
        hallazgo = escaner.escanear_texto('password = "SuperSecreta123"')[0]
        self.assertNotIn("SuperSecreta123", hallazgo.codigo)
        self.assertIn("Sup****", hallazgo.codigo)


class TestEjemplos(unittest.TestCase):
    def test_tienda_py(self):
        hallazgos, analizados = escaner.escanear(EJEMPLOS / "tienda.py")
        self.assertEqual(analizados, 1)
        encontrados = {h.id for h in hallazgos}
        self.assertTrue({"SEC001", "SEC004", "SEC006", "SEC008", "SEC011"} <= encontrados, encontrados)

    def test_login_js(self):
        hallazgos, _ = escaner.escanear(EJEMPLOS / "login.js")
        encontrados = {h.id for h in hallazgos}
        self.assertTrue({"SEC001", "SEC004", "SEC008", "SEC009", "SEC012", "SEC014"} <= encontrados, encontrados)

    def test_orden_por_gravedad(self):
        hallazgos, _ = escaner.escanear(EJEMPLOS)
        orden = [escaner.ORDEN_GRAVEDAD[h.gravedad] for h in hallazgos]
        self.assertEqual(orden, sorted(orden))


class TestCLI(unittest.TestCase):
    def test_salida_json(self):
        salida = io.StringIO()
        with redirect_stdout(salida):
            codigo = escaner.main([str(EJEMPLOS), "--json"])
        self.assertEqual(codigo, 0)
        datos = json.loads(salida.getvalue())
        codigo = [p for p in EJEMPLOS.rglob("*") if p.suffix in {".py", ".js"}]
        self.assertEqual(datos["archivos_analizados"], len(codigo))
        self.assertGreater(datos["resumen"]["ALTA"], 0)

    def test_modo_estricto(self):
        with redirect_stdout(io.StringIO()):
            self.assertEqual(escaner.main([str(EJEMPLOS / "tienda.py"), "--estricto"]), 1)

    def test_ruta_inexistente(self):
        self.assertEqual(escaner.main(["no/existe"]), 2)


if __name__ == "__main__":
    unittest.main()
