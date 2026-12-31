/**
 * Whether the sun's shadow maps are worth drawing: not while the sun gives no light, when nothing anywhere asks them.
 *
 * The passes come before the frame that says how bright the sun is. So this keeps what the last frame was drawn with and looks at it as it is now: a game has one environment and sets it before it draws, since it takes the
 * sun's direction from it for these very passes.
 *
 * **All that a frame was drawn with, and not what came last.** A bank of dust whose light is painted into its picture is drawn after everything else with an environment of its own, and that one has no sun. Going by it alone
 * the moving layer was left out while people stood in the sun: their shadow stayed on the wall where they had been, and they had none. So a map is left out only where nothing of the frame had light from the sun.
 *
 * **Only for a map that is drawn in every frame.** One that is drawn once, as a level opens at night, is wanted in the morning and nobody would draw it again. So a layer is left out only when the frame before asked for it as
 * well. And the one that people who move are in is emptied as it is first left out: read by whatever is lit after all, it says that nobody is there, and not where somebody was. The map that keeps rain out is no map of the sun.
 */
import type { Environment } from './environment.ts';

type Layer = 'static' | 'static-peel' | 'dynamic' | 'near' | 'shelter';

type Lit = Pick<Environment, 'directionalColor'>;
/** What is done with a layer that is asked for: drawn, opened with nothing in it, or left as it is. */
export type SunPassAnswer = 'drawn' | 'emptied' | 'left';

export class SunPasses {
  /** What this frame was lit with so far, and the one before it. Two lists that change places, so that nothing is made for a frame. */
  private now: Lit[] = [];
  private last: Lit[] = [];
  private frame = 0;
  private readonly asked = new Map<Layer, number>();
  private readonly empty = new Set<Layer>();

  /** A frame begins: what is asked for from here on is the next one's. */
  began(): void {
    this.frame += 1;
    [this.now, this.last] = [this.last, this.now];
    this.now.length = 0;
  }
  /** What a part of the frame is lit with. */
  litWith(env: Lit): void {
    if (!this.now.includes(env)) this.now.push(env);
  }
  /** What to do with a layer that is asked for now. */
  asks(layer: Layer): SunPassAnswer {
    const before = this.asked.get(layer);
    this.asked.set(layer, this.frame);
    const isKnown = this.now.length + this.last.length > 0;
    const isDrawn =
      layer === 'shelter' || !isKnown || before === undefined || before < this.frame - 1;
    if (isDrawn || this.now.some(hasSun) || this.last.some(hasSun)) {
      this.empty.delete(layer);
      return 'drawn';
    }
    if ((layer !== 'near' && layer !== 'dynamic') || this.empty.has(layer)) return 'left';
    this.empty.add(layer);
    return 'emptied';
  }
}

const hasSun = ({ directionalColor: [r, g, b] }: Lit): boolean =>
  (r as number) > 0 || (g as number) > 0 || (b as number) > 0;
