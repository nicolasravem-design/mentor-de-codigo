"use strict";
/**
 * Construye las instrucciones (system prompt) a partir del agente y las skills, y el mensaje
 * con el contexto del editor. Todo son funciones puras para poder probarlas sin VS Code.
 */

const { seccion } = require("./skills");

const MAX_LINEAS_ARCHIVO = 1500;
const VENTANA_CURSOR = 400;

const NIVELES = {
  automatico: "Dedúcelo a partir del código (inicial, intermedio o avanzado) y adapta el vocabulario.",
  inicial: "Inicial: explica sin jerga, con analogías cotidianas y pasos muy pequeños.",
  intermedio: "Intermedio: usa los términos técnicos y defínelos brevemente.",
  avanzado: "Avanzado: puedes hablar de alternativas, rendimiento, diseño y trade-offs.",
};

function bloqueSkill(skill) {
  let texto = `### Skill: ${skill.nombre}\n\n${skill.cuerpo}`;
  for (const anexo of skill.anexos) texto += `\n\n#### Anexo: ${anexo.nombre}\n\n${anexo.contenido}`;
  return texto;
}

/**
 * @param {object} p
 * @param {{cuerpo: string}} p.agente   Agente cargado de recursos/agente.md.
 * @param {Map} p.skills                Todas las skills disponibles.
 * @param {string[]} p.idsSkills        Skills activas para esta petición.
 * @param {{nivel?: string, modoTutor?: boolean}} [p.config]
 */
function construirSistema({ agente, skills, idsSkills, config = {} }) {
  const identidad = agente.cuerpo.split("\n## ")[0].trim();
  const reglas = seccion(agente.cuerpo, "Reglas");
  const flujo = idsSkills.length > 3 ? seccion(agente.cuerpo, "Flujo de trabajo (síguelo siempre en este orden)") : "";
  const modoTutor = config.modoTutor !== false;

  const partes = [
    identidad,
    "## Dónde estás\n\n" +
      "Estás integrado en el editor VS Code del estudiante, en un panel lateral. Con cada petición recibes el " +
      "contexto del editor: archivo abierto (con números de línea), posición del cursor, selección, ediciones " +
      "recientes, errores del editor y, cuando hacen falta, los resultados de las herramientas de análisis " +
      "(escáner de seguridad y métricas de calidad), que ya se han ejecutado por ti.\n\n" +
      "- No puedes ejecutar comandos ni crear archivos: si una skill te pide ejecutar un script, usa los " +
      "resultados de la sección «Resultados de las herramientas»; si te pide guardar un archivo, muestra su " +
      "contenido en la respuesta.\n" +
      "- Pon el código en bloques con el lenguaje indicado (```python, ```javascript...): el estudiante tiene " +
      "botones para copiarlo, insertarlo en el editor o abrirlo en un archivo nuevo.\n" +
      "- Cita las líneas como `línea N` usando la numeración del contexto.\n" +
      "- Responde en español y en Markdown. El panel es estrecho: usa párrafos cortos y evita tablas muy anchas.",
    "## Configuración del estudiante\n\n" +
      `- **Nivel:** ${NIVELES[config.nivel] || NIVELES.automatico}\n` +
      `- **Modo tutor:** ${modoTutor
        ? "activado. Guía con pistas, preguntas y fragmentos pequeños; no escribas la solución completa de un " +
          "ejercicio salvo que el estudiante la pida expresamente. Sí puedes escribir tests, correcciones de " +
          "errores puntuales y ejemplos que ilustren un concepto."
        : "desactivado. Puedes proponer el código completo, siempre explicado."}`,
  ];
  if (reglas) partes.push(`## Reglas\n\n${reglas}`);
  partes.push(
    "## Tus skills\n\n" +
      [...skills.values()].map((s) => `- **${s.nombre}**: ${s.descripcion}`).join("\n") +
      "\n\nSi el estudiante necesita algo que cubre otra skill, sugiérele el botón correspondiente del panel.",
  );
  if (flujo) partes.push(`## Flujo de trabajo para una revisión completa\n\n${flujo}`);
  const activas = idsSkills.map((id) => skills.get(id)).filter(Boolean);
  if (activas.length) {
    partes.push("## Instrucciones de las skills activas en esta petición\n\n" + activas.map(bloqueSkill).join("\n\n---\n\n"));
  }
  return partes.join("\n\n");
}

/** Líneas de un texto, sin contar la línea vacía que deja el salto de línea final. */
const lineasDe = (texto) => texto.replace(/\r?\n$/, "").split(/\r?\n/);
const numerar = (lineas, desde) => lineas.map((l, i) => `${String(desde + i).padStart(4)}| ${l}`).join("\n");
const valla = (lenguaje) => "```" + (lenguaje || "");

function seccionArchivo(archivo, cursor) {
  const lineas = lineasDe(archivo.texto);
  if (lineas.length <= MAX_LINEAS_ARCHIVO) {
    return `## Archivo completo (numerado)\n\n${valla(archivo.lenguaje)}\n${numerar(lineas, 1)}\n\`\`\``;
  }
  const centro = cursor ? cursor.linea : 1;
  const desde = Math.max(1, centro - VENTANA_CURSOR);
  const hasta = Math.min(lineas.length, centro + VENTANA_CURSOR);
  return (
    `## Fragmento del archivo (numerado)\n\n` +
    `> El archivo tiene ${lineas.length} líneas: por su tamaño se muestran solo las líneas ${desde}–${hasta}, ` +
    `alrededor del cursor. Díselo al estudiante si tu respuesta depende del resto.\n\n` +
    `${valla(archivo.lenguaje)}\n${numerar(lineas.slice(desde - 1, hasta), desde)}\n\`\`\``
  );
}

