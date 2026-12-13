/**
 * The top-level items of a WGSL module, in order: what `compact.mjs` stores once and cuts.
 */

/**
 * The top-level items of a WGSL module, in order: split at blank lines, a piece that begins
 * indented or with a closing brace joined back to the one before it, so no function is ever cut.
 */
export function splitItems(wgsl) {
  const items = [];
  for (const piece of wgsl.split('\n\n')) {
    if (items.length > 0 && (/^[ \t}]/.test(piece) || piece === '')) {
      items[items.length - 1] += `\n\n${piece}`;
    } else {
      items.push(piece);
    }
  }
  return items;
}
