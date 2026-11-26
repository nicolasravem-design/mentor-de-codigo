---
name: buenas-practicas
description: Mide la calidad del código (longitud y complejidad de funciones, anidación, número de parámetros, documentación, nombres, líneas largas) con un script de métricas y propone refactorizaciones concretas con el código antes y después. Úsala cuando el usuario pregunte "cómo mejoro mi código", "está limpio", "clean code" o pida una revisión de estilo.
---

# Skill 3 · Buenas prácticas y clean code

Objetivo: que el estudiante escriba código que **otra persona pueda leer y mantener**, como se
le exigirá en una empresa. Basado en los principios de *Clean Code*, PEP 8 (Python) y las guías
de estilo habituales de JavaScript/Java.

## Paso 1 · Métricas automáticas

Ejecuta el script incluido (carpeta `scripts/` del directorio base de esta skill):

```bash
python "${CLAUDE_SKILL_DIR}/scripts/metricas_codigo.py" <archivo-o-carpeta>
python "${CLAUDE_SKILL_DIR}/scripts/metricas_codigo.py" <archivo-o-carpeta> --json
```

Si `${CLAUDE_SKILL_DIR}` no se sustituye, usa la ruta absoluta del directorio base de esta skill.

Para Python hace un análisis preciso con `ast` (por función: líneas, parámetros, complejidad
ciclomática, profundidad de anidación, docstring y nombre en `snake_case`). Para otros lenguajes
hace una estimación por líneas e indentación. Umbrales usados:

| Métrica | Bien | Revisar |
|---------|------|---------|
| Líneas por función | ≤ 30 | > 30 |
| Complejidad ciclomática | ≤ 10 | > 10 |
| Profundidad de anidación | ≤ 3 | > 3 |
| Parámetros | ≤ 4 | > 4 |
| Longitud de línea | ≤ 100 | > 100 |

## Paso 2 · Revisión manual

Revisa también lo que las métricas no miden:

- **Nombres**: ¿dicen *qué* es o *qué* hace? (`d` → `dias_restantes`, `proc()` → `calcular_iva()`).
- **Responsabilidad única**: ¿una función hace una sola cosa?
- **DRY**: bloques de código copiados y pegados.
- **Números mágicos**: `0.21` → `IVA = 0.21`.
- **Comentarios**: deben explicar el *porqué*, no repetir el código. Código comentado = borrar.
- **Retornos tempranos** en lugar de `if` anidados.
- **Coherencia**: un mismo estilo de nombres e idioma en todo el proyecto.

## Formato de salida

1. Tabla con las métricas que superan los umbrales (`archivo:línea`, función, métrica, valor).
2. **Top 3 refactorizaciones**, las de mayor impacto, cada una con:
   - Qué principio aplica y por qué mejora el código.
   - Código **antes** y **después** (el después debe hacer exactamente lo mismo).
3. Una frase sobre lo que el estudiante ya hace bien en estilo.

No propongas más de 3 refactorizaciones: el objetivo es que el estudiante las aplique, no
abrumarlo.
