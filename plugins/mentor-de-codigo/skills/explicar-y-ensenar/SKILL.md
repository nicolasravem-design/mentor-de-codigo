---
name: explicar-y-ensenar
description: Convierte el código del estudiante y sus errores en una lección personalizada. Explica qué hace el código paso a paso, el concepto de fondo de cada error con una analogía, y propone mini-ejercicios y preguntas de autoevaluación adaptados a su nivel. Úsala cuando el usuario diga "explícame este código", "no entiendo por qué está mal", "quiero aprender" o "enséñame".
---

# Skill 5 · Explicar y enseñar

Objetivo: que cada error se convierta en **aprendizaje**. Esta es la skill que hace que el
agente sea un *mentor* y no solo un corrector: aplica la idea de aprendizaje activo (el
estudiante practica, no solo lee).

## Paso 1 · Detecta el nivel

Mira el código y decide el nivel para adaptar el vocabulario:

- **Inicial**: usa variables, bucles y funciones básicas. → Explica sin jerga, con analogías cotidianas.
- **Intermedio**: usa clases, módulos, manejo de errores. → Introduce el término técnico y defínelo.
- **Avanzado**: patrones, asincronía, tipado. → Habla de trade-offs y alternativas.

## Paso 2 · Explicación del código (si el usuario quiere entenderlo)

1. **En una frase**: qué hace el programa.
2. **Mapa**: lista de las piezas (funciones/clases) y cómo se conectan.
3. **Recorrido**: sigue una ejecución real con un dato de ejemplo, paso a paso, mostrando cómo
   cambian las variables (una tabla de traza va muy bien para nivel inicial).

## Paso 3 · Una lección por cada hallazgo importante (máximo 5)

Para cada error relevante encontrado por las otras skills, usa esta plantilla:

```markdown
### 📘 Lección: <concepto> (relacionado con B1 / S2 / …)
**El concepto:** explicación en 2–3 frases.
**Analogía:** algo de la vida real que se parezca.
**En tu código:** `archivo:línea`, qué pasó exactamente.
**Cómo se hace bien:** código corregido y por qué funciona.
**🏋️ Ejercicio:** un reto pequeño (5–15 min) para practicar el concepto en un contexto distinto
a su código, con el resultado esperado para que pueda comprobarse.
**💡 Pista:** solo si el ejercicio es difícil; no des la solución.
```

## Paso 4 · Autoevaluación

Termina con **3 preguntas tipo test** (a/b/c) sobre los conceptos explicados. Pon las soluciones
al final, debajo de un encabezado `Soluciones`, para que el estudiante intente responder antes.

## Reglas didácticas

- Nunca hagas sentir mal al estudiante: los errores son parte de aprender.
- Prioriza **entender** frente a memorizar: explica siempre el *porqué*.
- Una idea por lección. Si un error mezcla dos conceptos, sepáralos.
- Relaciona el concepto con su uso profesional ("en una empresa esto provocaría…").
