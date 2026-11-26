# Rúbrica de evaluación de prácticas de programación

Cinco criterios ponderados. Cada criterio se puntúa de 0 a 4.

| Criterio | Peso |
|----------|------|
| 1. Funcionalidad y lógica | 30 % |
| 2. Seguridad | 20 % |
| 3. Calidad y legibilidad | 20 % |
| 4. Pruebas | 15 % |
| 5. Documentación y organización | 15 % |

## 1. Funcionalidad y lógica (30 %)

| Nivel | Descripción |
|-------|-------------|
| 4 | Cumple todos los requisitos. Sin bugs; controla casos límite y errores. |
| 3 | Cumple los requisitos. Solo bugs leves en casos límite poco habituales. |
| 2 | Funciona en el caso normal, pero falla en casos límite razonables (vacío, cero, `None`). |
| 1 | Funciona parcialmente; hay bugs críticos en casos normales. |
| 0 | No funciona o no cumple el propósito. |

## 2. Seguridad (20 %)

| Nivel | Descripción |
|-------|-------------|
| 4 | Sin vulnerabilidades. Valida entradas, consultas parametrizadas, secretos fuera del código. |
| 3 | Sin vulnerabilidades graves; alguna mejora menor (por ejemplo, mensajes de error demasiado detallados). |
| 2 | Una vulnerabilidad de gravedad media o malas prácticas de configuración (debug activo, TLS sin verificar). |
| 1 | Una vulnerabilidad grave (inyección, XSS, secreto en el código, contraseñas sin hash). |
| 0 | Varias vulnerabilidades graves. |

## 3. Calidad y legibilidad (20 %)

| Nivel | Descripción |
|-------|-------------|
| 4 | Nombres claros, funciones cortas y con una responsabilidad, sin duplicación, estilo coherente. |
| 3 | Buena legibilidad con algunas funciones largas o nombres mejorables. |
| 2 | Se entiende con esfuerzo: funciones largas, anidación profunda o números mágicos. |
| 1 | Difícil de seguir: duplicación importante, nombres sin significado, código muerto. |
| 0 | Ilegible. |

## 4. Pruebas (15 %)

| Nivel | Descripción |
|-------|-------------|
| 4 | Tests automáticos de casos normales, límite y error; todos pasan. |
| 3 | Tests de los casos normales y algunos límite. |
| 2 | Pocos tests o solo pruebas manuales documentadas. |
| 1 | Pruebas manuales improvisadas (`print`) sin documentar. |
| 0 | Sin ninguna prueba. |

## 5. Documentación y organización (15 %)

| Nivel | Descripción |
|-------|-------------|
| 4 | README con propósito, instalación y uso; docstrings/comentarios útiles; estructura de carpetas clara. |
| 3 | README básico y algunas funciones documentadas. |
| 2 | Comentarios sueltos, sin README o README mínimo. |
| 1 | Casi sin documentación; organización confusa. |
| 0 | Sin documentación. |

## Cálculo

```
nota = (N1/4 × 0,30 + N2/4 × 0,20 + N3/4 × 0,20 + N4/4 × 0,15 + N5/4 × 0,15) × 10
```

Calificación: 0–4,9 Insuficiente · 5–6,9 Aprobado · 7–8,9 Notable · 9–10 Sobresaliente.
