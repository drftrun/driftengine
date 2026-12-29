/**
 * What it is to have one's head in a game's water: the water's own colours, as bright as the day over it, thicker or clearer
 * as the water says, and the world above in a window overhead.
 *
 * **It is asked where the eye is and nowhere else**, so a camera that follows a swimmer is in the water when it is, and not
 * when the swimmer alone is. Whether it is near enough goes by the waves over it; where exactly it is crossed is the renderer's
 * to say, which knows the sheet it draws.
 *
 * What it gives up: one water at a time, the first that holds the eye; and a room dry under a lake is dry only where the
 * water says how far down it goes.
 */
import {
  createUnderLiquid,
  createWavePoint,
  liquidPace,
  murkOf,
  underLiquid,
  wavePointAt,
} from '@driftengine/core';
import type { Environment, WaterBody } from '@driftengine/core';
import type { Play } from '../runtime/play.ts';
import { liquidOf, madeOf } from '../runtime/liquids.ts';
import { seaGain } from '../runtime/sea.ts';
import { colorsOf } from './nature.ts';

/** How far over it the eye may be and still have it in the picture: the lens the surface crosses is a hand wide. */
const NEAR = 0.2;
/** The murk every water starts with, which is then its liquid's own. */
const MURK = 0.06;

export class Underwater {
  private readonly wave = createWavePoint();
  private readonly body: WaterBody & {
    deepColor: [number, number, number];
    shallowColor: [number, number, number];
  } = { level: 0, deepColor: [0, 0, 0], shallowColor: [0, 0, 0] };
  private readonly inside = createUnderLiquid();

  /** Say what water the eye is in, for everything drawn after this, or that it is in none. */
  tell(
    play: Play,
    eye: ArrayLike<number>,
    env: Environment,
    seconds: number,
    wind: readonly [number, number],
  ): void {
    env.underwater = null;
    const [x, y, z] = [eye[0] as number, eye[1] as number, eye[2] as number];
    for (const lake of play.having('water')) {
      const murk = lake.number('water', 'murk');
      if (!lake.shown || murk <= 0) continue;
      const half = lake.number('water', 'size') / 2;
      if (half > 0 && (Math.abs(x - lake.x) > half || Math.abs(z - lake.z) > half)) continue;
      wavePointAt(
        x,
        z,
        seconds * liquidPace(liquidOf(lake)),
        wind[0],
        wind[1],
        seaGain(play, lake),
        this.wave,
      );
      const surfaceY = lake.y + this.wave.height;
      const reach = lake.number('water', 'reach');
      if (y > surfaceY + NEAR || (reach > 0 && y < lake.y - reach)) continue;

      const { body, inside } = this;
      const made = madeOf(lake);
      colorsOf(lake, body.deepColor, body.shallowColor);
      /* As the lake is drawn: the renderer adds the waves over the eye, off the sheet that is seen. */
      body.level = lake.y;
      body.density = made?.density ?? 0.75;
      body.liquid = made?.liquid;
      /* Thicker or thinner than the liquid is by as much as the setting is over or under what it starts at. */
      underLiquid(body, env, inside, (murkOf(body) * murk) / MURK);
      inside.darkening = lake.number('water', 'dims');
      env.underwater = inside;
      return;
    }
  }
}
