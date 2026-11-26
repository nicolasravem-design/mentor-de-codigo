"use strict";
/** Tests de integración: se ejecutan DENTRO de VS Code con la extensión cargada. */
const assert = require("assert");
const path = require("path");
const vscode = require("vscode");

const EJEMPLOS = path.resolve(__dirname, "..", "..", "..", "ejemplos");
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function esperarHasta(condicion, { tiempo = 10000, cada = 100 } = {}) {
  const limite = Date.now() + tiempo;
  while (Date.now() < limite) {
    const valor = await condicion();
    if (valor) return valor;
    await esperar(cada);
  }
  throw new Error("Tiempo de espera agotado");
}

function proveedorFalso() {
  const llamadas = [];
  return {
    nombre: "Falso",
    modelo: "prueba",
    llamadas,
    async generar({ sistema, mensajes, alTexto }) {
      llamadas.push({ sistema, mensajes });
      alTexto("**Siguiente paso:** ");
      alTexto("corrige el `range` de la línea 25.");
      return "**Siguiente paso:** corrige el `range` de la línea 25.";
    },
  };
}

const tests = [];
const prueba = (nombre, fn) => tests.push({ nombre, fn });
let api;
let editor;

prueba("la extensión se activa y expone su API", async () => {
  const extension = vscode.extensions.getExtension("nicolasravem-design.mentor-de-codigo");
  assert.ok(extension, "no se encuentra la extensión");
  api = await extension.activate();
  assert.ok(api && api.agente, "la activación no devuelve la API");
  assert.strictEqual(api.agente.skills.size, 7);
});

prueba("todos los comandos están registrados", async () => {
  const comandos = await vscode.commands.getCommands(true);
  for (const c of ["mentor.comoSigo", "mentor.revisarArchivo", "mentor.explicar", "mentor.configurar", "mentor.explicarProblema", "mentor.abrirPanel"]) {
    assert.ok(comandos.includes(c), `falta ${c}`);
  }
});

prueba("el análisis en vivo subraya los problemas de tienda.py", async () => {
  const doc = await vscode.workspace.openTextDocument(path.join(EJEMPLOS, "tienda.py"));
  editor = await vscode.window.showTextDocument(doc);
  const diags = await esperarHasta(() => {
    const d = vscode.languages.getDiagnostics(doc.uri).filter((x) => x.source === "Mentor de Código");
    return d.length >= 7 ? d : null; // 6 de seguridad + 1 de calidad
  });
  const codigos = diags.map((d) => String(d.code));
  for (const id of ["SEC001", "SEC004", "SEC006", "SEC008", "SEC011"]) {
    assert.ok(codigos.some((c) => c.startsWith(id)), `falta ${id}`);
  }
  const sql = diags.find((d) => String(d.code).startsWith("SEC006") && d.range.start.line === 38);
  assert.ok(sql, "SEC006 debería estar en la línea 39");
  assert.ok(sql.range.start.character > 0, "el subrayado debe empezar donde está el problema");
  const calidad = diags.find((d) => d.code === "calidad");
  assert.ok(calidad && calidad.message.includes("calcular_envio"), "falta el aviso de calidad de calcular_envio");
});

prueba("los avisos se actualizan al escribir", async () => {
  const doc = await vscode.workspace.openTextDocument({ language: "javascript", content: "const a = 1;\n" });
  await vscode.window.showTextDocument(doc);
  const cuenta = () => vscode.languages.getDiagnostics(doc.uri).filter((x) => x.source === "Mentor de Código").length;
  assert.strictEqual(cuenta(), 0);
  const ed = vscode.window.activeTextEditor;
  await ed.edit((e) => e.insert(new vscode.Position(1, 0), "el.innerHTML = datosDelUsuario;\n"));
  await esperarHasta(() => cuenta() === 1);
  await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
});

prueba("la bombilla ofrece «Mentor: explícame este problema»", async () => {
  editor = await vscode.window.showTextDocument(editor.document);
  const acciones = await vscode.commands.executeCommand(
    "vscode.executeCodeActionProvider",
    editor.document.uri,
    new vscode.Range(38, 4, 38, 20),
  );
  const nuestra = (acciones || []).find((a) => a.title.includes("Mentor: explícame este problema"));
  assert.ok(nuestra, "no aparece la acción del mentor");
  assert.strictEqual(nuestra.command.command, "mentor.explicarProblema");
});

