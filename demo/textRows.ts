/**
 * A readout in the engine's pixel font, broken into rows that fit.
 *
 * `drawText` draws one line and cuts it at its cell cap without a word, so whoever has more to say breaks
 * it first. The voxel sandbox's controls and the native harness's readout both do.
 */

import { countCells, textWidthPx } from '../packages/core/src/index';

/** What goes between two parts of a readout on one line. */
export const SEPARATOR = ' · ';

/**
 * Parts joined on lines no wider than `width` pixels at `cellSize` and lighting no more than
 * `cellLimit` cells, broken only between parts. The limit is the engine's per-text cap
 * (`MAX_TEXT_CELLS`), past which a line is cut mid-glyph. A part too big for either is a line of
 * its own rather than being cut, because a readout that overflows is still read and one that is
 * truncated is not.
 */
export function wrapParts(
  parts: readonly string[],
  width: number,
  cellSize: number,
  separator = SEPARATOR,
  cellLimit = Number.POSITIVE_INFINITY,
): string[] {
  const lines: string[] = [];
  let line = '';
  for (const part of parts) {
    const joined = line === '' ? part : line + separator + part;
    const tooBig = textWidthPx(joined, cellSize) > width || countCells(joined) > cellLimit;
    if (line !== '' && tooBig) {
      lines.push(line);
      line = part;
    } else {
      line = joined;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}
