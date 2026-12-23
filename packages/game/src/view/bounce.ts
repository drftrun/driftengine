/**
 * Light that bounces, followed as it changes: what stands in a scene, told to the tracer every frame.
 *
 * The tracer walks through distance fields, so each shape has one made of it the first time it is wanted, one a frame at
 * most. It takes thirty-two at once, and they are the ones that fill most of what is seen: large things near by, before
 * small ones and far ones. Shapes are what it knows. Models, people and land catch the bounced light and give none back.
 *
 * What glows gives its light as well, one amount for all of a shape. One whose glow is a picture gives none: how much of it that is
 * nobody has counted, and a wall with one small screen on it is no wall of light.
 */
import { bakeObjectSdf } from '@driftengine/assets';
import type { RendererApi } from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { between } from './placing.ts';
import { shapeMesh } from './solidsMesh.ts';

/** What the engine composes in one frame. */
const MOST = 32;
/** How finely a field is made: cells along the longest side. A floor is wide and flat, and a ball is neither. */
const FINE = 48;
const ROUND = 24;

type Field = ReturnType<typeof bakeObjectSdf>;

interface Placed {
  thing: Thing;
  weight: number;
}

export class Bounce {
  private readonly fields = new Map<string, Field | null>();
  private readonly chosen: Placed[] = [];
  private readonly at = new Float32Array(16);
  private readonly color: [number, number, number] = [1, 1, 1];
  private readonly given: [number, number, number] = [0, 0, 0];

  constructor(private readonly renderer: RendererApi) {}

  /** Inside the frame, after it has begun. */
  declare(play: Play, eye: ArrayLike<number>, alpha: number): void {
    const { chosen } = this;
    chosen.length = 0;
    for (const thing of play.having('shape')) {
      if (!thing.shown || thing.number('shape', 'opacity') < 0.95) continue;
      if (thing.text('shape', 'finish') === 'glass') continue;
      const size = thing.triple('shape', 'size');
      const m = thing.drawn;
      const far = Math.hypot(
        (m[12] as number) - (eye[0] as number),
        (m[13] as number) - (eye[1] as number),
        (m[14] as number) - (eye[2] as number),
      );
      const large = Math.hypot(...size);
      chosen.push({ thing, weight: large / (2 + Math.max(0, far - large / 2)) });
    }
    if (chosen.length > MOST) chosen.sort((a, b) => b.weight - a.weight);
    let made = false;
    for (let i = 0; i < Math.min(MOST, chosen.length); i += 1) {
      const { thing } = chosen[i] as Placed;
      const kind = thing.text('shape', 'kind');
      const size = thing.triple('shape', 'size');
      const key = `${kind}|${size.map((one) => one.toFixed(2)).join('x')}`;
      let field = this.fields.get(key);
      if (field === undefined) {
        if (made) continue;
        made = true;
        field = this.make(kind, size);
        this.fields.set(key, field);
      }
      if (field === null) continue;
      between(thing, alpha, this.at, 0);
      linearColor(thing.text('shape', 'color'), this.color);
      const glow = thing.text('shape', 'glowMap') === '' ? thing.number('shape', 'glow') : 0;
      for (let c = 0; c < 3; c += 1) this.given[c] = (this.color[c] as number) * glow;
      this.renderer.addDistanceField(field, this.at, this.color, this.given);
    }
  }

  private make(kind: string, size: readonly [number, number, number]): Field | null {
    /* A sheet with no thickness has no inside, which is what a field is of. */
    if (kind === 'plane') return bakeObjectSdf(shapeMesh('box', [size[0], 0.1, size[2]]), FINE);
    try {
      return bakeObjectSdf(shapeMesh(kind, size), kind === 'box' ? FINE : ROUND);
    } catch {
      return null;
    }
  }
}
