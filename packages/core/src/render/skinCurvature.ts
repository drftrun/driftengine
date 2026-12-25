/**
 * How curved skin is at each of its points, for light that goes in at one place and comes out at another beside it: `skinModel` without a model map.
 *
 * Untold, the shader asks the picture, how fast the normal turns from one pixel to the next against how far the surface goes: one number for each triangle, which is
 * another for its neighbour. On a cheek nobody sees it, and along a lid or the rim of a nostril, where triangles are a millimetre wide, every edge of the
 * net was a red line. Told at the points it is as smooth as the normals are.
 *
 * Told once, when a mesh is made. What it gives up is skin that bends after that, a finger's joint or a smile, which goes by how it was made; and how thick a part is, which
 * stays what its roundness says, so an ear glows at its rim and less in its middle. A model map says both, and goes before this.
 */
import type { MeshData } from '@driftengine/drft';

/** Over how much of the skin round a point its roundness is told, in metres. Finer than that is a pore's business. */
const OVER = 0.005;
/** What counts as the same point, in metres. */
const SAME = 1e-5;
/** How curved 1 is: a centimetre from its middle, as a fingertip. */
const ONE = 100;
/** How far the ends of two normals are from each other where one of them is another side of it: some hundred degrees. */
const FACES_AWAY = 1.55;
/** More curved than this it is a crease in the net and no skin. */
const MOST = 4;

/**
 * The same mesh with how curved it is in the last lane of its `channel`, where skin reads it: as a number below 0, 1 for a centimetre's radius. For any
 * mesh that `skinModel` is drawn on without a `modelMap`. The engine's own people have it already.
 */
export function withSkinCurvature(mesh: MeshData): MeshData {
  const curved = skinCurvature(mesh);
  const channel = new Float32Array(curved.length * 4);
  for (let v = 0; v < curved.length; v += 1) {
    channel.set(mesh.channel?.subarray(v * 4, v * 4 + 4) ?? [0, 1, 1, 0], v * 4);
    channel[v * 4 + 3] = -(curved[v] as number);
  }
  return { ...mesh, channel };
}

/** How curved each point is: one over its radius in centimetres, so 1 is as round as a fingertip and 0 is flat. */
export function skinCurvature({
  positions,
  normals,
  indices,
}: Pick<MeshData, 'positions' | 'normals' | 'indices'>): Float32Array {
  const { placeOf, at, out, count, boxes } = asPlaces(positions, normals);
  const turns = new Float64Array(count);
  const all = new Float64Array(count);
  /** What two of them say of how the skin turns between them. Nothing where one faces away: the inside of a lid is as near as its outside. */
  const between = (i: number, j: number, isBeside: boolean): void => {
    const far = apart(at, i, j);
    if (far < SAME * 4 || (far >= OVER && !isBeside)) return;
    const turned = apart(out, i, j);
    if (turned > FACES_AWAY) return;
    /* Those at half the way count the most, those at its end nothing; one it shares an edge with counts from any distance, where the net is coarse. */
    const near = Math.max(0, 1 - (far / OVER) * (far / OVER)) * (far / OVER);
    const weight = isBeside ? Math.max(near, 0.1) : near;
    const said = (weight * turned) / far;
    turns[i] = (turns[i] as number) + said;
    all[i] = (all[i] as number) + weight;
    turns[j] = (turns[j] as number) + said;
    all[j] = (all[j] as number) + weight;
  };
  /* Each pair once: with the rest of its own box, and with thirteen of the twenty-six round it, whose others have it among theirs. */
  for (const [key, box] of boxes) {
    for (let a = 0; a < box.length; a += 1)
      for (let b = a + 1; b < box.length; b += 1)
        between(box[a] as number, box[b] as number, false);
    for (const step of AHEAD) {
      const others = boxes.get(key + step);
      if (others === undefined) continue;
      for (const i of box) for (const j of others) between(i, j, false);
    }
  }
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; k += 1)
      between(
        placeOf[indices[t + k] as number] as number,
        placeOf[indices[t + ((k + 1) % 3)] as number] as number,
        true,
      );

  const curved = turns
    .subarray(0, count)
    .map((sum, i) => ((all[i] as number) > 0 ? Math.min(MOST, sum / (all[i] as number) / ONE) : 0));
  return Float32Array.from(placeOf, (place) => curved[place] as number);
}

/** How many boxes there are each way, twenty metres of them: what is farther is counted as if it began again, and is told apart by how far it is. */
const BOXES = 4096;
const boxAt = (x: number, y: number, z: number): number => {
  const one = (v: number): number => (Math.floor(v / OVER) + BOXES * 8) % BOXES;
  return (one(x) * BOXES + one(y)) * BOXES + one(z);
};
/** To thirteen of the boxes round one, no two of them opposite. */
const AHEAD = (() => {
  const steps: number[] = [];
  for (let x = -1; x <= 1; x += 1)
    for (let y = -1; y <= 1; y += 1)
      for (let z = -1; z <= 1; z += 1) steps.push((x * BOXES + y) * BOXES + z);
  return steps.slice(14);
})();

/** How far two of them are from each other, three numbers each. */
function apart(of: Float64Array, i: number, j: number): number {
  const [a, b] = [i * 3, j * 3];
  const x = (of[b] as number) - (of[a] as number);
  const y = (of[b + 1] as number) - (of[a + 1] as number);
  const z = (of[b + 2] as number) - (of[a + 2] as number);
  return Math.sqrt(x * x + y * y + z * z);
}

/**
 * Points that are one place as one, facing where they face together, since the seam of a picture would be a line in the light; and which of them are in
 * each box of the room.
 */
function asPlaces(
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
): {
  placeOf: Int32Array;
  at: Float64Array;
  out: Float64Array;
  count: number;
  boxes: Map<number, number[]>;
} {
  const points = positions.length / 3;
  const placeOf = new Int32Array(points);
  const at = new Float64Array(points * 3);
  const out = new Float64Array(points * 3);
  const boxes = new Map<number, number[]>();
  let count = 0;
  for (let v = 0; v < points; v += 1) {
    const o = v * 3;
    at.set(
      [positions[o] as number, positions[o + 1] as number, positions[o + 2] as number],
      count * 3,
    );
    const key = boxAt(
      at[count * 3] as number,
      at[count * 3 + 1] as number,
      at[count * 3 + 2] as number,
    );
    let box = boxes.get(key);
    if (box === undefined) boxes.set(key, (box = []));
    let place = box.find((one) => apart(at, one, count) < SAME);
    if (place === undefined) {
      place = count;
      box.push(count);
      count += 1;
    }
    placeOf[v] = place;
    for (let c = 0; c < 3; c += 1)
      out[place * 3 + c] = (out[place * 3 + c] as number) + (normals[o + c] as number);
  }
  for (let i = 0; i < count * 3; i += 3) {
    const [x, y, z] = [out[i] as number, out[i + 1] as number, out[i + 2] as number];
    const long = Math.sqrt(x * x + y * y + z * z) || 1;
    out.set([x / long, y / long, z / long], i);
  }
  return { placeOf, at, out, count, boxes };
}
