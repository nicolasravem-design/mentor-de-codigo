# Cambios

## 2.0.3

- Enlaces directos desde la web: `vscode://nicolasravem-design.mentor-de-codigo/abrir`, `/configurar` y `/probar` abren VS Code con el panel, el asistente de configuración o la prueba de conexión.

## 2.0.2

- Gemini: si el modelo elegido y el de respaldo fallan (saturado o inexistente), el mentor pregunta a Google qué modelos tiene disponibles tu API key y prueba con ellos.
- Nuevo comando y botón **🩺 Probar conexión**: comprueba la API key, lista tus modelos y envía un mensaje de prueba, explicando qué falla.
- El panel muestra la versión de la extensión.
- Privacidad: si el archivo está fuera de la carpeta abierta, a la IA solo se le envía su nombre, no la ruta completa.

## 2.0.1

- Si Gemini está saturado (error 503), el mentor reintenta y pasa a un modelo de respaldo (`mentor.gemini.modeloRespaldo`), y lo muestra en la traza.
- El escáner detecta la inyección SQL en f-strings guardadas en una variable.

## 2.0.0

- Primera versión como extensión de VS Code.
- Panel lateral con chat y 8 acciones, entre ellas «¿Cómo sigo?», «Revisar todo» y «Explicar».
- Nueva skill **orientar-siguiente-paso**: guía al estudiante según lo que está escribiendo.
- Análisis en vivo sin IA (seguridad y calidad) con bombilla para pedir explicaciones.
- Motores de IA a elegir: Google Gemini, Anthropic Claude u Ollama (local).
- Modo tutor, nivel de las explicaciones y consejo opcional al guardar.

## 1.0.0

- Plugin de Claude Code con el agente `mentor-de-codigo` y 6 skills.
