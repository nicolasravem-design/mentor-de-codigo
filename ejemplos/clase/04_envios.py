"""Ejemplo 4 · Coste de envío de un pedido."""


def calc(p, z, u, t, c, d):
    if p > 0:
        if z == "peninsula":
            if u == True:
                if c > 50:
                    return 0
                else:
                    return 4.95
            else:
                if c > 50:
                    return 2
                else:
                    return 6.95
        else:
            if t == "urgente":
                return 20
            else:
                return 12
    else:
        return d


print("Envío:", calc(2, "peninsula", True, "normal", 60, 0))
