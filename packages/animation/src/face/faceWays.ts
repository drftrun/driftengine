/**
 * Ways people differ, made out of one head and what is where on it, for a game that has no model of many people.
 *
 * Each is a few soft pulls: a place, how far round it the skin goes along, and where to. A pull reaches through the head and not along its skin, so two lips
 * that touch go together, a lid goes with what is behind it, and as long as no pull is steeper than the skin is wide nothing folds or tears.
 *
 * **Nothing here is measured. How far each goes, and how often, are decisions**: about what grown people differ by, a few millimetres on a face that is nine
 * centimetres from eye to eye. What they give up is everything that goes together in people, a broad jaw with a heavy brow, and what no pull says: skin that
 * hangs, a hump, an age. A model made from people has those. What would make it wrong is a head that is no grown person's, whose pulls are too broad for it.
 */
import { exactExp } from '@driftengine/core';

import type { FaceHead, OwnMarks, Place } from './head.ts';
import { FaceFrame, between, placeAt } from './head.ts';
import type { FaceWay } from './ways.ts';

/** Where, how far to each side, up and ahead it reaches, and where to: all in the head's own measure, in which the eyes are one apart. */
type Pull = readonly [at: Place, reach: Place, to: Place];
/** The same on the other side, for what is so on both sides alike. */
const both = ([[x, y, z], reach, [a, b, c]]: Pull): Pull[] => [
  [[x, y, z], reach, [a, b, c]],
  [[-x, y, z], reach, [-a, b, c]],
];
/** One side up or out as the other goes down or in, for nobody is even. */
const uneven = ([[x, y, z], reach, [a, b, c]]: Pull): Pull[] => [
  [[x, y, z], reach, [a, b, c]],
  [[-x, y, z], reach, [a, -b, -c]],
];
const moved = ([x, y, z]: Place, a: number, b: number, c: number): Place => [x + a, y + b, z + c];

/** What is on both sides, as the left one of a head that is even. */
function evened(marks: OwnMarks): Record<keyof OwnMarks, Place> {
  const out = {} as Record<keyof OwnMarks, Place>;
  for (const [name, mark] of Object.entries(marks) as [keyof OwnMarks, Place | [Place, Place]][]) {
    if (typeof mark[0] === 'number') {
      out[name] = [0, mark[1] as number, mark[2] as number];
      continue;
    }
    const [l, r] = mark as [Place, Place];
    out[name] = [(l[0] - r[0]) / 2, (l[1] + r[1]) / 2, (l[2] + r[2]) / 2];
  }
  return out;
}

