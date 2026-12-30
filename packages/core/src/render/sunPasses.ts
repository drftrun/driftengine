/**
 * Whether the sun's shadow maps are worth drawing: not while the sun gives no light, when nothing anywhere asks them.
 *
 * The passes come before the frame that says how bright the sun is. So this keeps the environment the last frame was drawn with and looks at it as it is now: a game has one and sets it before it draws, since it takes the
 * sun's direction from it for these very passes.
 *
 * **Only for a map that is drawn in every frame.** One that is drawn once, as a level opens at night, is wanted in the morning and nobody would draw it again. So a layer is left out only when the frame before asked for it as
 * well. What it gives up is a picture: in a game that makes a new environment for every frame, the sun that is switched on has the map of an earlier moment for one of them. The map that keeps rain out is no map of the sun.
 */
import type { Environment } from './environment.ts';

type Layer = 'static' | 'static-peel' | 'dynamic' | 'near' | 'shelter';

export class SunPasses {
  private env: Pick<Environment, 'directionalColor'> | null = null;
  private frame = 0;
  private readonly asked = new Map<Layer, number>();

  /** A frame begins: what is asked for from here on is the next one's. */
  began(): void {
    this.frame += 1;
  }
  /** What the frame is lit with. */
  litWith(env: Pick<Environment, 'directionalColor'>): void {
    this.env = env;
  }
  /** Whether to draw a layer that is asked for now. */
  wants(layer: Layer): boolean {
    const before = this.asked.get(layer);
    this.asked.set(layer, this.frame);
    if (layer === 'shelter' || this.env === null || before === undefined || before < this.frame - 1)
      return true;
    const [r, g, b] = this.env.directionalColor;
    return (r as number) > 0 || (g as number) > 0 || (b as number) > 0;
  }
}
