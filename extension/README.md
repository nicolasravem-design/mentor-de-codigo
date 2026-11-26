# 🎓 Mentor de Código IA

**Un agente de IA que te acompaña mientras programas.** Mira lo que estás escribiendo, te avisa
de los problemas al momento, te explica los conceptos y te orienta sobre cómo seguir, **sin
hacerte el trabajo**: te da pistas para que aprendas haciéndolo tú.

Proyecto de la materia *Inteligencia Artificial en la Formación Profesional*.
Código fuente: [github.com/nicolasravem-design/mentor-de-codigo-ia](https://github.com/nicolasravem-design/mentor-de-codigo-ia)

## Qué hace

| | |
|---|---|
| 🧭 **¿Cómo sigo?** (`Ctrl+Alt+M`) | Mira dónde está tu cursor, qué has escrito hace poco y qué te falta, y te dice el siguiente paso con una pista. |
| 🔍 **Revisar todo** (`Ctrl+Alt+R`) | Revisión completa: bugs, seguridad, buenas prácticas, tests, lecciones, nota con rúbrica y siguiente paso. |
| 💡 **Explicar** (`Ctrl+Alt+E`) | Explica el código seleccionado, adaptado a tu nivel, con una pregunta para comprobar que lo has entendido. |
| 🐞 🔒 ✨ 🧪 📝 | Bugs, seguridad (OWASP), buenas prácticas, generar tests y nota con rúbrica, por separado. |
| **Análisis en vivo** | Mientras escribes, subraya contraseñas en el código, inyecciones SQL, `eval`, XSS, funciones demasiado largas o anidadas… **Sin IA, gratis y sin conexión.** |
| 💡 **Bombilla** | Sobre cualquier subrayado (también los errores de Python o JavaScript), «🎓 Mentor: explícame este problema». |
| 💬 **Chat** | Pregúntale lo que quieras sobre tu código; recuerda la conversación para tus preguntas de seguimiento. |

También lo tienes con clic derecho en el editor → **Mentor de Código**.

## Cómo empezar

1. Abre el panel **Mentor de Código** en la barra lateral (icono del birrete 🎓).
2. Pulsa **Configurar** y elige el motor de IA:

| Motor | Coste | Qué necesitas |
|---|---|---|
| **Google Gemini** | Nivel gratuito con límites de uso | Una API key de [Google AI Studio](https://aistudio.google.com/apikey) (con tu cuenta de Google). |
| **Anthropic Claude** | De pago, la mejor calidad | Una API key de [la consola de Claude](https://platform.claude.com/settings/keys). |
| **Ollama** | Gratis, privado y sin internet | [Ollama](https://ollama.com/download) instalado y un modelo descargado: `ollama pull qwen2.5-coder:7b` |

3. Abre un archivo de código y pulsa **🧭 ¿Cómo sigo?**

La API key se guarda **cifrada** en el almacén de secretos de VS Code, nunca en los ajustes ni en tu proyecto.

## Ajustes

| Ajuste | Por defecto | Para qué sirve |
|---|---|---|
| `mentor.proveedor` | `gemini` | Motor de IA: `gemini`, `claude` u `ollama`. |
| `mentor.modoTutor` | `true` | Pistas en lugar de soluciones completas (salvo que las pidas). |
| `mentor.nivel` | `automatico` | Nivel de las explicaciones: inicial, intermedio, avanzado o automático. |
| `mentor.analisisEnVivo` | `true` | Subrayar problemas mientras escribes (sin IA). |
| `mentor.consejoAlGuardar` | `false` | Un consejo breve al guardar (como mucho cada 2 minutos). |
| `mentor.gemini.modelo` | `gemini-flash-latest` | Modelo de Gemini. |
| `mentor.claude.modelo` | `claude-opus-5-5` | Modelo de Claude (Opus, Sonnet o Haiku 5.5). |
| `mentor.claude.esfuerzo` | `medium` | Cuánto razona Claude antes de responder. |
| `mentor.ollama.modelo` / `mentor.ollama.url` | `qwen2.5-coder:7b` / `http://localhost:11434` | Modelo y servidor de Ollama. |

## Cómo funciona el agente

En cada petición el agente: **1)** percibe el contexto del editor (archivo, cursor, selección,
ediciones recientes, errores), **2)** decide qué skills necesita, **3)** ejecuta sus
herramientas locales (escáner de seguridad y métricas), **4)** consulta al modelo de IA con las
instrucciones de esas skills y **5)** recuerda la conversación. En el panel verás cada paso.

Tiene **7 skills**: detectar bugs, auditar seguridad, buenas prácticas, generar tests,
explicar y enseñar, evaluar con rúbrica y orientar el siguiente paso.

## Privacidad

El análisis en vivo funciona en tu ordenador. Cuando le pides algo al mentor, el archivo abierto
se envía al motor de IA que hayas elegido (con Ollama, no sale de tu ordenador). No lo uses con
código que contenga datos personales reales ni secretos de producción.
