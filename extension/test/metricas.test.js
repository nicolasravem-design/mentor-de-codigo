"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { analizarMetricas } = require("../src/analisis/metricas");

const EJEMPLOS = path.resolve(__dirname, "..", "..", "ejemplos");
const porNombre = (r) => Object.fromEntries(r.funciones.map((f) => [f.nombre, f]));

test("Python: detecta la función con demasiados parámetros y anidación", () => {
  const r = analizarMetricas(fs.readFileSync(path.join(EJEMPLOS, "tienda.py"), "utf8"), "python");
  const f = porNombre(r);
  assert.equal(f.calcular_envio.parametros, 6);
  assert.equal(f.calcular_envio.anidacion, 4);
  assert.equal(f.calcular_envio.linea, 49);
  assert.equal(f.calcular_envio.avisos.length, 2);
  assert.equal(f.aplicar_descuento.anidacion, 1, "un elif no añade anidación");
  assert.equal(f.conectar.avisos.length, 0);
});

test("Python: ignora self y cuenta and/or en la complejidad", () => {
  const codigo = [
    "class Carrito:",
    "    def agregar(self, producto, cantidad):",
    "        if producto and cantidad > 0:",
    "            return True",
    "        return False",
  ].join("\n");
  const f = porNombre(analizarMetricas(codigo, "python")).agregar;
  assert.equal(f.parametros, 2);
  assert.equal(f.complejidad, 3);
  assert.equal(f.lineas, 4);
});

test("JavaScript: funciones, flechas y anidación por llaves", () => {
  const codigo = [
    "function sumar(a, b) {",
    "  return a + b;",
    "}",
    "const anidada = (x) => {",
    "  if (x) {",
    "    for (let i = 0; i < x; i++) {",
    "      if (i % 2 && x > 3) {",
    "        console.log(i);",
    "      }",
    "    }",
    "  }",
    "};",
  ].join("\n");
  const f = porNombre(analizarMetricas(codigo, "javascript"));
  assert.equal(f.sumar.parametros, 2);
  assert.equal(f.sumar.lineas, 3);
  assert.equal(f.anidada.anidacion, 3);
  assert.ok(f.anidada.complejidad >= 5);
});

test("JavaScript: analiza ejemplos/login.js", () => {
  const r = analizarMetricas(fs.readFileSync(path.join(EJEMPLOS, "login.js"), "utf8"), "javascript");
  const nombres = r.funciones.map((f) => f.nombre);
  for (const n of ["hashPassword", "generarToken", "login", "calcular"]) assert.ok(nombres.includes(n), n);
  assert.deepEqual(r.lineasLargas, [43]);
});

test("lenguajes no soportados no dan error", () => {
  const r = analizarMetricas("SELECT 1;", "sql");
  assert.equal(r.soportado, false);
  assert.deepEqual(r.funciones, []);
});