/** Every way by name, as the pulls of one spread. `back` is as far behind as the head goes. */
function pulls(marks: OwnMarks, back: number): Record<string, Pull[]> {
  const m = evened(marks);
  const eye = between(m.eyeInner, m.eyeOuter);
  const base = moved(m.noseWings, -m.noseWings[0], -0.02, 0.05);
  const cheek = between(between(m.cheekbones, m.jawCorners), m.mouthCorners, 0.45);
  return {
    jawWide: both([m.jawCorners, [0.34, 0.34, 0.45], [0.042, 0, 0]]),
    chinLong: [[m.chin, [0.5, 0.36, 0.5], [0, -0.05, 0]]],
    chinAhead: [[m.chin, [0.36, 0.26, 0.4], [0, 0, 0.038]]],
    chinWide: both([moved(m.chin, 0.2, 0.02, -0.05), [0.16, 0.2, 0.3], [0.026, 0, 0]]),
    noseLong: [[base, [0.26, 0.2, 0.3], [0, -0.032, 0]]],
    noseAhead: [[m.noseTip, [0.17, 0.2, 0.25], [0, 0, 0.026]]],
    noseTipUp: [[m.noseTip, [0.13, 0.13, 0.14], [0, 0.016, 0]]],
    noseWide: both([m.noseWings, [0.12, 0.15, 0.2], [0.02, 0, 0]]),
    noseBridge: [[between(m.noseRoot, m.noseTip, 0.35), [0.11, 0.2, 0.22], [0, 0, 0.026]]],
    cheekbones: both([m.cheekbones, [0.27, 0.2, 0.34], [0.032, 0, 0.012]]),
    cheeksFull: both([cheek, [0.26, 0.26, 0.34], [0.03, 0, 0.016]]),
    browAhead: [[moved(m.brows, -m.brows[0], 0, 0), [0.5, 0.12, 0.3], [0, 0, 0.02]]],
    /* As one, and never its inner ends alone: that is a frown. */
    browHigh: [[moved(m.brows, -m.brows[0], 0.02, 0), [0.6, 0.12, 0.4], [0, 0.02, 0]]],
    eyesApart: both([eye, [0.2, 0.17, 0.3], [0.019, 0, 0]]),
    eyesHigh: [[moved(eye, -eye[0], 0, 0), [0.6, 0.2, 0.4], [0, 0.018, 0]]],
    eyesDeep: both([eye, [0.22, 0.14, 0.3], [0, 0, -0.017]]),
    eyesSlant: [
      ...both([m.eyeOuter, [0.15, 0.12, 0.25], [0, 0.017, 0]]),
      ...both([m.eyeInner, [0.12, 0.1, 0.25], [0, -0.007, 0]]),
    ],
    eyesLong: both([m.eyeOuter, [0.13, 0.12, 0.25], [0.013, 0, 0]]),
    mouthWide: both([m.mouthCorners, [0.16, 0.15, 0.25], [0.028, 0, 0]]),
    mouthHigh: [[m.lips, [0.36, 0.17, 0.35], [0, 0.024, 0]]],
    mouthAhead: [[m.lips, [0.3, 0.2, 0.3], [0, 0, 0.02]]],
    lipsFull: [
      [moved(m.lips, 0, 0.07, 0), [0.22, 0.065, 0.2], [0, 0.015, 0.012]],
      [moved(m.lips, 0, -0.08, 0), [0.22, 0.07, 0.2], [0, -0.019, 0.013]],
    ],
    skullWide: both([
      [0.85, 0.5, m.ears[2]],
      [0.45, 0.6, 0.7],
      [0.05, 0, 0],
    ]),
    skullLong: [
      [
        [0, 0.35, back],
        [0.9, 0.8, 0.7],
        [0, 0, -0.065],
      ],
    ],
    skullHigh: [[m.crown, [0.9, 0.5, 0.9], [0, 0.055, 0]]],
    forehead: [[between(m.brows, m.crown, 0.5), [0.6, 0.3, 0.4], [0, 0, 0.032]]],
    earsOut: both([moved(m.ears, 0.1, 0, 0), [0.17, 0.3, 0.22], [0.025, 0, 0]]),
    earsLong: [
      ...both([moved(m.ears, 0.08, 0.24, 0), [0.15, 0.16, 0.22], [0, 0.024, 0]]),
      ...both([moved(m.ears, 0.08, -0.24, 0), [0.15, 0.16, 0.22], [0, -0.024, 0]]),
    ],
    chinAside: [[m.chin, [0.6, 0.4, 0.6], [0.013, 0, 0]]],
    noseAside: [[m.noseTip, [0.16, 0.24, 0.25], [0.009, 0, 0]]],
    jawUneven: uneven([m.jawCorners, [0.34, 0.34, 0.45], [0.01, 0, 0]]),
    eyesUneven: uneven([eye, [0.24, 0.2, 0.3], [0, 0.003, 0]]),
    browsUneven: uneven([m.brows, [0.26, 0.13, 0.3], [0, 0.004, 0]]),
    mouthUneven: uneven([m.mouthCorners, [0.18, 0.15, 0.25], [0, 0.0035, 0]]),
    earsUneven: uneven([moved(m.ears, 0.08, 0, 0), [0.17, 0.3, 0.22], [0, 0.013, 0]]),
  };
}

/** Those ways for a head, each for one spread. Pick among them by name, or hand all of them on. */
export function faceWays(head: Pick<FaceHead, 'skin' | 'marks'>): FaceWay[] {
  const frame = new FaceFrame(head);
  const at = head.skin.positions;
  const own = Array.from({ length: at.length / 3 }, (_, v) => frame.toOwn(placeAt(at, v)));
  const back = own.reduce((least, [, , z]) => Math.min(least, z), 0);
  return Object.entries(pulls(frame.marks, back)).map(([name, each]) => {
    const offsets = new Float32Array(at.length);
    own.forEach(([x, y, z], v) => {
      let [a, b, c] = [0, 0, 0];
      for (const [[px, py, pz], [rx, ry, rz], to] of each) {
        const far = ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 + ((z - pz) / rz) ** 2;
        /* Past five times its reach there is a hair's breadth in a million left of it. */
        if (far > 25) continue;
        const much = exactExp(-0.5 * far);
        a += much * to[0];
        b += much * to[1];
        c += much * to[2];
      }
      offsets.set(frame.outward([a, b, c]), v * 3);
    });
    return { name, offsets, spread: 1 };
  });
}
