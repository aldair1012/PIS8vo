const CAMPOS_TEXTO = ['texto', 'text', 'contenido', 'content', 'description', 'descripcion', 'respuesta', 'answer', 'message'];
const CAMPOS_TITULO = ['titulo', 'title', 'nombre', 'name'];

export const normalizarTextoChat = (valor) => {
  if (valor === null || valor === undefined) return '';
  if (typeof valor === 'string' || typeof valor === 'number' || typeof valor === 'boolean') {
    return String(valor);
  }
  if (Array.isArray(valor)) {
    return valor.map(normalizarTextoChat).filter(Boolean).join('\n');
  }
  if (typeof valor !== 'object') return '';

  const titulo = CAMPOS_TITULO.map((campo) => valor[campo]).find((campo) => typeof campo === 'string' && campo.trim());
  const contenido = CAMPOS_TEXTO.map((campo) => valor[campo]).find((campo) => campo !== undefined && campo !== null);
  if (contenido !== undefined) {
    const texto = normalizarTextoChat(contenido);
    return titulo && texto ? `**${titulo}**\n${texto}` : texto || (titulo ? String(titulo) : '');
  }
  if (titulo) return String(titulo);

  return Object.values(valor).map(normalizarTextoChat).filter(Boolean).join('\n');
};

// Algunos proveedores agregan una bibliografía en el texto además de los metadatos.
export function textoRespuestaVisible(texto, mostrarReferencias = false) {
  if (mostrarReferencias || !texto) return texto;
  const encabezado = /^(?:#{1,6}\s*)?(?:\*\*)?(?:fuentes?|referencias(?: bibliográficas)?|bibliografía)(?: (?:consultadas?|utilizadas?))?(?:\*\*)?\s*(?::(.*)|$)/iu;
  const visibles = [];
  let enBibliografia = false;
  for (const linea of texto.split('\n')) {
    const titulo = linea.trim().match(encabezado);
    if (titulo) {
      enBibliografia = !(titulo[1] || '').replaceAll('*', '').trim();
      continue;
    }
    if (enBibliografia && !/^#{1,6}\s/.test(linea.trim())) continue;
    enBibliografia = false;
    visibles.push(linea);
  }
  return visibles.join('\n').trimEnd();
}