prueba("«¿Cómo sigo?» usa el contexto real del editor (cursor y skill 7)", async () => {
  const falso = proveedorFalso();
  api.usarProveedor(falso);
  editor = await vscode.window.showTextDocument(editor.document);
  const pos = new vscode.Position(24, 8);
  editor.selection = new vscode.Selection(pos, pos);
  const r = await api.ejecutarAccion("comoSigo");
  assert.ok(r, "la acción no ha devuelto resultado");
  assert.strictEqual(r.plan.accion, "comoSigo");
  assert.match(r.texto, /Siguiente paso/);
  const { sistema, mensajes } = falso.llamadas[0];
  assert.match(sistema, /Skill 7 · Orientar el siguiente paso/);
  const mensaje = mensajes[mensajes.length - 1].texto;
  assert.match(mensaje, /`tienda\.py` \(python, 77 líneas\)/);
  assert.match(mensaje, /Cursor:\*\* línea 25/);
});

prueba("la revisión de seguridad incluye los resultados del escáner", async () => {
  const falso = proveedorFalso();
  api.usarProveedor(falso);
  const r = await api.ejecutarAccion("seguridad");
  assert.ok(r.resultados.seguridad.length >= 6);
  assert.match(falso.llamadas[0].mensajes.at(-1).texto, /\[ALTA\] SEC006 .* línea 39/);
});

prueba("explicarProblema pasa el problema indicado al agente", async () => {
  const falso = proveedorFalso();
  api.usarProveedor(falso);
  await vscode.commands.executeCommand("mentor.explicarProblema", {
    uri: editor.document.uri.toString(),
    linea: 31,
    mensaje: "Comparación con is",
    fuente: "Pylance",
  });
  await esperarHasta(() => falso.llamadas.length === 1);
  assert.match(falso.llamadas[0].mensajes.at(-1).texto, /Problema indicado:\*\* línea 31: «Comparación con is» \(Pylance\)/);
});

prueba("«Probar conexión» comprueba el motor con un mensaje de prueba", async () => {
  const falso = proveedorFalso();
  api.usarProveedor(falso);
  await api.probarConexion();
  assert.strictEqual(falso.llamadas.length, 1);
  assert.match(falso.llamadas[0].sistema, /prueba de conexión/);
});

prueba("un archivo fuera de la carpeta abierta se identifica solo por su nombre", async () => {
  const falso = proveedorFalso();
  api.usarProveedor(falso);
  const fuera = path.resolve(EJEMPLOS, "..", "README.md");
  const doc = await vscode.workspace.openTextDocument(fuera);
  await vscode.window.showTextDocument(doc);
  await api.ejecutarAccion(undefined, { pregunta: "¿qué es esto?" });
  const mensaje = falso.llamadas[0].mensajes.at(-1).texto;
  assert.match(mensaje, /`README\.md`/);
  assert.doesNotMatch(mensaje, /Users|Escritorio/);
  await vscode.commands.executeCommand("workbench.action.closeActiveEditor");
});

prueba("los enlaces vscode:// de la web abren el panel o la prueba de conexión", async () => {
  const falso = proveedorFalso();
  api.usarProveedor(falso);
  await api.abrirDesdeEnlace("/probar");
  assert.strictEqual(falso.llamadas.length, 1, "/probar debe lanzar la prueba de conexión");
  await api.abrirDesdeEnlace("/abrir");
  await api.abrirDesdeEnlace("/ruta-desconocida");
  assert.strictEqual(falso.llamadas.length, 1, "las demás rutas solo abren el panel");
});

prueba("el panel lateral se abre sin errores", async () => {
  await vscode.commands.executeCommand("mentor.abrirPanel");
  await esperar(500);
});

async function run() {
  const fallos = [];
  for (const { nombre, fn } of tests) {
    try {
      await fn();
      console.log(`  ✔ ${nombre}`);
    } catch (e) {
      console.log(`  ✘ ${nombre}\n      ${e && e.stack ? e.stack.split("\n").slice(0, 3).join("\n      ") : e}`);
      fallos.push(nombre);
    }
  }
  console.log(`\n${tests.length - fallos.length}/${tests.length} tests de integración superados`);
  if (fallos.length) throw new Error(`${fallos.length} tests de integración han fallado`);
}

module.exports = { run };
