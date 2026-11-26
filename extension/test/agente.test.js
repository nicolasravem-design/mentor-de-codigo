"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { Agente } = require("../src/agente");
const { decidir, clasificarPregunta, TODAS } = require("../src/router");
const { construirMensaje, construirSistema } = require("../src/prompts");
const { cargarSkills, cargarAgente } = require("../src/skills");
const { ErrorMentor } = require("../src/proveedores/errores");

const EJEMPLOS = path.resolve(__dirname, "..", "..", "ejemplos");

function contextoTienda(extra = {}) {
  return {
    archivo: { ruta: "ejemplos/tienda.py", lenguaje: "python", texto: fs.readFileSync(path.join(EJEMPLOS, "tienda.py"), "utf8") },
    cursor: { linea: 25 },
    seleccion: null,
    funcionActual: "calcular_media",
    ediciones: [{ linea: 25, texto: "    for i in range(len(precios) + 1):", haceSegundos: 4 }],
    diagnosticos: [{ linea: 31, gravedad: "aviso", fuente: "Pylance", mensaje: '"is" con un literal' }],
    proyecto: ["ejemplos/login.js", "ejemplos/tienda.py"],
    ...extra,
  };
}

/** Proveedor falso: guarda lo que recibe y responde en dos trozos. */
function proveedorFalso(respuesta = "Siguiente paso: **corrige el range**.") {
  const llamadas = [];
  return {
    nombre: "Falso",
    modelo: "prueba-1",
    llamadas,
    async generar({ sistema, mensajes, alTexto }) {
      llamadas.push({ sistema, mensajes });
      const mitad = Math.floor(respuesta.length / 2);
      alTexto(respuesta.slice(0, mitad));
      alTexto(respuesta.slice(mitad));
      return respuesta;
    },
  };
}

test("hay 7 skills y cada una tiene nombre, descripción e instrucciones", () => {
  const skills = cargarSkills();
  assert.deepEqual([...skills.keys()].sort(), [...TODAS].sort());
  for (const s of skills.values()) {
    assert.equal(s.nombre, s.id);
    assert.ok(s.descripcion.length > 50, s.id);
    assert.ok(s.cuerpo.startsWith("# Skill"), s.id);
  }
  assert.equal(skills.get("evaluar-con-rubrica").anexos[0].nombre, "rubrica.md");
});

test("el router clasifica las preguntas por palabras clave", () => {
  assert.equal(clasificarPregunta("¿cómo sigo con esta función?"), "comoSigo");
  assert.equal(clasificarPregunta("me he atascado"), "comoSigo");
  assert.equal(clasificarPregunta("¿es seguro guardar así la contraseña?"), "seguridad");
  assert.equal(clasificarPregunta("hazme tests para esto"), "tests");
  assert.equal(clasificarPregunta("¿por qué me da error en la línea 3?"), "bugs");
  assert.equal(clasificarPregunta("no entiendo qué hace este bucle"), "explicar");
  assert.equal(clasificarPregunta("¿qué nota sacaría?"), "nota");
  assert.equal(clasificarPregunta("¿cómo puedo mejorar este código?"), "mejorar");
  assert.equal(clasificarPregunta("hola, ¿qué es una API?"), "conversacion");
  assert.equal(decidir({ accion: "revisar" }).skills.length, 7);
  assert.equal(decidir({ accion: "inexistente", pregunta: "explícame esto" }).accion, "explicar");
});

test("el prompt de sistema incluye solo las skills activas y la configuración", () => {
  const sistema = construirSistema({
    agente: cargarAgente(),
    skills: cargarSkills(),
    idsSkills: ["orientar-siguiente-paso"],
    config: { nivel: "inicial", modoTutor: true },
  });
  assert.match(sistema, /Mentor de Código/);
  assert.match(sistema, /# Skill 7 · Orientar el siguiente paso/);
  assert.doesNotMatch(sistema, /# Skill 2 · Auditar seguridad/);
  assert.match(sistema, /Inicial: explica sin jerga/);
  assert.match(sistema, /Modo tutor:\*\* activado/);
  assert.match(sistema, /no puedes ejecutar comandos/i);
});

test("el mensaje incluye el archivo numerado, el cursor, las ediciones y los errores", () => {
  const mensaje = construirMensaje({ tarea: "Ayúdame", pregunta: "¿voy bien?", contexto: contextoTienda() });
  assert.match(mensaje, /`ejemplos\/tienda\.py` \(python, 77 líneas\)/);
  assert.match(mensaje, /Cursor:\*\* línea 25, dentro de `calcular_media`/);
  assert.match(mensaje, /\n  25\|     for i in range\(len\(precios\) \+ 1\):/);
  assert.match(mensaje, /línea 25 \(hace 4 s\)/);
  assert.match(mensaje, /línea 31 \[aviso, Pylance\]/);
});

test("los archivos muy largos se recortan alrededor del cursor y se avisa", () => {
  const texto = Array.from({ length: 3000 }, (_, i) => `x${i + 1} = ${i + 1}`).join("\n");
  const mensaje = construirMensaje({
    tarea: "t",
    contexto: { archivo: { ruta: "largo.py", lenguaje: "python", texto }, cursor: { linea: 2000 } },
  });
  assert.match(mensaje, /se muestran solo las líneas 1600–2400/);
  assert.doesNotMatch(mensaje, /x1 = 1\n/);
});

test("el agente ejecuta el ciclo completo: plan, herramientas, modelo y memoria", async () => {
  const proveedor = proveedorFalso();
  const agente = new Agente({ obtenerProveedor: async () => proveedor, obtenerConfig: () => ({ modoTutor: true }) });
  const pasos = [];
  let recibido = "";
  const r = await agente.ejecutar({
    accion: "seguridad",
    contexto: contextoTienda(),
    alPaso: (p) => pasos.push(p),
    alTexto: (t) => (recibido += t),
  });
  assert.equal(r.plan.accion, "seguridad");
  assert.equal(recibido, "Siguiente paso: **corrige el range**.");
  assert.match(pasos[0], /auditar-seguridad/);
  assert.match(pasos[1], /Escáner de seguridad: \d+ hallazgos/);
  assert.match(pasos[2], /Consultando a Falso \(prueba-1\)/);
  const [llamada] = proveedor.llamadas;
  assert.match(llamada.sistema, /# Skill 2 · Auditar seguridad/);
  assert.match(llamada.mensajes[0].texto, /\[ALTA\] SEC006/);

  // Pregunta de seguimiento: el historial va resumido (sin repetir el archivo entero).
  await agente.ejecutar({ pregunta: "¿y qué es una consulta parametrizada?", contexto: contextoTienda() });
  const segunda = proveedor.llamadas[1].mensajes;
  assert.equal(segunda.length, 3);
  assert.equal(segunda[0].texto, "[Seguridad sobre `ejemplos/tienda.py`]");
  assert.equal(segunda[1].rol, "asistente");

  agente.nuevaConversacion();
  await agente.ejecutar({ accion: "comoSigo", contexto: contextoTienda() });
  assert.equal(proveedor.llamadas[2].mensajes.length, 1);
});

test("el agente pide abrir un archivo cuando la acción lo necesita", async () => {
  const agente = new Agente({ obtenerProveedor: async () => proveedorFalso() });
  await assert.rejects(agente.ejecutar({ accion: "bugs", contexto: { archivo: null } }), ErrorMentor);
  const r = await agente.ejecutar({ pregunta: "¿qué es una variable?", contexto: { archivo: null } });
  assert.equal(r.plan.accion, "conversacion");
});
