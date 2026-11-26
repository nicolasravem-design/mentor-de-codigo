"use strict";
/** Proveedor Anthropic Claude, con el SDK oficial @anthropic-ai/sdk. */

const sdk = require("@anthropic-ai/sdk");
const { ErrorMentor, Cancelado } = require("./errores");

const Anthropic = sdk.default || sdk;

// Claude Haiku 5.5 no admite el respaldo en el servidor (fallbacks); los demás sí.
const ADMITE_RESPALDO = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

function traducirError(e) {
  if (e instanceof Anthropic.APIUserAbortError) return new Cancelado();
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    return new ErrorMentor("La API key de Claude no es válida o no tiene permiso. Vuelve a configurarla.", { causa: e, accionConfigurar: true });
  }
  if (e instanceof Anthropic.RateLimitError) {
    return new ErrorMentor("Has alcanzado el límite de uso de la API de Claude. Espera un poco y vuelve a intentarlo.", { causa: e });
  }
  if (e instanceof Anthropic.NotFoundError) {
    return new ErrorMentor(`Claude no encuentra el modelo configurado. Revisa el ajuste «mentor.claude.modelo». (${e.message})`, { causa: e });
  }
  if (e instanceof Anthropic.BadRequestError) {
    return new ErrorMentor(`Claude ha rechazado la petición: ${e.message}`, { causa: e });
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return new ErrorMentor("No puedo conectar con Claude. Comprueba tu conexión a internet.", { causa: e });
  }
  if (e instanceof Anthropic.APIError) {
    return new ErrorMentor(`Error de la API de Claude (${e.status}): ${e.message}`, { causa: e });
  }
  return e;
}

class ProveedorClaude {
  /**
   * @param {object} opciones
   * @param {string} opciones.apiKey
   * @param {string} [opciones.modelo]
   * @param {"low"|"medium"|"high"} [opciones.esfuerzo]
   * @param {object} [opciones.cliente] Cliente del SDK (para los tests).
   */
  constructor({ apiKey, modelo = "claude-opus-5-5", esfuerzo = "medium", cliente } = {}) {
    if (!apiKey && !cliente) throw new ErrorMentor("Falta la API key de Claude.", { accionConfigurar: true });
    this.nombre = "Claude";
    this.modelo = modelo;
    this.esfuerzo = esfuerzo;
    this.cliente = cliente || new Anthropic({ apiKey });
  }

  async generar({ sistema, mensajes, alTexto = () => {}, signal }) {
    const parametros = {
      model: this.modelo,
      max_tokens: 64000,
      // Las instrucciones (agente + skills) son estables: se cachean para abaratar las peticiones siguientes.
      system: [{ type: "text", text: sistema, cache_control: { type: "ephemeral" } }],
      messages: mensajes.map((m) => ({ role: m.rol === "asistente" ? "assistant" : "user", content: m.texto })),
      output_config: { effort: this.esfuerzo },
    };

    let total = "";
    try {
      // Si un filtro de seguridad rechaza la petición, el servidor reintenta con otro modelo (fallbacks).
      const stream = ADMITE_RESPALDO.has(this.modelo)
        ? this.cliente.beta.messages.stream(
          { ...parametros, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" },
          { signal },
        )
        : this.cliente.messages.stream(parametros, { signal });
      stream.on("text", (texto) => {
        total += texto;
        alTexto(texto);
      });
      const final = await stream.finalMessage();
      if (final.stop_reason === "refusal") {
        throw new ErrorMentor("Claude no ha querido responder a esta petición por sus políticas de seguridad. Reformúlala, por favor.");
      }
      if (final.stop_reason === "max_tokens") alTexto("\n\n_(La respuesta se ha cortado por longitud.)_");
    } catch (e) {
      throw traducirError(e);
    }
    return total;
  }
}

module.exports = { ProveedorClaude, ADMITE_RESPALDO };
