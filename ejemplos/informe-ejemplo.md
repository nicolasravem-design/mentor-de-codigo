# Informe del Mentor de Código

> **Informe de ejemplo.** Es la salida del flujo del agente `mentor-de-codigo` aplicado a
> [`ejemplos/tienda.py`](tienda.py), un archivo con errores puestos a propósito para la
> demostración. Los resultados de los scripts y de los tests son reales; puedes reproducirlos
> con los comandos indicados en cada sección.

**Proyecto:** Tienda online · **Lenguaje:** Python · **Nivel detectado:** inicial–intermedio · **Nota:** 2,1 / 10 (Insuficiente)

## Resumen en 30 segundos

El programa tiene una idea clara y funciones con nombres que se entienden, pero **no funciona en
el caso más básico**: `calcular_media([10, 20, 30])` se cae. Además hay **dos inyecciones SQL**,
un `eval` con datos del pedido y una contraseña escrita en el código. Lo más urgente:
corregir B1 y B3 y usar consultas parametrizadas.

## 1. Bugs encontrados

| ID | Gravedad | Ubicación | Problema |
|----|----------|-----------|----------|
| B1 | 🔴 Crítico | `tienda.py:25` | `range(len(precios) + 1)` recorre una posición de más → `IndexError` con cualquier lista |
| B2 | 🟠 Medio | `tienda.py:27` | Con una lista vacía, una vez corregido B1, `total / len(precios)` divide entre cero |
| B3 | 🔴 Crítico | `tienda.py:18` | `carrito=[]` como valor por defecto: **todos los clientes comparten el mismo carrito** |
| B4 | 🟠 Medio | `tienda.py:31` | `codigo is "VERANO"` compara identidad, no contenido: falla con textos que vienen de un formulario |
| B5 | 🟠 Medio | `tienda.py:30–34` | Si el código no existe, la función devuelve `None` en lugar del precio original |
| B6 | 🟠 Medio | `tienda.py:72–73` | `except: pass` oculta cualquier error y devuelve `None` sin avisar |

**Cómo provocar B3:**
```python
agregar_al_carrito("libro")   # ['libro']
agregar_al_carrito("lápiz")   # ['libro', 'lápiz']  ← ¡el carrito de otra persona!
```

## 2. Seguridad

Resultado de `python plugins/mentor-de-codigo/skills/auditar-seguridad/scripts/escanear_seguridad.py ejemplos/tienda.py`,
verificado a mano:

| ID | Gravedad | OWASP | Ubicación | Problema | Estado |
|----|----------|-------|-----------|----------|--------|
| S1 | 🔴 Alta | A07 Autenticación | `tienda.py:10` | Contraseña de administrador en el código (`Sup****`) | ✅ Confirmado |
| S2 | 🔴 Alta | A03 Inyección | `tienda.py:39` | SQL con f-string en `buscar_producto` | ✅ Confirmado (test `test_s2_inyeccion_sql`) |
| S3 | 🔴 Alta | A03 Inyección | `tienda.py:45` | SQL concatenado en `guardar_usuario` | ✅ Confirmado |
| S4 | 🔴 Alta | A03 Inyección | `tienda.py:70` | `eval` sobre un campo del pedido: ejecuta cualquier código que envíe el cliente | ✅ Confirmado |
| S5 | 🟠 Media | A02 Criptografía | `tienda.py:44` | Contraseñas con MD5, que se rompe en segundos | ✅ Confirmado |
| S6 | 🟠 Media | A05 Configuración | `tienda.py:11` | `DEBUG = True` fijo en el código | ✅ Confirmado |

**Cómo lo explotaría un atacante (S2):** buscando el producto `x' OR '1'='1`, la condición
siempre es cierta y obtiene la tabla entera. El test generado lo demuestra.

**Corrección S2/S3:**
```python
cursor.execute("SELECT * FROM productos WHERE nombre = ?", (nombre,))
conexion.execute("INSERT INTO usuarios VALUES (?, ?)", (usuario, hash_pw))
```

