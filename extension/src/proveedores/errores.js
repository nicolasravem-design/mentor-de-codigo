"use strict";

/** Error con un mensaje pensado para mostrárselo al estudiante tal cual. */
class ErrorMentor extends Error {
  constructor(mensaje, { causa, accionConfigurar = false } = {}) {
    super(mensaje);
    this.name = "ErrorMentor";
    this.causa = causa;
    this.accionConfigurar = accionConfigurar;
  }
}

/** El estudiante ha pulsado «Detener». */
class Cancelado extends Error {
  constructor() {
    super("Respuesta detenida.");
    this.name = "Cancelado";
  }
}

const esCancelacion = (e) => e && (e.name === "AbortError" || e.name === "Cancelado" || e.name === "APIUserAbortError");

/** Traduce una respuesta HTTP fallida de Gemini u Ollama a un mensaje claro. */
async function errorHttp(servicio, respuesta, { modelo } = {}) {
  let detalle = "";
  try {
    const datos = await respuesta.json();
    detalle = (datos.error && (datos.error.message || datos.error)) || JSON.stringify(datos);
  } catch {
    detalle = respuesta.statusText;
  }
  const s = respuesta.status;
  if (s === 400 && /api key/i.test(String(detalle))) {
    return new ErrorMentor(`La API key de ${servicio} no es válida. Vuelve a configurarla.`, { accionConfigurar: true });
  }
  if (s === 401 || s === 403) {
    return new ErrorMentor(`La API key de ${servicio} no es válida o no tiene permiso (${s}). Vuelve a configurarla.`, { accionConfigurar: true });
  }
  if (s === 404) {
    return new ErrorMentor(`${servicio} no encuentra el modelo «${modelo}». Revisa el nombre del modelo en los ajustes. Detalle: ${detalle}`);
  }
  if (s === 429) {
    return new ErrorMentor(
      `Has alcanzado el límite de uso de ${servicio} (en los planes gratuitos hay un máximo de peticiones por ` +
        "minuto y por día). Espera un poco y vuelve a intentarlo.",
    );
  }
  if (s >= 500) return new ErrorMentor(`${servicio} no está disponible ahora mismo (${s}). Inténtalo de nuevo en unos minutos.`);
  return new ErrorMentor(`${servicio} ha rechazado la petición (${s}): ${detalle}`);
}

module.exports = { ErrorMentor, Cancelado, esCancelacion, errorHttp };
