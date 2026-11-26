"use strict";
/** Proveedor Ollama: modelo local, gratis y sin internet (API /api/chat con NDJSON). */

const { leerLineas } = require("./sse");
const { ErrorMentor, Cancelado, esCancelacion, errorHttp } = require("./errores");

class ProveedorOllama {
  constructor({ modelo = "qwen2.5-coder:7b", url = "http://localhost:11434", fetchImpl = globalThis.fetch } = {}) {
    this.nombre = "Ollama";
    this.modelo = modelo;
    this.url = url.replace(/\/+$/, "");
    this.fetch = fetchImpl;
  }

  async generar({ sistema, mensajes, alTexto = () => {}, signal }) {
    let respuesta;
    try {
      respuesta = await this.fetch(`${this.url}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.modelo,
          stream: true,
          options: { temperature: 0.4, num_ctx: 16384 },
          messages: [
            { role: "system", content: sistema },
            ...mensajes.map((m) => ({ role: m.rol === "asistente" ? "assistant" : "user", content: m.texto })),
          ],
        }),
        signal,
      });
    } catch (e) {
      if (esCancelacion(e)) throw new Cancelado();
      throw new ErrorMentor(
        `No puedo conectar con Ollama en ${this.url}. ¿Está abierto? Instálalo desde https://ollama.com ` +
          `y descarga el modelo con: ollama pull ${this.modelo}`,
        { causa: e },
      );
    }
    if (respuesta.status === 404) {
      throw new ErrorMentor(`Ollama no tiene el modelo «${this.modelo}». Descárgalo con: ollama pull ${this.modelo}`);
    }
    if (!respuesta.ok) throw await errorHttp("Ollama", respuesta, { modelo: this.modelo });

    let total = "";
    try {
      for await (const linea of leerLineas(respuesta.body)) {
        if (!linea.trim()) continue;
        const evento = JSON.parse(linea);
        if (evento.error) throw new ErrorMentor(`Ollama: ${evento.error}`);
        const texto = evento.message && evento.message.content;
        if (texto) {
          total += texto;
          alTexto(texto);
        }
      }
    } catch (e) {
      if (esCancelacion(e)) throw new Cancelado();
      throw e;
    }
    return total;
  }
}

module.exports = { ProveedorOllama };
