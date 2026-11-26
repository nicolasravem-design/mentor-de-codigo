# 🎓 Mentor de Código IA

**Un profesor de programación con inteligencia artificial que vive dentro de tu editor de código.**

Proyecto final de la materia **Inteligencia Artificial en la Formación Profesional**.

### 🌐 [Página web del proyecto: explicación e instalación paso a paso](https://nicolasravem-design.github.io/mentor-de-codigo/)

[![Descargar](https://img.shields.io/github/v/release/nicolasravem-design/mentor-de-codigo?label=descargar&color=2ea44f)](https://github.com/nicolasravem-design/mentor-de-codigo/releases/latest)
[![Tests](https://github.com/nicolasravem-design/mentor-de-codigo/actions/workflows/ci.yml/badge.svg)](https://github.com/nicolasravem-design/mentor-de-codigo/actions/workflows/ci.yml)
![Licencia](https://img.shields.io/badge/licencia-MIT-green)

<img src="docs/img/panel-mentor.jpg" alt="El panel del Mentor de Código dentro de VS Code respondiendo a «¿Cómo sigo?» con el siguiente paso, una pista y una hoja de ruta" width="800">

---

## ¿Qué es?

Cuando aprendes a programar y te atascas, levantas la mano y esperas a que el profesor pueda
atenderte. Si en vez de eso le pides la práctica a una IA como ChatGPT, te la hace… pero no
aprendes.

**Mentor de Código** está en medio: es como tener **un profesor particular sentado a tu lado**
mientras escribes. Mira lo que estás haciendo, te avisa cuando algo está mal, te explica por qué
y, cuando te atascas, **te da una pista en lugar de la solución**, para que aprendas haciéndolo tú.

Funciona dentro de **Visual Studio Code** (VS Code), el programa gratuito que usan la mayoría de
estudiantes para escribir código.

## ¿Qué hace?

- 🔴 **Te avisa mientras escribes.** Subraya los errores peligrosos, como hace el corrector
  ortográfico de Word con las faltas. Funciona sin internet.
- 🧭 **Te dice cómo seguir.** Si no sabes qué hacer, pulsas **«¿Cómo sigo?»** y te da el
  siguiente paso con una pista.
- 💡 **Te explica el código.** Seleccionas un trozo que no entiendes y te lo explica con
  ejemplos de la vida real.
- 🔍 **Revisa tu trabajo.** Busca errores y problemas de seguridad y te propone mejoras.
- 📝 **Te pone nota.** Con una tabla de criterios pública, para que sepas exactamente qué mejorar.
- 💬 **Responde a tus preguntas** en un chat, recordando lo que ya habéis hablado.

---

## 🚀 Cómo instalarlo (10 minutos, gratis)

Solo necesitas **VS Code** ([descárgalo aquí](https://code.visualstudio.com/) si no lo tienes)
y una **cuenta de Google**.

### Paso 1 · Descarga el mentor

Entra en la [**página de descargas**](https://github.com/nicolasravem-design/mentor-de-codigo/releases/latest)
y, en el apartado **Assets**, pulsa el archivo que termina en **`.vsix`**.

### Paso 2 · Instálalo en VS Code

1. Abre VS Code.
2. En la barra de la izquierda, pulsa el icono de **Extensiones** (los cuatro cuadraditos) o `Ctrl+Shift+X`.
3. Arriba del todo, pulsa los **tres puntos `⋯`** → **Instalar desde VSIX…** (*Install from VSIX…*).
4. Elige el archivo `.vsix` que has descargado.
5. **Cierra VS Code del todo y vuelve a abrirlo.**

Verás un icono nuevo con forma de **birrete de graduación 🎓** en la barra de la izquierda.

### Paso 3 · Consigue tu clave gratuita de Gemini

La «inteligencia» del mentor la pone un modelo de IA. El más fácil y gratuito es **Gemini**, de Google:

1. Entra en [**aistudio.google.com/apikey**](https://aistudio.google.com/apikey) con tu cuenta de Google.
2. Pulsa **Create API key** (Crear clave) y **cópiala**. Es un texto largo de letras y números.

> 🔐 Esta clave es personal: no la compartas ni la subas a internet.

### Paso 4 · Conecta el mentor con la clave

1. En VS Code, pulsa el **birrete 🎓**: se abre el panel del mentor.
2. Pulsa **Configurar** → elige **Google Gemini** → **pega tu clave** → Enter.
3. Comprueba que funciona: arriba del panel, pasa el ratón por los iconos y pulsa el de
   **Probar la conexión con la IA** (una línea de pulso). Si sale **«Todo correcto»**, ya está listo.

---

## ▶️ Cómo se usa

Abre cualquier archivo de código y usa los botones del panel:

| Botón | Cuándo usarlo | Atajo |
|---|---|---|
| 🧭 **¿Cómo sigo?** | Te has atascado y no sabes qué hacer ahora | `Ctrl+Alt+M` |
| 💡 **Explicar** | No entiendes un trozo de código (selecciónalo antes) | `Ctrl+Alt+E` |
| 🔍 **Revisar todo** | Has terminado y quieres una revisión completa con nota | `Ctrl+Alt+R` |
| 🐞 **Bugs** | El programa no hace lo que debería | |
| 🔒 **Seguridad** | Quieres saber si alguien podría atacar tu programa | |
| ✨ **Mejorar** | Funciona, pero quieres que quede más claro | |
| 🧪 **Tests** | Quieres comprobar automáticamente que funciona | |
| 📝 **Nota** | Quieres saber qué nota sacarías | |

**¿Ves algo subrayado en el código?** Pon el cursor encima, pulsa la **bombilla 💡** que aparece
y elige **«🎓 Mentor: explícame este problema»**.

Para practicar, en [`ejemplos/clase/`](ejemplos/clase) hay seis programas cortos con errores
puestos a propósito.

---

## 🆘 Si algo no funciona

| Qué ves | Qué hacer |
|---|---|
| No aparece el birrete 🎓 | Cierra VS Code del todo y vuelve a abrirlo. |
| Abajo del panel pone una versión antigua | Cierra todas las ventanas de VS Code y vuelve a abrirlo. |
| «Gemini no está disponible (503)» | Google tiene el servicio saturado. El mentor ya reintenta solo y prueba otros modelos; si sigue fallando, espera unos minutos. |
| «Has alcanzado el límite de uso» | El plan gratuito tiene un máximo de preguntas por minuto y por día. Espera un poco. |
| «La API key no es válida» | Vuelve a copiar la clave desde Google AI Studio y pulsa **Configurar**. |
| No sabes qué falla | Pulsa **Probar conexión** (el icono de pulso de arriba del panel, o el botón 🩺 que sale junto a los errores): te dice paso a paso qué funciona y qué no. |

---

## 🧠 ¿Cómo funciona por dentro? (explicado fácil)

El mentor es un **agente de IA**. Un agente no se limita a contestar como un chat: **observa,
decide y actúa**, como lo haría un profesor de verdad. Cada vez que le pides ayuda sigue cinco pasos:

1. 👀 **Observa** qué estás haciendo: qué archivo tienes abierto, dónde está el cursor y qué has escrito hace un momento.
2. 🤔 **Decide** qué tipo de ayuda necesitas y elige al «especialista» adecuado.
3. 🔧 **Usa sus herramientas**: un detector de problemas de seguridad y un medidor de calidad del código.
4. ✍️ **Prepara la respuesta** con la ayuda de un modelo de IA (Gemini, Claude u Ollama).
5. 🧠 **Recuerda** la conversación, por si le haces otra pregunta.

Los **especialistas** se llaman **skills** (habilidades). Son siete fichas de instrucciones, como
las que tendría un profesor experto en cada tema:

| Skill | Es como… |
|---|---|
| 🐞 Detectar bugs | Un revisor que busca por qué el programa no hace lo que debe |
| 🔒 Auditar seguridad | Un experto en seguridad que busca puertas abiertas a los atacantes |
| ✨ Buenas prácticas | Un editor de textos que te ayuda a escribir más claro |
| 🧪 Generar tests | Alguien que prepara pruebas automáticas para comprobar que todo funciona |
| 💡 Explicar y enseñar | El profesor que explica con ejemplos y te pone ejercicios |
| 📝 Evaluar con rúbrica | El que corrige con una tabla de criterios y te dice qué mejorar |
| 🧭 Orientar el siguiente paso | El que, cuando te atascas, te da una pista para seguir |

Más detalle en el [guion de la exposición](docs/guia-de-presentacion.md) y, para la parte
técnica, en [detalles técnicos](docs/detalles-tecnicos.md).

---

## ⚖️ Uso responsable de la IA

- **Enseña, no hace la tarea.** Por defecto da pistas, no soluciones completas (*modo tutor*).
- **Es transparente.** El panel muestra qué está haciendo en cada paso.
- **Puede ser gratis.** Con Gemini (plan gratuito) o con Ollama (en tu ordenador, sin internet).
- **Cuida tu privacidad.** Los subrayados se calculan en tu ordenador. Al preguntarle algo, el
  archivo abierto se envía a la IA que hayas elegido, así que no lo uses con datos personales
  reales. Tu clave se guarda cifrada.
- **El profesor tiene la última palabra.** La nota es orientativa.

---

## 📚 Más información

- [Guion para presentar el proyecto](docs/guia-de-presentacion.md), explicado para todos los públicos
- [Ejemplos para practicar](ejemplos/clase), con sus soluciones
- [Detalles técnicos](docs/detalles-tecnicos.md): arquitectura, tests, desarrollo y versión para Claude Code

## 👤 Autor

**nicolasravem-design**: proyecto final de *Inteligencia Artificial en la Formación Profesional* (2026).
Licencia [MIT](LICENSE).
