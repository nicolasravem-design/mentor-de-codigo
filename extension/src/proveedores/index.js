"use strict";
/** Crea el proveedor de IA elegido en los ajustes. */

const { ProveedorGemini } = require("./gemini");
const { ProveedorClaude } = require("./claude");
const { ProveedorOllama } = require("./ollama");
const { ErrorMentor } = require("./errores");

const PROVEEDORES = {
  gemini: {
    etiqueta: "Google Gemini",
    detalle: "Gratis con una cuenta de Google (con límites de uso)",
    necesitaClave: true,
    urlClave: "https://aistudio.google.com/apikey",
  },
  claude: {
    etiqueta: "Anthropic Claude",
    detalle: "La mejor calidad revisando código (API de pago)",
    necesitaClave: true,
    urlClave: "https://platform.claude.com/settings/keys",
  },
  ollama: {
    etiqueta: "Ollama (local)",
    detalle: "Gratis, privado y sin internet; necesita Ollama instalado",
    necesitaClave: false,
    urlClave: "https://ollama.com/download",
  },
};

/**
 * @param {object} config  { proveedor, gemini: {modelo}, claude: {modelo, esfuerzo}, ollama: {modelo, url} }
 * @param {(proveedor: string) => Promise<string|undefined>} obtenerClave
 */
async function crearProveedor(config, obtenerClave) {
  const nombre = config.proveedor;
  if (!PROVEEDORES[nombre]) throw new ErrorMentor(`Motor de IA desconocido: «${nombre}».`, { accionConfigurar: true });

  if (PROVEEDORES[nombre].necesitaClave) {
    const apiKey = await obtenerClave(nombre);
    if (!apiKey) {
      throw new ErrorMentor(
        `Para usar ${PROVEEDORES[nombre].etiqueta} necesitas una API key. Pulsa «Configurar» para añadirla.`,
        { accionConfigurar: true },
      );
    }
    if (nombre === "gemini") return new ProveedorGemini({ apiKey, ...config.gemini });
    return new ProveedorClaude({ apiKey, ...config.claude });
  }
  return new ProveedorOllama({ ...config.ollama });
}

module.exports = { crearProveedor, PROVEEDORES };
