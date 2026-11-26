#!/usr/bin/env node
/**
 * Copia el agente y las skills del plugin (la fuente única, en plugins/mentor-de-codigo)
 * a extension/recursos, para que se empaqueten dentro de la extensión.
 *
 *   node scripts/sincronizar-skills.js              copia los archivos
 *   node scripts/sincronizar-skills.js --comprobar  solo comprueba que están al día
 */
"use strict";

const fs = require("fs");
const path = require("path");

const RAIZ_REPO = path.resolve(__dirname, "..", "..");
const PLUGIN = path.join(RAIZ_REPO, "plugins", "mentor-de-codigo");
const DESTINO = path.resolve(__dirname, "..", "recursos");

/** Lista de archivos a copiar: { origen (ruta absoluta), relativa (dentro de recursos/) }. */
function archivosFuente() {
  const lista = [{ origen: path.join(PLUGIN, "agents", "mentor-de-codigo.md"), relativa: "agente.md" }];
  const dirSkills = path.join(PLUGIN, "skills");
  for (const skill of fs.readdirSync(dirSkills).sort()) {
    const dir = path.join(dirSkills, skill);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const nombre of fs.readdirSync(dir).sort()) {
      const archivo = path.join(dir, nombre);
      if (fs.statSync(archivo).isFile() && /\.(md|json)$/.test(nombre)) {
        lista.push({ origen: archivo, relativa: path.join("skills", skill, nombre) });
      }
    }
  }
  return lista;
}

const leer = (ruta) => fs.readFileSync(ruta, "utf8").replace(/\r\n/g, "\n");

function listarDestino(dir = DESTINO, base = DESTINO) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).flatMap((nombre) => {
    const ruta = path.join(dir, nombre);
    return fs.statSync(ruta).isDirectory() ? listarDestino(ruta, base) : [path.relative(base, ruta)];
  });
}

/** Devuelve una lista de diferencias entre el plugin y recursos/ (vacía si están sincronizados). */
function diferencias() {
  const fuente = archivosFuente();
  const esperados = new Set(fuente.map((f) => f.relativa));
  const problemas = [];
  for (const { origen, relativa } of fuente) {
    const destino = path.join(DESTINO, relativa);
    if (!fs.existsSync(destino)) problemas.push(`falta ${relativa}`);
    else if (leer(origen) !== leer(destino)) problemas.push(`desactualizado ${relativa}`);
  }
  for (const relativa of listarDestino()) {
    if (!esperados.has(relativa)) problemas.push(`sobra ${relativa}`);
  }
  return problemas;
}

function sincronizar() {
  fs.rmSync(DESTINO, { recursive: true, force: true });
  for (const { origen, relativa } of archivosFuente()) {
    const destino = path.join(DESTINO, relativa);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, leer(origen));
  }
}

if (require.main === module) {
  if (process.argv.includes("--comprobar")) {
    const problemas = diferencias();
    if (problemas.length) {
      console.error("Las skills de la extensión no coinciden con las del plugin:\n  " + problemas.join("\n  "));
      console.error("Ejecuta: npm run sincronizar-skills");
      process.exit(1);
    }
    console.log("Skills sincronizadas.");
  } else {
    sincronizar();
    console.log(`Copiados ${archivosFuente().length} archivos a ${path.relative(process.cwd(), DESTINO) || "."}`);
  }
}

module.exports = { archivosFuente, diferencias, sincronizar, DESTINO };
