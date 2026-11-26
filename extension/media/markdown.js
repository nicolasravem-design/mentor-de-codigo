/**
 * Renderizador de Markdown pequeño y seguro para el panel del mentor.
 * Escapa SIEMPRE el HTML del texto: la respuesta de la IA nunca puede inyectar etiquetas.
 * Soporta: títulos, párrafos, negrita/cursiva/tachado, código en línea y en bloque,
 * listas, citas, tablas, separadores y enlaces http(s).
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MarkdownMentor = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escapar = (texto) => String(texto).replace(/[&<>"']/g, (c) => ESCAPES[c]);

  const VALLA = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/;
  const TITULO = /^(#{1,6})\s+(.*)$/;
  const SEPARADOR = /^\s*([-*_])(\s*\1){2,}\s*$/;
  const ELEMENTO = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  const FILA_ALINEACION = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

  function enLinea(texto) {
    const codigos = [];
    let t = texto.replace(/`([^`\n]+)`/g, (_, c) => {
      codigos.push(c);
      return `\u0000${codigos.length - 1}\u0000`;
    });
    t = escapar(t)
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_\n]+)__/g, "<strong>$1</strong>")
      .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>")
      .replace(/(^|[^_\w])_([^_\n]+)_(?!\w)/g, "$1<em>$2</em>")
      .replace(/~~([^~\n]+)~~/g, "<del>$1</del>")
      .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
    return t.replace(/\u0000(\d+)\u0000/g, (_, n) => `<code>${escapar(codigos[Number(n)])}</code>`);
  }

  function celdas(linea) {
    return linea.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  }

  function esTabla(lineas, i) {
    return lineas[i].includes("|") && i + 1 < lineas.length && FILA_ALINEACION.test(lineas[i + 1]);
  }

  function iniciaBloque(lineas, i) {
    const l = lineas[i];
    return VALLA.test(l) || TITULO.test(l) || SEPARADOR.test(l) || ELEMENTO.test(l) || /^\s*>/.test(l) || esTabla(lineas, i);
  }

  function renderizar(markdown) {
    const lineas = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
    let html = "";
    let i = 0;
    while (i < lineas.length) {
      const linea = lineas[i];
      let m;

      if ((m = linea.match(VALLA))) {
        const cierre = m[1];
        const lenguaje = m[2];
        const codigo = [];
        i++;
        while (i < lineas.length && !lineas[i].trim().startsWith(cierre)) codigo.push(lineas[i++]);
        i++;
        html += `<pre data-lenguaje="${escapar(lenguaje)}"><code>${escapar(codigo.join("\n"))}</code></pre>`;
        continue;
      }
      if (!linea.trim()) {
        i++;
        continue;
      }
      if ((m = linea.match(TITULO))) {
        const nivel = Math.min(6, m[1].length + 2);
        html += `<h${nivel}>${enLinea(m[2])}</h${nivel}>`;
        i++;
        continue;
      }
      if (SEPARADOR.test(linea)) {
        html += "<hr>";
        i++;
        continue;
      }
      if (esTabla(lineas, i)) {
        const cabecera = celdas(linea);
        i += 2;
        const filas = [];
        while (i < lineas.length && lineas[i].includes("|") && lineas[i].trim()) filas.push(celdas(lineas[i++]));
        html +=
          '<div class="tabla"><table><thead><tr>' +
          cabecera.map((c) => `<th>${enLinea(c)}</th>`).join("") +
          "</tr></thead><tbody>" +
          filas.map((f) => "<tr>" + f.map((c) => `<td>${enLinea(c)}</td>`).join("") + "</tr>").join("") +
          "</tbody></table></div>";
        continue;
      }
      if (/^\s*>/.test(linea)) {
        const cita = [];
        while (i < lineas.length && /^\s*>/.test(lineas[i])) cita.push(lineas[i++].replace(/^\s*>\s?/, ""));
        html += `<blockquote>${renderizar(cita.join("\n"))}</blockquote>`;
        continue;
      }
      if ((m = linea.match(ELEMENTO))) {
        const ordenada = /\d/.test(m[2]);
        const elementos = [];
        while (i < lineas.length) {
          const e = lineas[i].match(ELEMENTO);
          if (e && /\d/.test(e[2]) === ordenada) {
            elementos.push({ sangria: e[1].length, texto: e[3] });
            i++;
          } else if (elementos.length && lineas[i].trim() && /^\s{2,}/.test(lineas[i]) && !iniciaBloque(lineas, i)) {
            elementos[elementos.length - 1].texto += " " + lineas[i++].trim();
          } else {
            break;
          }
        }
        const etiqueta = ordenada ? "ol" : "ul";
        html +=
          `<${etiqueta}>` +
          elementos.map((e) => `<li${e.sangria >= 2 ? ' class="anidado"' : ""}>${enLinea(e.texto)}</li>`).join("") +
          `</${etiqueta}>`;
        continue;
      }
      const parrafo = [];
      while (i < lineas.length && lineas[i].trim() && !iniciaBloque(lineas, i)) parrafo.push(lineas[i++]);
      html += `<p>${parrafo.map(enLinea).join("<br>")}</p>`;
    }
    return html;
  }

  return { renderizar, escapar };
});
