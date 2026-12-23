#!/usr/bin/env node
/**
 * Whether indirect light lights a room, and what colour the light is.
 *
 * **Every gate the feature has passed so far says something other than this.** Parity scripts say
 * two copies of an expression agree; the scene captures say the eighteen published frames are
 * unchanged with the flag *off*. Neither is a picture being lit, and Wave 4A's own recorded failure
 * is a phantom surface that passed 111,907 parity samples and was found by looking.
 *
 * `demo/dev/bounce.html` builds a closed room with one red wall facing the sun and a white wall
 * facing away from it, reads the far wall's mean channels, and reports the frame it settles on.
 * This runs it twice — the flag off and on — and compares.
 *
 * **The colour is one claim and the brightness is the other.** Anything that raised the ambient
 * would make the far wall brighter, and would make it brighter *grey*. What only a bounce can do is
 * carry the red wall's hue onto a white wall the sun never reaches, so one assertion is on the red
 * the wall takes. How much red is the other, against a path tracer of the same room
 * (`bounce-reference.mjs`), which is what found the bake a factor of pi dark.
 *
 * It is not a `*.test.mjs` and `npm run test:scripts` does not pick it up, deliberately: it needs a
 * dev server and a real GPU, which is the same reason `ghost-check.mjs` is run by hand.
 *
 *     (setsid npx vite demo/dev --port 5199 > /tmp/vite.log 2>&1 < /dev/null &) ; sleep 9
 *     node scripts/bounce-check.mjs --base=http://localhost:5199
 */
import { launch } from '../packages/core/scripts/browser.mjs';
import { connect } from '../packages/core/scripts/cdp.mjs';
import { farWallRange } from './bounce-reference.mjs';

function argOf(name, fallback) {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit === undefined ? fallback : hit.slice(name.length + 3);
}

const base = argOf('base', 'http://localhost:5199').replace(/\/$/, '');

async function read(indirect, seed = '1', more = '') {
  const browser = await launch();
  const client = await connect(browser.port);
  /*
   * **`gputiming=1`, because without it the device is never asked for `timestamp-query`** and the
   * refresh cost comes back unmeasured. `gpuTimer.ts`'s rule: zero is a claim and unmeasured is
   * not zero, so the page reports -1 and this prints "unmeasured" rather than a number.
   */
  const page = await client.page(
    `${base}/bounce.html?backend=webgpu&indirect=${indirect}&seed=${seed}&gputiming=1${more}`,
    1280,
    720,
  );
  await page.settled('globalThis.__bounceCheck', { settleMs: 500, timeoutMs: 240000 });
  const result = JSON.parse(await page.eval('JSON.stringify(globalThis.__bounceCheck)'));
  const complaints = page.complaints().filter((line) => !line.includes('404'));
  await page.close?.();
  await browser.close?.();
  return { result, complaints };
}

