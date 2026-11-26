# Ejemplos para la exposición

Seis programas muy cortos, cada uno pensado para enseñar **una** capacidad del mentor.
Los cinco primeros tienen errores puestos a propósito; el sexto es la versión corregida del primero.

| Archivo | Qué demuestra | Qué hacer en VS Code | Qué pasa |
|---|---|---|---|
| [`01_notas.py`](01_notas.py) | Bugs de lógica | Ejecutarlo y pulsar **🐞 Bugs** | Ana tiene un 7 de media pero sale **4,67 y suspensa** |
| [`02_login.py`](02_login.py) | Seguridad | Ver los **subrayados**, bombilla en la línea 15 | La clave `' OR '1'='1` **entra sin saber la contraseña** |
| [`03_carrito.js`](03_carrito.js) | Otro lenguaje (JavaScript) | Subrayado en la línea 12 y **💡 Explicar** el bucle | Al ejecutarlo se rompe: `Cannot read properties of undefined` |
| [`04_envios.py`](04_envios.py) | Buenas prácticas | **✨ Mejorar** y **📝 Nota** | Funciona, pero nadie entiende `calc(p, z, u, t, c, d)` |
| [`05_a_medias.py`](05_a_medias.py) | **¿Cómo sigo?** | Cursor en la línea 17 y `Ctrl+Alt+M` | El mentor da una **pista**, no la solución |
| [`06_notas_corregido.py`](06_notas_corregido.py) | Código bien hecho + tests | **📝 Nota** y ejecutar los tests | Sin subrayados, nota alta y 4 tests en verde |

Para ejecutar los ejemplos desde la terminal de VS Code, dentro de esta carpeta:

```bash
python 01_notas.py
python 02_login.py
node 03_carrito.js
python -m unittest -v        # tests del ejemplo 6
```

## Solucionario (para el que presenta)

### 01_notas.py: 3 bugs
1. **Línea 6:** `range(1, len(notas))` empieza en 1 y **se salta la primera nota**. Con `[7, 8, 6]` suma `8 + 6 = 14` y divide entre 3, así que da 4,67. Corrección: `for nota in notas:` o `sum(notas)`.
2. **Línea 12:** `nota > 5` deja **suspenso a quien saca un 5**. Corrección: `>=`.
3. **Línea 8:** con una lista vacía, `len(notas)` es 0 y da **división entre cero**.

### 02_login.py: 3 problemas de seguridad
1. **Línea 4:** contraseña de administrador **escrita en el código** (OWASP A07). Si el código se sube a GitHub, la ve todo el mundo.
2. **Línea 15:** consulta SQL construida con una f-string: **inyección SQL** (OWASP A03). Con la clave `' OR '1'='1` la condición siempre es cierta y se entra sin contraseña. Corrección: `conexion.execute("... WHERE nombre = ? AND clave = ?", (usuario, clave))`.
3. **Línea 10:** las contraseñas se guardan **en texto plano**; deberían guardarse con un hash fuerte (bcrypt o argon2). El escáner no lo ve: lo detecta la IA. Es un buen ejemplo de por qué hacen falta las dos cosas.

### 03_carrito.js: 3 problemas
1. **Línea 5:** `i <= productos.length` recorre una posición de más: `productos[2]` no existe y el programa se rompe.
2. **Línea 12:** `innerHTML` con el nombre del usuario: **XSS**. Si alguien se llama `<img src=x onerror=alert(1)>`, se ejecuta código en la página. Corrección: `textContent`.
3. **Línea 16:** sin cupón, `aplicarCupon` devuelve `undefined` en lugar del total. Además, conviene usar `===` en lugar de `==`.

### 04_envios.py: funciona, pero no se puede mantener
- Nombres sin significado (`calc`, `p`, `z`, `u`…), **6 parámetros** y **4 niveles de `if`** anidados.
- `u == True` se escribe `u` a secas; los números `4.95`, `6.95`, `50`… deberían ser constantes con nombre.
- Mejora: nombres claros y retornos tempranos para que la anidación baje de 4 a 2.

### 05_a_medias.py: lo que debería sugerir el mentor
- **Siguiente paso:** completar `marcar_como_hecha` (línea 17).
- **Pista esperada:** «Dentro del bucle, ¿cómo compruebas si `tarea["titulo"]` es igual al título que te pasan? ¿Y qué cambias entonces?».
- La solución completa (no debería dártela con el modo tutor activado): `if tarea["titulo"] == titulo: tarea["hecha"] = True`.
