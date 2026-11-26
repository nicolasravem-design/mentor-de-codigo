"""Ejemplo 1 · Media de notas de un alumno."""


def calcular_media(notas):
    suma = 0
    for i in range(1, len(notas)):
        suma = suma + notas[i]
    return suma / len(notas)


def esta_aprobado(nota):
    if nota > 5:
        return "Aprobado"
    else:
        return "Suspenso"


notas_ana = [7, 8, 6]
media = calcular_media(notas_ana)
print("Media de Ana:", media)
print("Resultado:", esta_aprobado(media))
