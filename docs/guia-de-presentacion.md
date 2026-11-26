# Guion para exponer el Mentor de Código (≈ 12 minutos)

Los ejemplos están en [`ejemplos/clase/`](../ejemplos/clase). Su
[README](../ejemplos/clase/README.md) tiene el **solucionario** de cada uno: léelo antes para
poder explicar los errores con seguridad aunque la IA tarde en responder.

---

## Preparación (el día antes y 10 minutos antes)

- [ ] Extensión instalada y motor configurado. Haz **una** pregunta de prueba para confirmar que responde.
- [ ] En VS Code: **Archivo → Abrir carpeta…** → `Proyecto final/ejemplos/clase` (la carpeta, no un archivo suelto).
- [ ] Sube el tamaño de letra para el proyector: `Ctrl +` dos o tres veces.
- [ ] Ten abierto el panel 🎓 y la terminal integrada (`Ctrl+ñ`).
- [ ] Pulsa el icono de la papelera del panel (**Nueva conversación**) para empezar limpio.
- [ ] **Plan B** (por si Gemini va saturado o no hay internet): ten abierto [`ejemplos/informe-ejemplo.md`](../ejemplos/informe-ejemplo.md) y, si puedes, haz antes capturas de las respuestas del mentor para los ejemplos 1, 2 y 5. Los subrayados y la bombilla funcionan **sin internet**.

---

## 1. El problema (1 minuto)

> «En clase de programación, cuando te atascas, levantas la mano y esperas. El profesor no puede
> estar con veinte personas a la vez. Y si le pides la práctica a ChatGPT, te la hace… pero no
> aprendes nada. Yo quería algo intermedio: **un mentor que esté en el editor, que vea lo que
> escribo y que me ayude a aprender, no que lo haga por mí.**»

## 2. Qué es (1 minuto)

Enseña el diagrama del README (o dibújalo en la pizarra):

> «Es un **agente de IA** con **7 skills**. Un agente no responde sin más: **percibe** lo que
> estoy haciendo en el editor, **decide** qué habilidades necesita, **usa herramientas**
> (un escáner de seguridad y un medidor de calidad), **razona** con un modelo de IA y
> **recuerda** la conversación. Las skills son como las asignaturas que domina: buscar bugs,
> seguridad, buenas prácticas, tests, explicar, evaluar con rúbrica y orientar el siguiente paso.»

---

## 3. Demo (8 minutos)

### Ejemplo 1 · `01_notas.py`: bugs (1,5 min)

1. Abre el archivo y ejecútalo en la terminal: `python 01_notas.py`
2. Señala la salida: **«Media de Ana: 4,67 · Suspenso».**
   > «Ana ha sacado 7, 8 y 6. Su media es 7. Pero el programa dice que ha suspendido.
   > No da ningún error: es el peor tipo de bug.»
3. Pulsa **🐞 Bugs**. Mientras responde, señala la **traza** del panel:
   > «Fijaos: el agente dice qué skill ha elegido y a qué modelo está consultando.»
4. Lee el bug de la línea 6 (`range(1, …)` se salta la primera nota) y el del `> 5`.

### Ejemplo 2 · `02_login.py`: seguridad (2 min) ⭐ *el que más impacta*

1. Abre el archivo: **ya aparecen subrayados**, sin pulsar nada.
   > «Esto es el análisis en vivo: funciona sin IA, sin internet y gratis, mientras escribes.»
2. Ejecútalo: `python 02_login.py`. Señala la última línea: **«Clave rara: True».**
   > «Con esa clave tan rara he entrado como Ana **sin saber su contraseña**. Esto es una
   > inyección SQL, una de las vulnerabilidades más comunes en la web.»
3. Ponte sobre la línea 15 → **bombilla 💡** → **«🎓 Mentor: explícame este problema»**.
4. Lee la analogía que da el mentor y la corrección con `?`.

### Ejemplo 3 · `03_carrito.js`: también JavaScript (1 min)

1. Abre el archivo: subrayado en `innerHTML` (línea 12).
2. Selecciona el bucle `for` (líneas 5 a 7) y pulsa **💡 Explicar** (`Ctrl+Alt+E`).
   > «No solo funciona con Python. Y le he pedido que me *explique* el código, no que me lo arregle.»

