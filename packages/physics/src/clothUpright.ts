/**
 * Cloth that is worn close does not show its inside: no triangle of it turns over against the way the body under it faces.
 *
 * Cloth that is pressed together folds, and a fold of it covers its own inside. A net of points four or five centimetres apart has no room for that: what folds is
 * a triangle or two, they turn over where nothing covers them, and nothing brings them back, since every thread is as long in a pocket as it
 * is out of one. So each triangle keeps a part of what it covers facing the way its corners do where the skeleton has them, and one that
 * is past it has its corners pushed back past each other.
 *
 * Of what one is asked for by all the triangles it is in, a particle goes by twice the mean, since two of a pocket's sides ask it for the same. From where everything is
 * now, so the order they are asked in does not matter.
 *
 * **What it gives up**: a fold that lies on itself, which a finer net has and one so coarse cannot; and cloth that is thrown right over somebody's head,
 * so a cape and a skirt are not to be asked for it.
 */

/** Which of a garment's triangles do not turn inside out, facing away from the body. */
export interface ClothUprightSetup {
  /** Three particles each, in the order that has them face out. */
  readonly triangles: Uint32Array;
}

/** What a solver reads. */
export interface ClothUpright {
  readonly triangles: Uint32Array;
  /** Twice what each has to cover at the least, seen the way it faces, in square metres. */
  readonly least: Float32Array;
  /** By how many of its triangles each particle was asked for something. */
  readonly asked: Uint8Array;
}

/** A tenth of what it covered as it was made: 84 degrees from its body, or squeezed to a tenth. */
const LEAST = 0.1;
/** What a particle goes in one go at the most, as a part of a side of the triangle that asks. */
const FARTHEST = 0.4;
/** Of two that ask it the same, a particle does what both ask. */
const TOGETHER = 2;

/** A garment's triangles as they were made, or nothing where it was not asked for. */
export function clothUpright({
  positions,
  upright,
}: {
  readonly positions: Float32Array;
  readonly upright?: ClothUprightSetup;
}): ClothUpright | null {
  if (upright === undefined || upright.triangles.length === 0) return null;
  const { triangles } = upright;
  const least = new Float32Array(triangles.length / 3);
  const from = (t: number, corner: number, k: number): number =>
    (positions[(triangles[t * 3 + corner] as number) * 3 + k] as number) -
    (positions[(triangles[t * 3] as number) * 3 + k] as number);
  for (let t = 0; t < least.length; t += 1) {
    const x = from(t, 1, 1) * from(t, 2, 2) - from(t, 1, 2) * from(t, 2, 1);
    const y = from(t, 1, 2) * from(t, 2, 0) - from(t, 1, 0) * from(t, 2, 2);
    const z = from(t, 1, 0) * from(t, 2, 1) - from(t, 1, 1) * from(t, 2, 0);
    least[t] = LEAST * Math.sqrt(x * x + y * y + z * z);
  }
  return { triangles, least, asked: new Uint8Array(positions.length / 3) };
}

/** What is wrong with the triangles of a garment that is asked for it, or nothing. */
export function clothUprightWrong({
  positions,
  upright,
}: {
  readonly positions: Float32Array;
  readonly upright?: ClothUprightSetup;
}): string | null {
  if (upright === undefined) return null;
  const { triangles } = upright;
  if (triangles.length % 3 !== 0) return `upright: ${triangles.length} indices are not triangles`;
  const past = triangles.find((i) => i >= positions.length / 3);
  return past === undefined
    ? null
    : `upright: a triangle names particle ${past} of ${positions.length / 3}`;
}

/**
 * How far every particle is to be moved for it, three floats each into `push`: `normal` is which way each faces where the skeleton has it now.
 * `moveUpright` moves them.
 */
export function pushUpright(
  { triangles, least, asked }: ClothUpright,
  position: Float32Array,
  inverseMass: Float32Array,
  normal: Float32Array,
  push: Float32Array,
): void {
  push.fill(0);
  asked.fill(0);
  for (let t = 0; t < least.length; t += 1) {
    const i = triangles[t * 3] as number;
    const j = triangles[t * 3 + 1] as number;
    const l = triangles[t * 3 + 2] as number;
    const a = i * 3;
    const b = j * 3;
    const c = l * 3;
    let nx = (normal[a] as number) + (normal[b] as number) + (normal[c] as number);
    let ny = (normal[a + 1] as number) + (normal[b + 1] as number) + (normal[c + 1] as number);
    let nz = (normal[a + 2] as number) + (normal[b + 2] as number) + (normal[c + 2] as number);
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (long < 1e-6) continue;
    nx /= long;
    ny /= long;
    nz /= long;
    const ux = (position[b] as number) - (position[a] as number);
    const uy = (position[b + 1] as number) - (position[a + 1] as number);
    const uz = (position[b + 2] as number) - (position[a + 2] as number);
    const vx = (position[c] as number) - (position[a] as number);
    const vy = (position[c + 1] as number) - (position[a + 1] as number);
    const vz = (position[c + 2] as number) - (position[a + 2] as number);
    const wants = least[t] as number;
    const short =
      wants - nx * (uy * vz - uz * vy) - ny * (uz * vx - ux * vz) - nz * (ux * vy - uy * vx);
    if (short <= 0) continue;
    /* Which way it covers more by moving its second and its third corner; the first goes against both. */
    const bx = vy * nz - vz * ny;
    const by = vz * nx - vx * nz;
    const bz = vx * ny - vy * nx;
    const cx = ny * uz - nz * uy;
    const cy = nz * ux - nx * uz;
    const cz = nx * uy - ny * ux;
    const wa = inverseMass[i] as number;
    const wb = inverseMass[j] as number;
    const wc = inverseMass[l] as number;
    const all =
      wa * ((bx + cx) * (bx + cx) + (by + cy) * (by + cy) + (bz + cz) * (bz + cz)) +
      wb * (bx * bx + by * by + bz * bz) +
      wc * (cx * cx + cy * cy + cz * cz);
    if (all < 1e-12) continue;
    const step = short / all;
    const most = FARTHEST * Math.sqrt(wants / LEAST);
    ask(push, asked, i, -bx - cx, -by - cy, -bz - cz, wa * step, most);
    ask(push, asked, j, bx, by, bz, wb * step, most);
    ask(push, asked, l, cx, cy, cz, wc * step, most);
  }
  for (let i = 0; i < asked.length; i += 1) {
    const many = asked[i] as number;
    if (many <= TOGETHER) continue;
    const share = TOGETHER / many;
    for (let k = i * 3; k < i * 3 + 3; k += 1) push[k] = (push[k] as number) * share;
  }
}

function ask(
  push: Float32Array,
  asked: Uint8Array,
  i: number,
  x: number,
  y: number,
  z: number,
  by: number,
  most: number,
): void {
  if (by === 0) return;
  const far = by * Math.sqrt(x * x + y * y + z * z);
  const s = far > most ? (by * most) / far : by;
  push[i * 3] = (push[i * 3] as number) + x * s;
  push[i * 3 + 1] = (push[i * 3 + 1] as number) + y * s;
  push[i * 3 + 2] = (push[i * 3 + 2] as number) + z * s;
  asked[i] = (asked[i] as number) + 1;
}

/** Every particle by what it was asked for. */
export function moveUpright(position: Float32Array, push: Float32Array): void {
  for (let k = 0; k < push.length; k += 1)
    position[k] = (position[k] as number) + (push[k] as number);
}
