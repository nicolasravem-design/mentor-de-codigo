"use strict";
/**
 * Análisis en vivo: mientras el estudiante escribe, subraya los problemas de seguridad y de
 * calidad (sin IA, sin conexión) y ofrece una bombilla para pedirle al mentor que los explique.
 */

const vscode = require("vscode");
const { escanearTexto } = require("./analisis/seguridad");
const { analizarMetricas } = require("./analisis/metricas");
const { FUENTE_MENTOR } = require("./contexto");

const ESPERA_MS = 700;
const ESQUEMAS = new Set(["file", "untitled"]);
const NO_CODIGO = new Set(["plaintext", "markdown", "log", "scminput", "git-commit", "output"]);

function esAnalizable(doc) {
  return ESQUEMAS.has(doc.uri.scheme) && !NO_CODIGO.has(doc.languageId) && doc.lineCount < 20000;
}

/** Convierte los resultados del análisis en diagnósticos de VS Code (funciones puras aparte). */
function crearDiagnosticos(doc) {
  const texto = doc.getText();
  const diagnosticos = [];

  for (const h of escanearTexto(texto)) {
    const linea = doc.lineAt(h.linea - 1);
    const rango = new vscode.Range(h.linea - 1, h.columnaInicio, h.linea - 1, Math.min(h.columnaFin, linea.text.length));
    const d = new vscode.Diagnostic(
      rango,
      `🔒 ${h.titulo}. ${h.recomendacion}`,
      h.gravedad === "BAJA" ? vscode.DiagnosticSeverity.Information : vscode.DiagnosticSeverity.Warning,
    );
    d.source = FUENTE_MENTOR;
    d.code = `${h.id} · ${h.owasp}`;
    diagnosticos.push(d);
  }

  const metricas = analizarMetricas(texto, doc.languageId);
  for (const f of metricas.funciones) {
    if (!f.avisos.length) continue;
    const linea = doc.lineAt(f.linea - 1);
    const inicio = Math.max(0, linea.text.indexOf(f.nombre));
    const rango = new vscode.Range(f.linea - 1, inicio, f.linea - 1, inicio + f.nombre.length);
    const d = new vscode.Diagnostic(rango, `✨ «${f.nombre}»: ${f.avisos.join("; ")}.`, vscode.DiagnosticSeverity.Information);
    d.source = FUENTE_MENTOR;
    d.code = "calidad";
    diagnosticos.push(d);
  }
  return diagnosticos;
}

class AnalisisEnVivo {
  constructor() {
    this.coleccion = vscode.languages.createDiagnosticCollection("mentor-de-codigo");
    this.barra = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    this.barra.command = "mentor.abrirPanel";
    this.temporizadores = new Map();
    this.alCambiarResumen = () => {};
  }

  get habilitado() {
    return vscode.workspace.getConfiguration("mentor").get("analisisEnVivo", true);
  }

  activar(context) {
    context.subscriptions.push(
      this.coleccion,
      this.barra,
      vscode.workspace.onDidOpenTextDocument((doc) => this.programar(doc, 0)),
      vscode.workspace.onDidChangeTextDocument((e) => this.programar(e.document, ESPERA_MS)),
      vscode.workspace.onDidCloseTextDocument((doc) => this.coleccion.delete(doc.uri)),
      vscode.window.onDidChangeActiveTextEditor(() => this.actualizarBarra()),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration("mentor.analisisEnVivo")) this.reanalizarTodo();
      }),
      vscode.languages.registerCodeActionsProvider({ scheme: "*" }, new AccionesMentor(), {
        providedCodeActionKinds: [vscode.CodeActionKind.QuickFix],
      }),
    );
    this.reanalizarTodo();
  }

  programar(doc, espera) {
    const clave = doc.uri.toString();
    clearTimeout(this.temporizadores.get(clave));
    this.temporizadores.set(clave, setTimeout(() => this.analizar(doc), espera));
  }

  analizar(doc) {
    if (doc.isClosed) return;
    if (!this.habilitado || !esAnalizable(doc)) {
      this.coleccion.delete(doc.uri);
    } else {
      try {
        this.coleccion.set(doc.uri, crearDiagnosticos(doc));
      } catch (e) {
        console.error("[Mentor] Error en el análisis en vivo:", e);
      }
    }
    this.actualizarBarra();
  }

  reanalizarTodo() {
    this.coleccion.clear();
    for (const doc of vscode.workspace.textDocuments) this.analizar(doc);
    this.actualizarBarra();
  }

  /** Cuenta los avisos del archivo activo. */
  resumen(doc) {
    const diags = doc ? this.coleccion.get(doc.uri) || [] : [];
    return {
      seguridad: diags.filter((d) => d.message.startsWith("🔒")).length,
      calidad: diags.filter((d) => d.message.startsWith("✨")).length,
    };
  }

  actualizarBarra() {
    const editor = vscode.window.activeTextEditor;
    const r = this.resumen(editor && editor.document);
    const total = r.seguridad + r.calidad;
    this.barra.text = total ? `$(mortar-board) Mentor: ${total}` : "$(mortar-board) Mentor";
    this.barra.tooltip = this.habilitado
      ? `Mentor de Código · ${r.seguridad} avisos de seguridad y ${r.calidad} de calidad en este archivo.\nClic para abrir el panel.`
      : "Mentor de Código (análisis en vivo desactivado). Clic para abrir el panel.";
    this.barra.show();
    this.alCambiarResumen(r);
  }
}

/** Bombilla: «Mentor: explícame este problema» sobre cualquier diagnóstico. */
class AccionesMentor {
  provideCodeActions(doc, _rango, contexto) {
    return contexto.diagnostics.slice(0, 3).map((d) => {
      const esNuestro = d.source === FUENTE_MENTOR;
      const accion = new vscode.CodeAction(
        esNuestro ? "🎓 Mentor: explícame este problema" : "🎓 Mentor: ayúdame con este error",
        vscode.CodeActionKind.QuickFix,
      );
      accion.diagnostics = [d];
      accion.command = {
        command: "mentor.explicarProblema",
        title: accion.title,
        arguments: [{ uri: doc.uri.toString(), linea: d.range.start.line + 1, mensaje: d.message, fuente: d.source }],
      };
      return accion;
    });
  }
}

module.exports = { AnalisisEnVivo, AccionesMentor, crearDiagnosticos };