## 3. Buenas prácticas y métricas

Resultado de `metricas_codigo.py`:

| Función | Línea | Métrica | Valor |
|---------|-------|---------|-------|
| `calcular_envio` | 49 | Anidación | 4 (> 3) |
| `calcular_envio` | 49 | Parámetros | 6 (> 4) |
| `calcular_envio`, `procesar_pedido` | 49, 67 | Docstring | falta |

**Top 3 refactorizaciones**

1. **Nombres con significado y retornos tempranos en `calcular_envio`.** `a, b, c, d, e, f` no
   dicen nada. Con nombres y `return` temprano, la anidación baja de 4 a 2:
   ```python
   # Antes
   def calcular_envio(a, b, c, d, e, f):
       if a > 0:
           if b == "peninsula":
               if c > 5:
                   if d:
   ...
   # Después
   def calcular_envio(peso, zona, unidades, es_premium, tipo, coste_por_defecto):
       """Devuelve el coste de envío en euros."""
       if peso <= 0:
           return coste_por_defecto
       if zona != "peninsula":
           return 15 if tipo == "urgente" else 9.99
       if unidades <= 5:
           return 2.99
       return 0 if es_premium else 4.99
   ```
2. **Constantes en lugar de números mágicos:** `0.9`, `0.5`, `4.99` → `DESCUENTO_VERANO = 0.10`, …
3. **Un diccionario de códigos de descuento** en lugar de una cadena de `if/elif`; corrige a la
   vez B4 y B5: `return precio * (1 - DESCUENTOS.get(codigo, 0))`.

## 4. Tests generados

Archivo: [`ejemplos/tests/test_tienda.py`](tests/test_tienda.py) · Ejecutar:
`python -m unittest discover -s ejemplos/tests -v`

| Test | Qué comprueba | Resultado actual |
|------|---------------|------------------|
| `test_black_friday` | descuento del 50 % | ✅ pasa |
| `test_pedido_normal` | total de un pedido correcto | ✅ pasa |
| `test_buscar_producto_existente` | búsqueda normal | ✅ pasa |
| `test_bug_b1_media_caso_normal` | media de `[10, 20, 30]` | ❌ `IndexError` (B1) |
| `test_bug_b2_media_lista_vacia` | media de `[]` | ❌ `IndexError` (B1 lo tapa; después saldría B2) |
| `test_bug_b3_carritos_independientes` | dos carritos separados | ❌ comparten productos (B3) |
| `test_bug_b4_codigo_leido_del_usuario` | `"VERANO"` creado en ejecución | ❌ devuelve `None` (B4) |
| `test_bug_b5_codigo_desconocido` | código no válido | ❌ devuelve `None` (B5) |
| `test_bug_b6_pedido_mal_formado_avisa` | pedido vacío lanza error | ❌ no avisa (B6) |
| `test_s2_inyeccion_sql` | búsqueda maliciosa | ❌ devuelve toda la tabla (S2) |

**3 pasan, 7 fallan**, como se esperaba. Sin probar: `guardar_usuario` y `calcular_envio`.

## 5. Aprende con tu código

### 📘 Lección 1: argumentos mutables por defecto (B3)
**El concepto:** en Python, el valor por defecto se crea **una sola vez**, cuando se define la
función, no en cada llamada.
**Analogía:** es como una cesta de la compra atada a la entrada del súper: cada cliente que no
trae la suya usa *la misma cesta*, con lo que metieron los anteriores.
**Cómo se hace bien:**
```python
def agregar_al_carrito(producto, carrito=None):
    if carrito is None:
        carrito = []
    carrito.append(producto)
    return carrito
```
**🏋️ Ejercicio:** escribe `registrar_nota(nota, notas=None)` que añada una nota a la lista de un
alumno. Comprueba que dos llamadas sin lista devuelven `[7]` y `[5]`, no `[7, 5]`.

