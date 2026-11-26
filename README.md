# 🎓 Mentor de Código IA

**Un agente de IA con 7 skills que acompaña al estudiante mientras programa:** revisa su código,
detecta errores y vulnerabilidades al momento, le explica los conceptos y le orienta sobre cómo
seguir, sin hacerle el trabajo.

Proyecto final de la materia **Inteligencia Artificial en la Formación Profesional**.

[![Tests](https://github.com/nicolasravem-design/mentor-de-codigo-ia/actions/workflows/ci.yml/badge.svg)](https://github.com/nicolasravem-design/mentor-de-codigo-ia/actions/workflows/ci.yml)
[![Descargar](https://img.shields.io/github/v/release/nicolasravem-design/mentor-de-codigo-ia?label=descargar%20.vsix)](https://github.com/nicolasravem-design/mentor-de-codigo-ia/releases/latest)
![VS Code](https://img.shields.io/badge/VS%20Code-extensión-007ACC)
![Licencia](https://img.shields.io/badge/licencia-MIT-green)

<img src="docs/img/panel-mentor.jpg" alt="Panel del Mentor de Código en VS Code respondiendo a «¿Cómo sigo?» con el siguiente paso, una pista y una hoja de ruta" width="800">

*El panel del mentor en VS Code respondiendo a «¿Cómo sigo?» (respuesta de ejemplo).*

---

## 💡 La idea

Un revisor de código normal te dice *qué* está mal. **Mentor de Código** está pensado para
aprender: vive dentro del editor, ve lo que estás escribiendo y actúa como un profesor que se
para junto a tu mesa. Te avisa de los problemas, te explica **por qué** ocurren, te propone
**ejercicios** y, cuando te atascas, te da **el siguiente paso con una pista**, no la solución.

| Problema en la formación profesional | Cómo lo aborda el mentor |
|---|---|
| El docente no puede atender a todos a la vez cuando se atascan | **🧭 ¿Cómo sigo?** orienta al momento según lo que estás escribiendo |
| Las correcciones llegan tarde y dicen *qué* falla, pero no enseñan | Análisis **en vivo** y cada error convertido en una lección con ejercicio |
| La IA puede hacer la práctica por el estudiante | **Modo tutor**: pistas y preguntas en lugar de soluciones completas |
| La seguridad y los tests casi no se trabajan | Escáner OWASP en vivo y generación de tests en cada revisión |
| Las notas a veces parecen arbitrarias | Rúbrica pública de 5 criterios con el cálculo visible |
| No todo el mundo puede pagar una IA | Motor a elegir: **Gemini** (nivel gratuito), **Ollama** (local y gratis) o **Claude** |

## 🚀 Instalación (extensión de VS Code)

Solo necesitas [VS Code](https://code.visualstudio.com/). No hace falta Claude Code ni saber nada de IA.

1. Descarga **`mentor-de-codigo-2.0.0.vsix`** de la [última versión publicada](https://github.com/nicolasravem-design/mentor-de-codigo-ia/releases/latest).
2. En VS Code: vista **Extensiones** (`Ctrl+Shift+X`) → menú **⋯** → **Instalar desde VSIX…** y elige el archivo.
   O desde una terminal:
   ```bash
   code --install-extension mentor-de-codigo-2.0.0.vsix
   ```
3. Abre el panel **Mentor de Código** (icono del birrete 🎓 en la barra lateral), pulsa **Configurar** y elige el motor:

| Motor | Coste | Qué necesitas |
|---|---|---|
| **Google Gemini** | Nivel gratuito con límites de uso | Una API key de [Google AI Studio](https://aistudio.google.com/apikey) |
| **Ollama** | Gratis, privado y sin internet | [Ollama](https://ollama.com/download) y un modelo: `ollama pull qwen2.5-coder:7b` |
| **Anthropic Claude** | De pago, la mejor calidad | Una API key de [la consola de Claude](https://platform.claude.com/settings/keys) |

La API key se guarda **cifrada** en el almacén de secretos de VS Code, nunca en el proyecto.

## ▶️ Uso mientras programas

| Acción | Cómo | Qué hace |
|---|---|---|
| 🧭 **¿Cómo sigo?** | Botón o `Ctrl+Alt+M` | Mira el cursor, lo último que has escrito y lo que falta; te da el siguiente paso con una pista |
| 💡 **Explicar** | Selecciona código y `Ctrl+Alt+E` | Explicación adaptada a tu nivel y una pregunta para comprobar que lo has entendido |
| 🔍 **Revisar todo** | Botón o `Ctrl+Alt+R` | Revisión completa con las 7 skills y nota con rúbrica |
| 🐞 🔒 ✨ 🧪 📝 | Botones del panel | Bugs, seguridad, buenas prácticas, tests y nota, por separado |
| **Subrayados** | Automático al escribir | Contraseñas en el código, inyección SQL, `eval`, XSS, funciones largas o muy anidadas… **sin IA** |
| **Bombilla 💡** | Sobre cualquier subrayado | «🎓 Mentor: explícame este problema» (también con los errores de Python o JavaScript) |
| **Chat** | Escribe en el panel | Preguntas libres; recuerda la conversación para las de seguimiento |
| **Menú contextual** | Clic derecho → Mentor de Código | Todas las acciones |

Los bloques de código de las respuestas tienen botones para **copiar**, **insertar en el
editor** o **abrir en un archivo nuevo** (útil para los tests generados).

## 🧠 Arquitectura: 1 agente + 7 skills

```mermaid
flowchart TD
    E[👩‍🎓 Estudiante escribiendo en VS Code] -->|cursor, selección, ediciones, errores| P
    subgraph Agente[🤖 Agente Mentor de Código]
      P[1 · Percibir<br/>contexto del editor] --> D[2 · Decidir<br/>router: qué skills]
      D --> H[3 · Actuar<br/>herramientas locales]
      H --> R[4 · Razonar<br/>modelo de IA + instrucciones de las skills]
      R --> M[5 · Recordar<br/>historial de la conversación]
    end
    H -.-> T1[[Escáner de seguridad<br/>14 reglas OWASP]]
    H -.-> T2[[Métricas de calidad]]
    R <--> IA{{Gemini · Claude · Ollama}}
    S[(7 skills<br/>SKILL.md)] --> R
    M --> PN[Panel: respuesta en streaming<br/>+ traza de cada paso]
    E -->|al escribir, sin IA| LV[Análisis en vivo:<br/>subrayados + bombilla]
```

| # | Skill | Qué hace |
|---|-------|----------|
| 1 | [`detectar-bugs`](plugins/mentor-de-codigo/skills/detectar-bugs/SKILL.md) | Errores de lógica con una lista de 10 categorías; cada uno con la entrada que lo provoca |
| 2 | [`auditar-seguridad`](plugins/mentor-de-codigo/skills/auditar-seguridad/SKILL.md) | Vulnerabilidades del OWASP Top 10 ([reglas compartidas](plugins/mentor-de-codigo/skills/auditar-seguridad/reglas.json) por Python y JavaScript) |
| 3 | [`buenas-practicas`](plugins/mentor-de-codigo/skills/buenas-practicas/SKILL.md) | Complejidad, anidación, nombres; 3 refactorizaciones con el antes y el después |
| 4 | [`generar-tests`](plugins/mentor-de-codigo/skills/generar-tests/SKILL.md) | Tests unitarios y un test por bug, que falla hasta que se corrige |
| 5 | [`explicar-y-ensenar`](plugins/mentor-de-codigo/skills/explicar-y-ensenar/SKILL.md) | Cada error convertido en lección: concepto, analogía, ejercicio y autoevaluación |
| 6 | [`evaluar-con-rubrica`](plugins/mentor-de-codigo/skills/evaluar-con-rubrica/SKILL.md) | Nota de 0 a 10 con [rúbrica](plugins/mentor-de-codigo/skills/evaluar-con-rubrica/rubrica.md) ponderada y plan de mejora |
| 7 | [`orientar-siguiente-paso`](plugins/mentor-de-codigo/skills/orientar-siguiente-paso/SKILL.md) | **Nueva:** según lo que estás escribiendo, el siguiente paso con una pista |

**Una sola fuente de verdad:** las skills están escritas una vez, como archivos `SKILL.md`, en
[`plugins/mentor-de-codigo/skills/`](plugins/mentor-de-codigo/skills). La extensión de VS Code
las empaqueta tal cual (un test comprueba que no se desincronizan), y el plugin de Claude Code
usa las mismas. Para adaptar el mentor a otra asignatura basta con editar esos archivos de texto.

## 🧩 Alternativa: plugin de Claude Code

Si usas [Claude Code](https://claude.com/claude-code), el mismo agente con sus 7 skills se
instala como plugin. Escribe cada línea en un mensaje distinto:

```text
/plugin marketplace add nicolasravem-design/mentor-de-codigo-ia
```
```text
/plugin install mentor-de-codigo@mentor-de-codigo-ia
```

Después: `/mentor-de-codigo:revisar ejemplos/tienda.py` o, en lenguaje natural, «¿cómo sigo con esta función?».

## 📁 Estructura

```
.
├── extension/                          # ← extensión de VS Code
│   ├── extension.js                    # conecta editor, agente y panel
│   ├── src/agente.js                   # el agente: percibir → decidir → actuar → razonar → recordar
│   ├── src/router.js                   # qué skills necesita cada petición
│   ├── src/prompts.js                  # instrucciones a partir de las skills + contexto del editor
│   ├── src/contexto.js                 # cursor, selección, ediciones recientes, errores
│   ├── src/diagnosticos.js             # análisis en vivo + bombilla
│   ├── src/analisis/                   # escáner de seguridad y métricas (sin IA)
│   ├── src/proveedores/                # Gemini, Claude (SDK oficial) y Ollama
│   ├── media/                          # panel lateral (HTML/CSS/JS, Markdown seguro)
│   ├── recursos/                       # copia empaquetada del agente y las skills
│   └── test/                           # 35 tests unitarios + 9 de integración en VS Code real
├── plugins/mentor-de-codigo/           # plugin de Claude Code y FUENTE de las skills
│   ├── agents/mentor-de-codigo.md
│   ├── commands/revisar.md
│   └── skills/ (7 skills)
├── ejemplos/                           # código con errores para la demo + informe de ejemplo
├── tests/                              # tests de Python (scripts de las skills y estructura)
└── docs/guia-de-presentacion.md
```

## ✅ Tests

| Qué | Comando | Tests |
|---|---|---|
| Scripts de Python y estructura del plugin | `python -m unittest discover -s tests` | 34 |
| Extensión: agente, router, prompts, proveedores, análisis, Markdown | `cd extension && npm test` | 35 |
| Extensión dentro de un VS Code real | `cd extension && npm run test:vscode` | 9 |

Entre otras cosas, comprueban que el escáner de JavaScript da **exactamente** los mismos
hallazgos que el de Python, que la respuesta de la IA no puede inyectar HTML en el panel y
que, en un VS Code real, los subrayados aparecen al escribir y el agente recibe el contexto
del editor. Todo se ejecuta en GitHub Actions en cada push, que además genera el `.vsix`.

## 🛠️ Desarrollo

```bash
cd extension
npm install
npm run sincronizar-skills   # copia las skills del plugin a recursos/
npm test                     # tests unitarios
npm run empaquetar           # genera dist/mentor-de-codigo-2.0.0.vsix
```

Para probarla sin empaquetar, abre la carpeta `extension/` en VS Code y pulsa `F5`.

## ⚖️ Uso responsable de la IA en la formación

- **El mentor enseña, no hace la práctica.** Con el modo tutor (activado por defecto) da pistas,
  preguntas y fragmentos pequeños; la solución completa solo si el estudiante la pide.
- **Transparencia.** El panel muestra cada paso del agente (qué skills usa, qué han encontrado
  las herramientas, a qué modelo consulta) y las instrucciones son archivos de texto que
  cualquiera puede leer.
- **El docente tiene la última palabra.** La nota es orientativa y la rúbrica es pública.
- **Los escáneres se equivocan.** Los subrayados son avisos; el mentor verifica cada uno.
- **Privacidad.** El análisis en vivo no sale del ordenador. Las peticiones al mentor envían el
  archivo abierto al motor elegido; con Ollama no sale nada del equipo. Las API keys se
  guardan cifradas.
- **Acceso.** Con Gemini (nivel gratuito) u Ollama (local) se puede usar sin pagar.

## 👤 Autor

**nicolasravem-design**: proyecto final de *Inteligencia Artificial en la Formación Profesional* (2026).
Licencia [MIT](LICENSE).
