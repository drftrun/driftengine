/** The beginnings and the ends of movements, so that one goes over into the next without anybody sliding. */
import { planted } from './legs.ts';
import type { Movement } from './movement.ts';
import { copied, placeOf, placesOf, setTurn, turnAt } from './movement.ts';
import { between, vec } from './turns.ts';

/** How many frames an end takes to go over. */
const OVER = 7;

/**
 * How a movement begins. `eased`: out of the stance, a little more of it each frame. `struck`: it is done to them, so from the
 * frame after the first all of them is somewhere else, and only their feet are still where they stood and go over. `thrown`: nor
 * are those.
 */
export type Beginning = 'eased' | 'struck' | 'thrown';

/**
 * A movement whose ends are as `told` has them, gone over into within a few frames. With `loop`, `told` is what comes before
 * the beginning, and only the end goes over into it, so that the last frame is the first again.
 *
 * It is the feet's places that go over and not only the joints' turns: turns that fade while the hips are on their way drag a
 * standing foot along, which is what most sliding feet come from.
 */
export function smoothEnds(
  m: Movement,
  told: Movement,
  loop = false,
  begins: Beginning = 'eased',
): Movement {
  const { rig, frames } = m;
  const over = Math.min(OVER, Math.floor(frames / 3));
  if (over < 2) return m;
  const out = copied(m);
  /* How much of each frame's joints is as it was told, and of where its feet are. */
  const turns = new Float64Array(frames);
  const share = new Float64Array(frames);
  const source = new Int32Array(frames);
  for (let i = 0; i < over; i += 1) {
    const w = 0.5 + 0.5 * Math.cos((Math.PI * i) / over);
    const end = frames - 1 - i;
    turns[end] = share[end] = w;
    source[end] = loop ? told.frames - 1 - i : end;
    if (loop) continue;
    turns[i] = begins === 'eased' || i === 0 ? w : 0;
    share[i] = begins === 'thrown' ? 0 : w;
    source[i] = i;
  }
  for (let f = 0; f < frames; f += 1) {
    const w = turns[f] as number;
    if (w === 0) continue;
    const g = source[f] as number;
    for (let j = 0; j < rig.joints.length; j += 1)
      setTurn(out, f, j, between(turnAt(m, f, j), turnAt(told, g, j), w));
    for (let c = 0; c < 3; c += 1)
      out.hips[f * 3 + c] =
        (m.hips[f * 3 + c] as number) * (1 - w) + (told.hips[g * 3 + c] as number) * w;
  }
  const [was, stood] = [placesOf(m), placesOf(told)];
  return planted(
    out,
    (f, j) => placeOf(was, m, f, j),
    (f, j) => vec(stood, ((source[f] as number) * rig.joints.length + j) * 3),
    share,
  );
}
