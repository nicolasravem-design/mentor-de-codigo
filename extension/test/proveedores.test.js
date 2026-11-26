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

const eventoGemini = (texto) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] } }] })}\n\n`;
const saturado = () => respuesta([], { status: 503, json: { error: { message: "The model is overloaded." } } });

test("Gemini: si está saturado (503) reintenta y, si responde, sigue normal", async () => {
  const pedidos = [];
  const fetchImpl = async (url) => {
    pedidos.push(url);
    return pedidos.length === 1 ? saturado() : respuesta([eventoGemini("ya va")]);
  };
  const pasos = [];
  const p = new ProveedorGemini({ apiKey: "x", fetchImpl, esperas: [1, 1] });
  const total = await p.generar({ sistema: "", mensajes: MENSAJES, alPaso: (t) => pasos.push(t) });
  assert.equal(total, "ya va");
  assert.equal(pedidos.length, 2);
  assert.match(pasos[0], /saturado \(503\); reintento 1\/2/);
});

test("Gemini: tras agotar los reintentos usa el modelo de respaldo", async () => {
  const modelos = [];
  const fetchImpl = async (url) => {
    const modelo = url.match(/models\/([^:]+):/)[1];
    modelos.push(modelo);
    return modelo === "gemini-flash-latest" ? saturado() : respuesta([eventoGemini("respaldo")]);
  };
  const pasos = [];
  const p = new ProveedorGemini({ apiKey: "x", fetchImpl, esperas: [1, 1] });
  assert.equal(await p.generar({ sistema: "", mensajes: MENSAJES, alPaso: (t) => pasos.push(t) }), "respaldo");
  assert.deepEqual(modelos, ["gemini-flash-latest", "gemini-flash-latest", "gemini-flash-latest", "gemini-flash-lite-latest"]);
  assert.ok(pasos.some((t) => /otro modelo de Gemini: gemini-flash-lite-latest/.test(t)));
});

test("Gemini: si todo falla, explica el 503; si el respaldo no existe, da el error original", async () => {
  const siempreSaturado = new ProveedorGemini({ apiKey: "x", fetchImpl: async () => saturado(), esperas: [1] });
  await assert.rejects(siempreSaturado.generar({ sistema: "", mensajes: MENSAJES }), /saturado por la demanda.*The model is overloaded|The model is overloaded.*saturado/s);

  const fetchImpl = async (url) =>
    url.includes("lite") ? respuesta([], { status: 404, json: { error: { message: "not found" } } }) : saturado();
  const sinRespaldo = new ProveedorGemini({ apiKey: "x", fetchImpl, esperas: [] });
  await assert.rejects(sinRespaldo.generar({ sistema: "", mensajes: MENSAJES }), (e) => e.status === 503);

  // Los errores que no son pasajeros (429, clave no válida...) no se reintentan.
  let llamadas = 0;
  const cuota = new ProveedorGemini({
    apiKey: "x",
    esperas: [1, 1],
    fetchImpl: async () => {
      llamadas += 1;
      return respuesta([], { status: 429, json: { error: { message: "quota" } } });
    },
  });
  await assert.rejects(cuota.generar({ sistema: "", mensajes: MENSAJES }), /límite de uso/);
  assert.equal(llamadas, 1);
});

const listaModelos = (nombres) =>
  respuesta([], {
    json: {
      models: nombres.map((n) => ({
        name: `models/${n}`,
        supportedGenerationMethods: n.includes("embedding") ? ["embedContent"] : ["generateContent"],
      })),
    },
  });

test("Gemini: si fallan el modelo y el respaldo, pregunta qué modelos hay y usa otro", async () => {
  const pedidos = [];
  const fetchImpl = async (url) => {
    if (url.includes("?pageSize")) {
      return listaModelos(["gemini-4.1-flash", "gemini-4.0-flash", "text-embedding-005", "gemini-4.1-flash-image"]);
    }
    const modelo = url.match(/models\/([^:]+):/)[1];
    pedidos.push(modelo);
    if (modelo === "gemini-flash-latest") return saturado();
    if (modelo === "gemini-flash-lite-latest") return respuesta([], { status: 404, json: { error: { message: "not found" } } });
    return respuesta([eventoGemini(`respuesta de ${modelo}`)]);
  };
  const pasos = [];
  const p = new ProveedorGemini({ apiKey: "x", fetchImpl, esperas: [1] });
  const total = await p.generar({ sistema: "", mensajes: MENSAJES, alPaso: (t) => pasos.push(t) });
  assert.equal(total, "respuesta de gemini-4.1-flash");
  assert.deepEqual(pedidos, ["gemini-flash-latest", "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-4.1-flash"]);
  assert.equal(p.modeloUsado, "gemini-4.1-flash");
  assert.ok(pasos.some((t) => /qué modelos de Gemini tienes/.test(t)));
});

test("Gemini: ordena los modelos descubiertos del más al menos adecuado", () => {
  const { ordenarModelos } = require("../src/proveedores/gemini");
  assert.deepEqual(
    ordenarModelos(["gemini-3.5-flash-lite", "gemini-4.0-flash-preview", "gemini-4.0-flash", "gemini-3.5-flash", "gemini-4.0-pro", "gemini-4.0-flash-tts"]),
    ["gemini-4.0-flash", "gemini-3.5-flash", "gemini-4.0-flash-preview", "gemini-3.5-flash-lite"],
  );
});

test("Gemini: listarModelos devuelve solo los que generan texto", async () => {
  const p = new ProveedorGemini({ apiKey: "x", fetchImpl: async () => listaModelos(["gemini-4.0-flash", "text-embedding-005"]) });
  assert.deepEqual(await p.listarModelos(), ["gemini-4.0-flash"]);
  const malaClave = new ProveedorGemini({
    apiKey: "x",
    fetchImpl: async () => respuesta([], { status: 400, json: { error: { message: "API key not valid" } } }),
  });
  await assert.rejects(malaClave.listarModelos(), (e) => e.accionConfigurar === true);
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
