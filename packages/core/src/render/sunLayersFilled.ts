/**
 * Which of the sun's layers hold what a frame may read, told by its passes as they open and close. One rule for both backends.
 *
 * **Not whether a layer exists**: a texture is born with something in it and keeps what was last drawn, so a frame reads what a pass has filled
 * and no other. The peel is of the frame whose static pass it follows. A mover's layer stays as it is until it is drawn again, since a world may
 * draw it only when something moved.
 *
 * **What is near is of that frame as well.** It stands in the static layer's place inside its square, still things and all, so one that is left
 * over is another place's: a camera that went too far off for it had the shadows of where it had been on the ground, and an editor those of the
 * scene that was open before. What this gives up is a `near` pass drawn less often than the static one.
 */
import { sunLayersRead } from './shadowMap.ts';
import type { SunShadowLayer } from './shadowMap.ts';

export class SunLayersFilled {
  private peel = false;
  private movers = false;
  private near = false;

  opened(layer: SunShadowLayer): void {
    /* The static layer opens first, so a frame's peel and what is near count from here. */
    if (layer !== 'static') return;
    this.peel = false;
    if (this.near) this.movers = false;
    this.near = false;
  }

  closed(layer: SunShadowLayer): void {
    if (layer === 'static-peel') this.peel = true;
    if (layer !== 'dynamic' && layer !== 'near') return;
    this.movers = true;
    this.near = layer === 'near';
  }

  /** The maps were made anew, with nothing in them. */
  remade(): void {
    this.peel = false;
    this.movers = false;
    this.near = false;
  }

  /** The bits a frame reads by: see `sunLayersRead`. `hasPeel` is whether there is a peel to read at all. */
  read(hasPeel = true): number {
    return sunLayersRead(hasPeel && this.peel, this.movers, this.near);
  }
}