function formatearHerramientas(resultados) {
  if (!resultados) return "";
  const partes = [];
  if (resultados.seguridad) {
    const h = resultados.seguridad;
    partes.push(
      `### Escáner de seguridad (${h.length} hallazgos)\n\n` +
        (h.length
          ? h.map((x) => `- [${x.gravedad}] ${x.id} ${x.owasp} · línea ${x.linea}: ${x.titulo} → \`${x.codigo}\``).join("\n")
          : "Sin patrones inseguros conocidos (revisa igualmente el control de acceso y la validación de entradas)."),
    );
  }
  if (resultados.metricas) {
    const m = resultados.metricas;
    if (!m.soportado) {
      partes.push(`### Métricas de calidad\n\nNo disponibles para el lenguaje «${m.lenguaje}».`);
    } else {
      const filas = m.funciones.map(
        (f) =>
          `- \`${f.nombre}\` (línea ${f.linea}): ${f.lineas} líneas, ${f.parametros} parámetros, ` +
          `complejidad ${f.complejidad}, anidación ${f.anidacion}` + (f.avisos.length ? ` ⚠️ ${f.avisos.join("; ")}` : ""),
      );
      if (m.lineasLargas.length) filas.push(`- Líneas de más de 100 caracteres: ${m.lineasLargas.slice(0, 15).join(", ")}`);
      partes.push(`### Métricas de calidad (estimadas)\n\n${filas.join("\n") || "No se han encontrado funciones."}`);
    }
  }
  return partes.length ? `## Resultados de las herramientas\n\n${partes.join("\n\n")}` : "";
}

/**
 * @param {object} p
 * @param {string} p.tarea          Qué tiene que hacer el agente.
 * @param {string} [p.pregunta]     Lo que ha escrito el estudiante.
 * @param {object} [p.contexto]     Contexto del editor (ver contexto.js).
 * @param {object} [p.resultados]   Resultados de las herramientas.
 */
function construirMensaje({ tarea, pregunta, contexto, resultados }) {
  const partes = [`# Tarea\n\n${tarea}`];
  if (pregunta) partes.push(`# Mensaje del estudiante\n\n${pregunta}`);

  if (contexto && contexto.archivo) {
    const { archivo, cursor, seleccion, funcionActual, ediciones, diagnosticos, proyecto, foco } = contexto;
    const datos = [
      `- **Archivo:** \`${archivo.ruta}\` (${archivo.lenguaje}, ${lineasDe(archivo.texto).length} líneas${archivo.sinGuardar ? ", con cambios sin guardar" : ""})`,
    ];
    if (cursor) datos.push(`- **Cursor:** línea ${cursor.linea}${funcionActual ? `, dentro de \`${funcionActual}\`` : ""}`);
    datos.push(seleccion ? `- **Selección:** líneas ${seleccion.desde}–${seleccion.hasta}` : "- **Selección:** ninguna");
    if (foco) datos.push(`- **Problema indicado:** línea ${foco.linea}: «${foco.mensaje}»${foco.fuente ? ` (${foco.fuente})` : ""}`);
    partes.push(`# Contexto del editor\n\n${datos.join("\n")}`);

    if (seleccion && seleccion.texto.trim()) {
      partes.push(`## Código seleccionado\n\n${valla(archivo.lenguaje)}\n${numerar(seleccion.texto.split(/\r?\n/), seleccion.desde)}\n\`\`\``);
    }
    partes.push(seccionArchivo(archivo, cursor));
    if (ediciones && ediciones.length) {
      partes.push(
        "## Ediciones recientes (lo último que ha escrito)\n\n" +
          ediciones.map((e) => `- línea ${e.linea} (hace ${e.haceSegundos} s): \`${e.texto.trim().slice(0, 120)}\``).join("\n"),
      );
    }
    if (diagnosticos && diagnosticos.length) {
      partes.push(
        "## Errores y avisos del editor\n\n" +
          diagnosticos.map((d) => `- línea ${d.linea} [${d.gravedad}${d.fuente ? `, ${d.fuente}` : ""}]: ${d.mensaje}`).join("\n"),
      );
    }
    const herramientas = formatearHerramientas(resultados);
    if (herramientas) partes.push(herramientas);
    if (proyecto && proyecto.length) partes.push(`## Otros archivos del proyecto\n\n${proyecto.slice(0, 60).join(", ")}`);
  } else {
    partes.push("# Contexto del editor\n\nNo hay ningún archivo de código abierto.");
  }
  return partes.join("\n\n");
}

/** Versión corta del mensaje para guardarla en el historial (sin todo el contexto). */
function resumenParaHistorial({ titulo, pregunta, contexto }) {
  const archivo = contexto && contexto.archivo ? ` sobre \`${contexto.archivo.ruta}\`` : "";
  return `[${titulo}${archivo}] ${pregunta || ""}`.trim();
}

module.exports = { construirSistema, construirMensaje, resumenParaHistorial, formatearHerramientas, MAX_LINEAS_ARCHIVO };
