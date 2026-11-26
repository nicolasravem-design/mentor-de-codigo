"use strict";
/**
 * Decide qué skills y qué herramientas necesita cada petición.
 * Los botones del panel indican la acción directamente; las preguntas escritas
 * se clasifican por palabras clave (de forma determinista y sin gastar llamadas a la IA).
 */

const TODAS = [
  "detectar-bugs", "auditar-seguridad", "buenas-practicas", "generar-tests",
  "explicar-y-ensenar", "evaluar-con-rubrica", "orientar-siguiente-paso",
];

const ACCIONES = {
  revisar: {
    titulo: "Revisión completa",
    skills: TODAS,
    herramientas: ["seguridad", "metricas"],
    requiereArchivo: true,
    tarea:
      "Haz una revisión completa del archivo siguiendo las fases de tu flujo de trabajo: bugs, seguridad, " +
      "buenas prácticas, tests, lecciones, evaluación con rúbrica y siguiente paso. Entrega el informe " +
      "directamente en tu respuesta (no puedes crear archivos). Si el archivo es largo, prioriza lo más importante.",
  },
  comoSigo: {
    titulo: "¿Cómo sigo?",
    skills: ["orientar-siguiente-paso"],
    herramientas: [],
    requiereArchivo: true,
    tarea: "Mira lo que estoy haciendo ahora mismo (cursor, ediciones recientes, código a medio hacer) y dime cuál es mi siguiente paso.",
  },
  explicar: {
    titulo: "Explicación",
    skills: ["explicar-y-ensenar"],
    herramientas: [],
    requiereArchivo: true,
    tarea:
      "Explícame el código seleccionado (o, si no hay selección, la función donde está el cursor; " +
      "y si el cursor no está en ninguna función, el archivo) siguiendo los pasos 1 y 2 de la skill. " +
      "Termina con una pregunta de autoevaluación.",
  },
  bugs: {
    titulo: "Bugs",
    skills: ["detectar-bugs"],
    herramientas: [],
    requiereArchivo: true,
    tarea: "Busca bugs en el código (en la selección si la hay; si no, en todo el archivo).",
  },
  seguridad: {
    titulo: "Seguridad",
    skills: ["auditar-seguridad"],
    herramientas: ["seguridad"],
    requiereArchivo: true,
    tarea: "Audita la seguridad del archivo. Verifica cada hallazgo del escáner y añade lo que el escáner no ve.",
  },
  mejorar: {
    titulo: "Buenas prácticas",
    skills: ["buenas-practicas"],
    herramientas: ["metricas"],
    requiereArchivo: true,
    tarea: "Revisa la calidad del código (en la selección si la hay) y propón como mucho 3 refactorizaciones.",
  },
  tests: {
    titulo: "Tests",
    skills: ["generar-tests", "detectar-bugs"],
    herramientas: [],
    requiereArchivo: true,
    tarea:
      "Genera tests unitarios para el código (para la selección si la hay; si no, para las funciones principales). " +
      "Incluye un test por cada bug que detectes. Pon todo el archivo de tests en un único bloque de código e " +
      "indica cómo ejecutarlo.",
  },
  nota: {
    titulo: "Evaluación",
    skills: ["evaluar-con-rubrica"],
    herramientas: ["seguridad", "metricas"],
    requiereArchivo: true,
    tarea: "Evalúa este archivo con la rúbrica: tabla de criterios, cálculo de la nota y plan de mejora.",
  },
  explicarProblema: {
    titulo: "Problema",
    skills: ["explicar-y-ensenar", "detectar-bugs", "auditar-seguridad"],
    herramientas: [],
    requiereArchivo: true,
    tarea:
      "Explícame el problema que te indico: qué significa, por qué ocurre en mi código y cómo lo arreglo. " +
      "Sé breve y termina con un mini-ejercicio.",
  },
  conversacion: {
    titulo: "Pregunta",
    skills: [],
    herramientas: [],
    requiereArchivo: false,
    tarea: "Responde a mi pregunta como mentor. Si tiene que ver con el archivo abierto, apóyate en él.",
  },
};

/** Palabras clave → acción. El orden importa: gana la primera que coincide. */
const PALABRAS_CLAVE = [
  ["seguridad", /segur|vulnerab|inyecci|\bxss\b|hacke|ataque|owasp|contraseñ.*(guard|almacen|hash)|cifr/i],
  ["tests", /\btests?\b|prueba(s)? unitaria|unittest|pytest|jest|cobertura/i],
  ["nota", /\bnota\b|evalú|evalua|calificaci|r[úu]brica|aprobar[ií]a|qu[ée] sacar[ií]a/i],
  ["comoSigo", /c[óo]mo sig|siguiente paso|pr[óo]ximo paso|qu[ée] hago (ahora|despu)|me he atascado|atascad|bloquead|por d[óo]nde (sigo|contin)|c[óo]mo contin|voy bien/i],
  ["bugs", /\bbugs?\b|falla|no funciona|no va\b|se rompe|excepci[óo]n|traceback|por qu[ée] (da|sale|me da)|error/i],
  ["mejorar", /mejor(ar|a)|limpi|refactor|buenas pr[áa]cticas|clean code|legib|estilo|optimiz/i],
  ["explicar", /expl[ií]ca|no entiendo|qu[ée] hace|ens[ée][ñn]a|aprend|qu[ée] significa|c[óo]mo funciona/i],
  ["revisar", /revis(a|ar|i[óo]n)\b.*(c[óo]digo|archivo|pr[áa]ctica|todo)|rev[ií]same/i],
];

function clasificarPregunta(pregunta = "") {
  for (const [accion, patron] of PALABRAS_CLAVE) {
    if (patron.test(pregunta)) return accion;
  }
  return "conversacion";
}

/**
 * @param {{accion?: string, pregunta?: string}} peticion
 * @returns {{accion, titulo, skills: string[], herramientas: string[], requiereArchivo, tarea, motivo}}
 */
function decidir({ accion, pregunta } = {}) {
  let elegida = accion;
  let motivo = "botón o comando";
  if (!elegida || !ACCIONES[elegida]) {
    elegida = clasificarPregunta(pregunta);
    motivo = elegida === "conversacion" ? "pregunta general" : "palabras clave de la pregunta";
  }
  return { accion: elegida, motivo, ...ACCIONES[elegida] };
}

module.exports = { decidir, clasificarPregunta, ACCIONES, TODAS };
