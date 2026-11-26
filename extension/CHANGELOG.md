# Cambios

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
