"""Ejemplo 6 · Media de notas, versión corregida del ejemplo 1."""

NOTA_PARA_APROBAR = 5


def calcular_media(notas):
    """Devuelve la media de una lista de notas (0 si la lista está vacía)."""
    if not notas:
        return 0
    return sum(notas) / len(notas)


def esta_aprobado(nota):
    """Devuelve «Aprobado» si la nota llega al mínimo y «Suspenso» si no."""
    return "Aprobado" if nota >= NOTA_PARA_APROBAR else "Suspenso"


if __name__ == "__main__":
    media = calcular_media([7, 8, 6])
    print("Media de Ana:", media)
    print("Resultado:", esta_aprobado(media))
