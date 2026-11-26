"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { escanearTexto, enmascarar } = require("../src/analisis/seguridad");

const EJEMPLOS = path.resolve(__dirname, "..", "..", "ejemplos");
const SCRIPT_PY = path.resolve(__dirname, "..", "..", "plugins", "mentor-de-codigo", "skills", "auditar-seguridad", "scripts", "escanear_seguridad.py");
const ids = (codigo) => new Set(escanearTexto(codigo).map((h) => h.id));

test("detecta secretos, inyecciones y XSS", () => {
  assert.ok(ids('DB_PASSWORD = "hunter2-seguro"').has("SEC001"));
  assert.ok(ids("cursor.execute(f\"SELECT * FROM t WHERE id = {id}\")").has("SEC006"));
  assert.ok(ids("q = \"SELECT * FROM t WHERE n = '\" + nombre + \"'\"").has("SEC006"));
  assert.ok(ids("db.query(`SELECT * FROM t WHERE id = ${id}`)").has("SEC006"));
  assert.ok(ids("consulta = f\"SELECT * FROM u WHERE nombre = '{usuario}'\"").has("SEC006"));
  assert.ok(!ids('mensaje = f"Hola {nombre}, selecciona una opción"').has("SEC006"));
  assert.ok(ids("el.innerHTML = datos;").has("SEC009"));
  assert.ok(ids("resultado = eval(entrada)").has("SEC004"));
});

test("no da falsos positivos en código seguro", () => {
  assert.equal(ids('DB_PASSWORD = os.environ["DB_PASSWORD"]').size, 0);
  assert.equal(ids('cursor.execute("SELECT * FROM t WHERE id = ?", (id,))').size, 0);
  assert.equal(ids("coincidencia = patron.exec(texto)").size, 0);
  assert.equal(ids("el.textContent = datos;").size, 0);
});

test("ignora comentarios salvo para secretos", () => {
  assert.ok(!ids("// no uses eval(x)").has("SEC004"));
  assert.ok(ids('# password = "antigua-clave"').has("SEC001"));
});

test("enmascara los secretos y da la columna exacta", () => {
  const [h] = escanearTexto('    password = "SuperSecreta123"');
  assert.ok(!h.codigo.includes("SuperSecreta123"));
  assert.ok(h.codigo.includes("Sup****"));
  assert.equal(h.linea, 1);
  assert.equal(h.columnaInicio, 4);
  assert.equal(enmascarar('k = "ab"'), 'k = "ab"');
});

function ejecutarPython(archivo) {
  for (const python of ["python", "python3"]) {
    const r = spawnSync(python, [SCRIPT_PY, archivo, "--json"], { encoding: "utf8" });
    if (r.status === 0) return JSON.parse(r.stdout);
  }
  return null;
}

for (const nombre of ["tienda.py", "login.js"]) {
  test(`da los mismos resultados que el script de Python en ejemplos/${nombre}`, (t) => {
    const archivo = path.join(EJEMPLOS, nombre);
    const python = ejecutarPython(archivo);
    if (!python) return t.skip("Python no está disponible");
    const clave = (h) => `${h.id}@${h.linea}`;
    const desdeJs = escanearTexto(fs.readFileSync(archivo, "utf8")).map(clave).sort();
    const desdePy = python.hallazgos.map(clave).sort();
    assert.deepEqual(desdeJs, desdePy);
    assert.ok(desdeJs.length >= 6);
  });
}
