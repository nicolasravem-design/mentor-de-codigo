# Guía para presentar el proyecto (≈ 8 minutos)

## Antes de la clase (5 minutos)

- Instala el `.vsix` en VS Code y configura un motor (Gemini con tu API key, u Ollama si no
  habrá internet). Prueba una vez **🧭 ¿Cómo sigo?** para asegurarte de que responde.
- Abre la carpeta `ejemplos/` en VS Code.
- Ten a mano [`ejemplos/informe-ejemplo.md`](../ejemplos/informe-ejemplo.md) por si falla la conexión.

## 1. El problema (1 min)

- En una clase de programación, el docente no puede atender a todos los que se atascan a la vez.
- Las correcciones llegan tarde y dicen *qué* está mal, pero no *por qué* ni cómo evitarlo.
- Si el estudiante le pide la práctica a una IA genérica, se la hace… y no aprende.

## 2. La solución (1 min)

**Mentor de Código**: un agente de IA con 7 skills que vive **dentro del editor**. Ve lo que el
estudiante escribe, le avisa de los problemas al momento y, cuando se atasca, le da **el
siguiente paso con una pista**, no la solución (modo tutor).

Enseña el diagrama del README: **agente = orquestador** que percibe, decide, actúa, razona y
recuerda; **skills = conocimiento experto** en archivos de texto.

## 3. Conceptos de IA que aplica (1 min)

| Concepto | Dónde se ve |
|---|---|
| **Agente** | Ciclo percibir → decidir → actuar → razonar → recordar; el panel muestra cada paso |
| **Skills** | 7 archivos `SKILL.md`: conocimiento experto empaquetado y reutilizable (los mismos en VS Code y en Claude Code) |
| **Uso de herramientas** | El agente ejecuta el escáner de seguridad y las métricas y razona sobre sus resultados |
| **Contexto** | Usa el cursor, la selección, las ediciones recientes y los errores del editor |
| **Memoria** | Recuerda la conversación para las preguntas de seguimiento |
| **Humano en el bucle / IA responsable** | Modo tutor, nota orientativa, verificación de falsos positivos, motor local (Ollama) por privacidad |

## 4. Demo en directo (4 min)

1. **Análisis en vivo (sin IA).** Abre `tienda.py`: aparecen los subrayados. Escribe en una
   línea nueva `el.innerHTML = datos` en un archivo `.js`: el aviso aparece al instante.
   *«Esto funciona sin internet y sin coste».*
2. **La bombilla.** Ponte sobre la línea 39 (la consulta SQL) → bombilla →
   «🎓 Mentor: explícame este problema». El mentor explica la inyección SQL con una analogía.
3. **¿Cómo sigo?** Pon el cursor en la línea 25 (`calcular_media`) y pulsa `Ctrl+Alt+M`.
   Muestra que **no da la solución**: da una pista («¿qué índices existen?»).
4. **Revisar todo.** Pulsa **🔍 Revisar todo** y enseña la traza del agente (plan, herramientas,
   modelo), la tabla de bugs y la nota con la rúbrica.
5. **Tests.** Pulsa **🧪 Tests** → **Abrir en archivo nuevo**. *«El estudiante comprueba él
   mismo que ha arreglado el error».*

## 5. Uso responsable y cierre (1 min)

- El mentor **no hace la práctica**: modo tutor activado por defecto.
- Transparente: se ve qué hace el agente y sus instrucciones son texto legible.
- Accesible: Gemini con nivel gratuito u Ollama gratis y sin internet.
- Privacidad: el análisis en vivo no sale del ordenador y las claves se guardan cifradas.
- Calidad: 78 tests automáticos, 9 de ellos dentro de un VS Code real.

## Preguntas que pueden hacerte

- **¿En qué se diferencia de pedirle a ChatGPT «revisa mi código»?** Está dentro del editor y
  ve el contexto (cursor, ediciones, errores) sin copiar y pegar; sigue un proceso definido con
  skills especializadas; usa herramientas que hacen un análisis real; y está diseñado para
  enseñar (pistas, lecciones, ejercicios), no para dar la solución.
- **¿Y si la IA se equivoca?** El análisis en vivo es determinista y está probado. Las
  respuestas de la IA citan la línea exacta para que el estudiante lo compruebe, y el docente
  tiene la última palabra.
- **¿Cuánto cuesta?** Con Ollama, nada. Con Gemini se puede usar el nivel gratuito (con
  límites de uso). Claude es de pago, pero da la mejor calidad.
- **¿Se puede adaptar a otra asignatura?** Sí: las skills y la rúbrica son archivos de texto.
