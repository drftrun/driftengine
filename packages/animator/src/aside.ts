/**
 * What the joints of a limb do not do to a side, or backwards: a knee folds one way, a sole is rolled over only a little, and a
 * hand goes only a little aside at its wrist. And a sole that is rolled too far, rolled back.
 *
 * Each is told from the bones themselves and not from one turn about one axis, so a foot that is pointed or turned out is not
 * taken for one that is rolled, nor a hand whose palm is turned over for one that is bent.
 */
import { soften } from './evened.ts';
import type { Movement } from './movement.ts';
import { below, carry, copied, turnAt } from './movement.ts';
import type { Part, PersonRig, Side } from './person.ts';
import { SIDES } from './person.ts';
import type { V } from './turns.ts';
import {
  DEG,
  RAD,
  about,
  across,
  back,
  clamp,
  cross,
  dot,
  joined,
  minus,
  turned,
  unit,
  vec,
} from './turns.ts';

/** How far a sole is rolled to a side at most, in degrees: one recorded foot in a thousand is rolled farther. */
const SOLE = 35;
/** Under this much of a shin across it, a foot points along its own shin, and has no side to be rolled to. */
const ACROSS = 0.4;

const way = (rig: PersonRig, from: Part, to: Part): V =>
  unit(minus(vec(rig.at, rig.part[to] * 3), vec(rig.at, rig.part[from] * 3)));

/** How far a knee is bent the wrong way on each frame, in degrees: below nothing it is folded, as knees are. */
export function reversedOf(m: Movement, side: Side): Float64Array {
  const { rig } = m;
  const [thigh, shin] = [rig.part[`thigh.${side}`], rig.part[`shin.${side}`]];
  const upper = way(rig, `thigh.${side}`, `shin.${side}`);
  const lower = way(rig, `shin.${side}`, `foot.${side}`);
  const hinge = turned(rig.axes[thigh] ?? [0, 0, 0, 1], [1, 0, 0]);
  return Float64Array.from({ length: m.frames }, (_, f) => {
    const own = joined(back(turnAt(m, f, thigh)), turnAt(m, f, shin));
    const down = turned(own, lower);
    return -DEG * Math.atan2(dot(cross(upper, down), hinge), dot(upper, down));
  });
}

/** The way up a shin as its foot has it: how much of it is to the side of the foot, and how much out of the top of it. */
const over = (up: V, side: V): readonly [roll: number, much: number] => {
  const [x, y] = [dot(up, side), up[1]];
  return [DEG * Math.atan2(x, y), Math.hypot(x, y)];
};
function upOf(m: Movement, side: Side): { readonly up: (f: number) => V; readonly aside: V } {
  const { rig } = m;
  const [shin, foot] = [rig.part[`shin.${side}`], rig.part[`foot.${side}`]];
  const ahead = unit(across(way(rig, `foot.${side}`, `toe.${side}`), [0, 1, 0]));
  return {
    up: (f) => turned(joined(back(turnAt(m, f, foot)), turnAt(m, f, shin)), [0, 1, 0]),
    aside: cross([0, 1, 0], ahead),
  };
}

/** How far a sole is rolled over about the length of its foot on each frame, in degrees, to the one side or the other. */
export function rolledOf(m: Movement, side: Side): Float64Array {
  const { up, aside } = upOf(m, side);
  return Float64Array.from({ length: m.frames }, (_, f) => {
    const [roll, much] = over(up(f), aside);
    return much < ACROSS ? 0 : roll;
  });
}

/** How far a hand is bent to its thumb's side or its little finger's on each frame, in degrees, from how the body was built. */
export function asideOf(m: Movement, side: Side): Float64Array {
  const { rig } = m;
  const [fore, hand] = [rig.part[`forearm.${side}`], rig.part[`hand.${side}`]];
  const along = way(rig, `forearm.${side}`, `hand.${side}`);
  const thumb = turned(rig.axes[hand] ?? [0, 0, 0, 1], [1, 0, 0]);
  const lean = (v: V): number => DEG * Math.asin(clamp(dot(v, thumb), -1, 1));
  const built = lean(along);
  /* The forearm as the hand has it, which a palm that is turned over does not change. */
  return Float64Array.from({ length: m.frames }, (_, f) =>
    Math.abs(lean(turned(joined(back(turnAt(m, f, hand)), turnAt(m, f, fore)), along)) - built),
  );
}

/**
 * No sole rolled farther than an ankle goes, which is what a foot told to stay flat does as its shin lies down over it.
 *
 * It goes over about the line from its ankle to its ball, so neither of them moves: a foot that stands still stands, and no leg is
 * bent again for it. What that costs is the edge of the sole, which goes into the floor by what a boot is wide where the foot was
 * flat on it. A foot that is given its edge as well would have to lift its ankle, and the whole leg with it.
 */
export function solesKept(m: Movement): Movement {
  const { rig, frames } = m;
  let out = m;
  for (const side of SIDES) {
    const { up, aside } = upOf(m, side);
    const line = way(rig, `foot.${side}`, `toe.${side}`);
    const by = Float64Array.from({ length: frames }, (_, f) => {
      const was = up(f);
      const [roll, much] = over(was, aside);
      const to = clamp(roll, -SOLE, SOLE);
      if (roll === to) return 0;
      /* That line is not quite the foot's own length, so what takes the roll off is looked for. */
      let turn = 0;
      for (let go = 0; go < 5; go += 1)
        turn -= over(turned(about(line, -turn * RAD), was), aside)[0] - to;
      return turn * clamp((much - ACROSS) / 0.2, 0, 1);
    });
    if (by.every((x) => x === 0)) continue;
    if (out === m) out = copied(m);
    const even = soften(by, 1.2);
    const foot = rig.part[`foot.${side}`];
    const whole = [foot, ...below(rig, foot)];
    for (let f = 0; f < frames; f += 1)
      carry(out, f, whole, about(turned(turnAt(m, f, foot), line), (even[f] as number) * RAD));
  }
  return out;
}
