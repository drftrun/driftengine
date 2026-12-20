#!/usr/bin/env node
/**
 * Does an opaque surface in front of screen-space skin hide it, whichever is drawn first?
 *
 * **Opaque means the pixel does not know what is behind it.** `demo/dev/skinCover.html` stands four
 * squares in front of a plate of skin, from 2 mm to half a metre nearer, and this compares each
 * square with the same page drawn with no skin at all: any difference is skin showing through.
 *
 * Written for a skin whose scattered light was kept for pixels its clothes had since covered:
 * WebGL2 drew each skin's light in place, against the depth there was *then*, and added it back at the
 * end over whatever had been drawn in front. WebGPU kept the draws and tested them against the whole
 * frame's depth, which is why the same body was right on one backend and not on the other.
 *
 * **The plate itself is the control**: a strip of it nothing covers has to differ from the page
 * without it, or the page drew no skin and every square passes for that reason.
 *
 * It is not a `*.test.mjs`: it needs a dev server and a real GPU.
 *
 *     (setsid npx vite demo/dev --port 5199 > /tmp/vite.log 2>&1 < /dev/null &) ; sleep 9
 *     node scripts/skin-cover-check.mjs --base=http://localhost:5199 [--stacks=webgpu,GL] [--save=dir]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { launch, requireHardwareGpu } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { decodePng, rgbaOf } from '../packages/core/scripts/png.mjs';

function argOf(name, fallback) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit === undefined ? fallback : hit.slice(name.length + 3);
}

const base = argOf('base', 'http://localhost:5199').replace(/\/$/, '');
const save = argOf('save', '');
const WIDTH = 1280;
const HEIGHT = 720;
const GAPS = ['2 mm', '1 cm', '10 cm', '50 cm'];
/** The three stacks a frame can come from; WebGL2 is asked on both of ANGLE's desktop backends. */
const STACKS = [
  { name: 'webgpu', backend: 'webgpu', flags: undefined },
  { name: 'webgl2 (ANGLE Vulkan)', backend: 'webgl2', flags: undefined },
  { name: 'webgl2 (ANGLE GL)', backend: 'webgl2', flags: ['--use-angle=gl'] },
].filter((stack) => {
  const asked = argOf('stacks', '');
  return asked === '' || asked.split(',').some((part) => stack.name.includes(part));
});
/* `--variants=` runs queries of your own in place of these, comma between them. */
const VARIANTS =
  argOf('variants', '') !== ''
    ? argOf('variants', '')
        .split(',')
        .map((query) => `&${query}`)
    : ['', '&cutout=1', '&rig=1', '&samples=1', '&samples=4&rig=1&hdr=1'];

/* A square is 0.2 of its distance across, 0.32 of it apart, at 50 degrees over 720 rows. */
const FOCAL = HEIGHT / 2 / Math.tan((25 * Math.PI) / 180);
const squareAt = (i) => [WIDTH / 2 + (i - 1.5) * 0.32 * FOCAL, HEIGHT / 2];
/** Well inside a square: its middle, half its width across, so no edge of it is in the box. */
const HALF = Math.floor(0.05 * FOCAL);

/** The largest difference in a box of two pictures, and how many of its pixels differ at all. */
function differ(a, b, cx, cy, half) {
  let worst = 0;
  let changed = 0;
  for (let y = Math.round(cy - half); y < cy + half; y += 1) {
    for (let x = Math.round(cx - half); x < cx + half; x += 1) {
      const at = (y * WIDTH + x) * 4;
      let d = 0;
      for (let c = 0; c < 3; c += 1) d = Math.max(d, Math.abs(a[at + c] - b[at + c]));
      worst = Math.max(worst, d);
      if (d > 1) changed += 1;
    }
  }
  return { worst, changed };
}

let failed = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}  ${detail}`);
  if (!ok) failed += 1;
}

for (const stack of STACKS) {
  const browser = await launch(stack.flags === undefined ? {} : { flags: stack.flags });
  const client = await connect(browser.port);
  const shoot = async (query) => {
    const url = `${base}/skinCover.html?backend=${stack.backend}&skinscatter=screen${query}`;
    const page = await client.page(url, WIDTH, HEIGHT);
    try {
      await page.settled('globalThis.__skinCover', { settleMs: 400, timeoutMs: 60000 });
      const drew = await page.eval('globalThis.__skinCover');
      if (drew !== stack.backend) throw new Error(`asked ${stack.backend}, drew ${drew}`);
      const shot = await page.call('Page.captureScreenshot', { format: 'png' });
      const bytes = Buffer.from(shot.data, 'base64');
      if (save !== '') {
        mkdirSync(save, { recursive: true });
        const file = `${stack.name}${query}`.replace(/[^a-z0-9]+/gi, '-');
        writeFileSync(path.join(save, `${file}.png`), bytes);
      }
      const complaints = page.complaints().filter((line) => !/favicon|404/.test(line));
      return { rgba: rgbaOf(decodePng(bytes)).rgba, complaints };
    } finally {
      await page.close();
    }
  };
  try {
    console.log(`\n${stack.name}: ${await requireHardwareGpu(client)}`);
    for (const variant of VARIANTS) {
      const bare = await shoot(`${variant}&skin=0`);
      for (const order of ['after', 'before']) {
        const drawn = await shoot(`${variant}&order=${order}`);
        const label = `${variant === '' ? 'plain' : variant.slice(1)}, covers drawn ${order}`;
        const strip = differ(drawn.rgba, bare.rgba, WIDTH / 2, HEIGHT / 2 + 0.22 * FOCAL, 20);
        check(
          `${label}: the skin is there`,
          strip.worst > 60,
          `${strip.worst} levels from nothing`,
        );
        const seen = GAPS.map((_, i) => differ(drawn.rgba, bare.rgba, ...squareAt(i), HALF));
        check(
          `${label}: nothing of it shows through a square in front`,
          seen.every((s) => s.worst <= 1),
          seen.map((s, i) => `${GAPS[i]} ${s.worst}`).join(', ') + ' levels at worst',
        );
        const said = [...new Set([...bare.complaints, ...drawn.complaints])];
        if (said.length > 0) check(`${label}: no complaint`, false, said.slice(0, 3).join(' | '));
      }
    }
  } finally {
    client.close();
    await browser.close();
  }
}
console.log(failed === 0 ? '\nall checks passed' : `\n${failed} check(s) failed`);
process.exit(failed === 0 ? 0 : 1);
