/**
 * `LMBD`: which mesh wears which light page, and where on it. Added in 1.31, one chunk a file, pairing by ordinals in the
 * payload as `SUBS` does.
 *
 * **It also holds where on the surface a few of its texels lay when the light was baked.** Light is baked for a mesh as it lies
 * there: move one wall afterwards and it wears its old shade in its new place, and nothing in a picture says so. A hash of the
 * geometry would say it of every file, since rounding and packing change bytes and not places. A few places compared do not.
 *
 *     0  u32  how many bindings
 *     a binding:
 *     0  u32  mesh        4  u32  page
 *     8  f32 × 4  the region: scale across, scale down, offset across, offset down
 *    24  u32  how many copies have a region of their own, 0 for a mesh that is placed once
 *    28  u32  how many places
 *    ..  f32 × 4 a copy, in the order of its `INST` group
 *    ..  a place: f32 × 2 where on the mesh's own coordinates, f32 × 3 where that lay
 *
 * And after the bindings, since 1.33, where any mesh has a second light over its own that is switched by itself. A reader before that stops at the last
 * binding, and has the level with those lamps out:
 *
 *     0  u32  how many groups of lamps
 *    ..  a group: u32 how many bytes its name has, then those, up to a multiple of four
 *    ..  a binding, in the same order: u32 its group counted from 1, 0 for none; u32 the page with its second light
 */
import { DrftError } from './drftFormat.ts';
import type { MeshData } from './meshData.ts';

/** `lightmapUv * scale + offset`: scale across and down, offset across and down. The whole page is `[1, 1, 0, 0]`. */
export type LightRegion = readonly [number, number, number, number];

/** Which mesh wears which page of light, and where on it. */
export interface DrftLightBind {
  readonly mesh: number;
  readonly page: number;
  readonly region: LightRegion;
  /** Four numbers a copy, where the mesh is placed many times and each copy has light of its own. */
  readonly copies?: Float32Array;
  /** Five numbers a place, from `placesOn`; empty where whoever baked the light did not say. */
  readonly places: Float32Array;
  /** A page of more light over its own, at the same place of it, and the group of lamps it is of: switched by that name while the game runs. */
  readonly second?: { readonly page: number; readonly group: string };
}

const HEAD = 32;

/** The `LMBD` block, for whoever writes a container without `writeDrft`. */
export function buildLightBinds(binds: readonly DrftLightBind[]): Uint8Array {
  const size = binds.reduce(
    (sum, one) => sum + HEAD + (one.copies?.length ?? 0) * 4 + one.places.length * 4,
    4,
  );
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  view.setUint32(0, binds.length, true);
  let at = 4;
  for (const { mesh, page, region, copies = new Float32Array(0), places } of binds) {
    if (copies.length % 4 !== 0 || places.length % 5 !== 0)
      throw new DrftError(
        `the light of mesh ${mesh} has ${copies.length} numbers of regions and ${places.length} of places`,
      );
    view.setUint32(at, mesh, true);
    view.setUint32(at + 4, page, true);
    region.forEach((x, i) => view.setFloat32(at + 8 + i * 4, x, true));
    view.setUint32(at + 24, copies.length / 4, true);
    view.setUint32(at + 28, places.length / 5, true);
    at += HEAD;
    for (const list of [copies, places])
      for (const x of list) {
        view.setFloat32(at, x, true);
        at += 4;
      }
  }
  const groups = [
    ...new Set(binds.flatMap(({ second }) => (second === undefined ? [] : [second.group]))),
  ];
  if (groups.length === 0) return out;
  const names = groups.map((name) => new TextEncoder().encode(name));
  const more = new Uint8Array(
    4 + names.reduce((sum, name) => sum + 4 + four(name.length), 0) + binds.length * 8,
  );
  const over = new DataView(more.buffer);
  over.setUint32(0, names.length, true);
  let to = 4;
  for (const name of names) {
    over.setUint32(to, name.length, true);
    more.set(name, to + 4);
    to += 4 + four(name.length);
  }
  for (const { second } of binds) {
    over.setUint32(to, second === undefined ? 0 : groups.indexOf(second.group) + 1, true);
    over.setUint32(to + 4, second?.page ?? 0, true);
    to += 8;
  }
  const whole = new Uint8Array(size + more.length);
  whole.set(out);
  whole.set(more, size);
  return whole;
}
const four = (bytes: number): number => Math.ceil(bytes / 4) * 4;

