"use strict";
/**
 * Métricas de calidad estimadas (sin IA, sin conexión) para el análisis en vivo:
 * líneas por función, parámetros, complejidad ciclomática y profundidad de anidación.
 *
 * - Python: por indentación.
 * - Lenguajes con llaves (JS, TS, Java, C#, PHP, Go...): por llaves.
 *
 * Es una estimación rápida para dar avisos mientras se escribe; el script de Python de la
 * skill buenas-practicas hace el análisis exacto de Python con su árbol sintáctico (ast).
 */

const UMBRALES = { lineasFuncion: 30, complejidad: 10, anidacion: 3, parametros: 4, longitudLinea: 100 };

const LENGUAJES_LLAVES = new Set([
  "javascript", "javascriptreact", "typescript", "typescriptreact", "java", "csharp",
  "c", "cpp", "php", "go", "kotlin", "rust", "swift", "dart",
]);

function avisosFuncion(f) {
  const avisos = [];
  if (f.lineas > UMBRALES.lineasFuncion) avisos.push(`demasiado larga (${f.lineas} líneas > ${UMBRALES.lineasFuncion})`);
  if (f.complejidad > UMBRALES.complejidad) avisos.push(`complejidad alta (${f.complejidad} > ${UMBRALES.complejidad})`);
  if (f.anidacion > UMBRALES.anidacion) avisos.push(`anidación profunda (${f.anidacion} niveles > ${UMBRALES.anidacion})`);
  if (f.parametros > UMBRALES.parametros) avisos.push(`demasiados parámetros (${f.parametros} > ${UMBRALES.parametros})`);
  return avisos;
}

// ------------------------------------------------------------------ Python

const DEF_PY = /^(\s*)(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(/;
const BLOQUE_PY = /^(if|for|while|with|try|match|async\s+for|async\s+with)\b/;
const CONTINUACION_PY = /^(elif|else|except|finally|case)\b/;
const RAMA_PY = /^(if|elif|for|while|except|case|async\s+for)\b/;

const sangria = (linea) => linea.match(/^\s*/)[0].replace(/\t/g, "    ").length;

function contarParametros(texto) {
  return texto
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p && p !== "self" && p !== "cls" && p !== "*" && p !== "/").length;
}

function analizarPython(lineas) {
  const funciones = [];
  lineas.forEach((linea, i) => {
    const m = linea.match(DEF_PY);
    if (!m) return;
    const base = sangria(linea);

    // Parámetros (pueden ocupar varias líneas).
    let firma = linea.slice(linea.indexOf("(") + 1);
    let j = i;
    while (!firma.includes(")") && j + 1 < lineas.length && j - i < 15) firma += lineas[++j];
    const parametros = contarParametros(firma.slice(0, firma.indexOf(")") === -1 ? undefined : firma.indexOf(")")));

    // Cuerpo: líneas con más sangría que el def.
    let fin = j;
    const pila = [];
    let anidacion = 0;
    let complejidad = 1;
    for (let k = j + 1; k < lineas.length; k++) {
      const texto = lineas[k].trim();
      if (!texto || texto.startsWith("#")) continue;
      const s = sangria(lineas[k]);
      if (s <= base) break;
      fin = k;
      while (pila.length && pila[pila.length - 1] >= s) pila.pop();
      if (BLOQUE_PY.test(texto) || CONTINUACION_PY.test(texto)) {
        pila.push(s);
        anidacion = Math.max(anidacion, pila.length);
      }
      if (RAMA_PY.test(texto)) complejidad += 1;
      complejidad += (texto.match(/\s(and|or)\s/g) || []).length;
    }
    const f = { nombre: m[2], linea: i + 1, lineaFin: fin + 1, lineas: fin - i + 1, parametros, complejidad, anidacion };
    funciones.push({ ...f, avisos: avisosFuncion(f) });
  });
  return funciones;
}

// ------------------------------------------------------- Lenguajes con llaves

const INICIO_FUNCION = [
  /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([\w$]+)\s*\(([^)]*)\)/,
  /^\s*(?:export\s+)?(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function\s*)?\(([^)]*)\)\s*(?:=>)?/,
  /^\s*(?:(?:public|private|protected|static|final|async|override|abstract|virtual|internal)\s+)*[\w<>[\],.?]+\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:throws\s+[\w., ]+)?\s*\{/,
  /^\s*(?:(?:public|private|protected|static|async|get|set)\s+)*([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*\{/,
  /^\s*func\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)\s*\(([^)]*)\)/,
];
const RESERVADAS = new Set(["if", "for", "while", "switch", "catch", "return", "else", "new", "do", "function", "typeof"]);
const RAMAS_LLAVES = /\b(if|for|while|case|catch)\b|&&|\|\||\?(?![.?:])/g;

const sinCadenas = (linea) => linea.split("//")[0].replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""');

function analizarLlaves(lineas) {
  const funciones = [];
  for (let i = 0; i < lineas.length; i++) {
    let m = null;
    for (const patron of INICIO_FUNCION) {
      m = lineas[i].match(patron);
      if (m) break;
    }
    if (!m || RESERVADAS.has(m[1])) continue;

    let profundidad = 0;
    let maxima = 0;
    let complejidad = 1;
    let fin = i;
    let abierta = false;
    for (let j = i; j < lineas.length; j++) {
      const limpia = sinCadenas(lineas[j]);
      if (j > i) complejidad += (limpia.match(RAMAS_LLAVES) || []).length;
      for (const c of limpia) {
        if (c === "{") {
          profundidad += 1;
          abierta = true;
          maxima = Math.max(maxima, profundidad);
        } else if (c === "}") {
          profundidad -= 1;
        }
      }
      fin = j;
      if (abierta && profundidad <= 0) break;
      if (!abierta && j > i + 1) { // función flecha de una sola expresión
        fin = i;
        break;
      }
    }
    const f = {
      nombre: m[1],
      linea: i + 1,
      lineaFin: fin + 1,
      lineas: fin - i + 1,
      parametros: m[2].trim() ? m[2].split(",").filter((p) => p.trim()).length : 0,
      complejidad,
      anidacion: Math.max(0, maxima - 1),
    };
    funciones.push({ ...f, avisos: avisosFuncion(f) });
  }
  return funciones;
}

/**
 * @param {string} texto
 * @param {string} lenguaje Identificador de lenguaje de VS Code (python, javascript...).
 */
function analizarMetricas(texto, lenguaje) {
  const lineas = texto.split(/\r?\n/);
  let funciones = [];
  if (lenguaje === "python") funciones = analizarPython(lineas);
  else if (LENGUAJES_LLAVES.has(lenguaje)) funciones = analizarLlaves(lineas);
  const lineasLargas = [];
  lineas.forEach((l, i) => { if (l.length > UMBRALES.longitudLinea) lineasLargas.push(i + 1); });
  return { lenguaje, soportado: lenguaje === "python" || LENGUAJES_LLAVES.has(lenguaje), funciones, lineasLargas };
}

module.exports = { analizarMetricas, UMBRALES, LENGUAJES_LLAVES };
