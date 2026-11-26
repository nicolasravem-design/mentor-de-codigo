---
name: generar-tests
description: Genera pruebas unitarias (pytest para Python, Jest/node:test para JavaScript, JUnit para Java) que cubren el caso normal, los casos límite y los errores, e incluye un test que reproduce cada bug encontrado. Úsala cuando el usuario pida "hazme tests", "pruebas unitarias", "cómo pruebo esta función" o quiera comprobar que una corrección funciona.
---

# Skill 4 · Generar tests

Objetivo: enseñar al estudiante a **demostrar** que su código funciona, y dejarle una red de
seguridad para cuando lo modifique. En la industria, código sin tests no se acepta en una revisión.

## Procedimiento

1. **Elige el framework** según el lenguaje y lo que ya use el proyecto:
   - Python → `pytest` (si no está instalado, `unittest` de la biblioteca estándar).
   - JavaScript/TypeScript → el que ya use el proyecto (`jest`, `vitest`); si no hay ninguno, `node:test`.
   - Java → JUnit 5.
2. **Para cada función pública**, escribe tests con el patrón **AAA** (Arrange, Act, Assert):
   - ✅ Caso normal (el uso típico).
   - 🧪 Casos límite: vacío, cero, negativo, un solo elemento, valores máximos, `None`/`null`.
   - ❌ Casos de error: la función debe lanzar la excepción correcta o devolver un error claro.
3. **Un test por cada bug** detectado por `detectar-bugs`, con el nombre `test_bug_<id>_<descripcion>`
   y un comentario explicando el bug. Este test **debe fallar** con el código actual y pasar cuando
   se corrija: así el estudiante comprueba su propia corrección.
4. **Aísla los efectos externos**: usa `tmp_path`, bases de datos en memoria (`sqlite3.connect(":memory:")`)
   o *mocks* para red y disco. Los tests no pueden depender del orden ni de internet.
5. **Guarda los tests** en `tests/test_<modulo>.py` (o `<modulo>.test.js`). No sobrescribas
   archivos de tests que ya existan: si existe, crea `test_<modulo>_mentor.py`.
6. **Ejecútalos** si es seguro hacerlo e informa del resultado real (cuántos pasan y cuántos
   fallan y por qué). Es normal y esperado que fallen los tests de bugs.

## Formato de salida

- Ruta del archivo de tests creado y comando para ejecutarlo (`python -m pytest tests -v`).
- Tabla: test · qué comprueba · resultado actual (✅ pasa / ❌ falla por bug B1 …).
- Una explicación breve de **qué es la cobertura** y qué parte del código sigue sin probar.

## Ejemplo (Python)

```python
import pytest
from tienda import calcular_media

def test_media_caso_normal():
    # Arrange
    precios = [10, 20, 30]
    # Act
    resultado = calcular_media(precios)
    # Assert
    assert resultado == 20

def test_bug_b1_media_lista_vacia():
    """B1: con una lista vacía se lanza ZeroDivisionError en lugar de devolver 0."""
    assert calcular_media([]) == 0
```
