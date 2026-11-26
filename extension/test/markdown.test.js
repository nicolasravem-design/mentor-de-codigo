"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { renderizar } = require("../media/markdown");

test("escapa el HTML: la respuesta de la IA no puede inyectar etiquetas", () => {
  const html = renderizar('<img src=x onerror="alert(1)"> **hola** <script>alert(2)</script>');
  assert.doesNotMatch(html, /<img|<script/);
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.match(html, /<strong>hola<\/strong>/);
});

test("solo crea enlaces http(s)", () => {
  assert.match(renderizar("[docs](https://ejemplo.com/a?b=1&c=2)"), /<a href="https:\/\/ejemplo\.com\/a\?b=1&amp;c=2">docs<\/a>/);
  assert.doesNotMatch(renderizar("[x](javascript:alert(1))"), /<a /);
});

test("bloques de código con lenguaje y sin interpretar su contenido", () => {
  const html = renderizar("Mira:\n```python\nif a < b and c:\n    print('**no**')\n```\nfin");
  assert.match(html, /<pre data-lenguaje="python"><code>if a &lt; b and c:\n    print\(&#39;\*\*no\*\*&#39;\)<\/code><\/pre>/);
  assert.match(html, /<p>fin<\/p>/);
});

test("títulos, listas, tablas, citas y código en línea", () => {
  const html = renderizar(
    "## Bugs\n- **B1** en `línea 25`\n- B2\n\n1. uno\n2. dos\n\n| Criterio | Nota |\n|---|---|\n| Seguridad | 0 |\n\n> ojo\n\n---",
  );
  assert.match(html, /<h4>Bugs<\/h4>/);
  assert.match(html, /<ul><li><strong>B1<\/strong> en <code>línea 25<\/code><\/li><li>B2<\/li><\/ul>/);
  assert.match(html, /<ol><li>uno<\/li><li>dos<\/li><\/ol>/);
  assert.match(html, /<th>Criterio<\/th><th>Nota<\/th>.*<td>Seguridad<\/td><td>0<\/td>/s);
  assert.match(html, /<blockquote><p>ojo<\/p><\/blockquote>/);
  assert.match(html, /<hr>/);
});

test("no pone cursiva en nombres con guiones bajos", () => {
  assert.doesNotMatch(renderizar("usa calcular_media_total aquí"), /<em>/);
  assert.match(renderizar("esto es *importante*"), /<em>importante<\/em>/);
});

test("un bloque de código sin cerrar (respuesta a medias) no rompe nada", () => {
  assert.match(renderizar("```js\nconst a = 1;"), /<pre data-lenguaje="js"><code>const a = 1;<\/code><\/pre>/);
});
