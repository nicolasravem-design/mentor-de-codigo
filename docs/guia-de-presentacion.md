# Guía para presentar el proyecto (≈ 7 minutos)

## 1. El problema (1 min)

- En formación profesional, cada docente corrige decenas de prácticas: el feedback llega tarde
  y suele ser corto («falla el cálculo», «mejorar seguridad»).
- El estudiante sabe *qué* está mal, pero no *por qué* ni cómo evitarlo.
- En la empresa le exigirán revisiones de código, tests y seguridad, que casi no se practican.

## 2. La solución (1 min)

**Mentor de Código**: un agente de IA con 6 skills que revisa una práctica, explica cada error
como un profesor, escribe tests que lo demuestran y pone nota con una rúbrica pública.

Muestra el diagrama del README: **agente = orquestador**, **skills = capacidades especializadas**.

## 3. Conceptos de IA que aplica (1 min)

| Concepto | Dónde se ve |
|---|---|
| **Agente** | Planifica y ejecuta 6 fases, usa herramientas (leer archivos, ejecutar scripts) y decide el orden |
| **Skills** | Conocimiento experto empaquetado y reutilizable, que se carga solo cuando hace falta |
| **Uso de herramientas** | La IA ejecuta los scripts de Python y razona sobre su salida |
| **Humano en el bucle** | Verificación manual de falsos positivos; el profesor decide la nota final |
| **IA explicable** | La nota muestra el cálculo y cada hallazgo cita `archivo:línea` |

## 4. Demo en directo (3 min)

1. Abre `ejemplos/tienda.py` y comenta que tiene errores a propósito.
2. Ejecuta los scripts, que funcionan sin IA, para que se vea que hay análisis real:
   ```bash
   python plugins/mentor-de-codigo/skills/auditar-seguridad/scripts/escanear_seguridad.py ejemplos/tienda.py
   ```
3. En Claude Code: `/mentor-de-codigo:revisar ejemplos/tienda.py`.
   Si no hay tiempo o conexión, enseña `ejemplos/informe-ejemplo.md`.
4. Ejecuta los tests generados y muestra que fallan los 7 tests de bugs:
   ```bash
   python -m unittest discover -s ejemplos/tests -v
   ```
5. **Golpe final:** corrige en directo el bug B3 (`carrito=None`) y vuelve a ejecutar: un test
   más en verde. *«El estudiante comprueba él mismo que ha arreglado el error».*

## 5. Uso responsable y cierre (1 min)

- El agente **no hace la práctica** por el estudiante: explica y propone ejercicios.
- La nota es **orientativa y transparente**; la última palabra la tiene el docente.
- Privacidad: no subir código con datos reales.
- Mejoras futuras: revisión automática de *pull requests* en GitHub Classroom y un panel para el docente.

## Preguntas que pueden hacerte

- **¿En qué se diferencia de pedirle a ChatGPT «revisa mi código»?** En que el proceso está
  definido (6 fases fijas), usa herramientas que hacen un análisis real, la rúbrica es siempre
  la misma (resultados coherentes) y el objetivo es didáctico: lecciones y ejercicios.
- **¿Y si la IA se equivoca?** Los scripts son deterministas y tienen 34 tests; los hallazgos se
  verifican y cada uno cita la línea exacta, para que el estudiante lo compruebe.
- **¿Se puede adaptar a otra asignatura?** Sí: basta con editar `rubrica.md` o los `SKILL.md`,
  que son texto plano.
