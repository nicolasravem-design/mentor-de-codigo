"use strict";
/**
 * Proveedor Google Gemini (API REST con streaming por SSE).
 *
 * Es tolerante a fallos, porque los modelos gratuitos se saturan a menudo:
 *  1. Si Google responde que el modelo está saturado (500/502/503/504) antes de enviar texto,
 *     reintenta con espera creciente.
 *  2. Si sigue fallando (o el modelo no existe, 404), prueba con el modelo de respaldo.
 *  3. Si tampoco funciona, pregunta a Google qué modelos tiene disponibles esa API key
 *     y prueba con los más adecuados.
 */

const { leerSSE } = require("./sse");
const { ErrorMentor, Cancelado, esCancelacion, esTransitorio, errorHttp, esperar } = require("./errores");

const URL_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const ESPERAS_MS = [1500, 4000]; // dos reintentos por modelo
const MODELOS_DESCUBIERTOS = 2; // cuántos modelos extra probar como mucho

/** Ordena los modelos de Gemini de más a menos adecuado para el mentor. */
function ordenarModelos(nombres) {
  const utiles = nombres.filter(
    (n) => /flash/.test(n) && !/(image|tts|audio|live|embedding|vision|exp|thinking|robotics|computer)/.test(n),
  );
  const penalizacion = (n) => (/preview/.test(n) ? 1 : 0) + (/lite/.test(n) ? 2 : 0);
  const version = (n) => parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  return utiles.sort((a, b) => penalizacion(a) - penalizacion(b) || version(b) - version(a) || a.localeCompare(b));
}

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
    this.modeloUsado = modelo;
  }

  /** Modelos de Gemini que admiten generar texto con esta API key. */
  async listarModelos(signal) {
    let respuesta;
    try {
      respuesta = await this.fetch(`${URL_BASE}?pageSize=200`, { headers: { "x-goog-api-key": this.apiKey }, signal });
    } catch (e) {
      if (esCancelacion(e)) throw new Cancelado();
      throw new ErrorMentor("No puedo conectar con Gemini. Comprueba tu conexión a internet.", { causa: e });
    }
    if (!respuesta.ok) throw await errorHttp("Gemini", respuesta, { modelo: "(lista de modelos)" });
    const datos = await respuesta.json();
    return (datos.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => String(m.name).replace(/^models\//, ""));
  }

  async generar({ sistema, mensajes, alTexto = () => {}, alPaso = () => {}, signal }) {
    const cola = [this.modelo, this.modeloRespaldo].filter(Boolean);
    const probados = new Set();
    let primerError;
    let descubiertos = false;

    while (cola.length) {
      const modelo = cola.shift();
      if (probados.has(modelo)) continue;
      if (probados.size > 0) alPaso(`↪️ Pruebo con otro modelo de Gemini: ${modelo}`);
      probados.add(modelo);
      try {
        const texto = await this.generarConReintentos(modelo, { sistema, mensajes, alTexto, alPaso, signal });
        this.modeloUsado = modelo;
        return texto;
      } catch (e) {
        // Solo se cambia de modelo si el error es pasajero o el modelo no existe, y aún no hay texto.
        if (!(esTransitorio(e) || e.status === 404) || e.textoEnviado) throw e;
        primerError = primerError || e;
        if (!cola.length && !descubiertos) {
          descubiertos = true;
          alPaso("🔎 Pregunto a Google qué modelos de Gemini tienes disponibles…");
          try {
            const otros = ordenarModelos(await this.listarModelos(signal)).filter((m) => !probados.has(m));
            cola.push(...otros.slice(0, MODELOS_DESCUBIERTOS));
            if (!otros.length) alPaso("No hay otros modelos disponibles.");
          } catch (err) {
            if (err instanceof Cancelado) throw err;
            alPaso("No he podido obtener la lista de modelos.");
          }
        }
      }
    }
    throw primerError;
  }

  async generarConReintentos(modelo, { sistema, mensajes, alTexto, alPaso, signal }) {
    for (let intento = 0; ; intento++) {
      try {
        return await this.generarCon(modelo, { sistema, mensajes, alTexto, signal });
      } catch (e) {
        if (!esTransitorio(e) || e.textoEnviado || intento >= this.esperas.length) throw e;
        alPaso(`⏳ ${modelo} está saturado (${e.status}); reintento ${intento + 1}/${this.esperas.length}…`);
        await esperar(this.esperas[intento], signal);
      }
    }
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

module.exports = { ProveedorGemini, ordenarModelos };
