"use strict";
/**
 * Proveedor Google Gemini (API REST con streaming por SSE).
 *
 * Si Google responde que el modelo está saturado (500/502/503/504) antes de enviar nada,
 * reintenta con espera creciente y, si sigue fallando, prueba con un modelo de respaldo.
 */

const { leerSSE } = require("./sse");
const { ErrorMentor, Cancelado, esCancelacion, esTransitorio, errorHttp, esperar } = require("./errores");

const URL_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const ESPERAS_MS = [1500, 4000]; // dos reintentos

class ProveedorGemini {
  constructor({
    apiKey,
    modelo = "gemini-flash-latest",
    modeloRespaldo = "gemini-flash-lite-latest",
    fetchImpl = globalThis.fetch,
    esperas = ESPERAS_MS,
  }) {
    if (!apiKey) throw new ErrorMentor("Falta la API key de Gemini.", { accionConfigurar: true });
    this.nombre = "Gemini";
    this.modelo = modelo;
    this.modeloRespaldo = modeloRespaldo && modeloRespaldo !== modelo ? modeloRespaldo : "";
    this.apiKey = apiKey;
    this.fetch = fetchImpl;
    this.esperas = esperas;
  }

  async generar({ sistema, mensajes, alTexto = () => {}, alPaso = () => {}, signal }) {
    let primerError;
    for (const modelo of [this.modelo, this.modeloRespaldo].filter(Boolean)) {
      if (modelo !== this.modelo) alPaso(`↪️ Gemini sigue saturado: pruebo con el modelo de respaldo ${modelo}`);
      for (let intento = 0; ; intento++) {
        try {
          return await this.generarCon(modelo, { sistema, mensajes, alTexto, signal });
        } catch (e) {
          // Solo se reintenta si el error es pasajero y aún no se ha mostrado texto.
          if (!esTransitorio(e) || e.textoEnviado) {
            if (primerError && e.status === 404) throw primerError; // el respaldo no existe: error original
            throw e;
          }
          primerError = primerError || e;
          if (intento >= this.esperas.length) break;
          alPaso(`⏳ Gemini está saturado (${e.status}); reintento ${intento + 1}/${this.esperas.length}…`);
          await esperar(this.esperas[intento], signal);
        }
      }
    }
    throw primerError;
  }

  async generarCon(modelo, { sistema, mensajes, alTexto, signal }) {
    const url = `${URL_BASE}/${encodeURIComponent(modelo)}:streamGenerateContent?alt=sse`;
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
    if (!respuesta.ok) throw await errorHttp("Gemini", respuesta, { modelo });

    let total = "";
    try {
      for await (const datos of leerSSE(respuesta.body)) {
        const evento = JSON.parse(datos);
        if (evento.error) {
          const e = new ErrorMentor(`Gemini ha devuelto un error: ${evento.error.message}`);
          e.status = evento.error.code;
          throw e;
        }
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
      e.textoEnviado = total.length > 0;
      throw e;
    }
    return total;
  }
}

module.exports = { ProveedorGemini };
