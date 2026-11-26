# Detalles técnicos

Documento para quien quiera saber cómo está construido el Mentor de Código por dentro. Si
buscas una explicación sencilla, lee el [README](../README.md) o el
[guion de la exposición](guia-de-presentacion.md).

## Arquitectura: 1 agente + 7 skills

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

| Paso | Archivo | Qué hace |
|---|---|---|
| Percibir | [`extension/src/contexto.js`](../extension/src/contexto.js) | Archivo abierto (numerado), cursor, función actual, selección, últimas líneas editadas, errores del editor y archivos del proyecto |
| Decidir | [`extension/src/router.js`](../extension/src/router.js) | Botón → acción; pregunta escrita → palabras clave. Sin gastar llamadas a la IA |
| Actuar | [`extension/src/analisis/`](../extension/src/analisis) | Escáner de seguridad y métricas de calidad, sin IA |
| Razonar | [`extension/src/prompts.js`](../extension/src/prompts.js) y [`proveedores/`](../extension/src/proveedores) | Instrucciones = agente + skills activas + configuración; mensaje = tarea + contexto + resultados de las herramientas |
| Recordar | [`extension/src/agente.js`](../extension/src/agente.js) | Guarda los últimos 6 turnos, resumidos, para las preguntas de seguimiento |

## Las 7 skills

| # | Skill | Qué hace |
|---|-------|----------|
| 1 | [`detectar-bugs`](../plugins/mentor-de-codigo/skills/detectar-bugs/SKILL.md) | Errores de lógica con una lista de 10 categorías; cada uno con la entrada que lo provoca |
| 2 | [`auditar-seguridad`](../plugins/mentor-de-codigo/skills/auditar-seguridad/SKILL.md) | OWASP Top 10, con [reglas compartidas](../plugins/mentor-de-codigo/skills/auditar-seguridad/reglas.json) por Python y JavaScript |
| 3 | [`buenas-practicas`](../plugins/mentor-de-codigo/skills/buenas-practicas/SKILL.md) | Complejidad, anidación y nombres; 3 refactorizaciones con el antes y el después |
| 4 | [`generar-tests`](../plugins/mentor-de-codigo/skills/generar-tests/SKILL.md) | Tests unitarios y un test por bug, que falla hasta que se corrige |
| 5 | [`explicar-y-ensenar`](../plugins/mentor-de-codigo/skills/explicar-y-ensenar/SKILL.md) | Cada error convertido en lección: concepto, analogía, ejercicio y autoevaluación |
| 6 | [`evaluar-con-rubrica`](../plugins/mentor-de-codigo/skills/evaluar-con-rubrica/SKILL.md) | Nota de 0 a 10 con [rúbrica](../plugins/mentor-de-codigo/skills/evaluar-con-rubrica/rubrica.md) ponderada y plan de mejora |
| 7 | [`orientar-siguiente-paso`](../plugins/mentor-de-codigo/skills/orientar-siguiente-paso/SKILL.md) | El siguiente paso con una pista, según lo que el estudiante está escribiendo |

**Una sola fuente de verdad:** las skills se escriben una vez en
[`plugins/mentor-de-codigo/skills/`](../plugins/mentor-de-codigo/skills). La extensión las copia
a `extension/recursos/` con `npm run sincronizar-skills`, y un test comprueba que no se
desincronizan. El plugin de Claude Code usa las mismas.

## Motores de IA

| Motor | Implementación | Detalles |
|---|---|---|
| Gemini | `fetch` a la API REST con streaming SSE | Reintenta los 5xx; luego prueba el modelo de respaldo; luego pregunta a Google qué modelos tiene disponibles la API key y prueba los más adecuados |
| Claude | SDK oficial `@anthropic-ai/sdk` con streaming | Caché del prompt de sistema, `output_config.effort` y respaldo en el servidor ante rechazos |
| Ollama | `fetch` a `/api/chat` (NDJSON) | Local, sin internet |

Las API keys se guardan en el `SecretStorage` de VS Code (cifradas por el sistema operativo).
El panel es una webview con una política de seguridad de contenido (CSP) estricta y un
renderizador de Markdown propio que escapa todo el HTML de las respuestas.

## Estructura del repositorio

```
.
├── extension/                    # extensión de VS Code
│   ├── extension.js              # conecta editor, agente y panel
│   ├── src/                      # agente, router, prompts, contexto, análisis, proveedores
│   ├── media/                    # panel lateral (HTML/CSS/JS)
│   ├── recursos/                 # copia empaquetada del agente y las skills
│   └── test/                     # tests unitarios + tests de integración en VS Code real
├── plugins/mentor-de-codigo/     # plugin de Claude Code y FUENTE de las skills
├── ejemplos/                     # código con errores para la demo
│   └── clase/                    # 6 ejemplos cortos para la exposición, con solucionario
├── tests/                        # tests de Python (scripts de las skills, ejemplos, estructura)
└── docs/                         # guion de la exposición y este documento
```

## Tests

| Qué | Comando | Tests |
|---|---|---|
| Scripts de Python, ejemplos de clase y estructura del plugin | `python -m unittest discover -s tests` | 40 |
| Extensión: agente, router, prompts, proveedores, análisis, Markdown | `cd extension && npm test` | 41 |
| Extensión dentro de un VS Code real | `cd extension && npm run test:vscode` | 11 |

Comprueban, entre otras cosas, que el escáner de JavaScript da **exactamente** los mismos
hallazgos que el de Python, que la respuesta de la IA no puede inyectar HTML en el panel, que
Gemini se recupera de un 503 y que, en un VS Code real, los subrayados aparecen al escribir y el
agente recibe el contexto del editor. GitHub Actions los ejecuta en cada push y genera el `.vsix`.

## Desarrollo

```bash
cd extension
npm install
npm run sincronizar-skills   # copia las skills del plugin a recursos/
npm test                     # tests unitarios
npm run empaquetar           # genera dist/mentor-de-codigo-<versión>.vsix
```

Para probarla sin empaquetar, abre la carpeta `extension/` en VS Code y pulsa `F5`.
Para los tests de integración con un VS Code ya instalado:
`VSCODE_EXE="ruta/a/Code.exe" npm run test:vscode`.

## Alternativa: plugin de Claude Code

El mismo agente con sus 7 skills se instala en [Claude Code](https://claude.com/claude-code).
Escribe cada línea en un mensaje distinto:

```text
/plugin marketplace add nicolasravem-design/mentor-de-codigo-ia
```
```text
/plugin install mentor-de-codigo@mentor-de-codigo-ia
```

Después: `/mentor-de-codigo:revisar ejemplos/tienda.py` o, en lenguaje natural, «¿cómo sigo con esta función?».
