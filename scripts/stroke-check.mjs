/**
 * Is a polyline one stroke: closed at its corners, ended as asked, and one colour throughout?
 *
 * `demo/dev/strokes.ts` draws ten of them from above at half opacity. This works out each one's shape
 * for itself, from its points and by another road than the shader takes, a distance to every piece for
 * round joins and ends, and asks three things of the picture: every pixel well inside is exactly the
 * colour of one covering, every pixel well outside is background, and nothing anywhere is brighter than
 * one covering, which is what a pixel covered twice is. "Well" is a pixel and a half from the edge,
 * since the edge itself is antialiased.
 *
 * And of a stroke with a soft edge, that every pixel of the fade is what the piece covering it most
 * makes it, which is the outline of the whole: a pixel handed to the wrong piece is a faint line across
 * a corner, and no brighter than it should be.
 *
 * Not a `*.test.mjs`: it needs a dev server and a real GPU.
 *
 *     npx vite demo/dev --port 5202 &
 *     node scripts/stroke-check.mjs --base=http://localhost:5202
 */
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { readPng } from '../packages/core/scripts/png.mjs';

const argOf = (name, fallback) =>
  process.argv.find((entry) => entry.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const base = argOf('base', 'http://localhost:5202').replace(/\/$/, '');
const out = argOf('out', mkdtempSync(path.join(tmpdir(), 'strokes-')));
mkdirSync(out, { recursive: true });
const angle = argOf('angle', null);
/** One backend, or the variants whose name holds this, while something is being worked on. */
const onlyBackend = argOf('backend', '');
const only = argOf('only', '');

const WIDTH = 1280;
const HEIGHT = 800;
/** Half of 0.8, as eight bits hold it: one covering. */
const ONCE = 102;

/** The shader's own edge: how far in, in half-widths, over the softness. */
const fade = (depth, half, softness) => {
  const t = Math.min(Math.max(depth / half / softness, 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * How far `p` is inside a stroke's outline, in metres: negative outside it. And where an edge is soft,
 * the most any one piece covers it, between two answers: within `cut` of a piece's square end that
 * piece may cover the pixel by any part, so it counts for the `most` and not for the `least`. The pixel
 * is still owed what every other piece makes it, which is where a wrong one shows.
 */
function inside(p, one, cap, softness = 0, cut = 0) {
  const { points, half, closed, stroke } = one;
  const segments = points.slice(1).map((to, i) => [points[i], to]);
  if (closed) segments.push([points.at(-1), points[0]]);
  const join = stroke.join ?? 'round';
  const unit = ([a, b]) => {
    const d = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(...d);
    return [d[0] / length, d[1] / length, length];
  };
  let best = -Infinity;
  let least = 0;
  let most = 0;
  segments.forEach(([a, b], i) => {
    const [ux, uy, length] = unit([a, b]);
    const start = [p[0] - a[0], p[1] - a[1]];
    const t = start[0] * ux + start[1] * uy;
    const aside = Math.abs(start[0] * uy - start[1] * ux);
    const first = !closed && i === 0;
    const last = !closed && i === segments.length - 1;
    const past = cap === 'square' ? half : 0;
    const low = first ? -past : 0;
    const high = length + (last ? past : 0);
    /* Cut square at its own ends only where the stroke ends; a corner is the pieces' union. */
    const along = Math.min(first ? t - low : Infinity, last ? high - t : Infinity);
    const atCut = cap !== 'round' && Math.abs(along) < cut;
    if (atCut) most = Math.max(most, fade(half - aside, half, softness));
    const piece = (depth, sure = true) => {
      const cover = fade(depth, half, softness);
      if (sure) least = Math.max(least, cover);
      most = Math.max(most, cover);
      return depth;
    };
    if (t >= low && t <= high) best = Math.max(best, Math.min(piece(half - aside, !atCut), along));
    else if (cap === 'round' && ((first && t < 0) || (last && t > length))) {
      const end = t < 0 ? a : b;
      best = Math.max(best, piece(half - Math.hypot(p[0] - end[0], p[1] - end[1])));
    }
    const next = segments[i + 1] ?? (closed ? segments[0] : undefined);
    if (next === undefined) return;
    const q = [p[0] - b[0], p[1] - b[1]];
    const [vx, vy] = unit(next);
    if (q[0] * ux + q[1] * uy < 0 || q[0] * vx + q[1] * vy > 0) return;
    if (join === 'round') {
      best = Math.max(best, piece(half - Math.hypot(...q)));
      return;
    }
    const across = half - Math.max(aside, Math.abs(q[0] * vy - q[1] * vx));
    const turn = Math.sqrt((1 + ux * vx + uy * vy) / 2);
    if (join === 'miter' && turn * (stroke.miterLimit ?? 4) >= 1) {
      best = Math.max(best, piece(across));
      return;
    }
    const chord = [ux - vx, uy - vy];
    const size = Math.hypot(...chord);
    /* The chord's distance is measured over its own depth, as the shader does, so it meets the bands. */
    const chordDepth = half - (q[0] * chord[0] + q[1] * chord[1]) / size / turn;
    piece(Math.min(across, chordDepth));
    best = Math.max(best, Math.min(across, chordDepth * turn));
  });
  return { depth: best, least, most };
}

let failed = 0;
let ran = 0;
const browser = await launch(angle === null ? {} : { flags: [`--use-angle=${angle}`] });
try {
  const client = await connect(browser.port);
  console.log(await requireHardwareGpu(client));
  for (const backend of ['webgpu', 'webgl2']) {
    if (!backend.includes(onlyBackend)) continue;
    for (const [name, extra] of [
      ['butt ends', '&cap=butt'],
      ['round ends', '&cap=round'],
      ['square ends', '&cap=square'],
      ['facing the camera', '&cap=round&flat=0'],
      ['light added', '&cap=round&additive=1'],
      ['one sample', '&cap=round&samples=1'],
      ['soft edges', '&cap=butt&softness=0.5'],
      ['soft edges and round ends', '&cap=round&softness=0.5'],
    ]) {
      if (!name.includes(only)) continue;
      ran++;
      const query = `backend=${backend}${extra}`;
      const page = await client.page(`${base}/strokes.html?${query}`, WIDTH, HEIGHT);
      const said = `document.getElementById('stats').textContent`;
      await page.settled(`/frame \\d\\d|^failed/.test(${said})`, { settleMs: 300 });
      const state = await page.eval(said);
      if (state.startsWith('failed')) throw new Error(`${query}: ${state}`);
      await page.eval(`document.getElementById('stats').style.display = 'none'`);
      await page.frames(2);
      const file = path.join(out, `${backend}-${name.replaceAll(' ', '-')}.png`);
      await page.screenshot(file);
      const cases = await page.eval('globalThis.__strokes.cases');
      /* The floor is square on to the camera, so two points give the whole mapping. */
      const [origin, across] = await page.eval(
        '[globalThis.__strokes.pixel(0, 0), globalThis.__strokes.pixel(1, 1)]',
      );
      const scale = [across[0] - origin[0], across[1] - origin[1]];
      await page.close();

      const { channels, pixels } = readPng(file);
      /* A stroke facing the camera is a tube, wider off the axis than the flat shape measured here and
         cut aslant at a square end: what is asked of it is that it is one colour well inside. */
      const facing = extra.includes('flat=0');
      const edge = (facing ? 20 : 1.5) / Math.abs(scale[0]);
      const asked = new URLSearchParams(extra);
      const cap = asked.get('cap');
      const softness = Number(asked.get('softness') ?? 0);
      let wrongFade = 0;
      let wrongInside = 0;
      let wrongOutside = 0;
      let twice = 0;
      let checked = 0;
      let where = '';
      for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
          const p = [(x + 0.5 - origin[0]) / scale[0], (y + 0.5 - origin[1]) / scale[1]];
          const value = pixels[(y * WIDTH + x) * channels];
          if (softness > 0) {
            let least = 0;
            let most = 0;
            for (const one of cases) {
              const found = inside(p, one, one.stroke.cap ?? cap, softness, edge);
              least = Math.max(least, found.least);
              most = Math.max(most, found.most);
            }
            if (most > 0) checked++;
            /* Four levels: a half pixel of the fade, and the picture's eight bits. */
            if (value < least * ONCE - 4 || value > most * ONCE + 4) {
              wrongFade++;
              where ||= `${x},${y} reads ${value}, not ${(least * ONCE).toFixed(0)}`;
            }
            continue;
          }
          let depth = -Infinity;
          for (const one of cases) {
            depth = Math.max(depth, inside(p, one, one.stroke.cap ?? cap).depth);
          }
          const note = (kind) => (where ||= `${kind} at ${x},${y} reads ${value}`);
          if (value > ONCE + 1) {
            twice++;
            note('a pixel covered twice');
          }
          if (depth > edge) {
            checked++;
            if (Math.abs(value - ONCE) > 1) {
              wrongInside++;
              note('a pixel inside');
            }
          } else if (!facing && depth < -edge && value > 1) {
            wrongOutside++;
            note('a pixel outside');
          }
        }
      }
      const ok = wrongInside + wrongOutside + twice + wrongFade === 0 && checked > 50_000;
      if (!ok) failed++;
      console.log(
        `${ok ? 'PASS' : 'FAIL'}  ${backend}, ${name}: ${checked} pixels inside, ${wrongInside} ` +
          `wrong, ${twice} covered twice, ${wrongOutside} drawn outside, ${wrongFade} of the fade ` +
          `wrong${where ? `; ${where}` : ''}`,
      );
    }
  }
} finally {
  await browser.close();
}
if (ran === 0) throw new Error('nothing was asked for that this check has');
console.log(failed === 0 ? 'every polyline is one stroke' : `${failed} failed; see ${out}`);
process.exit(failed === 0 ? 0 : 1);
