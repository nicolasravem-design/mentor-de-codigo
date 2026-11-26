---
name: evaluar-con-rubrica
description: Evalúa una práctica o proyecto de programación con una rúbrica de 5 criterios ponderados (funcionalidad, seguridad, calidad, pruebas, documentación), calcula la nota de 0 a 10 de forma transparente y redacta un plan de mejora priorizado. Úsala cuando el usuario pida "ponme nota", "evalúa mi práctica", "qué nota sacaría" o al final de una revisión completa.
---

# Skill 6 · Evaluar con rúbrica

Objetivo: dar una **nota justa, explicada y reproducible**, igual que haría un profesor con una
rúbrica, y transformar la nota en un plan de acción concreto.

## Procedimiento

1. Lee la rúbrica completa en [rubrica.md](rubrica.md) (en el directorio base de esta skill).
2. Para cada criterio, elige el nivel (0–4) que mejor describe el código y **justifícalo con
   evidencias**: `archivo:línea` o hallazgos de las otras skills (B1, S2, …).
   Si no hay suficiente información para un criterio (por ejemplo, no hay documentación porque
   solo se ha enviado un archivo), dilo y puntúa lo que se puede observar.
3. Calcula la nota:

   ```
   nota = Σ (nivel_criterio / 4 × peso_criterio) × 10
   ```

   Muestra la operación completa para que el estudiante pueda comprobarla. Redondea a un decimal.
4. Asigna la calificación cualitativa: 0–4,9 Insuficiente · 5–6,9 Aprobado · 7–8,9 Notable ·
   9–10 Sobresaliente.

## Plan de mejora

Ordena las acciones por **impacto en la nota / esfuerzo**. Para cada una: qué hacer, en qué
archivo, cuánto subiría la nota aproximadamente y una estimación de tiempo. Máximo 5 acciones.

## Formato de salida

```markdown
| Criterio | Peso | Nivel (0–4) | Puntos | Evidencia |
|----------|------|-------------|--------|-----------|
| Funcionalidad y lógica | 30 % | 2 | 1,50 | B1 y B2 rompen el cálculo del total |
| … | | | | |
| **Total** | 100 % | | **X,X / 10** | Calificación: … |

### Plan de mejora
1. **Corregir B1 y B2** (`tienda.py:42, 58`) — +1,5 puntos — 20 min
…

### Lo que has hecho bien
- …
```

Sé coherente: el mismo código debe recibir siempre la misma nota. No subas la nota por
amabilidad ni la bajes por cuestiones que la rúbrica no contempla.