/** What `buildLightBinds` wrote. */
export function readLightBinds(
  buffer: ArrayBufferLike,
  offset: number,
  byteLength: number,
): DrftLightBind[] {
  const view = new DataView(buffer, offset, byteLength);
  if (byteLength < 4) throw new DrftError('LMBD is too short to hold its count');
  const count = view.getUint32(0, true);
  const out: DrftLightBind[] = [];
  let at = 4;
  const floats = (length: number): Float32Array => {
    if (at + length * 4 > byteLength) throw new DrftError('LMBD ends inside a binding');
    const list = new Float32Array(length);
    for (let i = 0; i < length; i++) list[i] = view.getFloat32(at + i * 4, true);
    at += length * 4;
    return list;
  };
  for (let i = 0; i < count; i++) {
    if (at + HEAD > byteLength) throw new DrftError('LMBD ends inside a binding');
    const mesh = view.getUint32(at, true);
    const page = view.getUint32(at + 4, true);
    const copied = view.getUint32(at + 24, true);
    const placed = view.getUint32(at + 28, true);
    at += 8;
    const region = [...floats(4)] as unknown as LightRegion;
    at += 8;
    const copies = floats(copied * 4);
    const places = floats(placed * 5);
    out.push({ mesh, page, region, ...(copied === 0 ? {} : { copies }), places });
  }
  if (at + 4 > byteLength) return out;
  const groups = Array.from({ length: view.getUint32(at, true) }, (): string => {
    const length = at + 8 > byteLength ? Infinity : view.getUint32(at + 4, true);
    if (at + 8 + length > byteLength) throw new DrftError('LMBD ends inside the name of a light');
    const name = new TextDecoder().decode(new Uint8Array(buffer, offset + at + 8, length).slice());
    at += 4 + four(length);
    return name;
  });
  at += 4;
  if (at + count * 8 > byteLength) throw new DrftError('LMBD ends inside its second lights');
  return out.map((bind, i) => {
    const group = groups[view.getUint32(at + i * 8, true) - 1];
    return group === undefined
      ? bind
      : { ...bind, second: { page: view.getUint32(at + i * 8 + 4, true), group } };
  });
}

/** What a page's coordinates may be off by and still be on the triangle: rounding, and an edge two of them share. */
const EDGE = 1e-3;

/** `count` places spread over the mesh's triangles, larger ones first: where on its light coordinates, and where it lies. */
export function placesOn(mesh: MeshData, count = 8): Float32Array {
  const { positions, indices, lightmapUvs: uvs } = mesh;
  if (uvs === undefined || indices.length === 0) return new Float32Array(0);
  const triangles = indices.length / 3;
  const area = new Float64Array(triangles);
  const at = (list: Float32Array, corner: number, width: number, c: number): number =>
    list[(indices[corner] as number) * width + c] as number;
  let whole = 0;
  for (let t = 0; t < triangles; t++) {
    const e = [0, 1, 2].map((c) => at(positions, t * 3 + 1, 3, c) - at(positions, t * 3, 3, c)) as [
      number,
      number,
      number,
    ];
    const f = [0, 1, 2].map((c) => at(positions, t * 3 + 2, 3, c) - at(positions, t * 3, 3, c)) as [
      number,
      number,
      number,
    ];
    whole += Math.hypot(
      e[1] * f[2] - e[2] * f[1],
      e[2] * f[0] - e[0] * f[2],
      e[0] * f[1] - e[1] * f[0],
    );
    area[t] = whole;
  }
  if (!(whole > 0)) return new Float32Array(0);
  const out = new Float32Array(count * 5);
  let t = 0;
  for (let i = 0; i < count; i++) {
    const wanted = ((i + 0.5) / count) * whole;
    while (t < triangles - 1 && (area[t] as number) < wanted) t += 1;
    for (let c = 0; c < 5; c++) {
      let sum = 0;
      for (let k = 0; k < 3; k++)
        sum += c < 2 ? at(uvs, t * 3 + k, 2, c) : at(positions, t * 3 + k, 3, c - 2);
      out[i * 5 + c] = sum / 3;
    }
  }
  return out;
}

/**
 * How far, in the mesh's own units, the furthest of `places` has moved since; `Infinity` where one is on no triangle any more.
 * What rounding a file moves is far under a millimetre, and a piece somebody moved is not.
 */
export function movedSince(mesh: MeshData, places: Float32Array): number {
  const { positions, indices, lightmapUvs: uvs } = mesh;
  if (places.length === 0) return 0;
  if (uvs === undefined) return Infinity;
  let worst = 0;
  for (let i = 0; i < places.length; i += 5) {
    const [u, v] = [places[i] as number, places[i + 1] as number];
    /* Of all triangles that have the place on them, as copies on one page have several, the nearest. */
    let best = Infinity;
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [indices[t] as number, indices[t + 1] as number, indices[t + 2] as number];
      const [ax, ay] = [uvs[a * 2] as number, uvs[a * 2 + 1] as number];
      const [bx, by] = [(uvs[b * 2] as number) - ax, (uvs[b * 2 + 1] as number) - ay];
      const [cx, cy] = [(uvs[c * 2] as number) - ax, (uvs[c * 2 + 1] as number) - ay];
      const turn = bx * cy - by * cx;
      if (Math.abs(turn) < 1e-14) continue;
      const p = ((u - ax) * cy - (v - ay) * cx) / turn;
      const q = (bx * (v - ay) - by * (u - ax)) / turn;
      if (p < -EDGE || q < -EDGE || p + q > 1 + EDGE) continue;
      let square = 0;
      for (let k = 0; k < 3; k++) {
        const from = positions[a * 3 + k] as number;
        const lies =
          from +
          p * ((positions[b * 3 + k] as number) - from) +
          q * ((positions[c * 3 + k] as number) - from);
        square += (lies - (places[i + 2 + k] as number)) ** 2;
      }
      best = Math.min(best, square);
    }
    worst = Math.max(worst, Math.sqrt(best));
  }
  return worst;
}
