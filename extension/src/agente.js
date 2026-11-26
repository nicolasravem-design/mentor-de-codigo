"use strict";
/**
 * El agente Mentor de Código. En cada petición sigue un ciclo:
 *
 *   1. Percibir  → recibe el contexto del editor (archivo, cursor, selección, ediciones, errores).
 *   2. Decidir   → el router elige qué skills y qué herramientas necesita.
 *   3. Actuar    → ejecuta las herramientas locales (escáner de seguridad, métricas).
 *   4. Razonar   → construye el prompt con las skills activas y consulta al modelo de IA.
 *   5. Recordar  → guarda la conversación para poder hacer preguntas de seguimiento.
 *
 * Informa de cada paso con `alPaso` para que el estudiante vea qué está haciendo.
 */

const { decidir } = require("./router");
const { construirSistema, construirMensaje, resumenParaHistorial } = require("./prompts");
const { escanearTexto, resumir } = require("./analisis/seguridad");
const { analizarMetricas } = require("./analisis/metricas");
const { cargarSkills, cargarAgente } = require("./skills");
const { ErrorMentor } = require("./proveedores/errores");

const TURNOS_EN_MEMORIA = 6;

const HERRAMIENTAS = {
  seguridad: {
    nombre: "Escáner de seguridad",
    ejecutar: (contexto) => escanearTexto(contexto.archivo.texto),
    describir: (r) => {
      const c = resumir(r);
      return `${r.length} hallazgos (alta: ${c.ALTA}, media: ${c.MEDIA}, baja: ${c.BAJA})`;
    },
  },
  metricas: {
    nombre: "Métricas de calidad",
    ejecutar: (contexto) => analizarMetricas(contexto.archivo.texto, contexto.archivo.lenguaje),
    describir: (r) =>
      r.soportado
        ? `${r.funciones.length} funciones, ${r.funciones.filter((f) => f.avisos.length).length} con avisos`
        : `no disponible para ${r.lenguaje}`,
  },
};

class Agente {
  /**
   * @param {object} opciones
   * @param {() => Promise<object>} opciones.obtenerProveedor  Devuelve el proveedor de IA configurado.
   * @param {() => object} [opciones.obtenerConfig]            Devuelve { nivel, modoTutor }.
   * @param {string} [opciones.dirRecursos]                    Carpeta con agente.md y skills/.
   */
  constructor({ obtenerProveedor, obtenerConfig = () => ({}), dirRecursos } = {}) {
    this.obtenerProveedor = obtenerProveedor;
    this.obtenerConfig = obtenerConfig;
    this.skills = cargarSkills(dirRecursos);
    this.agente = cargarAgente(dirRecursos);
    this.historial = [];
  }

  nuevaConversacion() {
    this.historial = [];
  }

  /**
   * @param {object} peticion
   * @param {string} [peticion.accion]      Acción de un botón (revisar, comoSigo, explicar...).
   * @param {string} [peticion.pregunta]    Texto escrito por el estudiante.
   * @param {object} [peticion.contexto]    Contexto del editor.
   * @param {(texto: string) => void} [peticion.alTexto]  Recibe la respuesta a medida que llega.
   * @param {(paso: string) => void} [peticion.alPaso]    Recibe la traza de lo que hace el agente.
   * @param {AbortSignal} [peticion.signal]
   */
  async ejecutar({ accion, pregunta, contexto, alTexto = () => {}, alPaso = () => {}, signal } = {}) {
    // 2. Decidir
    const plan = decidir({ accion, pregunta });
    if (plan.requiereArchivo && !(contexto && contexto.archivo)) {
      throw new ErrorMentor("Abre un archivo de código en el editor para que pueda ayudarte con él.");
    }
    alPaso(
      plan.skills.length
        ? `🧭 Plan (${plan.motivo}): ${plan.skills.length === 7 ? "las 7 skills" : plan.skills.join(", ")}`
        : "🧭 Plan: responder como mentor (pregunta general)",
    );

    // 3. Actuar: herramientas locales
    const resultados = {};
    for (const id of plan.herramientas) {
      const herramienta = HERRAMIENTAS[id];
      resultados[id] = herramienta.ejecutar(contexto);
      alPaso(`🔧 ${herramienta.nombre}: ${herramienta.describir(resultados[id])}`);
    }

    // 4. Razonar con el modelo
    const proveedor = await this.obtenerProveedor();
    const config = this.obtenerConfig();
    const sistema = construirSistema({ agente: this.agente, skills: this.skills, idsSkills: plan.skills, config });
    const mensaje = construirMensaje({ tarea: plan.tarea, pregunta, contexto, resultados });
    const mensajes = [...this.historial, { rol: "usuario", texto: mensaje }];
    alPaso(`🤖 Consultando a ${proveedor.nombre} (${proveedor.modelo})…`);

    const texto = await proveedor.generar({ sistema, mensajes, signal, alTexto, alPaso });

    // 5. Recordar (sin el contexto completo, para no repetirlo en cada turno)
    this.historial.push(
      { rol: "usuario", texto: resumenParaHistorial({ titulo: plan.titulo, pregunta, contexto }) },
      { rol: "asistente", texto },
    );
    this.historial = this.historial.slice(-TURNOS_EN_MEMORIA * 2);

    return { plan, texto, resultados, sistema, mensaje };
  }
}

module.exports = { Agente, HERRAMIENTAS };
