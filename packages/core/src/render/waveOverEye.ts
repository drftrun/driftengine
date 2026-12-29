/**
 * How much higher than its still level the water stands over the eye, so that a look is under water where a wave is over it
 * and in the air where a trough is, and not by where the water would be with no wind.
 *
 * `env.underwater.surfaceY` is the water's still level, as `WaterBody.level` is. By that alone an eye a hand under it with a
 * trough passing had the sky drawn as if from below, over water that was plainly seen from above; and one under a crest saw
 * the bed as through air.
 *
 * **Of the frame before**, because what a look goes through is asked for from the first draw on and the waves are said only
 * where the water is drawn, after everything else. In a sixtieth of a second a full sea moves by three centimetres at
 * the most. A frame that drew no such water has the level as it was said.
 *
 * **A height of the caller's own is taken as it is**: only a surface at the very level of a body that is drawn is lifted by
 * that body's waves, so a game that adds them itself does not have them twice.
 *
 * **The surface that is drawn, and not the waves it is drawn after**: the open sea is flat from corner to corner of cells four
 * metres wide, and the wave of five metres among its waves is some centimetres off that, which is where an eye half in the
 * water is. So it is found on the sheet's own three corners, carried where the waves carry them.
 *
 * **And how high its waves go anywhere**, which is where a look from under it may still be in water: a post under a crest further
 * off stands higher than the water over the eye, and whatever is truly over the water is behind the sheet or in its window.
 *
 * What it gives up: ripples, which are a finger high, and the eye's own way since the last frame. What would make it wrong is
 * two bodies at one level with other waves in each, where the eye is in both: the last one drawn is taken.
 */
import type { UnderwaterAtmosphere } from './atmosphere.ts';
import type { ResolvedWater } from './waterDraw.ts';
import type { WaterBody } from './waterRenderer.ts';
import { liquidPace } from './liquid.ts';
import { GERSTNER_CREST, WAVE_FADE, createWavePoint, waterParticleAt } from './waveField.ts';

/** How near two heights are for one to have been said of the other, in metres. */
const SAME = 1e-3;

/** How often the place on the sheet that the waves have carried over the eye is asked for: each answer moves far less than the last. */
const ASKS = 6;

/** How much higher than its still level a water stands: over the eye, and at the most anywhere. */
export interface OverEye {
  readonly height: number;
  readonly crest: number;
}

export class WaveOverEye implements OverEye {
  /** What this frame's looks go by, in metres. */
  height = 0;
  crest = 0;
  private next = 0;
  private nextCrest = 0;
  private readonly wave = createWavePoint();
  /** Of a place on the sheet: how far its corners have it carried, along the sheet's own two axes, and how high. */
  private readonly carried = new Float64Array(3);

  /** At the start of a frame: what the last one's water came to is what this one goes by. */
  begin(): void {
    this.height = this.next;
    this.crest = this.nextCrest;
    this.next = 0;
    this.nextCrest = 0;
  }

  /** Where a body of water is drawn: `laid` is where it lies and how built up its sea is, `seconds` the clock it is drawn by. */
  meet(
    body: Pick<WaterBody, 'level' | 'liquid'>,
    underwater: UnderwaterAtmosphere | null | undefined,
    eye: ArrayLike<number>,
    laid: ResolvedWater,
    seconds: number,
  ): void {
    if (underwater === null || underwater === undefined) return;
    if (!(Math.abs(underwater.surfaceY - body.level) < SAME) || !(laid.waveGain > 0)) return;
    const { origin, forward, nearHalf, cell } = laid;
    const [fx, fz] = [forward[0] as number, forward[1] as number];
    const dx = (eye[0] as number) - (origin[0] as number);
    const dz = (eye[2] as number) - (origin[1] as number);
    const [across, along] = [fz * dx - fx * dz, fx * dx + fz * dz];
    if (Math.abs(across) >= (nearHalf[0] as number) || Math.abs(along) >= (nearHalf[1] as number))
      return;
    if (!((cell[0] as number) > 0) || !((cell[1] as number) > 0)) return;
    const own = seconds * liquidPace(body.liquid);
    const { carried } = this;
    let [u, v] = [across, along];
    for (let ask = 0; ask < ASKS; ask += 1) {
      this.carry(u, v, laid, own);
      u = across - (carried[0] as number);
      v = along - (carried[1] as number);
    }
    this.carry(u, v, laid, own);
    this.next = carried[2] as number;
    this.nextCrest = laid.waveGain * GERSTNER_CREST;
  }

  /** A place on the sheet at rest, between the three corners it lies in, into `carried`. The split of a cell is `buildWaterGrid`'s. */
  private carry(u: number, v: number, laid: ResolvedWater, seconds: number): void {
    const [cu, cv] = [laid.cell[0] as number, laid.cell[1] as number];
    const [i, j] = [Math.floor(u / cu), Math.floor(v / cv)];
    const [s, t] = [u / cu - i, v / cv - j];
    this.carried.fill(0);
    const far = s + t > 1;
    if (far) this.corner(i + 1, j + 1, s + t - 1, laid, seconds);
    else this.corner(i, j, 1 - s - t, laid, seconds);
    this.corner(i + 1, j, far ? 1 - t : s, laid, seconds);
    this.corner(i, j + 1, far ? 1 - s : t, laid, seconds);
  }

  /** One corner's part in it. */
  private corner(i: number, j: number, share: number, laid: ResolvedWater, seconds: number): void {
    const { origin, forward, windDir, nearHalf, cell } = laid;
    const [fx, fz] = [forward[0] as number, forward[1] as number];
    const [u, v] = [i * (cell[0] as number), j * (cell[1] as number)];
    const gain = laid.waveGain * fadeAt(u, v, nearHalf);
    const { wave, carried } = this;
    waterParticleAt(
      (origin[0] as number) + fz * u + fx * v,
      (origin[1] as number) - fx * u + fz * v,
      seconds,
      windDir[0] as number,
      windDir[1] as number,
      gain,
      wave,
    );
    carried[0] = (carried[0] as number) + share * (fz * wave.sideX - fx * wave.sideZ);
    carried[1] = (carried[1] as number) + share * (fx * wave.sideX + fz * wave.sideZ);
    carried[2] = (carried[2] as number) + share * wave.height;
  }
}

/** `waveFadeAt` of `shaders/waterEdge.ts`: how much of the waves a body still has at a place of it, none at its rim. */
function fadeAt(u: number, v: number, nearHalf: ArrayLike<number>): number {
  const across = Math.abs(u) / Math.max(nearHalf[0] as number, 1e-4);
  const along = Math.abs(v) / Math.max(nearHalf[1] as number, 1e-4);
  const [from, to] = WAVE_FADE;
  const t = Math.min(1, Math.max(0, (Math.max(across, along) - from) / (to - from)));
  return 1 - t * t * (3 - 2 * t);
}
