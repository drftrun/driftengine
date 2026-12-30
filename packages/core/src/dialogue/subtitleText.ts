/**
 * What is said, cut into what stands on the screen at once: at most two lines, broken where the words allow it and about as long as each other.
 *
 * A subtitle is read beside a picture, so it is short, wide rather than tall, and begins with a sentence where it can. A line broken wherever the box ends leaves one word on the second, and the eye goes twice for it. What is
 * longer than two lines is several pages, each for its share of the time.
 *
 * Told in letters and not in pixels, since a page that is one in every font and at every size is one a translator can look through. What it gives up is a last word that would have fitted; whoever draws it still has the width
 * for the font there is. What would make it wrong is a language with neither spaces nor signs known here, such as Thai, which is broken only where somebody put a space.
 */
import { readingLength } from './dialogue.ts';

/** How much text is shown at once. */
export interface SubtitleRoom {
  /** Letters to a line: 42 is what broadcasters give, and a sign is two and a half of them. */
  readonly line?: number;
  readonly lines?: number;
}
/** What is read at one time, and which part of the line's time it has. */
export interface SubtitlePage {
  /** With a new line where it is broken. */
  readonly text: string;
  /** Which part of the line's time it stands for, each from 0 to 1. */
  readonly from: number;
  readonly to: number;
}

interface Piece {
  readonly text: string;
  readonly long: number;
  /** A space after it, where the text has one. */
  readonly spaced: boolean;
  /** How good a place it is to break after: 0 the end of a sentence, 1 of a part of one, 2 a word. */
  readonly after: 0 | 1 | 2;
}
const SIGN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const CLOSES = /^[、。，．：；！？）」』】〕〉》ー々…・,.:;!?)\]}%"'”’]/u;
const ENDS = /[.!?。！？…]["'”’)」』]?$/u;
const PARTS = /[,;:、，；：–—-]["'”’)]?$/u;

function piecesIn(text: string): Piece[] {
  const out: { text: string; spaced: boolean }[] = [];
  for (const word of text.split(/\s+/).filter((one) => one !== '')) {
    let begun = false;
    for (const run of word.match(
      new RegExp(
        `${SIGN.source}|[^\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}]+`,
        'gu',
      ),
    ) ?? []) {
      const last = out.at(-1);
      /* What closes stays with what it closes. */
      if (begun && last !== undefined && CLOSES.test(run)) {
        const shut = /^[^\p{L}\p{N}]+/u.exec(run)?.[0] ?? run;
        last.text += shut;
        if (shut.length < run.length) out.push({ text: run.slice(shut.length), spaced: false });
      } else out.push({ text: run, spaced: false });
      begun = true;
    }
    const last = out.at(-1);
    if (last !== undefined) last.spaced = true;
  }
  return out.map((one) => ({
    ...one,
    long: readingLength(one.text),
    after: ENDS.test(one.text) ? 0 : PARTS.test(one.text) ? 1 : 2,
  }));
}

/** From piece to piece, with the spaces between them and none at the end. */
function longOf(pieces: readonly Piece[], from: number, to: number): number {
  let sum = 0;
  for (let i = from; i < to; i += 1)
    sum += (pieces[i] as Piece).long + ((pieces[i] as Piece).spaced && i < to - 1 ? 1 : 0);
  return sum;
}
const textOf = (pieces: readonly Piece[], from: number, to: number): string =>
  pieces
    .slice(from, to)
    .map((one, i, all) => one.text + (one.spaced && i < all.length - 1 ? ' ' : ''))
    .join('');

/** What a break costs, by where it is: between two words it is as bad as lines that differ by a third. */
const LINE_COSTS = [0, 0.1, 0.34] as const;
const PAGE_COSTS = [0, 0.7, 2] as const;

/** Where to break one page into lines: the fewest there have to be, as even as they can be. Null where it does not fit. */
function linesOf(
  pieces: readonly Piece[],
  from: number,
  to: number,
  line: number,
  lines: number,
): number[] | null {
  for (let many = 1; many <= lines; many += 1) {
    const found = evenly(pieces, from, to, line, many, longOf(pieces, from, to) / many);
    if (found !== null) return found.breaks;
  }
  return null;
}
function evenly(
  pieces: readonly Piece[],
  from: number,
  to: number,
  line: number,
  many: number,
  even: number,
): { readonly breaks: number[]; readonly cost: number } | null {
  const uneven = (long: number): number => ((long - even) / line) ** 2 * 3;
  if (many === 1) {
    const long = longOf(pieces, from, to);
    /* A word nobody can break is a line, however long it is. */
    return long <= line || to - from === 1 ? { breaks: [], cost: uneven(long) } : null;
  }
  let best: { breaks: number[]; cost: number } | null = null;
  for (let at = from + 1; at < to; at += 1) {
    const long = longOf(pieces, from, at);
    if (long > line && at - from > 1) break;
    const rest = evenly(pieces, at, to, line, many - 1, even);
    if (rest === null) continue;
    const cost = uneven(long) + LINE_COSTS[(pieces[at - 1] as Piece).after] + rest.cost;
    if (best === null || cost < best.cost) best = { breaks: [at, ...rest.breaks], cost };
  }
  return best;
}

/** Break a line into even pages, never where a reader would stumble. */
export function subtitlePages(
  text: string,
  { line = 42, lines = 2 }: SubtitleRoom = {},
): SubtitlePage[] {
  /* Somebody broke it already, as two people who speak at once are: that is kept where it fits. */
  const told = text.trim();
  const own = told.split(/\s*\n\s*/);
  if (own.length > 1 && own.length <= lines && own.every((one) => readingLength(one) <= line))
    return [{ text: own.join('\n'), from: 0, to: 1 }];
  const pieces = piecesIn(told);
  const n = pieces.length;
  if (n === 0) return [];
  /* The cheapest way from each piece to the end, from the last one back. */
  const cost = new Float64Array(n + 1);
  const goes = new Int32Array(n + 1);
  for (let from = n - 1; from >= 0; from -= 1) {
    cost[from] = Infinity;
    for (let to = from + 1; to <= n; to += 1) {
      const long = longOf(pieces, from, to);
      if (long > line * lines && to - from > 1) break;
      if (linesOf(pieces, from, to, line, lines) === null) continue;
      /* A page is another look down, and one with a word on it is a poor one. */
      const empty = Math.max(0, 1 - long / (line * 0.5));
      const is =
        0.5 +
        empty * 0.8 +
        (to === n ? 0 : PAGE_COSTS[(pieces[to - 1] as Piece).after]) +
        (cost[to] as number);
      if (is < (cost[from] as number)) {
        cost[from] = is;
        goes[from] = to;
      }
    }
  }
  const pages: { text: string; long: number }[] = [];
  for (let from = 0; from < n; from = goes[from] as number) {
    const to = goes[from] as number;
    const breaks = [...(linesOf(pieces, from, to, line, lines) ?? []), to];
    pages.push({
      text: breaks
        .map((at, i) => textOf(pieces, i === 0 ? from : (breaks[i - 1] as number), at))
        .join('\n'),
      long: longOf(pieces, from, to),
    });
  }
  const all = pages.reduce((sum, page) => sum + page.long, 0);
  let at = 0;
  return pages.map(({ text: own_, long }, i) => {
    const from = at;
    at = i === pages.length - 1 ? 1 : at + long / all;
    return { text: own_, from, to: at };
  });
}
