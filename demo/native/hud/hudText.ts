/**
 * What the native harness's interface can write: a string brought into the glyphs the engine's
 * pixel font has.
 *
 * **The pixel font, because it is the engine's only text in screen space.** SDF text is drawn into
 * the world, through the scene's own camera, which the harness neither has nor should reach for. The
 * pixel font is capitals, digits and a little punctuation and draws anything else as its box, so the
 * browser readout's dash, degree sign and ellipsis are spelled with what it does have, and what it
 * cannot draw at all is dropped. What would make that wrong is a readout whose meaning lives in a
 * character this drops.
 */

import { hasGlyph } from '../../../packages/core/src/index';

/** Characters the font lacks, spelled with ones it has. */
const SPELLED: Readonly<Record<string, string>> = {
  '—': '-',
  '–': '-',
  '…': '...',
  '°': '',
};

/** `text` in capitals, with every character the font cannot draw spelled or dropped. */
export function pixelText(text: string): string {
  let out = '';
  for (const character of text) {
    const spelled = SPELLED[character];
    if (spelled !== undefined) out += spelled;
    else if (hasGlyph(character)) out += character.toUpperCase();
  }
  return out;
}
