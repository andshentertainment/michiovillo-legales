/* Convierte los textos legales (.md) en la hoja y el índice que se ven en la página.
   Lo usan la propia página y herramientas_legales/armar.mjs, para que los dos escriban siempre lo mismo. */
(function (global) {
  const limpiar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const enlazar = (t) => t
    .replace(/https?:\/\/[^\s<]*[^\s<.,;:)]/g, '<a href="$&" rel="noopener">$&</a>')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '<a href="mailto:$&">$&</a>');

  // "Titular: Andy…" → la etiqueta del comienzo va en negrita.
  const etiqueta = (t) => t.replace(/^([^:<]{2,60}?):\s/, '<strong>$1:</strong> ');

  function leer(texto, clave) {
    const lineas = texto.split('\n').map((l) => l.trim()).filter(Boolean);
    lineas.shift(); // el título ya está en la página

    let actualizado = '';
    if (/^Última actualización:/i.test(lineas[0] || '')) {
      actualizado = lineas.shift().replace(/^Última actualización:\s*/i, '');
    }

    const secciones = [];
    let html = '';
    for (const linea of lineas) {
      const titulo = linea.match(/^(\d+)\.\s+(.+)$/);
      const subtitulo = linea.match(/^(\d+\.\d+)\s+(.+)$/);
      if (titulo) {
        const [, n, nombre] = titulo;
        if (secciones.length) html += '</section>\n';
        secciones.push({ n, nombre });
        html += `<section class="seccion" id="${clave}-${n}"><h3><span class="nodo">${n}</span><span>${limpiar(nombre)}</span></h3>\n`;
      } else if (subtitulo) {
        html += `<h4>${subtitulo[1]} ${limpiar(subtitulo[2])}</h4>\n`;
      } else {
        html += `<p>${etiqueta(enlazar(limpiar(linea)))}</p>\n`;
      }
    }
    if (secciones.length) html += '</section>\n';

    const indice = secciones
      .map(({ n, nombre }) => `<li><a href="#${clave}-${n}"><span class="nodo">${n}</span><span>${limpiar(nombre)}</span></a></li>\n`)
      .join('');

    return { actualizado, total: secciones.length, html, indice };
  }

  // Huella corta del texto: dice si el .md cambió desde que se armó el HTML.
  function huella(texto) {
    let h = 5381;
    for (const letra of texto.replace(/\r/g, '').trim()) h = ((h * 33) ^ letra.codePointAt(0)) >>> 0;
    return h.toString(36);
  }

  global.Documentos = { leer, huella };
})(globalThis);
