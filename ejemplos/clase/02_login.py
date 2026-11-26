"""Ejemplo 2 · Inicio de sesión de una aplicación."""
import sqlite3

PASSWORD_ADMIN = "admin1234"


def crear_base_de_datos():
    conexion = sqlite3.connect(":memory:")
    conexion.execute("CREATE TABLE usuarios (nombre TEXT, clave TEXT)")
    conexion.execute("INSERT INTO usuarios VALUES ('ana', 'gato2024')")
    return conexion


def iniciar_sesion(conexion, usuario, clave):
    consulta = f"SELECT * FROM usuarios WHERE nombre = '{usuario}' AND clave = '{clave}'"
    resultado = conexion.execute(consulta).fetchone()
    return resultado is not None


bd = crear_base_de_datos()
print("Clave correcta:  ", iniciar_sesion(bd, "ana", "gato2024"))
print("Clave incorrecta:", iniciar_sesion(bd, "ana", "perro"))
print("Clave rara:      ", iniciar_sesion(bd, "ana", "' OR '1'='1"))
