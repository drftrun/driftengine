import type {
  AnimationClip,
  BodySolid,
  ClipRest,
  DrftSkin,
  JointDirection,
} from './animationData.ts';
import { DrftError } from './drftFormat.ts';

/**
 * `SOLD`: one skin's body as something solid. `RSTS`: what rests on it in one clip.
 *
 * Each in a chunk of its own and ahead of what it is of, for the reason `LIMT` is: a streaming reader hands a skin and a clip over as they
 * land. A reader from before 1.29 skips them by their length, and its hands go into whatever they are animated into.
 *
 * A solid is two and a half megabytes of numbers that are nearly all like the ones beside them, so what a file carries of it is what a server
 * packs it to: the differences along a row are written and not the distances, which is a tenth of it once it is packed.
 */

const CUBE = 512;
/** u32 skin, f32 cell, f32x3 low, u32x3 cubes, u32 kept, u32 joints, u32 skins. */
const SOLID_HEAD = 44;
/** u32 joint, u32 parts, f32 from, f32 to, u32 whether fingers, f32x3 fingers. */
const REST_HEAD = 32;

/** A skin's solid as `SOLD`'s payload, or null where it has none. */
export function buildSolid({ solid, joints }: DrftSkin, ordinal: number): Uint8Array | null {
  if (solid === undefined) return null;
  const { cell, low, cubes, at, far, part, skin, skinPart } = solid;
  const kept = far.length / CUBE;
  if (
    at.length !== cubes[0] * cubes[1] * cubes[2] ||
    part.length !== far.length ||
    skin.length !== skinPart.length * 6
  )
    throw new DrftError('SOLD: a solid whose arrays are not of one size');
  for (const joint of solid.joints)
    if (joints[joint] === undefined)
      throw new DrftError(`SOLD: a part is of joint ${joint}, and the skin has ${joints.length}`);
  const bytes = new Uint8Array(
    SOLID_HEAD +
      solid.joints.length * 4 +
      at.length * 4 +
      skin.length * 4 +
      far.length * 3 +
      skinPart.length,
  );
  const view = new DataView(bytes.buffer);
  view.setUint32(0, ordinal, true);
  view.setFloat32(4, cell, true);
  low.forEach((x, i) => view.setFloat32(8 + i * 4, x, true));
  cubes.forEach((x, i) => view.setUint32(20 + i * 4, x, true));
  [kept, solid.joints.length, skinPart.length].forEach((x, i) =>
    view.setUint32(32 + i * 4, x, true),
  );
  let o = SOLID_HEAD;
  for (const joint of solid.joints) o = (view.setUint32(o, joint, true), o + 4);
  for (const cube of at) o = (view.setInt32(o, cube, true), o + 4);
  for (const x of skin) o = (view.setFloat32(o, x, true), o + 4);
  /* The low bytes together and the high ones together, each a difference from the one before it. */
  let last = 0;
  for (let i = 0; i < far.length; i += 1) {
    const by = ((far[i] ?? 0) - last) & 0xffff;
    last = far[i] ?? 0;
    bytes[o + i] = by & 0xff;
    bytes[o + far.length + i] = by >> 8;
  }
  o += far.length * 2;
  bytes.set(part, o);
  bytes.set(skinPart, o + part.length);
  return bytes;
}

/** `SOLD` read back: which skin it is of, and its body. */
export interface DrftSolid {
  readonly skin: number;
  readonly solid: BodySolid;
}

