---
description: Revisa un archivo o proyecto con el agente Mentor de Código y genera un informe con nota y plan de mejora
argument-hint: "[ruta del archivo o carpeta]"
---

Delega esta tarea en el subagente **mentor-de-codigo** (del plugin `mentor-de-codigo`).

Qué revisar: `$ARGUMENTS`
(si está vacío, revisa el proyecto del directorio actual).

Pídele que siga su flujo completo de 7 fases (bugs, seguridad, buenas prácticas, tests,
explicación didáctica, evaluación con rúbrica y siguiente paso) y que guarde el informe en `informe-mentor.md`.

Cuando termine, muéstrame:
1. La nota final y la calificación.
2. Los 3 problemas más importantes, cada uno con su `archivo:línea`.
3. La ruta del informe y la de los tests generados.
