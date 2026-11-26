# 🎓 Mentor de Código IA

**Un agente de IA con 6 skills que revisa el código de estudiantes de programación y les enseña a mejorarlo.**

Proyecto final de la materia **Inteligencia Artificial en la Formación Profesional**.

[![Tests](https://github.com/nicolasravem-design/mentor-de-codigo-ia/actions/workflows/ci.yml/badge.svg)](https://github.com/nicolasravem-design/mentor-de-codigo-ia/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/python-3.10%2B-blue)
![Claude Code](https://img.shields.io/badge/Claude%20Code-plugin-orange)
![Licencia](https://img.shields.io/badge/licencia-MIT-green)

---

## 💡 La idea

Un revisor de código normal te dice *qué* está mal. **Mentor de Código** está pensado para la
formación: además de encontrar los errores, explica **por qué** ocurren, propone **ejercicios**
para practicar el concepto, escribe **tests** que demuestran cada bug y pone una **nota con
rúbrica**, como haría un profesor.

| Problema en la formación profesional | Cómo lo aborda el agente |
|---|---|
| El profesorado no puede dar feedback detallado e inmediato a cada estudiante | Revisión completa en minutos, disponible en cualquier momento |
| Las correcciones dicen *qué* falla, pero no enseñan | Cada error se convierte en una lección con analogía y ejercicio |
| La seguridad y los tests casi no se trabajan en clase | Auditoría OWASP y tests automáticos en cada revisión |
| Las notas a veces parecen arbitrarias | Rúbrica pública de 5 criterios con el cálculo visible |
| En la empresa se exigen revisiones de código | El estudiante practica el mismo proceso que usará trabajando |

## 🧠 Arquitectura: 1 agente + 6 skills

```mermaid
flowchart TD
    U[👩‍🎓 Estudiante: /revisar mi_practica.py] --> A{{🤖 Agente<br/>mentor-de-codigo}}
    A --> S1[1 · detectar-bugs]
    A --> S2[2 · auditar-seguridad]
    A --> S3[3 · buenas-practicas]
    A --> S4[4 · generar-tests]
    A --> S5[5 · explicar-y-ensenar]
    A --> S6[6 · evaluar-con-rubrica]
    S2 -. ejecuta .-> P1[[escanear_seguridad.py]]
    S3 -. ejecuta .-> P2[[metricas_codigo.py]]
    S6 -. lee .-> R[(rubrica.md)]
    S1 & S2 & S3 & S4 & S5 & S6 --> I[📄 informe-mentor.md<br/>+ tests generados]
```

El **agente** coordina el trabajo en 6 fases. Cada **skill** es una capacidad especializada con
sus propias instrucciones y, en algunos casos, scripts en Python que hacen un análisis real (no
solo instrucciones para el modelo de IA).

| # | Skill | Qué hace | Herramienta propia |
|---|-------|----------|--------------------|
| 1 | [`detectar-bugs`](plugins/mentor-de-codigo/skills/detectar-bugs/SKILL.md) | Encuentra errores de lógica con una lista de comprobación de 10 categorías y demuestra cada uno con una entrada concreta | — |
| 2 | [`auditar-seguridad`](plugins/mentor-de-codigo/skills/auditar-seguridad/SKILL.md) | Busca vulnerabilidades del OWASP Top 10 y las verifica a mano | [`escanear_seguridad.py`](plugins/mentor-de-codigo/skills/auditar-seguridad/scripts/escanear_seguridad.py): 14 reglas |
| 3 | [`buenas-practicas`](plugins/mentor-de-codigo/skills/buenas-practicas/SKILL.md) | Mide complejidad, anidación, longitud y nombres; propone 3 refactorizaciones | [`metricas_codigo.py`](plugins/mentor-de-codigo/skills/buenas-practicas/scripts/metricas_codigo.py): análisis con `ast` |
| 4 | [`generar-tests`](plugins/mentor-de-codigo/skills/generar-tests/SKILL.md) | Escribe tests unitarios (AAA) y un test por cada bug, que falla hasta que se corrige | — |
| 5 | [`explicar-y-ensenar`](plugins/mentor-de-codigo/skills/explicar-y-ensenar/SKILL.md) | Convierte cada error en una lección: concepto, analogía, ejercicio y autoevaluación | — |
| 6 | [`evaluar-con-rubrica`](plugins/mentor-de-codigo/skills/evaluar-con-rubrica/SKILL.md) | Pone nota de 0 a 10 con una rúbrica ponderada y redacta un plan de mejora | [`rubrica.md`](plugins/mentor-de-codigo/skills/evaluar-con-rubrica/rubrica.md) |

Las skills también funcionan **por separado**: si escribes «explícame este código» o «ponme
nota», Claude activa solo la skill que corresponde.

## 📁 Estructura del repositorio

```
.
├── .claude-plugin/marketplace.json     # permite instalar el plugin desde GitHub
├── plugins/mentor-de-codigo/           # ← el plugin
│   ├── .claude-plugin/plugin.json
│   ├── agents/mentor-de-codigo.md      # el agente (orquestador)
│   ├── commands/revisar.md             # comando /revisar
│   └── skills/                         # las 6 skills
│       ├── detectar-bugs/
│       ├── auditar-seguridad/  (+ scripts/escanear_seguridad.py)
│       ├── buenas-practicas/   (+ scripts/metricas_codigo.py)
│       ├── generar-tests/
│       ├── explicar-y-ensenar/
│       └── evaluar-con-rubrica/ (+ rubrica.md)
├── ejemplos/                           # código con errores para la demo
│   ├── tienda.py, login.js
│   ├── informe-ejemplo.md              # salida de ejemplo del agente
│   └── tests/test_tienda.py            # tests generados por el agente
├── tests/                              # tests del propio proyecto (34)
├── docs/guia-de-presentacion.md
└── .github/workflows/ci.yml            # ejecuta los tests en cada push
```

## 🚀 Instalación

Necesitas [Claude Code](https://claude.com/claude-code) (terminal, app de escritorio o extensión de VS Code).

```text
/plugin marketplace add nicolasravem-design/mentor-de-codigo-ia
/plugin install mentor-de-codigo@mentor-de-codigo-ia
```

Reinicia Claude Code si te lo pide. Para probarlo sin instalarlo, desde una copia local del repositorio:

```bash
git clone https://github.com/nicolasravem-design/mentor-de-codigo-ia.git
cd mentor-de-codigo-ia
claude --plugin-dir ./plugins/mentor-de-codigo
```

Los scripts solo usan la biblioteca estándar de **Python 3.10 o superior**: no hay que instalar dependencias.

## ▶️ Uso

**Revisión completa con el agente** (las 6 fases y el informe con nota):

```text
/mentor-de-codigo:revisar ejemplos/tienda.py
```

o en lenguaje natural:

```text
Usa el agente mentor-de-codigo para revisar mi carpeta src/
```

**Una skill concreta:**

| Escribe… | Se activa |
|---|---|
| «¿Por qué falla esta función?» | `detectar-bugs` |
| «¿Es seguro mi login?» | `auditar-seguridad` |
| «¿Cómo puedo dejar más limpio este código?» | `buenas-practicas` |
| «Hazme tests para `carrito.py`» | `generar-tests` |
| «Explícame este código, soy principiante» | `explicar-y-ensenar` |
| «¿Qué nota sacaría esta práctica?» | `evaluar-con-rubrica` |

**Los scripts también funcionan sin IA**, desde la terminal:

```bash
python plugins/mentor-de-codigo/skills/auditar-seguridad/scripts/escanear_seguridad.py ejemplos
python plugins/mentor-de-codigo/skills/buenas-practicas/scripts/metricas_codigo.py ejemplos
# añade --json para obtener la salida en JSON, o --estricto (escáner) para usarlo en CI
```

## 🧪 Demostración

En [`ejemplos/`](ejemplos) hay dos programas con **errores puestos a propósito**:
[`tienda.py`](ejemplos/tienda.py) (Python) y [`login.js`](ejemplos/login.js) (JavaScript).

- [`ejemplos/informe-ejemplo.md`](ejemplos/informe-ejemplo.md): el informe que produce el agente
  para `tienda.py`, con 6 bugs, 6 vulnerabilidades, 3 refactorizaciones, 3 lecciones y la nota
  (2,1/10).
- [`ejemplos/tests/test_tienda.py`](ejemplos/tests/test_tienda.py): los tests generados. Con el
  código actual **3 pasan y 7 fallan** (uno por cada bug), que es lo esperado:
  `python -m unittest discover -s ejemplos/tests -v`

## ✅ Tests del proyecto

```bash
python -m unittest discover -s tests -v
```

34 tests comprueban las reglas del escáner, las métricas (Python y JavaScript), que el plugin
tiene la estructura que espera Claude Code (manifiestos, 6 skills válidas, agente enlazado a
todas las skills) y que los ejemplos se detectan. Se ejecutan automáticamente en GitHub Actions
con Python 3.10 y 3.13.

## ⚖️ Uso responsable de la IA en la formación

- **El agente enseña, no hace la práctica por el estudiante.** No modifica el código original:
  explica, propone y deja ejercicios. La corrección la hace el estudiante.
- **El profesorado tiene la última palabra.** La nota es orientativa; la rúbrica es pública
  para que cualquiera pueda revisar el cálculo.
- **Los escáneres se equivocan.** Por eso el agente debe verificar a mano cada hallazgo y
  marcar los falsos positivos.
- **Privacidad.** El código se envía al modelo de IA para analizarlo. No revises código con
  datos personales reales ni secretos de producción, y los secretos se enmascaran en el informe.
- **Transparencia.** Todo el comportamiento del agente está en archivos Markdown legibles:
  se puede auditar y adaptar a cada asignatura (por ejemplo, cambiando la rúbrica).

## 🛣️ Posibles mejoras

- Integración con GitHub Actions para revisar automáticamente cada *pull request* de una clase.
- Más lenguajes con análisis exacto (Java, C#) mediante sus propios analizadores.
- Panel para el profesorado con la evolución de las notas de cada estudiante.

## 👤 Autor

**nicolasravem-design**: proyecto final de *Inteligencia Artificial en la Formación Profesional* (2026).

Licencia [MIT](LICENSE).
