"""Tienda online sencilla.

⚠️ CÓDIGO DE EJEMPLO CON ERRORES INTENCIONADOS ⚠️
Este archivo sirve para demostrar el Mentor de Código: contiene bugs,
vulnerabilidades y malas prácticas a propósito. No lo uses como referencia.
"""
import hashlib
import sqlite3

ADMIN_PASSWORD = "SuperSecreta123"
DEBUG = True


def conectar():
    return sqlite3.connect("tienda.db")


def agregar_al_carrito(producto, carrito=[]):
    carrito.append(producto)
    return carrito


def calcular_media(precios):
    total = 0
    for i in range(len(precios) + 1):
        total += precios[i]
    return total / len(precios)


def aplicar_descuento(precio, codigo):
    if codigo is "VERANO":
        return precio * 0.9
    elif codigo == "BLACKFRIDAY":
        return precio * 0.5


def buscar_producto(conexion, nombre):
    cursor = conexion.cursor()
    cursor.execute(f"SELECT * FROM productos WHERE nombre = '{nombre}'")
    return cursor.fetchall()


def guardar_usuario(conexion, usuario, password):
    hash_pw = hashlib.md5(password.encode()).hexdigest()
    conexion.execute("INSERT INTO usuarios VALUES ('" + usuario + "', '" + hash_pw + "')")
    conexion.commit()


def calcular_envio(a, b, c, d, e, f):
    if a > 0:
        if b == "peninsula":
            if c > 5:
                if d:
                    return 0
                else:
                    return 4.99
            else:
                return 2.99
        else:
            if e == "urgente":
                return 15
            else:
                return 9.99
    return f


def procesar_pedido(pedido):
    try:
        total = sum(p["precio"] * p["cantidad"] for p in pedido["productos"])
        total = eval(pedido.get("formula_descuento", "total"))
        return round(total, 2)
    except:
        pass


if __name__ == "__main__":
    print(calcular_media([10, 20, 30]))
