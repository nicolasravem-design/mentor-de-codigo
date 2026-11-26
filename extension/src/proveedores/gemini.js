"use strict";
/** Proveedor Google Gemini (API REST con streaming por SSE). */

const { leerSSE } = require("./sse");
const { ErrorMentor, Cancelado, esCancelacion, errorHttp } = require("./errores");

const URL_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

class ProveedorGemini {
  constructor({ apiKey, modelo = "gemini-flash-latest", fetchImpl = globalThis.fetch }) {
    if (!apiKey) throw new ErrorMentor("Falta la API key de Gemini.", { accionConfigurar: true });
    this.nombre = "Gemini";
    this.modelo = modelo;
    this.apiKey = apiKey;
    this.fetch = fetchImpl;
  }

  async generar({ sistema, mensajes, alTexto = () => {}, signal }) {
    const url = `${URL_BASE}/${encodeURIComponent(this.modelo)}:streamGenerateContent?alt=sse`;
    let respuesta;
    try {
      respuesta = await this.fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sistema }] },
          contents: mensajes.map((m) => ({ role: m.rol === "asistente" ? "model" : "user", parts: [{ text: m.texto }] })),
          generationConfig: { temperature: 0.4 },
        }),
        signal,
      });
    } catch (e) {
      if (esCancelacion(e)) throw new Cancelado();
      throw new ErrorMentor("No puedo conectar con Gemini. Comprueba tu conexión a internet.", { causa: e });
    }
    if (!respuesta.ok) throw await errorHttp("Gemini", respuesta, { modelo: this.modelo });

    let total = "";
    try {
      for await (const datos of leerSSE(respuesta.body)) {
        const evento = JSON.parse(datos);
        if (evento.error) throw new ErrorMentor(`Gemini ha devuelto un error: ${evento.error.message}`);
        if (evento.promptFeedback && evento.promptFeedback.blockReason) {
          throw new ErrorMentor(`Gemini ha bloqueado la petición (${evento.promptFeedback.blockReason}).`);
        }
        const candidato = (evento.candidates || [])[0];
        if (!candidato) continue;
        for (const parte of (candidato.content && candidato.content.parts) || []) {
          if (parte.text && !parte.thought) {
            total += parte.text;
            alTexto(parte.text);
          }
        }
        if (candidato.finishReason === "MAX_TOKENS") alTexto("\n\n_(La respuesta se ha cortado por longitud.)_");
      }
    } catch (e) {
      if (esCancelacion(e)) throw new Cancelado();
      throw e;
    }
    return total;
  }
}

module.exports = { ProveedorGemini };
