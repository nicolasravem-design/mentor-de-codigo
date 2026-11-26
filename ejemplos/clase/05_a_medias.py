"""Ejemplo 5 · Gestor de tareas (sin terminar).

Objetivo: guardar una lista de tareas, poder añadir tareas,
marcarlas como hechas y mostrar las que quedan pendientes.
"""

tareas = []


def anadir_tarea(titulo):
    tarea = {"titulo": titulo, "hecha": False}
    tareas.append(tarea)


def marcar_como_hecha(titulo):
    for tarea in tareas:
        # TODO: si el título coincide, marcar la tarea como hecha
        pass


def tareas_pendientes():
    # TODO: devolver solo las tareas que no están hechas
    return []


anadir_tarea("Estudiar para el examen")
anadir_tarea("Entregar la práctica")
marcar_como_hecha("Estudiar para el examen")
print("Pendientes:", tareas_pendientes())
