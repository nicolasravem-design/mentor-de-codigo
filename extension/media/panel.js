// Script de la webview del panel del mentor.
(function () {
  "use strict";
  const vscode = acquireVsCodeApi();
  const { renderizar, escapar } = window.MarkdownMentor;

  const $ = (id) => document.getElementById(id);
  const conversacion = $("conversacion");
  const pregunta = $("pregunta");
  const botonDetener = $("detener");
  const botonEnviar = $("enviar");

  const TITULOS = {
    revisar: "🔍 Revisión completa",
    comoSigo: "🧭 ¿Cómo sigo?",
    explicar: "💡 Explicación",
    bugs: "🐞 Bugs",
    seguridad: "🔒 Seguridad",
    mejorar: "✨ Buenas prácticas",
    tests: "🧪 Tests",
    nota: "📝 Evaluación",
    explicarProblema: "🎓 Problema",
    conversacion: "💬 Pregunta",
    diagnostico: "🩺 Prueba de conexión",
  };

  // Estado persistente (sobrevive a recargas de la webview).
  const estado = vscode.getState() || { mensajes: [] };
  const respuestas = new Map(); // id -> { elemento, texto, pendiente }
  let enCurso = 0;

  const guardar = () => vscode.setState({ mensajes: estado.mensajes.slice(-40) });

  function ocultarBienvenida() {
    const b = $("bienvenida");
    if (b) b.remove();
  }

  function desplazar() {
    conversacion.scrollTop = conversacion.scrollHeight;
  }

  function ocupado(si) {
    enCurso = Math.max(0, enCurso + (si ? 1 : -1));
    botonDetener.classList.toggle("oculto", enCurso === 0);
    document.body.classList.toggle("ocupado", enCurso > 0);
  }

  // ---------------------------------------------------- bloques de código
  function decorarCodigo(contenedor, lenguaje) {
    contenedor.querySelectorAll("pre").forEach((pre) => {
      if (pre.querySelector(".herramientas-codigo")) return;
      const codigo = pre.querySelector("code").textContent;
      const leng = pre.dataset.lenguaje || lenguaje || "";
      const barra = document.createElement("div");
      barra.className = "herramientas-codigo";
      [
        ["copiar", "Copiar"],
        ["insertar", "Insertar en el editor"],
        ["nuevoArchivo", "Abrir en archivo nuevo"],
      ].forEach(([operacion, etiqueta]) => {
        const b = document.createElement("button");
        b.textContent = etiqueta;
        b.addEventListener("click", () => vscode.postMessage({ tipo: "codigo", operacion, codigo, lenguaje: leng }));
        barra.appendChild(b);
      });
      pre.prepend(barra);
    });
  }

  // ---------------------------------------------------------- mensajes
  function agregarUsuario(texto) {
    const div = document.createElement("div");
    div.className = "mensaje usuario";
    div.textContent = texto;
    conversacion.appendChild(div);
  }

  function crearRespuesta(id, accion) {
    ocultarBienvenida();
    const div = document.createElement("div");
    div.className = "mensaje mentor";
    div.innerHTML =
      `<div class="titulo-respuesta">${escapar(TITULOS[accion] || "Mentor")}</div>` +
      '<div class="pasos"></div><div class="cuerpo"><span class="pensando">Pensando…</span></div>';
    conversacion.appendChild(div);
    respuestas.set(id, { elemento: div, texto: "", pendiente: false, accion });
    desplazar();
    return respuestas.get(id);
  }

  function pintar(r) {
    r.pendiente = false;
    r.elemento.querySelector(".cuerpo").innerHTML = renderizar(r.texto) || '<span class="pensando">Pensando…</span>';
    desplazar();
  }

  function restaurar() {
    for (const m of estado.mensajes) {
      ocultarBienvenida();
      if (m.tipo === "usuario") agregarUsuario(m.texto);
      else {
        const r = crearRespuesta(`h${Math.random()}`, m.accion);
        r.texto = m.texto;
        pintar(r);
        decorarCodigo(r.elemento, m.lenguaje);
        if (m.error) mostrarError(r, m.error, false, false);
      }
    }
  }

  function mostrarError(r, texto, configurar, conBotones = true) {
    const caja = document.createElement("div");
    caja.className = "error";
    caja.textContent = texto;
    if (conBotones) {
      const botones = document.createElement("div");
      botones.className = "botones-error";
      const boton = (etiqueta, tipo, clase) => {
        const b = document.createElement("button");
        b.className = clase;
        b.textContent = etiqueta;
        b.addEventListener("click", () => vscode.postMessage({ tipo }));
        botones.appendChild(b);
      };
      if (configurar) boton("Configurar", "configurar", "primario");
      if (r.accion !== "diagnostico") boton("🩺 Probar conexión", "probarConexion", configurar ? "secundario" : "primario");
      if (botones.children.length) caja.appendChild(botones);
    }
    r.elemento.appendChild(caja);
    const pensando = r.elemento.querySelector(".pensando");
    if (pensando) pensando.remove();
  }

  window.addEventListener("message", ({ data: m }) => {
    switch (m.tipo) {
      case "estado":
        $("nombre-motor").textContent = m.modelo ? `${m.motor} · ${m.modelo}` : m.motor;
        $("aviso-config").classList.toggle("oculto", m.configurado);
        if (m.version) $("version").textContent = `Mentor de Código v${m.version}`;
        break;
      case "contexto": {
        const c = m.contexto;
        $("contexto").textContent = c
          ? `📄 ${c.archivo} · línea ${c.linea}${c.lineasSeleccionadas ? ` · ${c.lineasSeleccionadas} líneas seleccionadas` : ""}`
          : "Abre un archivo de código";
        const a = m.analisis || { seguridad: 0, calidad: 0 };
        const analisis = $("analisis");
        analisis.textContent =
          c && a.seguridad + a.calidad
            ? `Análisis en vivo: ${a.seguridad ? `🔒 ${a.seguridad} de seguridad` : ""}${a.seguridad && a.calidad ? " · " : ""}${a.calidad ? `✨ ${a.calidad} de calidad` : ""} (subrayados en el editor)`
            : "";
        break;
      }
      case "inicio":
        ocultarBienvenida();
        if (m.pregunta) {
          agregarUsuario(m.pregunta);
          estado.mensajes.push({ tipo: "usuario", texto: m.pregunta });
        }
        crearRespuesta(m.id, m.accion);
        ocupado(true);
        break;
      case "paso": {
        const r = respuestas.get(m.id);
        if (!r) break;
        const p = document.createElement("div");
        p.className = "paso";
        p.textContent = m.texto;
        r.elemento.querySelector(".pasos").appendChild(p);
        desplazar();
        break;
      }
      case "fragmento": {
        const r = respuestas.get(m.id);
        if (!r) break;
        r.texto += m.texto;
        if (!r.pendiente) {
          r.pendiente = true;
          // Si la respuesta termina antes de este frame, «fin» ya la habrá pintado (y decorado).
          requestAnimationFrame(() => r.pendiente && pintar(r));
        }
        break;
      }
      case "fin": {
        const r = respuestas.get(m.id);
        if (!r) break;
        pintar(r);
        decorarCodigo(r.elemento, m.lenguaje);
        if (m.error) mostrarError(r, m.error, m.configurar);
        else if (m.aviso) mostrarError(r, m.aviso, false, false);
        else if (!r.texto.trim()) mostrarError(r, "La IA no ha devuelto ninguna respuesta. Inténtalo de nuevo.", false);
        estado.mensajes.push({ tipo: "mentor", accion: r.accion, texto: r.texto, error: m.error || m.aviso, lenguaje: m.lenguaje });
        guardar();
        ocupado(false);
        break;
      }
      case "limpiar":
        estado.mensajes = [];
        guardar();
        respuestas.clear();
        conversacion.innerHTML = "";
        break;
    }
  });

  // ------------------------------------------------------------ eventos UI
  document.querySelectorAll("[data-accion]").forEach((b) =>
    b.addEventListener("click", () => vscode.postMessage({ tipo: "accion", accion: b.dataset.accion })),
  );
  document.querySelectorAll("[data-comando]").forEach((b) =>
    b.addEventListener("click", () => vscode.postMessage({ tipo: b.dataset.comando })),
  );
  $("motor").addEventListener("click", () => vscode.postMessage({ tipo: "configurar" }));
  botonDetener.addEventListener("click", () => vscode.postMessage({ tipo: "detener" }));

  function enviar() {
    const texto = pregunta.value.trim();
    if (!texto) return;
    vscode.postMessage({ tipo: "pregunta", texto });
    pregunta.value = "";
  }
  $("formulario").addEventListener("submit", (e) => {
    e.preventDefault();
    enviar();
  });
  pregunta.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      enviar();
    }
  });
  botonEnviar.title = "Enter para enviar · Shift+Enter para una línea nueva";

  restaurar();
  vscode.postMessage({ tipo: "listo" });
})();
