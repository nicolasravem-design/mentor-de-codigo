"use strict";
/**
 * Escáner de seguridad en JavaScript. Usa exactamente las mismas reglas (reglas.json)
 * que el script de Python de la skill auditar-seguridad. Funciona sin IA y sin conexión.
 */

const fs = require("fs");
const path = require("path");

const RUTA_REGLAS = path.join(__dirname, "..", "..", "recursos", "skills", "auditar-seguridad", "reglas.json");
const ORDEN_GRAVEDAD = { ALTA: 0, MEDIA: 1, BAJA: 2 };
const COMENTARIO = /^\s*(#|\/\/|\/\*|\*|<!--|--)/;

let reglasEnCache = null;

function cargarReglas(ruta = RUTA_REGLAS) {
  const datos = JSON.parse(fs.readFileSync(ruta, "utf8"));
  return datos.reglas.map((r) => ({
    ...r,
    revisaComentarios: Boolean(r.revisaComentarios),
    esSecreto: Boolean(r.esSecreto),
    regex: new RegExp(r.patron, r.flags || ""),
  }));
}

function obtenerReglas() {
  if (!reglasEnCache) reglasEnCache = cargarReglas();
  return reglasEnCache;
}

/** Oculta el valor de las cadenas dejando solo los 3 primeros caracteres. */
function enmascarar(linea) {
  return linea
    .replace(/(["'])([^"'\n]*)\1/g, (todo, comillas, valor) =>
      valor.length <= 3 ? todo : `${comillas}${valor.slice(0, 3)}****${comillas}`)
    .replace(/(AKIA[0-9A-Z]{2})[0-9A-Z]{14}/g, "$1****");
}

/**
 * @param {string} texto Código fuente.
 * @returns {{id, gravedad, owasp, titulo, recomendacion, linea, columnaInicio, columnaFin, codigo}[]}
 *   Las líneas empiezan en 1; las columnas, en 0.
 */
function escanearTexto(texto, reglas = obtenerReglas()) {
  const hallazgos = [];
  texto.split(/\r?\n/).forEach((linea, i) => {
    const esComentario = COMENTARIO.test(linea);
    for (const regla of reglas) {
      if (esComentario && !regla.revisaComentarios) continue;
      const m = regla.regex.exec(linea);
      if (!m) continue;
      const codigo = regla.esSecreto ? enmascarar(linea.trim()) : linea.trim();
      hallazgos.push({
        id: regla.id,
        gravedad: regla.gravedad,
        owasp: regla.owasp,
        titulo: regla.titulo,
        recomendacion: regla.recomendacion,
        linea: i + 1,
        columnaInicio: m.index,
        columnaFin: m.index + m[0].length,
        codigo: codigo.slice(0, 160),
      });
    }
  });
  return hallazgos.sort((a, b) => ORDEN_GRAVEDAD[a.gravedad] - ORDEN_GRAVEDAD[b.gravedad] || a.linea - b.linea);
}

function resumir(hallazgos) {
  const resumen = { ALTA: 0, MEDIA: 0, BAJA: 0 };
  for (const h of hallazgos) resumen[h.gravedad] += 1;
  return resumen;
}

module.exports = { escanearTexto, cargarReglas, enmascarar, resumir, ORDEN_GRAVEDAD, RUTA_REGLAS };