### Ejemplo 4 · `04_envios.py`: buenas prácticas y nota (1,5 min)

1. Ejecútalo: funciona (`Envío: 0`).
   > «Funciona. Pero si mañana lo tiene que tocar otra persona… ¿qué es `calc(p, z, u, t, c, d)`?»
2. Señala el subrayado azul en `calc` (6 parámetros, 4 niveles de anidación).
3. Pulsa **📝 Nota**: el mentor rellena la **rúbrica** y enseña el **cálculo de la nota**.
   > «La nota no sale de la nada: hay una rúbrica pública con cinco criterios y se ve la cuenta.»

### Ejemplo 5 · `05_a_medias.py`: ¿Cómo sigo? (1,5 min) ⭐ *la idea clave del proyecto*

1. Abre el archivo y explica: «Imaginad que soy un estudiante y me he quedado atascado aquí.»
2. Pon el cursor dentro de `marcar_como_hecha` (línea 17) y pulsa **🧭 ¿Cómo sigo?** (`Ctrl+Alt+M`).
3. Lee la respuesta y **señala que no da la solución**, solo una pista o una pregunta.
   > «Esto es el **modo tutor**: el mentor me orienta, pero el código lo escribo yo. Por eso
   > sirve para aprender y no para copiar.»
4. *(Opcional, si vas bien de tiempo)* escribe la solución en directo y vuelve a pulsar
   **¿Cómo sigo?**: ahora te propondrá completar `tareas_pendientes`.

### Ejemplo 6 · `06_notas_corregido.py`: así se hace bien (30 s)

1. Abre el archivo: **ningún subrayado**.
2. En la terminal: `python -m unittest -v` → **4 tests en verde**.
   > «Es el ejemplo 1 corregido, con tests que demuestran que funciona.»

---

## 4. Uso responsable y cierre (1 minuto)

> «Para terminar, cuatro decisiones que he tomado pensando en usar bien la IA en la formación:
> 1. **Modo tutor**: pistas en lugar de soluciones.
> 2. **Transparencia**: se ve qué hace el agente en cada paso, y sus instrucciones son archivos de texto que cualquiera puede leer.
> 3. **Acceso**: se puede usar gratis, con Gemini o con Ollama sin internet.
> 4. **Privacidad**: el análisis en vivo no sale del ordenador y las claves se guardan cifradas.
>
> Y para comprobar que funciona tiene **más de 80 tests automáticos**, algunos dentro de un VS Code real.»

---

## Si algo falla durante la demo

| Qué pasa | Qué haces |
|---|---|
| «Gemini no está disponible (503)» | El mentor ya reintenta solo y cambia a un modelo de respaldo. Si aun así falla: «Google tiene el modelo saturado; justo por esto la extensión permite cambiar de motor». Enseña tus capturas o el `informe-ejemplo.md`. |
| «Has alcanzado el límite de uso» | Es el límite del plan gratuito de Gemini: espera un minuto o usa las capturas. No hagas muchas pruebas justo antes de exponer. |
| No hay internet | Los subrayados, la bombilla y los ejemplos ejecutándose funcionan igual. Explica las respuestas con el solucionario. |
| La respuesta tarda | Mientras tanto, explica la traza del agente (plan → herramientas → modelo) y el error con el solucionario. |

## Preguntas que pueden hacerte

- **¿En qué se diferencia de ChatGPT?** Está dentro del editor y ve el contexto (cursor, ediciones, errores) sin copiar y pegar; sigue un proceso con skills especializadas; usa herramientas que analizan el código de verdad; y está diseñado para enseñar, no para dar la solución.
- **¿Y si la IA se equivoca?** Los subrayados no usan IA y están probados con tests. Las respuestas de la IA citan la línea exacta para que el estudiante lo compruebe, y el docente tiene la última palabra.
- **¿Cuánto cuesta?** Con Ollama, nada. Con Gemini, nivel gratuito con límites. Claude es de pago, pero da la mejor calidad.
- **¿Qué es exactamente una skill?** Un archivo de instrucciones con el conocimiento de un experto (por ejemplo, la lista de comprobación de seguridad de OWASP). El agente carga solo las que necesita para cada petición.
- **¿Se puede adaptar a otra asignatura?** Sí: las skills y la rúbrica son archivos de texto que se pueden editar.
