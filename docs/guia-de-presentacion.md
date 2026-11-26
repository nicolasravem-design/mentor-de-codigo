# Guion de la exposición: Mentor de Código IA

**Duración:** unos 15 minutos · **Público:** cualquiera, aunque no sepa nada de informática.

Lo que va entre comillas («…») es para **decirlo tal cual** o con tus palabras. Lo que va en
viñetas son las acciones que haces en el ordenador.

---

## 0. Antes de empezar (prepáralo el día anterior)

- [ ] El mentor instalado, abajo del panel pone **Mentor de Código v2.0.2** (o posterior) y **Probar conexión** (icono de pulso, arriba del panel) dice «Todo correcto».
- [ ] En VS Code: **Archivo → Abrir carpeta…** → `Proyecto final/ejemplos/clase`.
- [ ] Letra grande para el proyector: `Ctrl +` dos o tres veces.
- [ ] Panel del mentor abierto (birrete 🎓) y terminal abierta (**Terminal → Nueva terminal**).
- [ ] Conversación limpia: icono de **Nueva conversación** en la parte de arriba del panel.
- [ ] **Plan B:** haz capturas de las respuestas del mentor en los ejemplos 1, 2 y 5, por si
  falla internet o Google está saturado ese día.
- [ ] Lee el [solucionario de los ejemplos](../ejemplos/clase/README.md) para poder explicar los
  errores aunque la IA tarde en responder.

> 💡 No hagas muchas pruebas justo antes de exponer: el plan gratuito de Gemini tiene un
> límite de preguntas por minuto.

---

## 1. Mini-diccionario (para que tú lo tengas claro)

| Palabra | Qué significa, en sencillo |
|---|---|
| **Programa / código** | Las instrucciones que escribimos para que el ordenador haga algo, como una receta de cocina. |
| **Bug** | Un error en el programa: hace algo distinto de lo que queríamos. |
| **VS Code** | El programa gratuito donde se escribe el código, como el Word para los textos. |
| **Extensión** | Un añadido que se instala en VS Code para darle nuevas funciones, como una app en el móvil. |
| **Inteligencia artificial (IA) / modelo de IA** | Un programa entrenado con muchísimos textos que sabe entender preguntas y redactar respuestas. Aquí usamos Gemini, de Google. |
| **Agente de IA** | Una IA que no solo contesta, sino que **observa, decide y actúa** siguiendo unos pasos, como haría una persona. |
| **Skill (habilidad)** | Una ficha de instrucciones de experto sobre un tema concreto que el agente consulta cuando la necesita. |
| **API key (clave)** | Una contraseña personal que permite al mentor usar la IA de Google. |

---

## 2. Guion hablado

### 2.1 · El problema (1 minuto)

> «¿Os acordáis de la primera vez que aprendisteis algo difícil, como conducir o un idioma? Lo
> más útil era tener a alguien al lado que te corrigiera **en el momento**.
>
> Cuando se aprende a programar pasa lo mismo. Pero en una clase hay veinte personas y un solo
> profesor: si te atascas, levantas la mano y esperas. Y si le pides la práctica a ChatGPT, te la
> hace entera… y no aprendes nada.
>
> Mi proyecto quiere resolver eso.»

### 2.2 · La idea en una frase (1 minuto)

> «He creado **Mentor de Código**: un **profesor particular con inteligencia artificial** que vive
> dentro del programa donde se escribe el código.
>
> Mira lo que estás escribiendo, te avisa cuando algo está mal, te explica por qué y, cuando te
> atascas, **te da una pista en vez de la solución**. Así aprendes haciéndolo tú.»

*(Enseña la imagen del README o abre VS Code con el panel del mentor visible.)*

### 2.3 · Cómo funciona el agente (2 minutos)

> «Técnicamente, el mentor es un **agente de IA**. ¿Qué diferencia hay con un chat normal?
> Un chat solo contesta lo que le preguntas. Un agente **observa, decide y actúa**, como un
> profesional.
>
> La mejor forma de entenderlo es pensar en **un médico de cabecera**. Cuando vas a la consulta:
>
> 1. 👀 **Te observa** y te pregunta qué te pasa. → El mentor mira qué archivo tienes abierto,
>    dónde está el cursor y qué has escrito hace un momento.
> 2. 🤔 **Decide qué especialista necesitas.** → El mentor elige qué *skill* usar.
> 3. 🔧 **Te hace pruebas**, como un análisis de sangre. → El mentor pasa sus herramientas: un
>    detector de problemas de seguridad y un medidor de calidad del código.
> 4. ✍️ **Te da el diagnóstico.** → Con todo eso, la inteligencia artificial redacta la respuesta.
> 5. 🧠 **Lo apunta en tu historial.** → El mentor recuerda la conversación, por si le preguntas algo más.
>
> Y lo mejor: **en el panel se ven estos pasos** mientras ocurren. No es una caja negra.»

