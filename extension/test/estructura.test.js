"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { diferencias } = require("../scripts/sincronizar-skills");

const RAIZ = path.resolve(__dirname, "..");
const paquete = JSON.parse(fs.readFileSync(path.join(RAIZ, "package.json"), "utf8"));

test("las skills empaquetadas coinciden con las del plugin (fuente única)", () => {
  assert.deepEqual(diferencias(), [], "ejecuta: npm run sincronizar-skills");
});

test("cada comando declarado en package.json está registrado en extension.js", () => {
  const codigo = fs.readFileSync(path.join(RAIZ, "extension.js"), "utf8");
  for (const { command } of paquete.contributes.commands) {
    assert.ok(codigo.includes(`"${command}"`), `${command} no está registrado`);
  }
});

test("los archivos que usa el panel existen", () => {
  for (const archivo of ["panel.js", "panel.css", "markdown.js", "mentor.svg", "icono.png"]) {
    assert.ok(fs.existsSync(path.join(RAIZ, "media", archivo)), archivo);
  }
});

test("los ajustes por defecto son coherentes", () => {
  const p = paquete.contributes.configuration.properties;
  assert.ok(p["mentor.proveedor"].enum.includes(p["mentor.proveedor"].default));
  assert.ok(p["mentor.claude.modelo"].enum.includes(p["mentor.claude.modelo"].default));
  assert.equal(p["mentor.modoTutor"].default, true);
});
