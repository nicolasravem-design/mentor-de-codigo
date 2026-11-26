"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("events");
const { ProveedorGemini } = require("../src/proveedores/gemini");
const { ProveedorOllama } = require("../src/proveedores/ollama");
const { ProveedorClaude } = require("../src/proveedores/claude");
const { crearProveedor } = require("../src/proveedores");
const { ErrorMentor, Cancelado } = require("../src/proveedores/errores");

const MENSAJES = [{ rol: "usuario", texto: "hola" }];

/** Respuesta de fetch simulada cuyo cuerpo llega en trozos (como en la realidad). */
function respuesta(trozos, { status = 200, json } = {}) {
  const codificador = new TextEncoder();
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: "estado",
    body: (async function* () {
      for (const t of trozos) yield codificador.encode(t);
    })(),
    json: async () => json,
  };
}

test("Gemini: envía la petición correcta y une el streaming SSE", async () => {
  let peticion;
  const fetchImpl = async (url, opciones) => {
    peticion = { url, opciones, cuerpo: JSON.parse(opciones.body) };
    const evento = (texto) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] } }] })}\r\n\r\n`;
    const e1 = evento("Hola, ");
    return respuesta([e1.slice(0, 20), e1.slice(20), evento("estudiante.")]);
  };
  const p = new ProveedorGemini({ apiKey: "clave", modelo: "gemini-flash-latest", fetchImpl });
  let recibido = "";
  const total = await p.generar({ sistema: "Eres un mentor", mensajes: MENSAJES, alTexto: (t) => (recibido += t) });
  assert.equal(total, "Hola, estudiante.");
  assert.equal(recibido, total);
  assert.match(peticion.url, /models\/gemini-flash-latest:streamGenerateContent\?alt=sse$/);
  assert.equal(peticion.opciones.headers["x-goog-api-key"], "clave");
  assert.equal(peticion.cuerpo.systemInstruction.parts[0].text, "Eres un mentor");
  assert.deepEqual(peticion.cuerpo.contents, [{ role: "user", parts: [{ text: "hola" }] }]);
});

test("Gemini: traduce los errores HTTP a mensajes claros", async () => {
  const con = (status, mensaje) => new ProveedorGemini({
    apiKey: "x",
    fetchImpl: async () => respuesta([], { status, json: { error: { message: mensaje } } }),
  });
  await assert.rejects(con(429, "quota").generar({ sistema: "", mensajes: MENSAJES }), /límite de uso de Gemini/);
  await assert.rejects(con(400, "API key not valid").generar({ sistema: "", mensajes: MENSAJES }), (e) => e.accionConfigurar === true);
  await assert.rejects(con(404, "not found").generar({ sistema: "", mensajes: MENSAJES }), /no encuentra el modelo/);
  assert.throws(() => new ProveedorGemini({}), ErrorMentor);
});

test("Gemini: cancelar la petición lanza Cancelado", async () => {
  const fetchImpl = async () => {
    const e = new Error("abortado");
    e.name = "AbortError";
    throw e;
  };
  await assert.rejects(new ProveedorGemini({ apiKey: "x", fetchImpl }).generar({ sistema: "", mensajes: MENSAJES }), Cancelado);
});

test("Ollama: une las líneas NDJSON y avisa si no está abierto", async () => {
  let cuerpo;
  const fetchImpl = async (_url, opciones) => {
    cuerpo = JSON.parse(opciones.body);
    return respuesta(['{"message":{"content":"Paso "}}\n{"message":{"con', 'tent":"uno"}}\n{"done":true}\n']);
  };
  const total = await new ProveedorOllama({ modelo: "qwen2.5-coder:7b", fetchImpl }).generar({ sistema: "S", mensajes: MENSAJES });
  assert.equal(total, "Paso uno");
  assert.equal(cuerpo.messages[0].role, "system");
  assert.equal(cuerpo.model, "qwen2.5-coder:7b");

  const sinServidor = new ProveedorOllama({ fetchImpl: async () => { throw new TypeError("fetch failed"); } });
  await assert.rejects(sinServidor.generar({ sistema: "", mensajes: MENSAJES }), /No puedo conectar con Ollama/);
  const sinModelo = new ProveedorOllama({ fetchImpl: async () => respuesta([], { status: 404, json: {} }) });
  await assert.rejects(sinModelo.generar({ sistema: "", mensajes: MENSAJES }), /ollama pull/);
});

/** Cliente del SDK de Anthropic simulado. */
function clienteFalso({ stopReason = "end_turn" } = {}) {
  const llamadas = [];
  const stream = (ruta) => (parametros, opciones) => {
    llamadas.push({ ruta, parametros, opciones });
    const emisor = new EventEmitter();
    return {
      on: (evento, fn) => emisor.on(evento, fn),
      finalMessage: async () => {
        emisor.emit("text", "Hola ");
        emisor.emit("text", "desde Claude");
        return { stop_reason: stopReason };
      },
    };
  };
  return { llamadas, messages: { stream: stream("messages") }, beta: { messages: { stream: stream("beta") } } };
}

test("Claude: usa streaming, caché del sistema, esfuerzo y respaldo en el servidor", async () => {
  const cliente = clienteFalso();
  const p = new ProveedorClaude({ cliente, modelo: "claude-opus-5-5", esfuerzo: "medium" });
  let recibido = "";
  const total = await p.generar({ sistema: "Instrucciones", mensajes: [...MENSAJES, { rol: "asistente", texto: "¿sí?" }], alTexto: (t) => (recibido += t) });
  assert.equal(total, "Hola desde Claude");
  assert.equal(recibido, total);
  const [{ ruta, parametros }] = cliente.llamadas;
  assert.equal(ruta, "beta");
  assert.equal(parametros.model, "claude-opus-5-5");
  assert.deepEqual(parametros.betas, ["server-side-fallback-2026-07-01"]);
  assert.equal(parametros.fallbacks, "default");
  assert.deepEqual(parametros.output_config, { effort: "medium" });
  assert.deepEqual(parametros.system[0].cache_control, { type: "ephemeral" });
  assert.deepEqual(parametros.messages.map((m) => m.role), ["user", "assistant"]);
});

test("Claude: Haiku no usa el respaldo y un rechazo se explica", async () => {
  const cliente = clienteFalso();
  await new ProveedorClaude({ cliente, modelo: "claude-haiku-5-5" }).generar({ sistema: "", mensajes: MENSAJES });
  assert.equal(cliente.llamadas[0].ruta, "messages");
  assert.equal(cliente.llamadas[0].parametros.fallbacks, undefined);

  const rechazo = new ProveedorClaude({ cliente: clienteFalso({ stopReason: "refusal" }) });
  await assert.rejects(rechazo.generar({ sistema: "", mensajes: MENSAJES }), /políticas de seguridad/);
});

test("crearProveedor pide configurar cuando falta la API key", async () => {
  const config = { proveedor: "gemini", gemini: {}, claude: {}, ollama: {} };
  await assert.rejects(crearProveedor(config, async () => undefined), (e) => e.accionConfigurar === true);
  const gemini = await crearProveedor(config, async () => "clave");
  assert.equal(gemini.nombre, "Gemini");
  const ollama = await crearProveedor({ ...config, proveedor: "ollama" }, async () => undefined);
  assert.equal(ollama.nombre, "Ollama");
  const claude = await crearProveedor({ ...config, proveedor: "claude" }, async () => "sk-prueba");
  assert.equal(claude.modelo, "claude-opus-5-5");
});