### 2.4 · Las 7 skills (3 minutos)

> «Las **skills** son los especialistas del mentor. Cada una es una ficha de instrucciones,
> escrita como la escribiría un profesor experto en ese tema. El agente **no las usa todas a la
> vez**: activa solo las que hacen falta, igual que en un hospital no te atienden todos los
> especialistas cuando vas por un dolor de muelas.»

Explica cada una con su comparación (no hace falta leer la columna de la derecha, es para ti):

| # | Skill | Cómo explicarla | Qué hace exactamente |
|---|---|---|---|
| 1 | 🐞 **Detectar bugs** | «Es como un **corrector de exámenes** que busca dónde te has equivocado en una cuenta.» | Busca errores de lógica y, para cada uno, dice con qué datos falla. |
| 2 | 🔒 **Auditar seguridad** | «Es como un **cerrajero** que revisa tu casa y te dice qué puertas y ventanas se quedaron abiertas.» | Busca puntos por donde un atacante podría entrar, siguiendo la lista OWASP que usan los profesionales. |
| 3 | ✨ **Buenas prácticas** | «Es como un **editor de un periódico**: el texto se entiende, pero él te ayuda a que quede claro y ordenado.» | Mide si las partes del código son demasiado largas o liosas y propone cómo ordenarlas. |
| 4 | 🧪 **Generar tests** | «Es como el **control de calidad de una fábrica**: prepara pruebas que comprueban solas que todo funciona.» | Escribe pruebas automáticas, una por cada error encontrado, que se ponen en verde cuando lo arreglas. |
| 5 | 💡 **Explicar y enseñar** | «Es el **profesor**: te explica con ejemplos de la vida real y te pone un ejercicio para practicar.» | Convierte cada error en una pequeña lección con una analogía, un ejercicio y preguntas de repaso. |
| 6 | 📝 **Evaluar con rúbrica** | «Es como **corregir con una plantilla**: cinco criterios, cada uno con su peso, y se ve la cuenta de la nota.» | Pone nota de 0 a 10 (funcionamiento, seguridad, claridad, pruebas y documentación) y un plan de mejora. |
| 7 | 🧭 **Orientar el siguiente paso** | «Es el **profesor que pasa por tu mesa** cuando estás atascado y te dice: "vas bien, ahora prueba esto"… sin hacértelo.» | Mira dónde estás escribiendo y te da el siguiente paso con una pista. |

> «¿Y cómo sabe el agente qué skills activar? Depende del botón que pulses o de lo que le
> preguntes. Por ejemplo, si escribo "¿esto es seguro?", activa la de seguridad.»

Si te preguntan, esta es la relación entre botones y skills activas (la primera línea del panel,
**«🧭 Plan…»**, la muestra en directo):

| Botón o acción | Skills que se activan | Herramientas que usa |
|---|---|---|
| 🧭 ¿Cómo sigo? | Orientar el siguiente paso | — |
| 💡 Explicar | Explicar y enseñar | — |
| 🐞 Bugs | Detectar bugs | — |
| 🔒 Seguridad | Auditar seguridad | Detector de seguridad |
| ✨ Mejorar | Buenas prácticas | Medidor de calidad |
| 🧪 Tests | Generar tests + Detectar bugs | — |
| 📝 Nota | Evaluar con rúbrica | Detector de seguridad + medidor de calidad |
| 🔍 Revisar todo | **Las 7** | Las dos |
| Bombilla 💡 sobre un subrayado | Explicar + Detectar bugs + Auditar seguridad | — |
| Pregunta escrita | Según las palabras («seguro», «test», «nota», «cómo sigo»…) | Según la skill |

### 2.5 · Demostración (5 minutos)

> «Vamos a verlo funcionando. He preparado unos programas muy cortos con errores puestos a propósito.»

**Ejemplo 2 · `02_login.py`: la puerta abierta** ⭐ *empieza por este, es el que más impacta*

- Abre el archivo. Ya aparecen **subrayados**, sin pulsar nada.
  > «Igual que Word subraya las faltas de ortografía, el mentor subraya los peligros
  > **mientras escribes**. Esto funciona sin internet y sin inteligencia artificial.»
- En la terminal escribe `python 02_login.py` y pulsa Enter. Señala la última línea: **«Clave rara: True»**.
  > «Esto es la pantalla de acceso de una aplicación. Con esta "contraseña" tan rara he entrado
  > en la cuenta de Ana **sin saber su contraseña de verdad**. Es un ataque real que se llama
  > *inyección SQL*.»
- Pon el cursor en la línea 15 → pulsa la **bombilla 💡** → **«🎓 Mentor: explícame este problema»**.
  > «Fijaos en la primera línea: *Plan…* El agente ha elegido sus especialistas. Ahora me lo
  > explica con un ejemplo de la vida real y me dice cómo arreglarlo.»

