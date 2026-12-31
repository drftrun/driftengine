/**
 * What somebody wears, over everything they do: skin that comes through cloth, cloth that is in the body, and cloth that is stretched farther than cloth goes.
 *
 * It is asked of the skin and the cloth as they are drawn, corner by corner, and not of the bones: a shirt whose weights are not quite the body's is right in every pose somebody looked at and has an elbow through
 * it in the one nobody did. Each corner of the skin that lies under cloth as they were built is held against the same piece of that cloth in every pose.
 *
 * What it gives up is cloth that is simulated, which goes where it likes and is kept out by the simulation, and what is under two layers is asked of the inner one. What would make it wrong is a body that was
 * built with its shirt through its skin already, which is said first.
 */
import { Skeleton, createPose, sampleHeld } from '@driftengine/animation';
import type { AnimationClip, DrftSkin, MeshData } from '@driftengine/drft';
import type { Pose } from '@driftengine/animation';

export interface WornFault {
  readonly kind: 'skin through cloth' | 'cloth through cloth' | 'cloth in the body' | 'stretched';
  /** The garment, and the joint that has most of that place. */
  readonly part: string;
  readonly joint: string;
  /** In millimetres, or how many times as long as it was made. */
  readonly much: number;
  readonly clip: string;
  readonly seconds: number;
  /** Where that is on somebody who stands as they were built. */
  readonly at: readonly [number, number, number];
  readonly says: string;
}
export interface WornPart {
  readonly name: string;
  readonly mesh: MeshData;
}

/** Skin farther under its cloth than this as it was built is not under it but on the other side of them, in metres. */
const UNDER = 0.045;
const THROUGH = 0.0015;
/** A thread shorter than this is held to be this long, in metres. */
const SHORT = 0.007;
const IN = 0.012;

interface Tie {
  /** Which corner of the one lies against which triangle of the other, and where on it. */
  readonly corner: Uint32Array;
  readonly triangle: Uint32Array;
  readonly u: Float32Array;
  readonly v: Float32Array;
  readonly built: Float32Array;
}

/** Each corner of `of` that has `on` within reach along the way that faces, and how far off it is: over it is more than nought. */
function tied(of: MeshData, on: MeshData, isUnder: boolean): Tie {
  const cell = UNDER;
  const cells = new Map<string, number[]>();
  const p = on.positions;
  const count = on.indices.length / 3;
  for (let t = 0; t < count; t += 1) {
    const [low, high] = [
      [Infinity, Infinity, Infinity],
      [-Infinity, -Infinity, -Infinity],
    ];
    for (let k = 0; k < 3; k += 1)
      for (let c = 0; c < 3; c += 1) {
        const x = p[on.indices[t * 3 + k]! * 3 + c]!;
        low[c] = Math.min(low[c]!, x);
        high[c] = Math.max(high[c]!, x);
      }
    for (let x = Math.floor(low[0]! / cell); x <= Math.floor(high[0]! / cell); x += 1)
      for (let y = Math.floor(low[1]! / cell); y <= Math.floor(high[1]! / cell); y += 1)
        for (let z = Math.floor(low[2]! / cell); z <= Math.floor(high[2]! / cell); z += 1) {
          const key = `${x},${y},${z}`;
          (cells.get(key) ?? cells.set(key, []).get(key)!).push(t);
        }
  }
  const found: { corner: number; triangle: number; u: number; v: number; built: number }[] = [];
  /* A corner that no triangle has is not seen, and nothing it goes through is. */
  for (const i of new Set(of.indices)) {
    const [x, y, z] = [0, 1, 2].map((c) => of.positions[i * 3 + c]!) as [number, number, number];
    const n = [0, 1, 2].map((c) => of.normals[i * 3 + c]!) as [number, number, number];
    let best: (typeof found)[number] | null = null;
    const seen = new Set<number>();
    for (let a = -1; a <= 1; a += 1)
      for (let b = -1; b <= 1; b += 1)
        for (let d = -1; d <= 1; d += 1)
          for (const t of cells.get(
            `${Math.floor(x / cell) + a},${Math.floor(y / cell) + b},${Math.floor(z / cell) + d}`,
          ) ?? []) {
            if (seen.has(t)) continue;
            seen.add(t);
            const { far, u, v, facing } = against([x, y, z], on.positions, on.indices, t);
            /* What faces the other way is the other side of a sleeve, or its lining. */
            if (facing[0] * n[0] + facing[1] * n[1] + facing[2] * n[2] < 0.3) continue;
            if (u < -0.02 || v < -0.02 || u + v > 1.02) continue;
            if (Math.abs(far) > UNDER || (best !== null && Math.abs(best.built) <= Math.abs(far)))
              continue;
            best = { corner: i, triangle: t, u, v, built: far };
          }
    if (best !== null && (isUnder ? best.built <= THROUGH : best.built >= -THROUGH))
      found.push(best);
  }
  return {
    corner: Uint32Array.from(found, (one) => one.corner),
    triangle: Uint32Array.from(found, (one) => one.triangle),
    u: Float32Array.from(found, (one) => one.u),
    v: Float32Array.from(found, (one) => one.v),
    built: Float32Array.from(found, (one) => one.built),
  };
}