export function readSolid(buffer: ArrayBuffer, offset: number, byteLength: number): DrftSolid {
  if (byteLength < SOLID_HEAD) throw new DrftError('SOLD is too short to hold its header');
  const view = new DataView(buffer, offset, byteLength);
  const u = (o: number): number => view.getUint32(o, true);
  const f = (o: number): number => view.getFloat32(o, true);
  const cubes = [u(20), u(24), u(28)] as const;
  const [kept, jointCount, skins] = [u(32), u(36), u(40)];
  const cells = kept * CUBE;
  const places = cubes[0] * cubes[1] * cubes[2];
  if (SOLID_HEAD + jointCount * 4 + places * 4 + skins * 25 + cells * 3 > byteLength)
    throw new DrftError('SOLD names more of a body than it holds');
  let o = SOLID_HEAD;
  const run = <T extends { [i: number]: number }>(
    out: T,
    count: number,
    read: (at: number) => number,
  ): T => {
    for (let i = 0; i < count; i += 1) out[i] = read(o + i * 4);
    o += count * 4;
    return out;
  };
  const joints = run<number[]>([], jointCount, u);
  const at = run(new Int32Array(places), places, (p) => view.getInt32(p, true));
  if (at.some((cube) => cube >= kept)) throw new DrftError('SOLD names a cube it does not hold');
  const skin = run(new Float32Array(skins * 6), skins * 6, f);
  const bytes = new Uint8Array(buffer, offset, byteLength);
  const far = new Int16Array(cells);
  let last = 0;
  for (let i = 0; i < cells; i += 1) {
    last += (bytes[o + i] ?? 0) | ((bytes[o + cells + i] ?? 0) << 8);
    far[i] = last;
  }
  o += cells * 2;
  const solid: BodySolid = {
    cell: f(4),
    low: [f(8), f(12), f(16)],
    cubes,
    at,
    far,
    part: bytes.slice(o, o + cells),
    joints,
    skin,
    skinPart: bytes.slice(o + cells, o + cells + skins),
  };
  return { skin: u(0), solid };
}

/** What rests in a clip as `RSTS`'s payload, or null where nothing does. */
export function buildRests({ rests = [] }: AnimationClip, ordinal: number): Uint8Array | null {
  if (rests.length === 0) return null;
  const bytes = new Uint8Array(
    8 + rests.reduce((sum, { on }) => sum + REST_HEAD + on.length * 4, 0),
  );
  const view = new DataView(bytes.buffer);
  view.setUint32(0, ordinal, true);
  view.setUint32(4, rests.length, true);
  let o = 8;
  for (const { joint, on, from, to, fingers } of rests) {
    if (on.length === 0) throw new DrftError(`RSTS: joint ${joint} rests on nothing`);
    view.setUint32(o, joint, true);
    view.setUint32(o + 4, on.length, true);
    view.setFloat32(o + 8, from, true);
    view.setFloat32(o + 12, to, true);
    view.setUint32(o + 16, fingers === undefined ? 0 : 1, true);
    fingers?.forEach((x, i) => view.setFloat32(o + 20 + i * 4, x, true));
    on.forEach((part, i) => view.setUint32(o + REST_HEAD + i * 4, part, true));
    o += REST_HEAD + on.length * 4;
  }
  return bytes;
}

/** `RSTS` read back: which clip it is of, and what rests in it. */
export interface DrftRests {
  readonly clip: number;
  readonly rests: readonly ClipRest[];
}

export function readRests(buffer: ArrayBuffer, offset: number, byteLength: number): DrftRests {
  const view = new DataView(buffer, offset, byteLength);
  const count = byteLength < 8 ? 0 : view.getUint32(4, true);
  if (count === 0) throw new DrftError('RSTS says that nothing rests');
  const rests: ClipRest[] = [];
  let o = 8;
  for (let i = 0; i < count; i += 1) {
    const parts = o + REST_HEAD <= byteLength ? view.getUint32(o + 4, true) : 0;
    if (parts === 0 || o + REST_HEAD + parts * 4 > byteLength)
      throw new DrftError(`RSTS ends inside its rests: ${i} of ${count} are whole`);
    const at = o;
    const fingers = [0, 1, 2].map((k) =>
      view.getFloat32(at + 20 + k * 4, true),
    ) as unknown as JointDirection;
    rests.push({
      joint: view.getUint32(at, true),
      on: Array.from({ length: parts }, (_, k) => view.getUint32(at + REST_HEAD + k * 4, true)),
      from: view.getFloat32(at + 8, true),
      to: view.getFloat32(at + 12, true),
      ...(view.getUint32(at + 16, true) === 0 ? {} : { fingers }),
    });
    o += REST_HEAD + parts * 4;
  }
  return { clip: view.getUint32(0, true), rests };
}
