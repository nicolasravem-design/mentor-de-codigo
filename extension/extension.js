"use strict";
/**
 * Mentor de Código IA · extensión de VS Code.
 * Conecta el editor (contexto, análisis en vivo, comandos) con el agente y el panel lateral.
 */

const vscode = require("vscode");
const path = require("path");
const { Agente } = require("./src/agente");
const { RegistroEdiciones, recopilarContexto, resumenContexto } = require("./src/contexto");
const { AnalisisEnVivo } = require("./src/diagnosticos");
const { PanelMentor } = require("./src/panel");
const { crearProveedor, PROVEEDORES } = require("./src/proveedores");
const { ErrorMentor, esCancelacion } = require("./src/proveedores/errores");

const CLAVE_SECRETA = (proveedor) => `mentor.apiKey.${proveedor}`;
const INTERVALO_CONSEJO_MS = 2 * 60 * 1000;

const COMANDOS_ACCION = {
  "mentor.revisarArchivo": "revisar",
  "mentor.comoSigo": "comoSigo",
  "mentor.explicar": "explicar",
  "mentor.buscarBugs": "bugs",
  "mentor.revisarSeguridad": "seguridad",
  "mentor.mejorar": "mejorar",
  "mentor.generarTests": "tests",
  "mentor.ponerNota": "nota",
};

function leerConfiguracion() {
  const c = vscode.workspace.getConfiguration("mentor");
  return {
    proveedor: c.get("proveedor", "gemini"),
    gemini: {
      modelo: c.get("gemini.modelo", "gemini-flash-latest"),
      modeloRespaldo: c.get("gemini.modeloRespaldo", "gemini-flash-lite-latest"),
    },
    claude: { modelo: c.get("claude.modelo", "claude-opus-5-5"), esfuerzo: c.get("claude.esfuerzo", "medium") },
    ollama: { modelo: c.get("ollama.modelo", "qwen2.5-coder:7b"), url: c.get("ollama.url", "http://localhost:11434") },
    nivel: c.get("nivel", "automatico"),
    modoTutor: c.get("modoTutor", true),
    consejoAlGuardar: c.get("consejoAlGuardar", false),
  };
}

function modeloDe(config) {
  return config[config.proveedor] ? config[config.proveedor].modelo : "";
}