**Ejemplo 1 · `01_notas.py`: el error que no da error**

- `python 01_notas.py` → señala **«Media de Ana: 4.66… Suspenso»**.
  > «Ana ha sacado un 7, un 8 y un 6. Su media es un 7. Pero el programa dice que ha
  > suspendido. No sale ningún mensaje de error: son los fallos más peligrosos.»
- Pulsa **🐞 Bugs**.
  > «El especialista en bugs encuentra que el programa **se salta la primera nota** y que, con
  > un 5 justo, te suspende.»

**Ejemplo 5 · `05_a_medias.py`: el profesor que pasa por tu mesa** ⭐ *la idea clave del proyecto*

> «Imaginad que soy un estudiante: he empezado este programa de tareas y me he quedado atascado.»

- Pon el cursor en la línea 17 y pulsa **🧭 ¿Cómo sigo?**
- Lee la respuesta en voz alta y **señala que no da la solución**.
  > «No me ha escrito el código: me ha dicho qué paso toca ahora y me ha hecho una pregunta para
  > que lo piense yo. Esto se llama **modo tutor**, y es la diferencia con ChatGPT: el mentor
  > **me enseña**, no me hace los deberes.»

**Ejemplo 6 · `06_notas_corregido.py`: así se hace bien** *(si te sobra tiempo)*

- Ábrelo: **ningún subrayado**. En la terminal: `python -m unittest -v` → **4 pruebas en verde (OK)**.
  > «Es el ejemplo de las notas, ya corregido, con pruebas automáticas que demuestran que funciona.»

### 2.6 · Uso responsable de la IA (1 minuto)

> «Como la materia trata sobre la IA en la formación, he tomado cuatro decisiones para usarla bien:
>
> 1. **Enseña, no copia:** da pistas, no soluciones completas.
> 2. **Es transparente:** se ve en todo momento qué está haciendo y por qué.
> 3. **Es accesible:** se puede usar gratis, con Gemini o con un modelo instalado en el propio ordenador.
> 4. **Cuida la privacidad:** los subrayados no salen del ordenador y la clave se guarda cifrada.
>
> Y el profesor sigue teniendo la última palabra: la nota del mentor es orientativa.»

### 2.7 · Cierre (30 segundos)

> «En resumen: un **agente de IA** con **siete especialistas** que acompaña al estudiante mientras
> programa, como un profesor particular que nunca se cansa, pero que **te hace pensar** en vez de
> pensar por ti. Es gratuito, está publicado en GitHub y cualquiera puede instalarlo en diez
> minutos. ¿Preguntas?»

---

## 3. Si algo falla en directo

| Qué pasa | Qué haces y qué dices |
|---|---|
| Sale un error de Gemini (503 o «saturado») | «Google tiene ahora mismo su IA saturada; el mentor reintenta solo y prueba otros modelos.» Espera unos segundos. Si no, enseña tus capturas. |
| «Has alcanzado el límite de uso» | «Es el límite del plan gratuito.» Enseña las capturas. |
| No hay internet | Los **subrayados** y los **programas ejecutándose** funcionan igual. Explica las respuestas con el solucionario. |
| La respuesta tarda | Mientras tanto, señala los pasos del agente en el panel (Plan → herramientas → consultando…). |

---

## 4. Preguntas que te pueden hacer

- **«¿En qué se diferencia de ChatGPT?»**
  «En tres cosas: está **dentro del editor** y ve lo que escribes sin copiar y pegar; sigue un
  **método** con especialistas y herramientas que analizan el código de verdad; y está diseñado
  para **enseñar**, no para darte la respuesta.»
- **«¿Y si la IA se equivoca?»**
  «Puede pasar. Por eso los subrayados no dependen de la IA y están comprobados con más de 90
  pruebas automáticas. Además, el mentor siempre dice en qué línea está cada problema, para que
  el estudiante lo compruebe.»
- **«¿Cuánto cuesta?»**
  «Nada, con Gemini (plan gratuito con límites) o con Ollama, que funciona en tu ordenador.
  También admite Claude, que es de pago y da la mejor calidad.»
- **«¿Qué es exactamente una skill?»**
  «Un documento de instrucciones con el conocimiento de un experto. Por ejemplo, la de seguridad
  incluye la lista de los diez fallos más comunes que usan los profesionales. El agente solo
  consulta las que necesita en cada momento.»
- **«¿Se puede usar en otras asignaturas?»**
  «Sí. Las skills y la tabla de evaluación son documentos de texto: un profesor puede adaptarlos
  sin saber programar.»
- **«¿Qué pasa con los datos?»**
  «Los subrayados se calculan en tu ordenador. Cuando le preguntas algo, el archivo abierto se
  envía a la IA elegida; si no quieres que salga de tu ordenador, puedes usar Ollama.»
