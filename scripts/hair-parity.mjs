/**
 * Whether the device puts every hair where `placeOfHair` does, and every lock that goes after guides where `Followers.follow` does.
 *
 * The arithmetic is written twice, in TypeScript and in WGSL, because one is what a test can ask and the other is what a frame can afford.
 * This grows one head on both and compares every place of every hair. It says that the two agree and nothing more: what says that a hair
 * is where it should be is `packages/hair/src/grow.test.ts`.
 *
 * Run by hand, like `gi-parity.mjs`, because it needs a device: `node --conditions=drift-source --import tsx scripts/hair-parity.mjs`.
 */
import { openGpuCompute } from '../packages/core/scripts/gpuCompute.mjs';
import { growHairs, placeOfHair } from '../packages/hair/src/grow.ts';
import { HairMotion } from '../packages/hair/src/motion.ts';
import { FOLLOW_WGSL } from '../packages/hair/src/shaders/follow.ts';
import { GROW_WGSL } from '../packages/hair/src/shaders/grow.ts';
import { FRAME, FRAME_FLOATS } from '../packages/hair/src/shaders/shared.ts';

const [LOCKS, STEPS, PLACES] = [40, 9, 13];
const n = LOCKS * STEPS;
const locks = {
  steps: STEPS,
  line: new Float32Array(n * 3),
  out: new Float32Array(n * 3),
  wide: new Float32Array(LOCKS * 2),
};
/* Curved, leaning and each another way, so that no axis can be mistaken for another. */
for (let k = 0; k < LOCKS; k += 1) {
  locks.wide.set([0.006 + (k % 5) * 0.002, 0.003 + (k % 3) * 0.001], k * 2);
  for (let s = 0; s < STEPS; s += 1) {
    const [a, t] = [k * 0.4, s / (STEPS - 1)];
    locks.line.set(
      [
        Math.cos(a) * (0.08 + 0.05 * t),
        0.1 - 0.25 * t * t,
        Math.sin(a + t * 0.6) * (0.09 + 0.03 * t),
      ],
      (k * STEPS + s) * 3,
    );
    const l = Math.hypot(Math.cos(a), 0.3, Math.sin(a));
    locks.out.set([Math.cos(a) / l, 0.3 / l, Math.sin(a) / l], (k * STEPS + s) * 3);
  }
}
const hairs = growHairs(locks, { hairs: 3000 });
const frame = new Float32Array(FRAME_FLOATS);
frame.set([hairs.count, PLACES, STEPS, 0], FRAME.counts);
const rows = new Float32Array(n * 8);
for (let i = 0; i < n; i += 1) {
  const k = Math.floor(i / STEPS);
  rows.set([...locks.line.subarray(i * 3, i * 3 + 3), locks.wide[k * 2]], i * 8);
  rows.set([...locks.out.subarray(i * 3, i * 3 + 3), locks.wide[k * 2 + 1]], i * 8 + 4);
}
const gpu = await openGpuCompute();
try {
  const out = await gpu.run({
    wgsl: GROW_WGSL.replace('var<uniform> frame', 'var<storage, read> frame'),
    workgroups: [Math.ceil((hairs.count * PLACES) / 64)],
    buffers: [
      { type: 'f32', values: frame, readOnly: true },
      { type: 'f32', values: hairs.seeds, readOnly: true },
      { type: 'f32', values: rows, readOnly: true },
      { type: 'f32', length: hairs.count * PLACES * 4, read: true },
    ],
  });
  let worst = 0;
  for (let h = 0; h < hairs.count; h += 1)
    for (let s = 0; s < PLACES; s += 1) {
      const want = placeOfHair(locks, hairs, h, s / (PLACES - 1));
      for (let c = 0; c < 3; c += 1)
        worst = Math.max(worst, Math.abs(want[c] - out[3][(h * PLACES + s) * 4 + c]));
    }
  console.log(
    `${hairs.count} hairs of ${PLACES} places: the two are ${(worst * 1e6).toFixed(3)} thousandths of a millimetre apart at the most`,
  );

  /* A head that steps aside and turns, with a quarter of its locks worked out and the rest after those. */
  const motion = new HairMotion(locks, { guides: LOCKS / 4 });
  for (let i = 0; i < 40; i += 1) {
    const [turn, x] = [0.5 * Math.sin(i * 0.2), 0.1 * Math.sin(i * 0.3)];
    const [c, d] = [Math.cos(turn), Math.sin(turn)];
    motion.step([c, 0, -d, 0, 0, 1, 0, 0, d, 0, c, 0, x, 0, 0, 1], 1 / 60);
  }
  const gone = new Float32Array(motion.guides.length * STEPS * 8);
  motion.followers.send(motion.guideLine, motion.guideOut, gone);
  const led = await gpu.run({
    wgsl: FOLLOW_WGSL.replace('override STEPS: u32;', `const STEPS = ${STEPS}u;`),
    workgroups: [Math.ceil((motion.followers.count * STEPS) / 64)],
    buffers: [
      { type: 'f32', values: gone, readOnly: true },
      { type: 'f32', values: rows, readOnly: true },
      { type: 'u32', values: new Uint32Array(motion.followers.ties()), readOnly: true },
      { type: 'f32', values: rows, read: true },
    ],
  });
  let [off, went] = [0, 0];
  for (let i = 0; i < n; i += 1)
    for (let c = 0; c < 3; c += 1) {
      off = Math.max(
        off,
        Math.abs(motion.line[i * 3 + c] - led[3][i * 8 + c]),
        Math.abs(motion.out[i * 3 + c] - led[3][i * 8 + 4 + c]),
      );
      went = Math.max(went, Math.abs(motion.line[i * 3 + c] - locks.line[i * 3 + c]));
    }
  console.log(
    `${LOCKS} locks after ${motion.guides.length} guides, gone as far as ${(went * 1e3).toFixed(1)} mm: ${(off * 1e6).toFixed(3)} thousandths of a millimetre apart at the most`,
  );
  /* A hundredth of a millimetre is a tenth of a hair, and hair that went nowhere would have shown nothing. */
  process.exitCode = worst < 1e-5 && off < 1e-5 && went > 1e-3 ? 0 : 1;
} finally {
  await gpu.close();
}