let failed = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail === undefined ? '' : `  ${detail}`}`);
  if (!ok) failed += 1;
}

const runs = {};
for (const indirect of ['0', '1']) {
  const { result, complaints } = await read(indirect);
  if (result.error !== null) {
    console.error(`indirect=${indirect}: ${result.error}`);
    process.exit(1);
  }
  for (const line of complaints) console.error(`  page said: ${line}`);
  runs[indirect] = result;
  const wall = result.wall;
  const re = result.repainted;
  console.log(
    `indirect=${indirect}  ${result.backend}` +
      `  red room: far wall ${wall.r.toFixed(1)}/${wall.g.toFixed(1)}/${wall.b.toFixed(1)}` +
      ` (red over blue ${result.ratio.toFixed(3)})` +
      `  repainted blue: ${re.r.toFixed(1)}/${re.g.toFixed(1)}/${re.b.toFixed(1)}` +
      ` (blue over red ${result.followed.toFixed(3)})` +
      `  settled at frame ${result.settledAt}`,
  );
}

const off = runs['0'];
const on = runs['1'];

/*
 * **The control is not what this page was written expecting, and that is the finding.**
 *
 * With `indirectLight` off the far wall is *already* red — 43.2/13.3/12.6 at a ratio of 3.4 when
 * this was first run. The rasterised probe bake captures the whole room from each probe, so its
 * irradiance level already carries the red wall's light onto a wall the sun never reaches. The
 * engine has bounced light for as long as it has had a probe grid; what Wave 4A set out to do was
 * bounce it *without* rasterising six faces per probe, not to bounce it for the first time.
 *
 * So the comparison this makes is traced against rasterised, and the hard assertions below are the
 * invariants a bounce must obey either way. The quality comparison is printed rather than asserted,
 * because a threshold picked to pass is worth nothing and the number is what the record needs.
 */
const brighter = on.wall.r - off.wall.r;
const redder = on.ratio - off.ratio;
console.log(
  `traced against rasterised: red ${off.wall.r.toFixed(1)} to ${on.wall.r.toFixed(1)} ` +
    `(${brighter >= 0 ? '+' : ''}${brighter.toFixed(1)}), ` +
    `ratio ${off.ratio.toFixed(3)} to ${on.ratio.toFixed(3)} ` +
    `(${redder >= 0 ? '+' : ''}${redder.toFixed(3)})`,
);

/*
 * **The one that decides what the feature is, and it passes.**
 *
 * A rasterised bake is already a correct one-bounce solution for a room that never changes. What it
 * cannot do is follow: six face draws a probe is a hitch, so a scene whose light changes either
 * pays it or keeps the light it had. The red wall is repainted blue halfway through, and only a
 * grid still being computed puts blue on the far wall afterwards.
 */
check(
  'the traced grid follows a wall that changes colour',
  on.followed > off.followed * 1.5,
  `blue over red, rasterised ${off.followed.toFixed(3)} against traced ${on.followed.toFixed(3)}`,
);

/* And the sanity a bounce obeys: reflected light is darker than what reflected it. */
check(
  'the traced wall is no brighter than the wall it bounced off',
  on.wall.r <= on.source.r,
  `${on.wall.r.toFixed(1)} against ${on.source.r.toFixed(1)}`,
);

/*
 * **The energy is asserted, against a path-traced reference of this room rather than against the
 * rasterised grid.** Compared only with each other the two grids could not say which was wrong;
 * `bounce-reference.mjs` shares nothing with the engine but its lighting convention, and it said
 * both were. The traced wall read 66 of 255 against a reference of 195 to 218, because the bake
 * divided the sun by pi where the frame does not, and the rasterised one reads about half of it,
 * because this page keeps no range, so its capture is eight bits and clips a sunlit wall at one.
 *
 * **Red is held to the reference, and green and blue are reported beside it.** The wall is a blend
 * of the four probes at x = 1.6, so it lies between the least and the most of their reference
 * values; the tenth either side is the trace's own error, a march through a field of 0.17 m cells.
 * Green and blue read about an eighth high, and the field says why: a traced hit takes the albedo
 * of the nearest cell's winning surface, so half a cell along each of the red wall's three joins,
 * 8.6% of its area, comes back white, and white sends fourteen times the green that red does.
 */
const reference = farWallRange();
const within = (value, k, margin) =>
  value >= reference.low[k] * (1 - margin) && value <= reference.high[k] * (1 + margin);
check(
  'the traced far wall carries the red a path tracer says it should',
  within(on.wall.r, 0, 0.1),
  `red ${on.wall.r.toFixed(1)} against ${reference.low[0].toFixed(1)} to ${reference.high[0].toFixed(1)}`,
);
console.log(
  `reference: green ${reference.low[1].toFixed(1)} to ${reference.high[1].toFixed(1)}, ` +
    `blue ${reference.low[2].toFixed(1)} to ${reference.high[2].toFixed(1)}; traced ` +
    `${on.wall.g.toFixed(1)} and ${on.wall.b.toFixed(1)}, rasterised ${off.wall.r.toFixed(1)}/` +
    `${off.wall.g.toFixed(1)}/${off.wall.b.toFixed(1)}`,
);
console.log(
  `energy: traced ${on.wall.r.toFixed(1)} against rasterised ${off.wall.r.toFixed(1)} ` +
    `(${(on.wall.r / Math.max(1e-6, off.wall.r)).toFixed(3)} of it)`,
);
console.log(
  `convergence: ${
    on.settledAt >= 0
      ? `settled at frame ${on.settledAt} of ${on.frames}`
      : `never still to a level over ${on.frames} frames, which a stochastic estimator at three ` +
        `levels of signal would not be`
  }`,
);
/*
 * **The two figures the capability row quotes**, printed here because this is the page that pays
 * them. The latency is what the feature is sold on — a rasterised bake's is unbounded, since it
 * never follows at all — and the refresh is `PROBES_PER_FRAME` probes, not a whole grid.
 */
console.log(
  `latency: the far wall made nine tenths of its change to blue in ` +
    `${on.followedIn < 0 ? 'no measurable time, having not changed' : `${on.followedIn} frames`}` +
    `, against the rasterised grid which never changes at all`,
);
console.log(
  `refresh: ${on.bakeMs < 0 ? 'unmeasured' : `${on.bakeMs.toFixed(3)} ms`} a frame on the device, ` +
    `for the probes one frame refreshes`,
);

/*
 * **And the run that answers the wave's own criterion: a room with nothing baked in it.**
 *
 * `?seed=0` skips `bakeProbeGrid` entirely, so no rasterised capture exists anywhere in the chain
 * and every joule on the far wall was computed by the trace. It used to come back at a uniform 209
 * of 255 — recorded as undefined memory, and in fact the one-texel **white** stand-in `uEnvironment`
 * resolves to while the grid is unbaked, held by a flat bind group built before the trace had
 * filled anything. The fix is one rebuild when the last layer lands, and the two runs now agree.
 *
 * Asserted rather than reported, because "indirect light in a scene with no baked lighting" is the
 * wave's exit criterion in its own words and a criterion nothing checks is a claim.
 */
const unseeded = (await read('1', '0')).result;
if (unseeded.error !== null) {
  console.error(`unseeded: ${unseeded.error}`);
  process.exit(1);
}
console.log(
  `unseeded   ${unseeded.backend}  far wall ${unseeded.wall.r.toFixed(1)}/` +
    `${unseeded.wall.g.toFixed(1)}/${unseeded.wall.b.toFixed(1)}` +
    ` (red over blue ${unseeded.ratio.toFixed(3)})` +
    `  repainted blue over red ${unseeded.followed.toFixed(3)}`,
);
check(
  'a grid nothing rasterised lights the room, and lights it the same',
  unseeded.seeded === false && Math.abs(unseeded.wall.r - on.wall.r) <= 1,
  `seeded ${on.wall.r.toFixed(1)} against unseeded ${unseeded.wall.r.toFixed(1)}`,
);
check(
  'and follows the wall that changed colour without one either',
  unseeded.followed > off.followed * 1.5,
  `blue over red, rasterised ${off.followed.toFixed(3)} against unseeded ${unseeded.followed.toFixed(3)}`,
);

/*
 * **And the same room with no sun, lit by a wall that gives light off by itself.** Until 4.27.0 the trace returned nothing for it,
 * so a room of screens went dark as it was turned on. Held to the path tracer of the same room on its two channels with enough
 * light in them to be read; halved by the night factor, which is what the frame draws the wall by; and out once the wall is.
 *
 * **With `hdr=1`, so that the probes keep their range.** In eight bits a probe that averages its refreshes stops where a fifth of what
 * is left is under half a level: five levels short of a light that comes on, and five over one that has gone.
 */
const glowing = (await read('1', '0', '&hdr=1&glow=1')).result;
const half = (await read('1', '0', '&hdr=1&glow=1&night=0.5')).result;
const glow = farWallRange(60000, true);
for (const [k, name] of [
  [0, 'r'],
  [1, 'g'],
])
  check(
    `a wall that glows lights the room as a path tracer says, ${name === 'r' ? 'red' : 'green'}`,
    glowing.wall[name] >= glow.low[k] * 0.9 && glowing.wall[name] <= glow.high[k] * 1.1,
    `${glowing.wall[name].toFixed(1)} against ${glow.low[k].toFixed(1)} to ${glow.high[k].toFixed(1)}`,
  );
check(
  'and by half as much at half the night factor, as it is drawn',
  Math.abs(half.wall.r / glowing.wall.r - 0.5) < 0.03,
  `${half.wall.r.toFixed(1)} against ${glowing.wall.r.toFixed(1)}`,
);
check(
  'and the room is dark once it goes out',
  glowing.repainted.r < glowing.wall.r * 0.1,
  `${glowing.repainted.r.toFixed(1)} against ${glowing.wall.r.toFixed(1)}`,
);

process.exit(failed === 0 ? 0 : 1);
