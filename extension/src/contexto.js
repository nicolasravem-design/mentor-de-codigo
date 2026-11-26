"use strict";
/**
 * Recoge el contexto del editor: qué está haciendo el estudiante ahora mismo.
 * Es la «percepción» del agente.
 */

const path = require("path");
const vscode = require("vscode");

/**
 * Ruta para mostrar y enviar a la IA: relativa a la carpeta abierta o, si el archivo está fuera
 * de ella, solo su nombre (así no se envía la ruta completa, que incluye el usuario del equipo).
 */
function rutaVisible(doc) {
  if (doc.isUntitled) return doc.fileName;
  const relativa = vscode.workspace.asRelativePath(doc.uri, false);
  return path.isAbsolute(relativa) ? path.basename(relativa) : relativa;
}

const IGNORAR = "**/{node_modules,.git,venv,.venv,env,dist,build,out,__pycache__,.pytest_cache,coverage,.vscode-test}/**";
const FUENTE_MENTOR = "Mentor de Código";
const GRAVEDADES = ["error", "aviso", "info", "sugerencia"];

/** Recuerda las últimas líneas que ha editado el estudiante en cada archivo. */
class RegistroEdiciones {
  constructor(maximo = 40) {
    this.maximo = maximo;
    this.porArchivo = new Map();
  }

  registrar(evento) {
    const clave = evento.document.uri.toString();
    const lista = this.porArchivo.get(clave) || [];
    for (const cambio of evento.contentChanges) {
      lista.push({ linea: cambio.range.start.line + 1, momento: Date.now() });
    }
    this.porArchivo.set(clave, lista.slice(-this.maximo));
  }

  /** Últimas líneas editadas (sin repetir), con su texto actual. */
  recientes(documento, cantidad = 8) {
    const lista = this.porArchivo.get(documento.uri.toString()) || [];
    const vistas = new Set();
    const resultado = [];
    for (let i = lista.length - 1; i >= 0 && resultado.length < cantidad; i--) {
      const { linea, momento } = lista[i];
      if (vistas.has(linea) || linea > documento.lineCount) continue;
      vistas.add(linea);
      const texto = documento.lineAt(linea - 1).text;
      if (!texto.trim()) continue;
      resultado.push({ linea, texto, haceSegundos: Math.round((Date.now() - momento) / 1000) });
    }
    return resultado;
  }

  olvidar(documento) {
    this.porArchivo.delete(documento.uri.toString());
  }
}

/** Busca la función o método más interno que contiene la posición. */
function funcionEn(simbolos, posicion) {
  const tipos = new Set([vscode.SymbolKind.Function, vscode.SymbolKind.Method, vscode.SymbolKind.Constructor]);
  let encontrada;
  const recorrer = (lista) => {
    for (const s of lista || []) {
      if (!s.range || !s.range.contains(posicion)) continue;
      if (tipos.has(s.kind)) encontrada = s.name;
      recorrer(s.children);
    }
  };
  recorrer(simbolos);
  return encontrada;
}

/**
 * @param {vscode.TextEditor} editor
 * @param {RegistroEdiciones} registro
 * @param {{foco?: {linea, mensaje, fuente}}} [extra]
 */
async function recopilarContexto(editor, registro, extra = {}) {
  if (!editor) return { archivo: null };
  const doc = editor.document;
  const sel = editor.selection;

  let funcionActual;
  try {
    const simbolos = await Promise.race([
      vscode.commands.executeCommand("vscode.executeDocumentSymbolProvider", doc.uri),
      new Promise((resolver) => setTimeout(() => resolver(undefined), 1500)),
    ]);
    funcionActual = funcionEn(simbolos, sel.active);
  } catch {
    funcionActual = undefined;
  }

  const diagnosticos = vscode.languages
    .getDiagnostics(doc.uri)
    .filter((d) => d.source !== FUENTE_MENTOR)
    .slice(0, 25)
    .map((d) => ({ linea: d.range.start.line + 1, gravedad: GRAVEDADES[d.severity], fuente: d.source, mensaje: d.message }));

  let proyecto = [];
  try {
    const archivos = await vscode.workspace.findFiles("**/*.{py,js,jsx,ts,tsx,java,cs,php,go,c,cpp,h,kt,rs,html,css,sql,md}", IGNORAR, 80);
    proyecto = archivos.map((u) => vscode.workspace.asRelativePath(u)).sort();
  } catch {
    proyecto = [];
  }

  return {
    archivo: {
      ruta: rutaVisible(doc),
      lenguaje: doc.languageId,
      texto: doc.getText(),
      sinGuardar: doc.isDirty,
    },
    cursor: { linea: sel.active.line + 1, columna: sel.active.character + 1 },
    seleccion: sel.isEmpty ? null : { desde: sel.start.line + 1, hasta: sel.end.line + 1, texto: doc.getText(sel) },
    funcionActual,
    ediciones: registro ? registro.recientes(doc) : [],
    diagnosticos,
    proyecto,
    foco: extra.foco,
  };
}

/** Resumen corto para la barra de contexto del panel. */
function resumenContexto(editor) {
  if (!editor) return null;
  const doc = editor.document;
  const sel = editor.selection;
  return {
    archivo: rutaVisible(doc),
    lenguaje: doc.languageId,
    linea: sel.active.line + 1,
    lineasSeleccionadas: sel.isEmpty ? 0 : sel.end.line - sel.start.line + 1,
  };
}

module.exports = { RegistroEdiciones, recopilarContexto, resumenContexto, FUENTE_MENTOR };