function activate(context) {
  const registro = new RegistroEdiciones();
  const analisis = new AnalisisEnVivo();
  let ultimoEditor = vscode.window.activeTextEditor;
  let enCurso = null; // { controlador: AbortController }
  let proveedorDePrueba = null; // los tests de integración inyectan aquí un proveedor falso
  let ultimoConsejo = 0;
  let contadorRespuestas = 0;

  const agente = new Agente({
    dirRecursos: path.join(context.extensionPath, "recursos"),
    obtenerConfig: () => {
      const c = leerConfiguracion();
      return { nivel: c.nivel, modoTutor: c.modoTutor };
    },
    obtenerProveedor: async () =>
      proveedorDePrueba || crearProveedor(leerConfiguracion(), (p) => context.secrets.get(CLAVE_SECRETA(p))),
  });

  // ------------------------------------------------------------------ panel
  const panel = new PanelMentor(context.extensionUri, (mensaje) => recibirDelPanel(mensaje));
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(PanelMentor.ID, panel, { webviewOptions: { retainContextWhenHidden: true } }),
  );

  async function enviarEstado() {
    const config = leerConfiguracion();
    const info = PROVEEDORES[config.proveedor] || {};
    const configurado = !info.necesitaClave || Boolean(await context.secrets.get(CLAVE_SECRETA(config.proveedor)));
    panel.publicar({
      tipo: "estado",
      motor: info.etiqueta || config.proveedor,
      modelo: modeloDe(config),
      configurado: configurado || Boolean(proveedorDePrueba),
      version: context.extension.packageJSON.version,
    });
  }

  /** Comprueba paso a paso que el motor de IA responde y explica qué falla. */
  async function probarConexion() {
    const id = `r${++contadorRespuestas}`;
    await panel.mostrar();
    panel.publicar({ tipo: "inicio", id, accion: "diagnostico" });
    const paso = (texto) => panel.publicar({ tipo: "paso", id, texto });
    const config = leerConfiguracion();
    const lineas = [`**Versión del Mentor:** ${context.extension.packageJSON.version}`, `**Motor:** ${PROVEEDORES[config.proveedor].etiqueta} · modelo \`${modeloDe(config)}\``];
    try {
      const proveedor = proveedorDePrueba || (await crearProveedor(config, (p) => context.secrets.get(CLAVE_SECRETA(p))));
      lineas.push("✅ La API key está configurada.");
      if (typeof proveedor.listarModelos === "function") {
        paso("🔎 Pido a Google la lista de modelos…");
        const modelos = await proveedor.listarModelos();
        lineas.push(`✅ La API key es válida: tienes ${modelos.length} modelos disponibles.`);
        const flash = modelos.filter((m) => /flash/.test(m)).slice(0, 8);
        if (flash.length) lineas.push(`Modelos Flash disponibles: ${flash.map((m) => `\`${m}\``).join(", ")}`);
      }
      paso("💬 Envío un mensaje de prueba…");
      const inicio = Date.now();
      const texto = await proveedor.generar({
        sistema: "Eres una prueba de conexión. Responde únicamente con la palabra: OK",
        mensajes: [{ rol: "usuario", texto: "¿Me oyes?" }],
        alPaso: paso,
      });
      const usado = proveedor.modeloUsado || proveedor.modelo;
      lineas.push(`✅ **El motor responde** (${((Date.now() - inicio) / 1000).toFixed(1)} s, modelo \`${usado}\`): «${texto.trim().slice(0, 40)}»`);
      if (usado !== proveedor.modelo) {
        lineas.push(`💡 Tu modelo configurado no respondía y ha funcionado \`${usado}\`. Puedes ponerlo en el ajuste **mentor.gemini.modelo**.`);
      }
      lineas.push("\nTodo correcto: ya puedes usar el mentor.");
      panel.publicar({ tipo: "fragmento", id, texto: lineas.join("\n\n") });
      panel.publicar({ tipo: "fin", id });
    } catch (e) {
      panel.publicar({ tipo: "fragmento", id, texto: lineas.join("\n\n") });
      const mensaje = e instanceof ErrorMentor ? e.message : `Error inesperado: ${e.message}`;
      panel.publicar({ tipo: "fin", id, error: `❌ ${mensaje}`, configurar: Boolean(e.accionConfigurar) });
    }
  }

  function enviarContexto() {
    panel.publicar({ tipo: "contexto", contexto: resumenContexto(ultimoEditor), analisis: analisis.resumen(ultimoEditor && ultimoEditor.document) });
  }

  // -------------------------------------------------------- ejecutar acciones
  async function ejecutarAccion(accion, { pregunta, foco, silencioso = false } = {}) {
    if (enCurso) enCurso.controlador.abort();
    const controlador = new AbortController();
    const actual = { controlador };
    enCurso = actual;

    const id = `r${++contadorRespuestas}`;
    if (!silencioso) await panel.mostrar();
    panel.publicar({ tipo: "inicio", id, accion: accion || "conversacion", pregunta });

    try {
      const editor = vscode.window.activeTextEditor || ultimoEditor;
      const contexto = await recopilarContexto(editor, registro, { foco });
      const resultado = await agente.ejecutar({
        accion,
        pregunta,
        contexto,
        signal: controlador.signal,
        alPaso: (texto) => panel.publicar({ tipo: "paso", id, texto }),
        alTexto: (texto) => panel.publicar({ tipo: "fragmento", id, texto }),
      });
      panel.publicar({ tipo: "fin", id, lenguaje: contexto.archivo && contexto.archivo.lenguaje });
      return resultado;
    } catch (e) {
      if (esCancelacion(e) || controlador.signal.aborted) {
        panel.publicar({ tipo: "fin", id, aviso: "Respuesta detenida." });
      } else if (e instanceof ErrorMentor) {
        panel.publicar({ tipo: "fin", id, error: e.message, configurar: e.accionConfigurar });
      } else {
        console.error("[Mentor]", e);
        panel.publicar({ tipo: "fin", id, error: `Error inesperado: ${e.message}` });
      }
      return undefined;
    } finally {
      if (enCurso === actual) enCurso = null;
    }
  }

  // ----------------------------------------------- mensajes desde el panel
  async function recibirDelPanel(mensaje) {
    switch (mensaje.tipo) {
      case "listo":
        await enviarEstado();
        enviarContexto();
        break;
      case "accion":
        await ejecutarAccion(mensaje.accion);
        break;
      case "pregunta":
        await ejecutarAccion(undefined, { pregunta: mensaje.texto });
        break;
      case "detener":
        if (enCurso) enCurso.controlador.abort();
        break;
      case "configurar":
        await vscode.commands.executeCommand("mentor.configurar");
        break;
      case "probarConexion":
        await probarConexion();
        break;
      case "nuevaConversacion":
        agente.nuevaConversacion();
        break;
      case "codigo":
        await operarConCodigo(mensaje);
        break;
      default:
        break;
    }
  }

  async function operarConCodigo({ operacion, codigo, lenguaje }) {
    if (operacion === "copiar") {
      await vscode.env.clipboard.writeText(codigo);
      vscode.window.setStatusBarMessage("$(check) Código copiado", 2000);
    } else if (operacion === "insertar") {
      const editor = vscode.window.activeTextEditor || ultimoEditor;
      if (!editor) return vscode.window.showWarningMessage("Abre un archivo para insertar el código.");
      await editor.edit((e) => e.replace(editor.selection, codigo));
      await vscode.window.showTextDocument(editor.document, editor.viewColumn);
    } else if (operacion === "nuevoArchivo") {
      const doc = await vscode.workspace.openTextDocument({ content: codigo, language: lenguaje || undefined });
      await vscode.window.showTextDocument(doc, { preview: false });
    }
    return undefined;
  }

  // -------------------------------------------------------------- comandos
  async function configurar() {
    const actual = leerConfiguracion().proveedor;
    const elegido = await vscode.window.showQuickPick(
      Object.entries(PROVEEDORES).map(([id, p]) => ({
        id,
        label: p.etiqueta,
        description: id === actual ? "(actual)" : "",
        detail: p.detalle,
      })),
      { title: "Mentor de Código · Elige el motor de IA", placeHolder: "¿Qué IA quieres que use el mentor?" },
    );
    if (!elegido) return;
    await vscode.workspace.getConfiguration("mentor").update("proveedor", elegido.id, vscode.ConfigurationTarget.Global);
    const info = PROVEEDORES[elegido.id];

    if (info.necesitaClave) {
      const abrir = "Conseguir una API key";
      vscode.window
        .showInformationMessage(`Necesitas una API key de ${info.etiqueta}.`, abrir)
        .then((r) => r === abrir && vscode.env.openExternal(vscode.Uri.parse(info.urlClave)));
      const clave = await vscode.window.showInputBox({
        title: `API key de ${info.etiqueta}`,
        prompt: `Pega tu API key. Se guarda cifrada en el almacén de secretos de VS Code (nunca en los ajustes). Consíguela en ${info.urlClave}`,
        password: true,
        ignoreFocusOut: true,
        placeHolder: "Pega aquí tu API key",
      });
      if (clave && clave.trim()) {
        await context.secrets.store(CLAVE_SECRETA(elegido.id), clave.trim());
        vscode.window.showInformationMessage(`✅ ${info.etiqueta} configurado. ¡Ya puedes usar el mentor!`);
      }
    } else {
      const modelo = await vscode.window.showInputBox({
        title: "Modelo de Ollama",
        prompt: "Nombre del modelo (descárgalo antes con «ollama pull <modelo>»).",
        value: leerConfiguracion().ollama.modelo,
        ignoreFocusOut: true,
      });
      if (modelo) await vscode.workspace.getConfiguration("mentor").update("ollama.modelo", modelo, vscode.ConfigurationTarget.Global);
      vscode.window.showInformationMessage(`Asegúrate de tener Ollama abierto y el modelo descargado: ollama pull ${modelo || "qwen2.5-coder:7b"}`);
    }
    await enviarEstado();
  }

  /**
   * Enlaces desde la web: vscode://nicolasravem-design.mentor-de-codigo/<ruta>
   * Solo se aceptan estas rutas fijas; cualquier otra cosa abre el panel.
   */
  async function abrirDesdeEnlace(ruta) {
    const destino = String(ruta || "").replace(/^\/+|\/+$/g, "").toLowerCase();
    if (destino === "configurar") return configurar();
    if (destino === "probar") return probarConexion();
    return panel.mostrar();
  }
  context.subscriptions.push(vscode.window.registerUriHandler({ handleUri: (uri) => abrirDesdeEnlace(uri.path) }));

  for (const [comando, accion] of Object.entries(COMANDOS_ACCION)) {
    context.subscriptions.push(vscode.commands.registerCommand(comando, () => ejecutarAccion(accion)));
  }
  context.subscriptions.push(
    vscode.commands.registerCommand("mentor.abrirPanel", () => panel.mostrar()),
    vscode.commands.registerCommand("mentor.configurar", configurar),
    vscode.commands.registerCommand("mentor.probarConexion", probarConexion),
    vscode.commands.registerCommand("mentor.nuevaConversacion", () => {
      agente.nuevaConversacion();
      panel.publicar({ tipo: "limpiar" });
    }),
    vscode.commands.registerCommand("mentor.explicarProblema", async (info) => {
      if (info && info.uri) {
        const doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(info.uri));
        const editor = await vscode.window.showTextDocument(doc);
        const pos = new vscode.Position(info.linea - 1, 0);
        editor.selection = new vscode.Selection(pos, pos);
      }
      return ejecutarAccion("explicarProblema", {
        pregunta: info ? `¿Qué significa el problema de la línea ${info.linea}: «${info.mensaje}»?` : undefined,
        foco: info,
      });
    }),
  );

  // ------------------------------------------------------------- eventos
  analisis.alCambiarResumen = () => enviarContexto();
  analisis.activar(context);

  let temporizadorContexto;
  const contextoDiferido = () => {
    clearTimeout(temporizadorContexto);
    temporizadorContexto = setTimeout(enviarContexto, 250);
  };

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) ultimoEditor = editor;
      contextoDiferido();
    }),
    vscode.window.onDidChangeTextEditorSelection((e) => {
      if (e.textEditor === vscode.window.activeTextEditor) ultimoEditor = e.textEditor;
      contextoDiferido();
    }),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.contentChanges.length) registro.registrar(e);
    }),
    vscode.workspace.onDidCloseTextDocument((doc) => registro.olvidar(doc)),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("mentor")) enviarEstado();
    }),
    context.secrets.onDidChange(() => enviarEstado()),
    vscode.workspace.onDidSaveTextDocument((doc) => {
      const editor = vscode.window.activeTextEditor;
      if (!leerConfiguracion().consejoAlGuardar || !editor || editor.document !== doc || enCurso) return;
      if (Date.now() - ultimoConsejo < INTERVALO_CONSEJO_MS) return;
      ultimoConsejo = Date.now();
      vscode.window.setStatusBarMessage("$(mortar-board) El mentor está preparando un consejo…", 4000);
      ejecutarAccion("comoSigo", { silencioso: true });
    }),
  );

  // API usada por los tests de integración.
  return {
    agente,
    ejecutarAccion,
    probarConexion,
    abrirDesdeEnlace,
    usarProveedor(proveedor) {
      proveedorDePrueba = proveedor;
    },
  };
}

function deactivate() {}

module.exports = { activate, deactivate };
