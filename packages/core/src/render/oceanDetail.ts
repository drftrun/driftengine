/**
 * A sea's fine waves as a texture: Tessendorf's way ("Simulating Ocean Water", 2001), the one nearly every sea in a game
 * since is built on. Each wavenumber is given a random height from a seeded Gaussian, scaled by the Phillips spectrum for a
 * wind (how much energy waves of that length and bearing hold); the slopes of that sea are the spectrum times i·k; and an
 * inverse FFT turns them into a square of slopes that tiles, because a Fourier series is periodic.
 *
 * **Slopes and the square of the slope, so that a distance can be rough and not noisy.** A texel holds a slope's two
 * components and the mean of its square, and every level of the mip chain is the average of the one above, so a texel far
 * off holds the mean slope of all the water it covers and how much the slope varies within it. The water reads both: the
 * mean tilts its face, and the variance widens its highlights (LEAN mapping, Olano and Baker 2010, in the cheap form Toksvig
 * gave). A wave smaller than a pixel then turns into a sheen rather than into sparkle that crawls.
 *
 * It is made once, along a wind from +x; the water turns it to the wind it has and reads it at two scales that never line
 * up, drifting apart, so it neither repeats to the eye nor stands still. What it gives up: its waves do not disperse as a
 * sea's do, they drift; at the scale of a texture across a few metres that is hard to see, and a sea's long waves are
 * `gerstner.ts`'s and do disperse. What would change it is a frame that can afford an FFT, which a GPU's compute can.
 */
import { fft2d } from './fft.ts';
import { makeFoamLace } from './foamLace.ts';

export interface OceanDetail {
  /** Texels on a side at its finest level. */
  readonly size: number;
  /** Every level from the finest to one texel: slope x and z, the mean of the slope squared, and the lace of foam (`foamLace.ts`). */
  readonly levels: readonly Uint8Array[];
}

/** The square of sea the detail covers, metres: what the water reads it across. */
export const OCEAN_DETAIL_TILE = 9;

/** How far a texel's slope runs before it is clipped: four times the sea's own spread, which nearly nothing passes. */
const SPREAD = 4;

/** A number in a seeded run, uniform in [0, 1). The same run for the same seed on every engine. */
function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * The fine waves of a sea in a wind of `wind` metres a second, over a square `patch` metres across, `size` texels on a side.
 * The slopes are normalised: a texel reads the slope divided by four of its spread, so the water scales it as it wants.
 */
export function makeOceanDetail(
  size = 256,
  patch = OCEAN_DETAIL_TILE,
  wind = 6,
  seed = 7,
): OceanDetail {
  const n = size;
  const random = seeded(seed);
  const gauss = (): number =>
    Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const big = (wind * wind) / 9.81;
  const small = patch / 1000;
  /* h0(k) for every wavenumber, and then the sea's height spectrum made real by its own conjugate across k = 0. */
  const h0r = new Float64Array(n * n);
  const h0i = new Float64Array(n * n);
  for (let j = 0; j < n; j += 1)
    for (let i = 0; i < n; i += 1) {
      const kx = (2 * Math.PI * (i < n / 2 ? i : i - n)) / patch;
      const kz = (2 * Math.PI * (j < n / 2 ? j : j - n)) / patch;
      const k2 = kx * kx + kz * kz;
      if (k2 === 0) continue;
      const along = (kx * kx) / k2;
      /* Phillips, with some of its energy across the wind as a real sea has, and the smallest waves let go. */
      const spectrum =
        (Math.exp(-1 / (k2 * big * big)) / (k2 * k2)) *
        (0.35 + 0.65 * along) *
        Math.exp(-k2 * small * small);
      const amplitude = Math.sqrt(spectrum / 2);
      h0r[j * n + i] = gauss() * amplitude;
      h0i[j * n + i] = gauss() * amplitude;
    }
  const sxr = new Float64Array(n * n);
  const sxi = new Float64Array(n * n);
  const szr = new Float64Array(n * n);
  const szi = new Float64Array(n * n);
  for (let j = 0; j < n; j += 1)
    for (let i = 0; i < n; i += 1) {
      const at = j * n + i;
      const mirror = ((n - j) % n) * n + ((n - i) % n);
      /* h(k) = h0(k) + conj(h0(-k)), and a slope is i·k times it. */
      const hr = (h0r[at] as number) + (h0r[mirror] as number);
      const hi = (h0i[at] as number) - (h0i[mirror] as number);
      const kx = (2 * Math.PI * (i < n / 2 ? i : i - n)) / patch;
      const kz = (2 * Math.PI * (j < n / 2 ? j : j - n)) / patch;
      sxr[at] = -kx * hi;
      sxi[at] = kx * hr;
      szr[at] = -kz * hi;
      szi[at] = kz * hr;
    }
  fft2d(sxr, sxi, n, true);
  fft2d(szr, szi, n, true);
  let sum = 0;
  for (let i = 0; i < n * n; i += 1) sum += (sxr[i] as number) ** 2 + (szr[i] as number) ** 2;
  const spread = Math.sqrt(sum / (2 * n * n)) || 1;
  const reach = SPREAD * spread;
  const top = new Uint8Array(n * n * 4);
  const lace = makeFoamLace(n);
  for (let i = 0; i < n * n; i += 1) {
    const x = Math.max(-1, Math.min(1, (sxr[i] as number) / reach));
    const z = Math.max(-1, Math.min(1, (szr[i] as number) / reach));
    top[i * 4] = Math.round(x * 127.5 + 127.5);
    top[i * 4 + 1] = Math.round(z * 127.5 + 127.5);
    top[i * 4 + 2] = Math.round(((x * x + z * z) / 2) * 255);
    top[i * 4 + 3] = lace[i] as number;
  }
  return { size: n, levels: mipChain(top, n) };
}

/** Every level below a square of texels, each the average of four of the one above, down to one texel. */
export function mipChain(top: Uint8Array, size: number): Uint8Array[] {
  const levels = [top];
  for (let side = size >> 1; side >= 1; side >>= 1) levels.push(new Uint8Array(side * side * 4));
  fillMips(levels, size);
  return levels;
}

/** Write every level below the first of a chain made by `mipChain`, in place: for a texture that changes every frame. */
export function fillMips(levels: readonly Uint8Array[], size: number): void {
  for (let l = 1, side = size >> 1; l < levels.length; l += 1, side >>= 1) {
    const above = levels[l - 1] as Uint8Array;
    const level = levels[l] as Uint8Array;
    const wide = side * 2;
    for (let j = 0; j < side; j += 1)
      for (let i = 0; i < side; i += 1)
        for (let c = 0; c < 4; c += 1) {
          const a = (j * 2 * wide + i * 2) * 4 + c;
          level[(j * side + i) * 4 + c] =
            ((above[a] as number) +
              (above[a + 4] as number) +
              (above[a + wide * 4] as number) +
              (above[a + wide * 4 + 4] as number) +
              2) >>
            2;
        }
  }
}
