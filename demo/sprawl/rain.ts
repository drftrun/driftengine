/**
 * Rain falling about the walker, on the wind it drifts on, (1.4, 0.3), and kept off by the city's own
 * roofs: whatever casts a shadow keeps out rain.
 *
 * **How hard it rains is how many fall**, an even share of them all, as each one's place is a hash of
 * its number. The city's light is what lights it, so a midnight downpour is a shimmer round the lamps.
 */
import { Precipitation } from '../../packages/core/src/index';
import type {
  Camera,
  Environment,
  RendererApi,
  ShadowCasters,
} from '../../packages/core/src/index';

const WIND_X = 1.4;
const WIND_Z = 0.3;

export class CityRain {
  private readonly falling = new Precipitation({ kind: 'rain', speedMps: 11 });

  constructor(private readonly renderer: RendererApi) {}

  /** Fall `dt` seconds about (x, y, z), `rain` of all there could be. */
  update(dt: number, x: number, y: number, z: number, rain: number): void {
    this.falling.setAmount(Math.min(1, Math.max(0, rain)));
    this.falling.update(dt, x, y, z, WIND_X, WIND_Z);
  }

  /** What keeps it off. With the shadow passes, before the frame. */
  shelter(casters: ShadowCasters): void {
    if (this.falling.look.amount > 0) this.falling.shelter(this.renderer, casters);
  }

  draw(camera: Camera, env: Environment): void {
    this.renderer.drawPrecipitation(this.falling, camera, env);
  }
}