type V = readonly [number, number, number];
/** A place against a triangle: how far over it, and where on it that is. */
function against(
  q: V,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  t: number,
): { readonly far: number; readonly u: number; readonly v: number; readonly facing: V } {
  const [a, b, c] = [0, 1, 2].map((k) => {
    const o = indices[t * 3 + k]! * 3;
    return [positions[o]!, positions[o + 1]!, positions[o + 2]!] as const;
  }) as unknown as [V, V, V];
  const e: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const g: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [
    e[1] * g[2] - e[2] * g[1],
    e[2] * g[0] - e[0] * g[2],
    e[0] * g[1] - e[1] * g[0],
  ] as const;
  const long = Math.hypot(...n) || 1e-12;
  const facing: V = [n[0] / long, n[1] / long, n[2] / long];
  const r: V = [q[0] - a[0], q[1] - a[1], q[2] - a[2]];
  const dot = (x: V, y: V): number => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const [ee, eg, gg, re, rg] = [dot(e, e), dot(e, g), dot(g, g), dot(r, e), dot(r, g)];
  const under = ee * gg - eg * eg || 1e-12;
  return {
    far: dot(r, facing),
    u: (gg * re - eg * rg) / under,
    v: (ee * rg - eg * re) / under,
    facing,
  };
}

/** A mesh as a skeleton has it now, corner by corner. */
export function posedInto(
  { positions, joints, weights, joints2, weights2 }: MeshData,
  palette: ArrayLike<number>,
  out: Float32Array,
): void {
  for (let v = 0; v < positions.length / 3; v += 1) {
    const [x, y, z] = [positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!];
    let [a, b, c] = [0, 0, 0];
    for (let q = 0; q < 8; q += 1) {
      const w = (q < 4 ? weights : weights2)?.[v * 4 + (q % 4)] ?? 0;
      if (w === 0) continue;
      const m = ((q < 4 ? joints : joints2)?.[v * 4 + (q % 4)] ?? 0) * 16;
      a += w * (palette[m]! * x + palette[m + 4]! * y + palette[m + 8]! * z + palette[m + 12]!);
      b += w * (palette[m + 1]! * x + palette[m + 5]! * y + palette[m + 9]! * z + palette[m + 13]!);
      c +=
        w * (palette[m + 2]! * x + palette[m + 6]! * y + palette[m + 10]! * z + palette[m + 14]!);
    }
    out[v * 3] = a;
    out[v * 3 + 1] = b;
    out[v * 3 + 2] = c;
  }
}

const jointOn = (skin: DrftSkin, { joints, weights }: MeshData, corner: number): string => {
  let [most, at] = [0, 0];
  for (let q = 0; q < 4; q += 1)
    if ((weights?.[corner * 4 + q] ?? 0) > most) {
      most = weights![corner * 4 + q]!;
      at = joints![corner * 4 + q]!;
    }
  return skin.joints[at]?.name ?? '';
};

