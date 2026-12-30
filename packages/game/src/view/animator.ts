/**
 * What a thing with an animator does: the animation of the state it is seen in, walking become running little by little
 * as it goes faster, and an animation over its upper body whatever its legs do.
 *
 * A person's bones are mixed as turns and placed once, so a layer and a blend are the same arithmetic for a person made
 * here and for a model whose skeleton is a person's.
 */
import { JOINTS } from '../people/rig.ts';
import type { Rig } from '../people/rig.ts';
import { UPPER, lengthOfName, mixTurns, noTurns, turnsOfName } from '../people/handMade.ts';
import type { Q } from '../people/handMade.ts';
import { CHANNELS, applyTurns } from '../people/posture.ts';
import type { Placed } from '../people/posture.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';

const STATES = new Set(['stand', 'walk', 'run', 'jump', 'fall']);

/** What a thing is to do in the state it is seen in, by its animator: a name, or empty for the engine's own. */
export function stateNamed(thing: Thing, state: string): string {
  return thing.components.has('animator') && STATES.has(state) ? thing.text('animator', state) : '';
}

const base = noTurns(JOINTS.length);
const other = noTurns(JOINTS.length);
const baseMove: [number, number, number] = [0, 0, 0];
const otherMove: [number, number, number] = [0, 0, 0];
const row = new Float32Array(CHANNELS);

/**
 * The thing posed through its animator, where that has something to mix: its state's animation, walking and running by
 * how fast it goes, its upper body over that. `doing` is what it is seen doing, `part` how far through it, `speed` how
 * fast it goes in metres a second, `tall` its height over a person's and `slope` how steep the ground is along its way. Answers whether it posed it.
 */
export function animated(
  play: Play,
  thing: Thing,
  rig: Rig,
  doing: string,
  name: string,
  part: number,
  speed: number,
  tall: number,
  seconds: number,
  out: Placed,
  slope = 0,
): boolean {
  if (!thing.components.has('animator')) return false;
  const upper = thing.text('animator', 'upper');
  const blends = thing.number('animator', 'bySpeed') !== 0 && (doing === 'walk' || doing === 'run');
  if (upper === '' && !blends) return false;
  if (!turnsOfName(play.project, rig, name, part, row, base as Q[], baseMove, slope)) return false;
  if (blends) {
    const walk = stateNamed(thing, 'walk') || 'walk';
    const run = stateNamed(thing, 'run') || 'run';
    /* From all walking at a walk's own pace to all running at a run's, by how fast it goes between them. */
    const toward = Math.max(0, Math.min(1, (speed - 1.42 * tall) / ((4.3 - 1.42) * tall)));
    const [from, to] = doing === 'walk' ? [walk, run] : [run, walk];
    const amount = doing === 'walk' ? toward : 1 - toward;
    if (
      from === name &&
      amount > 0.001 &&
      turnsOfName(play.project, rig, to, part, row, other as Q[], otherMove, slope)
    ) {
      mixTurns(base as Q[], other as Q[], amount);
      for (let k = 0; k < 3; k += 1)
        baseMove[k] =
          (baseMove[k] as number) + ((otherMove[k] as number) - (baseMove[k] as number)) * amount;
    }
  }
  const amount = thing.number('animator', 'upperAmount');
  if (upper !== '' && amount > 0) {
    /* On a clock of its own, round and round: a wave goes on as long as it is asked for. */
    const long = Math.max(0.01, lengthOfName(play.project, upper));
    if (
      turnsOfName(play.project, rig, upper, (seconds % long) / long, row, other as Q[], otherMove)
    )
      mixTurns(base as Q[], other as Q[], amount, UPPER);
  }
  applyTurns(rig, base as Q[], baseMove, out);
  return true;
}