### 📘 Lección 2: inyección SQL (S2, S3)
**El concepto:** si pegas el texto del usuario dentro de la consulta, el usuario puede escribir
*código SQL* en lugar de un dato.
**Analogía:** es como un formulario en papel donde alguien escribe en la casilla «Nombre»:
*«Juan. Y además, dadle acceso de administrador»*, y la secretaría lo cumple al pie de la letra.
**Cómo se hace bien:** consultas parametrizadas (`?`): la base de datos trata el valor siempre
como dato, nunca como instrucción.
**🏋️ Ejercicio:** crea una tabla `alumnos` en memoria y una función `buscar_alumno(nombre)` segura.
Comprueba que `buscar_alumno("x' OR '1'='1")` devuelve `[]`.

### 📘 Lección 3: `is` frente a `==` (B4)
**El concepto:** `==` pregunta «¿tienen el mismo valor?»; `is` pregunta «¿son *el mismo objeto*
en memoria?».
**Analogía:** dos ejemplares del mismo libro tienen el mismo contenido (`==`), pero no son el
mismo ejemplar (`is`).
**🏋️ Ejercicio:** ejecuta `a = "".join(["ho", "la"])` y compara `a == "hola"` con `a is "hola"`.
Explica el resultado con tus palabras.

### Autoevaluación
1. ¿Cuándo se crea el valor por defecto de un parámetro? a) en cada llamada b) al definir la función c) al importar el módulo y en cada llamada
2. ¿Qué evita una consulta parametrizada? a) errores de sintaxis b) que el dato se interprete como SQL c) consultas lentas
3. Para comparar dos textos usas… a) `is` b) `==` c) cualquiera de los dos

**Soluciones:** 1-b · 2-b · 3-b

## 6. Evaluación con rúbrica

| Criterio | Peso | Nivel (0–4) | Puntos | Evidencia |
|----------|------|-------------|--------|-----------|
| Funcionalidad y lógica | 30 % | 1 | 0,75 | B1 y B3 son bugs críticos en casos normales |
| Seguridad | 20 % | 0 | 0,00 | Varias vulnerabilidades graves (S1–S4) |
| Calidad y legibilidad | 20 % | 2 | 1,00 | `calcular_envio` con 4 niveles de anidación y nombres sin significado; el resto, legible |
| Pruebas | 15 % | 0 | 0,00 | No hay ningún test |
| Documentación y organización | 15 % | 1 | 0,38 | Docstring del módulo; sin README ni docstrings en funciones |
| **Total** | 100 % | | **2,1 / 10** | **Insuficiente** |

`nota = (1/4·0,30 + 0/4·0,20 + 2/4·0,20 + 0/4·0,15 + 1/4·0,15) × 10 = 2,125 ≈ 2,1`

## Plan de mejora

1. **Corregir B1, B2 y B3** (`tienda.py:18, 25, 27`): Funcionalidad de 1 a 3, **+1,5 puntos**, 15 min.
2. **Consultas parametrizadas y quitar `eval`** (S2–S4), y contraseña a variable de entorno (S1): Seguridad de 0 a 2, **+1,0 punto**, 30 min.
3. **Pasar los tests generados** y añadir los de `calcular_envio`: Pruebas de 0 a 3, **+1,1 puntos**, 30 min.
4. **Refactorizar `calcular_envio`** y crear constantes: Calidad de 2 a 3, **+0,5 puntos**, 20 min.
5. **README y docstrings:** Documentación de 1 a 3, **+0,75 puntos**, 20 min.

Aplicando las 5 acciones, la nota estimada sube a **7,0 (Notable)**.

## Lo que has hecho bien

- Las funciones tienen nombres en español claros y en `snake_case`.
- Cada función tiene una responsabilidad reconocible: es fácil saber dónde tocar.
- Usas `round(total, 2)` para el dinero: buena intuición.