/** Every garment against the skin, in every clip, `rate` times a second. The worst of each kind for each garment and joint, the worst first. */
export function wornThrough(
  skin: DrftSkin,
  rest: Pose,
  body: readonly WornPart[],
  garments: readonly WornPart[],
  clips: readonly AnimationClip[],
  { rate = 12, stretch = 1.75 }: { readonly rate?: number; readonly stretch?: number } = {},
): readonly WornFault[] {
  const skeleton = new Skeleton(skin.joints, skin.inverseBind);
  const pose = createPose(skin.joints.length);
  const flesh = body.map(({ mesh }) => ({ mesh, now: new Float32Array(mesh.positions.length) }));
  const pieces = garments.map(({ name, mesh }) => {
    /* Every thread once, with how long it was made. One that is shorter than some millimetres is held to be so long: gathered under an arm it was half of one, and drawn out from there to a splinter that nobody was told of. */
    const once = new Set<string>();
    const threads: number[] = [];
    for (let i = 0; i < mesh.indices.length; i += 3)
      for (let k = 0; k < 3; k += 1) {
        const [a, b] = [mesh.indices[i + k]!, mesh.indices[i + ((k + 1) % 3)]!];
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        const long = Math.hypot(
          ...[0, 1, 2].map((c) => mesh.positions[a * 3 + c]! - mesh.positions[b * 3 + c]!),
        );
        if (once.has(key) || long < 1e-5) continue;
        once.add(key);
        threads.push(a, b, Math.max(SHORT, long));
      }
    return {
      name,
      mesh,
      now: new Float32Array(mesh.positions.length),
      threads,
      under: flesh.map(({ mesh: own }) => tied(own, mesh, true)),
      over: flesh.map(({ mesh: own }) => tied(mesh, own, false)),
    };
  });
  /* What is worn under something else, by the corners of it that lie under that as they were built: a shirt under a coat, trousers under a jumper. */
  const layers = pieces.flatMap((inner) =>
    pieces
      .filter((outer) => outer !== inner)
      .map((outer) => ({ inner, outer, tie: tied(inner.mesh, outer.mesh, true) }))
      .filter(({ tie }) => tie.corner.length > 0),
  );
  const worst = new Map<string, WornFault>();
  const tell = (
    kind: WornFault['kind'],
    part: string,
    of: MeshData,
    corner: number,
    much: number,
    clip: string,
    seconds: number,
    under = 'skin',
  ): void => {
    const joint = jointOn(skin, of, corner);
    const key = `${kind} ${under} ${part} ${joint}`;
    if ((worst.get(key)?.much ?? 0) >= much) return;
    const at = [0, 1, 2].map((c) => of.positions[corner * 3 + c]!) as unknown as V;
    const how =
      kind === 'stretched'
        ? `${much.toFixed(1)} times as long as it was made`
        : `${much.toFixed(1)} mm`;
    worst.set(key, {
      kind,
      part,
      joint,
      much,
      clip,
      seconds,
      at,
      says: `${clip} at ${seconds.toFixed(2)} s: ${kind === 'stretched' ? `${part} is stretched to ${how}` : kind === 'skin through cloth' || kind === 'cloth through cloth' ? `${under} is ${how} through ${part}` : `${part} is ${how} in the body`}, at the ${joint}`,
    });
  };
  interface Layer {
    readonly name?: string;
    readonly mesh: MeshData;
    readonly now: Float32Array;
  }
  /** What lies under a garment and is on the other side of it now: skin, or something else that is worn, which has a name. */
  const through = (
    own: Layer,
    { name = '', mesh, now }: Layer,
    { corner, triangle, built }: Tie,
    clip: string,
    seconds: number,
  ): void => {
    const kind = own.name === undefined ? 'skin through cloth' : 'cloth through cloth';
    for (let i = 0; i < corner.length; i += 1) {
      const o = corner[i]! * 3;
      const { far, u, v } = against(
        [own.now[o]!, own.now[o + 1]!, own.now[o + 2]!],
        now,
        mesh.indices,
        triangle[i]!,
      );
      /* It slid off that triangle: what it is against now is another's to say. */
      if (u < -0.6 || v < -0.6 || u + v > 1.6 || far > 0.05) continue;
      if (far > THROUGH && far > built[i]! + THROUGH)
        tell(kind, name, own.mesh, corner[i]!, far * 1000, clip, seconds, own.name);
    }
  };
  const look = (clip: string, seconds: number): void => {
    skeleton.applyPose(pose);
    for (const one of [...flesh, ...pieces]) posedInto(one.mesh, skeleton.palette, one.now);
    for (const { inner, outer, tie } of layers) through(inner, outer, tie, clip, seconds);
    for (const { name, mesh, now, threads, under, over } of pieces) {
      under.forEach((tie, f) => through(flesh[f]!, { name, mesh, now }, tie, clip, seconds));
      over.forEach(({ corner, triangle, built }, f) => {
        const own = flesh[f]!;
        for (let i = 0; i < corner.length; i += 1) {
          const o = corner[i]! * 3;
          const { far, u, v } = against(
            [now[o]!, now[o + 1]!, now[o + 2]!],
            own.now,
            own.mesh.indices,
            triangle[i]!,
          );
          if (u < -0.6 || v < -0.6 || u + v > 1.6 || far < -0.05) continue;
          if (-far > IN && far < built[i]! - IN)
            tell('cloth in the body', name, mesh, corner[i]!, -far * 1000, clip, seconds);
        }
      });
      for (let i = 0; i < threads.length; i += 3) {
        const [a, b] = [threads[i]! * 3, threads[i + 1]! * 3];
        const long = Math.hypot(
          now[a]! - now[b]!,
          now[a + 1]! - now[b + 1]!,
          now[a + 2]! - now[b + 2]!,
        );
        if (long > threads[i + 2]! * stretch)
          tell('stretched', name, mesh, threads[i]!, long / threads[i + 2]!, clip, seconds);
      }
    }
  };
  for (const clip of clips) {
    const count = Math.max(1, Math.ceil(clip.durationSec * rate));
    for (let f = 0; f <= count; f += 1) {
      const seconds = (clip.durationSec * f) / count;
      pose.translation.set(rest.translation);
      pose.rotation.set(rest.rotation);
      pose.scale.set(rest.scale);
      sampleHeld(clip, seconds, pose);
      look(clip.name, seconds);
    }
  }
  const order = {
    'skin through cloth': 0,
    'cloth through cloth': 1,
    'cloth in the body': 2,
    stretched: 3,
  } as const;
  return [...worst.values()].sort((a, b) => order[a.kind] - order[b.kind] || b.much - a.much);
}
