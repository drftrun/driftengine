/**
 * How much of what is behind it a particle hides, apart from how much it adds: what the
 * `'premultiplied'` blend reads, as the four numbers a fragment stage is handed (`uCover`).
 *
 * **One draw where there were two.** A flame hides what is behind its core and only glows at its edge.
 * `'alpha'` hides as much as it shows and `'additive'` hides nothing, so a tongue of fire was drawn
 * twice, once by each. Premultiplied, a pixel is added as it is and its alpha alone says how much of
 * the pixel behind survives, and between hiding all of its opacity and none of it there is a share:
 * **a cover of 1 is the alpha blend and a cover of 0 is the additive one**, to the arithmetic.
 *
 * **By age, and not a number a particle carries.** The share at birth and the share at death, as a
 * pool's sizes and colours are given, is what turns fire into the smoke it leaves in one pool, and the
 * age is in every stream already: a device's own particles (`DeviceParticles`) have it too, and no
 * stream grew. What it gives up is a share a caller works out particle by particle; two batches do
 * that, or an age of the caller's own. **What would make it wrong** is an effect whose hiding follows
 * neither its age nor its image.
 *
 * **Under fog the two halves part**: what covers takes on the colour of the haze, as a blended card
 * does, and what is added fades into it and lends nothing, as a spark does. So the haze's own colour
 * comes in by as much as the pixel hides. See `throughMediumBy` in `shaders/particle.ts`.
 *
 * **What it gives up against `'additive'`** is that a sum needs no order and this does wherever it
 * covers, so a batch that covers wants `sort`, as an alpha one does.
 */
import type { ParticleBatchOptions } from './particleBatch.ts';

type Asked = Pick<ParticleBatchOptions, 'blend' | 'cover' | 'premultipliedImage'>;

/**
 * `uCover` for a batch, into `out`: the share at birth, how far it goes from there to death, 1 where
 * the batch is blended premultiplied, and 1 where a sprite's image is stored so.
 *
 * Exactly `1, 0, 0, 0` for the other two blends whatever else was asked, because the fog multiplies by
 * the share for all three and a multiply by one is the only one that changes nothing.
 */
export function resolveParticleCover<Out extends { [index: number]: number }>(
  options: Asked,
  out: Out,
): Out {
  const premultiplied = options.blend === 'premultiplied';
  const cover = premultiplied ? (options.cover ?? 1) : 1;
  const birth = share(typeof cover === 'number' ? cover : cover[0]);
  const death = share(typeof cover === 'number' ? cover : cover[1]);
  out[0] = birth;
  out[1] = death - birth;
  out[2] = premultiplied ? 1 : 0;
  out[3] = premultiplied && options.premultipliedImage === true ? 1 : 0;
  return out;
}

/** Between nothing and all of it; all of it where it is no number. */
function share(asked: number): number {
  return Number.isNaN(asked) ? 1 : Math.min(1, Math.max(0, asked));
}
