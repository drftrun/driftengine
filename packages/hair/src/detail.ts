/** How many of the hairs are drawn, from how far away they are: fewer and thicker ones, and as much hair. */

export interface HairDetail {
  /** What part of all of them. */
  readonly share: number;
  /** How thick each is then, in metres. */
  readonly wide: number;
}

/** No fewer than this part of them, however far: a head at the end of a street is some hundreds of hairs. */
const LEAST = 0.02;
/** How much of a pixel a hair is let come to before some are left out. */
const FILLS = 0.22;

/**
 * `pixel` is how large a pixel is where the hair is, in metres. A hair a quarter of a pixel wide is drawn a pixel wide on one of its four
 * samples, and one that is thinner is there by chance alone; so from there on there are fewer, each as much wider, and what they cover
 * stays what it was. Fewer sooner was tried, at half a pixel, and a head was seen to be made of string.
 *
 * Which ones are left out is the same ones every time (`growHairs` dealt them so), one after another as somebody walks away, and a single
 * hair is nothing anybody sees go. What it gives up is the finest of the edge.
 */
export function detailOf(wide: number, pixel: number, most = 1): HairDetail {
  const share = Math.min(most, Math.max(LEAST, wide / (FILLS * Math.max(pixel, 1e-9))));
  return { share, wide: wide / share };
}
