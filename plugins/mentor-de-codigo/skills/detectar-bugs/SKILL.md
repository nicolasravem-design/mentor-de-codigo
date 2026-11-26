---
name: detectar-bugs
description: Encuentra errores de lógica y fallos en tiempo de ejecución en código de estudiantes (off-by-one, divisiones por cero, null/None sin controlar, argumentos mutables por defecto, excepciones silenciadas, comparaciones incorrectas). Úsala cuando el usuario pregunte "por qué falla mi código", "tiene bugs esto" o pida una revisión de errores.
---

# Skill 1 · Detectar bugs

Objetivo: encontrar **errores reales** que hacen que el programa dé un resultado incorrecto o se
caiga, y demostrar cada uno con una entrada concreta. No confundas un bug con una cuestión de
estilo (eso es de la skill `buenas-practicas`).

## Procedimiento

1. **Entiende la intención.** Lee nombres de funciones, comentarios y el `main` para saber qué
   *debería* hacer el código. Un bug es una diferencia entre lo que hace y lo que debería hacer.
2. **Recorre el código función por función** con esta lista de comprobación:

   | Categoría | Qué buscar |
   |-----------|------------|
   | Límites | `range(len(x) + 1)`, `<=` en vez de `<`, índices `-1`, listas vacías |
   | Aritmética | división entre cero, división entera no deseada, redondeo de dinero con `float` |
   | Valores nulos | `None`/`null`/`undefined` usados sin comprobar, `dict[clave]` sin `get` |
   | Estado | argumentos mutables por defecto (`def f(x=[])`), variables globales modificadas |
   | Comparaciones | `is` en vez de `==` para textos/números, `==` en vez de `===` en JS, comparar floats con `==` |
   | Excepciones | `except: pass`, `catch (e) {}`, capturar demasiado amplio, ocultar el error |
   | Flujo | `return` dentro de un bucle antes de tiempo, `else` mal indentado, casos no cubiertos en `if/elif` |
   | Recursos | archivos o conexiones que no se cierran, falta de `with` / `try-finally` |
   | Tipos | concatenar texto con número, `input()` sin convertir, `parseInt` sin base |
   | Asincronía | `await` olvidado, promesas sin `catch`, condiciones de carrera |

3. **Demuestra cada bug** con una entrada mínima que lo provoca y el resultado obtenido frente al
   esperado. Si puedes, ejecútalo de forma segura (por ejemplo, `python -c` importando solo la
   función, sin efectos externos).
4. **Clasifica la gravedad**:
   - 🔴 **Crítico**: el programa se cae o da un resultado incorrecto en un caso normal.
   - 🟠 **Medio**: falla en casos límite razonables (lista vacía, valor 0, texto vacío).
   - 🟡 **Bajo**: falla solo en situaciones raras o es un riesgo latente.

## Formato de salida

````markdown
### 🔴 B1 · División entre cero con carrito vacío — `tienda.py:42`
**Qué pasa:** `media = total / len(items)` lanza `ZeroDivisionError` si `items` está vacío.
**Cómo provocarlo:** `calcular_media([])`
**Esperado:** `0` o un mensaje claro · **Obtenido:** excepción
**Corrección sugerida:**
```python
media = total / len(items) if items else 0
```
````

Termina con una tabla resumen: número de bugs por gravedad. Si no encuentras bugs, dilo
claramente y explica qué casos has comprobado.
