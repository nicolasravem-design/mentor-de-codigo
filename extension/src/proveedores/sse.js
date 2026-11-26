"use strict";

/** Recorre un cuerpo de respuesta en streaming línea a línea. */
async function* leerLineas(cuerpo) {
  const decodificador = new TextDecoder("utf-8");
  let pendiente = "";
  for await (const trozo of cuerpo) {
    pendiente += typeof trozo === "string" ? trozo : decodificador.decode(trozo, { stream: true });
    let salto;
    while ((salto = pendiente.indexOf("\n")) !== -1) {
      yield pendiente.slice(0, salto).replace(/\r$/, "");
      pendiente = pendiente.slice(salto + 1);
    }
  }
  pendiente += decodificador.decode();
  if (pendiente) yield pendiente.replace(/\r$/, "");
}

/** Server-Sent Events: devuelve el contenido de cada línea «data: ...». */
async function* leerSSE(cuerpo) {
  for await (const linea of leerLineas(cuerpo)) {
    if (linea.startsWith("data:")) {
      const datos = linea.slice(5).trim();
      if (datos && datos !== "[DONE]") yield datos;
    }
  }
}

module.exports = { leerLineas, leerSSE };
