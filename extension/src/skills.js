"use strict";
/**
 * Carga el agente y las skills desde la carpeta recursos/ (copia de las del plugin).
 * Cada skill es un SKILL.md con frontmatter (name, description) y unas instrucciones.
 */

const fs = require("fs");
const path = require("path");

const RECURSOS = path.join(__dirname, "..", "recursos");

/** Separa el frontmatter YAML sencillo (clave: valor) del cuerpo en Markdown. */
function parsearFrontmatter(texto) {
  const normalizado = texto.replace(/\r\n/g, "\n");
  const m = normalizado.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { datos: {}, cuerpo: normalizado.trim() };
  const datos = {};
  for (const linea of m[1].split("\n")) {
    const i = linea.indexOf(":");
    if (i > 0 && !linea.startsWith(" ")) {
      datos[linea.slice(0, i).trim()] = linea.slice(i + 1).trim().replace(/^"|"$/g, "");
    }
  }
  return { datos, cuerpo: m[2].trim() };
}

/** Extrae una sección "## Título" (hasta la siguiente sección del mismo nivel). */
function seccion(markdown, titulo) {
  const lineas = markdown.split("\n");
  const inicio = lineas.findIndex((l) => l.replace(/^##\s+/, "").trim() === titulo && l.startsWith("## "));
  if (inicio === -1) return "";
  const resto = lineas.slice(inicio + 1);
  const fin = resto.findIndex((l) => l.startsWith("## "));
  return (fin === -1 ? resto : resto.slice(0, fin)).join("\n").trim();
}

/**
 * @returns {Map<string, {id, nombre, descripcion, cuerpo, anexos: {nombre, contenido}[]}>}
 */
function cargarSkills(dirRecursos = RECURSOS) {
  const dir = path.join(dirRecursos, "skills");
  const skills = new Map();
  for (const id of fs.readdirSync(dir).sort()) {
    const archivoSkill = path.join(dir, id, "SKILL.md");
    if (!fs.existsSync(archivoSkill)) continue;
    const { datos, cuerpo } = parsearFrontmatter(fs.readFileSync(archivoSkill, "utf8"));
    const anexos = fs
      .readdirSync(path.join(dir, id))
      .filter((f) => f.endsWith(".md") && f !== "SKILL.md")
      .sort()
      .map((nombre) => ({ nombre, contenido: fs.readFileSync(path.join(dir, id, nombre), "utf8").trim() }));
    skills.set(id, { id, nombre: datos.name || id, descripcion: datos.description || "", cuerpo, anexos });
  }
  return skills;
}

function cargarAgente(dirRecursos = RECURSOS) {
  const { datos, cuerpo } = parsearFrontmatter(fs.readFileSync(path.join(dirRecursos, "agente.md"), "utf8"));
  return { nombre: datos.name, descripcion: datos.description, cuerpo };
}

module.exports = { cargarSkills, cargarAgente, parsearFrontmatter, seccion, RECURSOS };
