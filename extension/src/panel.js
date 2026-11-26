"use strict";
/** Panel lateral del mentor (webview): chat, botones de acción y contexto. */

const vscode = require("vscode");
const crypto = require("crypto");

class PanelMentor {
  static ID = "mentor.panel";

  /**
   * @param {vscode.Uri} extensionUri
   * @param {(mensaje: object) => void} alRecibir  Mensajes que envía la webview.
   */
  constructor(extensionUri, alRecibir) {
    this.extensionUri = extensionUri;
    this.alRecibir = alRecibir;
    this.vista = undefined;
    this.listo = false;
    this.pendientes = [];
  }

  resolveWebviewView(vista) {
    this.vista = vista;
    this.listo = false;
    const media = vscode.Uri.joinPath(this.extensionUri, "media");
    vista.webview.options = { enableScripts: true, localResourceRoots: [media] };
    vista.webview.html = this.html(vista.webview, media);
    vista.webview.onDidReceiveMessage((mensaje) => {
      if (mensaje.tipo === "listo") {
        this.listo = true;
        this.pendientes.splice(0).forEach((m) => vista.webview.postMessage(m));
      }
      this.alRecibir(mensaje);
    });
    vista.onDidDispose(() => {
      this.vista = undefined;
      this.listo = false;
    });
  }

  /** Envía un mensaje a la webview (o lo guarda hasta que esté lista). */
  publicar(mensaje) {
    if (this.vista && this.listo) this.vista.webview.postMessage(mensaje);
    else this.pendientes.push(mensaje);
  }

  async mostrar() {
    await vscode.commands.executeCommand(`${PanelMentor.ID}.focus`);
  }

  html(webview, media) {
    const nonce = crypto.randomBytes(16).toString("base64");
    const uri = (archivo) => webview.asWebviewUri(vscode.Uri.joinPath(media, archivo));
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; img-src ${webview.cspSource} data:; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link href="${uri("panel.css")}" rel="stylesheet">
<title>Mentor de Código</title>
</head>
<body>
  <header class="cabecera">
    <div class="contexto" id="contexto" title="Archivo que verá el mentor">Abre un archivo de código</div>
    <button class="motor" id="motor" title="Elegir el motor de IA">⚙ <span id="nombre-motor">Motor</span></button>
  </header>
  <section class="aviso-config oculto" id="aviso-config">
    <p><strong>Elige un motor de IA para empezar.</strong> Gemini es gratis con una cuenta de Google; también puedes usar Claude u Ollama (local).</p>
    <button class="primario" data-comando="configurar">Configurar</button>
  </section>
  <nav class="acciones" aria-label="Acciones del mentor">
    <button class="accion destacada" data-accion="comoSigo" title="Ctrl+Alt+M">🧭 ¿Cómo sigo?</button>
    <button class="accion destacada" data-accion="revisar" title="Ctrl+Alt+R">🔍 Revisar todo</button>
    <button class="accion" data-accion="explicar" title="Ctrl+Alt+E">💡 Explicar</button>
    <button class="accion" data-accion="bugs">🐞 Bugs</button>
    <button class="accion" data-accion="seguridad">🔒 Seguridad</button>
    <button class="accion" data-accion="mejorar">✨ Mejorar</button>
    <button class="accion" data-accion="tests">🧪 Tests</button>
    <button class="accion" data-accion="nota">📝 Nota</button>
  </nav>
  <div class="analisis" id="analisis"></div>
  <main class="conversacion" id="conversacion">
    <div class="bienvenida" id="bienvenida">
      <h2>🎓 Tu mentor de programación</h2>
      <p>Escribe código y pídeme ayuda cuando la necesites:</p>
      <ul>
        <li><strong>🧭 ¿Cómo sigo?</strong> mira lo que estás haciendo y te da el siguiente paso.</li>
        <li><strong>💡 Explicar</strong> explica lo que tengas seleccionado.</li>
        <li>Los <strong>subrayados</strong> del editor son problemas detectados al vuelo: haz clic en la bombilla 💡 para que te los explique.</li>
      </ul>
      <p class="tenue">Con el modo tutor activado te doy pistas en lugar de la solución, para que aprendas haciéndolo tú.</p>
    </div>
  </main>
  <form class="entrada" id="formulario">
    <textarea id="pregunta" rows="2" placeholder="Pregúntame algo sobre tu código… (Enter para enviar)"></textarea>
    <div class="botones-entrada">
      <span class="version" id="version"></span>
      <button type="button" class="secundario oculto" id="detener">■ Detener</button>
      <button type="submit" class="primario" id="enviar">Enviar</button>
    </div>
  </form>
  <script nonce="${nonce}" src="${uri("markdown.js")}"></script>
  <script nonce="${nonce}" src="${uri("panel.js")}"></script>
</body>
</html>`;
  }
}

module.exports = { PanelMentor };
