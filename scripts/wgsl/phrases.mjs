/**
 * A dictionary for shader text: the phrases it says most, and the text said with a code of two letters for each.
 *
 * **WGSL is written by a compiler, so it says the same few hundred things over and over**, and a minifier cannot touch a
 * string. Said with 440 phrases the lit shader is under half as many letters, and smaller on the wire as well. This is the
 * half that is run when a package is built; `packages/core/src/render/shaders/packed.ts` is the half a page runs.
 *
 * The phrases are found the way byte pair coding finds them: the pair of symbols that stands side by side most often becomes
 * a symbol, again and again, and what those spell is what is worth a code. They are then weighed by what each really saves
 * when the text is said as shortly as it can be, and the weakest are let go until as many are left as there are codes.
 *
 * What it gives up: the phrases are found in a part of the text, every `STRIDE`th piece, which is a few hundredths worse and
 * four times as quick, and a build of any package makes core's first.
 */
import { CLOSERS, OPENERS } from '../../packages/core/src/render/shaders/packed.ts';

/** How many phrases there are codes for. */
export const MOST_PHRASES = OPENERS.length * CLOSERS.length;

/** Ends a piece of text. No phrase crosses it. */
const END = 1;
const STRIDE = 4;
const RULES = 2400;

/** The phrases worth a code in `texts`, at most `most`, the one that is said most often first. */
export function phrasesOf(texts, most = MOST_PHRASES) {
  const sample = texts.filter((_, i) => i % STRIDE === 0 || texts.length < 64);
  const whole = sample.join(String.fromCharCode(END));
  let phrases = pairsOf(whole);
  while (phrases.length > most) {
    const { uses } = shortest(whole, phrases);
    const worth = phrases
      .map((phrase) => ({ phrase, saves: (uses.get(phrase) ?? 0) * (phrase.length - 2) }))
      .sort((a, b) => b.saves - a.saves || (a.phrase < b.phrase ? -1 : 1))
      .slice(0, Math.max(most, Math.floor(phrases.length * 0.6)));
    const kept = worth.filter(({ phrase, saves }) => saves > phrase.length);
    phrases = kept.map(({ phrase }) => phrase);
  }
  const { uses } = shortest(whole, phrases);
  return phrases.sort((a, b) => (uses.get(b) ?? 0) - (uses.get(a) ?? 0) || (a < b ? -1 : 1));
}

/** What symbols spell after the commonest pairs have been made into symbols, again and again. */
function pairsOf(whole) {
  let symbols = Int32Array.from(whole, (letter) => letter.charCodeAt(0));
  const spells = new Map();
  const spelled = (symbol) => spells.get(symbol) ?? String.fromCharCode(symbol);
  let next = 256;
  while (next - 256 < RULES) {
    const pairs = new Map();
    let before = -1;
    for (let i = 0; i + 1 < symbols.length; i += 1) {
      if (symbols[i] === END || symbols[i + 1] === END) continue;
      const pair = symbols[i] * 65536 + symbols[i + 1];
      /* `aaa` is one pair and a letter, not two pairs. */
      if (pair === before) {
        before = -1;
        continue;
      }
      before = pair;
      pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
    }
    const common = [...pairs].filter(([, times]) => times > 3);
    common.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    /* As many at a time as do not touch each other: what each makes of the text is then known without counting again. */
    const made = new Map();
    const touched = new Set();
    for (const [pair] of common.slice(0, 48)) {
      const first = Math.floor(pair / 65536);
      const second = pair % 65536;
      if (touched.has(first) || touched.has(second)) continue;
      touched.add(first).add(second);
      spells.set(next, spelled(first) + spelled(second));
      made.set(pair, next);
      next += 1;
    }
    if (made.size === 0) break;
    const out = new Int32Array(symbols.length);
    let length = 0;
    for (let i = 0; i < symbols.length; i += 1) {
      const symbol = made.get(symbols[i] * 65536 + (symbols[i + 1] ?? END));
      out[length] = symbol ?? symbols[i];
      length += 1;
      if (symbol !== undefined) i += 1;
    }
    symbols = out.subarray(0, length);
  }
  return [...new Set(spells.values())].filter((phrase) => phrase.length > 2);
}

/** `text` in as few letters as `phrases` allow, and how often each is used in it. Worked out from the end. */
function shortest(text, phrases) {
  const opens = new Map();
  for (const phrase of phrases) {
    const start = phrase.slice(0, 3);
    const known = opens.get(start);
    if (known === undefined) opens.set(start, [phrase]);
    else known.push(phrase);
  }
  const letters = new Int32Array(text.length + 1);
  const taken = new Array(text.length).fill(null);
  for (let at = text.length - 1; at >= 0; at -= 1) {
    letters[at] = letters[at + 1] + 1;
    for (const phrase of opens.get(text.slice(at, at + 3)) ?? []) {
      const said = 2 + letters[at + phrase.length];
      if (said >= letters[at] || !text.startsWith(phrase, at)) continue;
      letters[at] = said;
      taken[at] = phrase;
    }
  }
  const uses = new Map();
  for (let at = 0; at < text.length; at += taken[at]?.length ?? 1) {
    if (taken[at] !== null) uses.set(taken[at], (uses.get(taken[at]) ?? 0) + 1);
  }
  return { taken, uses };
}

/** `texts` said with `phrases`, each the code of its place in the list. */
export function say(texts, phrases) {
  const code = new Map(
    phrases.map((phrase, i) => [
      phrase,
      OPENERS[Math.floor(i / CLOSERS.length)] + CLOSERS[i % CLOSERS.length],
    ]),
  );
  return texts.map((text) => {
    for (const opener of OPENERS)
      if (text.includes(opener))
        throw new Error(
          `phrases: a shader has a ${opener} in it, which opens a code: ${text.slice(0, 80)}`,
        );
    const { taken } = shortest(text, phrases);
    let said = '';
    for (let at = 0; at < text.length; at += taken[at]?.length ?? 1)
      said += taken[at] === null ? text[at] : code.get(taken[at]);
    return said;
  });
}
