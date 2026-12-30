/** A level made ready for the threads: everything in flat arrays, and what rays are to be aimed at found. */
import { pointLightShape } from '@driftengine/core';
import { buildTree, createRays } from './wide.ts';
import type { BakeScene } from './scene.ts';
import {
  FALLOFF_STEPS,
  L,
  LAMP,
  LAMPS,
  M,
  MATERIAL,
  PROFILE_STEPS,
  R,
  RECT,
  type TraceScene,
} from './traceData.ts';

export interface PrepareOptions {
  readonly bounces?: number;
  readonly seed?: number;
}

export interface Prepared {
  readonly scene: TraceScene;
  /** What each part of a bake is, in the order the threads have them: `sun`, `bounce`, `sky`, each group of lamps, `glow`. */
  readonly parts: readonly string[];
  /** The first triangle of each mesh among all of them. */
  readonly firstTriangle: Uint32Array;
  readonly size: number;
}

/** The most rectangles rays are aimed at: each is asked about for every ray. */
const MOST_AIMS = 32;
/** The longest side of a picture that is kept: light that bounces does not see more. */
const PICTURE = 512;

export function prepare(
  level: BakeScene,
  { bounces = 6, seed = 0 }: PrepareOptions = {},
): Prepared {
  const {
    meshes,
    sun = null,
    sky = null,
    lamps = [],
    panels = [],
    openings = [],
    falloff = 'smooth',
  } = level;
  let vertices = 0;
  let triangles = 0;
  const firstTriangle = new Uint32Array(meshes.length + 1);
  meshes.forEach(({ mesh }, i) => {
    vertices += mesh.positions.length / 3;
    triangles += mesh.indices.length / 3;
    firstTriangle[i + 1] = triangles;
  });
  const positions = new Float32Array(vertices * 3);
  const indices = new Uint32Array(triangles * 3);
  const triMaterial = new Uint32Array(triangles);
  const triColor = new Float32Array(triangles * 9);
  const triUv = new Float32Array(triangles * 6);
  const triNormal = new Float32Array(triangles * 3);
  const materials = new Float32Array(meshes.length * MATERIAL);
  const pictures: number[] = [];
  const bytes: Uint8Array[] = [];
  const known = new Map<unknown, number>();
  let texels = 0;
  let isOpaque = true;
  let base = 0;
  let tri = 0;
  meshes.forEach(({ mesh, material = {} }, at) => {
    const { positions: p, colors, uvs, indices: list } = mesh;
    positions.set(p, base * 3);
    const {
      picture = null,
      cutout = 0,
      twoSided = false,
      through = 0,
      tint = [1, 1, 1],
      glow = [0, 0, 0],
    } = material;
    let kept = -1;
    if (picture !== null && uvs !== undefined) {
      const had = known.get(picture);
      if (had !== undefined) kept = had;
      else {
        const small = reduced(picture);
        kept = pictures.length / 3;
        known.set(picture, kept);
        pictures.push(small.width, small.height, texels);
        bytes.push(small.rgba);
        texels += small.rgba.length;
      }
    }
    const m = at * MATERIAL;
    materials[m + M.picture] = kept;
    materials[m + M.cutout] = kept < 0 ? 0 : cutout;
    materials[m + M.twoSided] = twoSided ? 1 : 0;
    materials[m + M.through] = through;
    materials.set(tint, m + M.tint);
    materials.set(glow, m + M.glow);
    if (through > 0 || (cutout > 0 && kept >= 0)) isOpaque = false;
    for (let i = 0; i < list.length; i += 3, tri++) {
      triMaterial[tri] = at;
      for (let k = 0; k < 3; k++) {
        const v = list[i + k] as number;
        indices[tri * 3 + k] = base + v;
        for (let c = 0; c < 3; c++) triColor[tri * 9 + k * 3 + c] = colors[v * 3 + c] as number;
        if (uvs !== undefined) {
          triUv[tri * 6 + k * 2] = uvs[v * 2] as number;
          triUv[tri * 6 + k * 2 + 1] = uvs[v * 2 + 1] as number;
        }
      }
      facing(
        p,
        list[i] as number,
        list[i + 1] as number,
        list[i + 2] as number,
        triNormal,
        tri * 3,
      );
    }
    base += p.length / 3;
  });
  const least = [Infinity, Infinity, Infinity];
  const most = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const c = i % 3;
    least[c] = Math.min(least[c] as number, positions[i] as number);
    most[c] = Math.max(most[c] as number, positions[i] as number);
  }
  const size = Math.max(
    1e-3,
    Math.hypot(...most.map((far, c) => (Number.isFinite(far) ? far - (least[c] as number) : 0))),
  );
  const skin = Math.max(size * 2e-6, 1e-4);
  const all = new Uint8Array(texels);
  let to = 0;
  for (const one of bytes) {
    all.set(one, to);
    to += one.length;
  }

  const groups = [
    ...new Set(
      [...lamps, ...panels]
        .filter(({ bake = 'whole' }) => bake !== 'none')
        .map(({ group = 'lamps' }) => group),
    ),
  ];
  const parts = ['sun', 'bounce', 'sky', ...groups, 'glow'];
  const kept = lamps.filter(({ bake = 'whole' }) => bake !== 'none');
  const lampList = new Float32Array(kept.length * LAMP);
  const falloffs = new Float32Array(kept.length * FALLOFF_STEPS);
  const profiles: Float32Array[] = [];
  kept.forEach((lamp, i) => {
    const l = i * LAMP;
    const put = (at: number, ...values: number[]): void => lampList.set(values, l + at);
    put(L.x, lamp.x, lamp.y, lamp.z, lamp.r, lamp.g, lamp.b, lamp.radius, lamp.sourceRadius);
    const aim = [lamp.dirX ?? 0, lamp.dirY ?? 0, lamp.dirZ ?? 0];
    const long = Math.hypot(...aim);
    const isSpot = long > 0 && lamp.coneOuterDeg !== undefined;
    put(L.aimX, ...(long > 0 ? aim.map((x) => x / long) : [0, -1, 0]));
    const cos = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);
    const outer = lamp.coneOuterDeg ?? 180;
    put(
      L.inner,
      isSpot ? cos(Math.min(lamp.coneInnerDeg ?? outer, outer)) : -1,
      isSpot ? cos(outer) : -2,
    );
    put(
      L.part,
      LAMPS + groups.indexOf(lamp.group ?? 'lamps'),
      (lamp.bake ?? 'whole') === 'whole' ? 1 : 0,
      i,
    );
    put(L.profile, lamp.profile === undefined ? -1 : profiles.push(lamp.profile) - 1);
    for (let s = 0; s < FALLOFF_STEPS; s++)
      falloffs[i * FALLOFF_STEPS + s] = pointLightShape(
        (s / (FALLOFF_STEPS - 1)) ** 2 * lamp.radius,
        lamp.radius,
        falloff,
        lamp.falloffExponent,
      );
  });
  const profileList = new Float32Array(profiles.length * PROFILE_STEPS);
  profiles.forEach((one, i) => profileList.set(one.subarray(0, PROFILE_STEPS), i * PROFILE_STEPS));
  const shining = panels.filter(({ bake = 'whole' }) => bake !== 'none');
  const rects = new Float32Array(shining.length * RECT);
  shining.forEach((panel, i) => {
    const e = i * RECT;
    const right = [panel.rightX, panel.rightY, panel.rightZ];
    const up = [panel.upX, panel.upY, panel.upZ];
    const unit = (v: number[], by: number): number[] => v.map((x) => (x / Math.hypot(...v)) * by);
    rects.set(
      [panel.x, panel.y, panel.z, ...unit(right, panel.halfWidth), ...unit(up, panel.halfHeight)],
      e,
    );
    rects.set([panel.r, panel.g, panel.b], e + R.r);
    rects.set(
      [
        LAMPS + groups.indexOf(panel.group ?? 'lamps'),
        (panel.bake ?? 'whole') === 'whole' ? 1 : 0,
        panel.twoSided === true ? 1 : 0,
      ],
      e + R.part,
    );
  });
  const { toward = [0, 1, 0], color = [0, 0, 0], angle = 0.53, bake = 'bounce' } = sun ?? {};
  const long = Math.hypot(...toward);
  const bvh = buildTree(positions, indices);
  const scene: TraceScene = {
    bvh,
    triMaterial,
    triColor,
    triUv,
    triNormal,
    materials,
    pictures: Uint32Array.from(pictures),
    texels: all,
    sun:
      sun === null || bake === 'none' || !color.some((x) => x > 0)
        ? null
        : {
            toward: toward.map((x) => x / long) as [number, number, number],
            color: [...color] as [number, number, number],
            wide: Math.sin((angle * Math.PI) / 360),
            whole: bake === 'whole',
            bounce: true,
          },
    sky:
      sky === null
        ? null
        : {
            above: [...sky.above] as [number, number, number],
            below: [...sky.below] as [number, number, number],
          },
    skyPicture: sky?.picture ?? null,
    lamps: lampList,
    falloffs,
    profiles: profileList,
    rects,
    aims: new Float32Array(0),
    guide: null,
    parts: parts.length,
    glowPart: parts.length - 1,
    isOpaque,
    bounces,
    skin,
    far: size * 2,
    seed,
  };
  const given = openings.map(({ middle, across, along }) => [
    ...middle,
    ...across,
    ...along,
    0,
    0,
    0,
    0,
    0,
    0,
  ]);
  const aims = [...given, ...sunlit(scene, least, most)].slice(0, MOST_AIMS);
  return { scene: { ...scene, aims: Float32Array.from(aims.flat()) }, parts, firstTriangle, size };
}

/** Which way a triangle faces, into `out`: seen from the side its corners go round against the clock. */
function facing(
  p: Float32Array,
  a: number,
  b: number,
  c: number,
  out: Float32Array,
  at: number,
): void {
  const e = [0, 1, 2].map((k) => (p[b * 3 + k] as number) - (p[a * 3 + k] as number)) as [
    number,
    number,
    number,
  ];
  const f = [0, 1, 2].map((k) => (p[c * 3 + k] as number) - (p[a * 3 + k] as number)) as [
    number,
    number,
    number,
  ];
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as [
    number,
    number,
    number,
  ];
  const long = Math.hypot(...n) || 1;
  for (let k = 0; k < 3; k++) out[at + k] = (n[k] as number) / long;
}

/** A picture halved until it is small enough, as light and not as bytes, and as solid as it was on the whole. */
function reduced({
  width,
  height,
  rgba,
}: {
  width: number;
  height: number;
  rgba: Uint8Array | Uint8ClampedArray;
}): { width: number; height: number; rgba: Uint8Array } {
  const by = Math.max(1, Math.ceil(Math.max(width, height) / PICTURE));
  if (by === 1) return { width, height, rgba: new Uint8Array(rgba) };
  const w = Math.max(1, Math.floor(width / by));
  const h = Math.max(1, Math.floor(height / by));
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sum = [0, 0, 0, 0];
      for (let j = 0; j < by; j++)
        for (let i = 0; i < by; i++) {
          const at = ((y * by + j) * width + x * by + i) * 4;
          /* Squared, which is near enough to light for a mean. */
          for (let c = 0; c < 3; c++) sum[c] = (sum[c] as number) + (rgba[at + c] as number) ** 2;
          sum[3] = (sum[3] as number) + (rgba[at + 3] as number);
        }
      const to = (y * w + x) * 4;
      for (let c = 0; c < 3; c++)
        out[to + c] = Math.round(Math.sqrt((sum[c] as number) / (by * by)));
      out[to + 3] = Math.round((sum[3] as number) / (by * by));
    }
  return { width: w, height: h, rgba: out };
}

/**
 * Where the sun lies on what is otherwise in the shade: a floor under a window. Rays from the sun over all of the level, what
 * they meet put together by plane and place. In the open they meet nearly everything, a ray finds that by itself, and nothing
 * is aimed at.
 */
function sunlit(scene: TraceScene, least: readonly number[], most: readonly number[]): number[][] {
  const { sun, triNormal, triMaterial, materials } = scene;
  if (sun === null || !Number.isFinite(least[0] as number)) return [];
  const [dx, dy, dz] = sun.toward;
  const middle = least.map((x, c) => (x + (most[c] as number)) / 2);
  const reach = Math.hypot(...most.map((x, c) => x - (least[c] as number))) / 2;
  const side = Math.abs(dy) < 0.9 ? unit([dz, 0, -dx]) : unit([0, -dz, dy]);
  const up = [
    dy * side[2]! - dz * side[1]!,
    dz * side[0]! - dx * side[2]!,
    dx * side[1]! - dy * side[0]!,
  ];
  const rays = createRays(scene.bvh);
  const n = 256;
  const cell = (2 * reach) / n;
  type Patch = { normal: number[]; points: number[][] };
  const patches = new Map<string, Patch>();
  let met = 0;
  let inside = 0;
  const wide = Math.max(0.5, reach / 12);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * cell - reach;
      const t = (j + 0.5) * cell - reach;
      let o = middle.map((x, c) => x + side[c]! * s + up[c]! * t + [dx, dy, dz][c]! * reach * 1.01);
      let hit = -1;
      for (let k = 0; k < 8; k++) {
        hit = rays.closest(o[0]!, o[1]!, o[2]!, -dx, -dy, -dz, reach * 4);
        if (hit < 0) break;
        o = o.map((x, c) => x - [dx, dy, dz][c]! * (rays.t + (hitIsClear(hit) ? scene.skin : 0)));
        if (!hitIsClear(hit)) break;
      }
      if (hit < 0) continue;
      met += 1;
      const normal = [0, 1, 2].map((c) => triNormal[hit * 3 + c] as number);
      if (normal[0]! * dx + normal[1]! * dy + normal[2]! * dz <= 0) continue;
      /* Something over it that the sun does not come from: a roof, so this is indoors. */
      const above = o.map((x, c) => x + normal[c]! * scene.skin * 4);
      if (!isIndoors(above)) continue;
      inside += 1;
      const plane = Math.round(
        (normal[0]! * o[0]! + normal[1]! * o[1]! + normal[2]! * o[2]!) / 0.2,
      );
      const key = [
        ...normal.map((x) => Math.round(x * 4)),
        plane,
        ...o.map((x) => Math.floor(x / wide)),
      ].join();
      const patch = patches.get(key) ?? { normal, points: [] };
      patch.points.push(o);
      patches.set(key, patch);
    }
  if (met === 0 || inside === 0) return [];
  return [...patches.values()]
    .filter(({ points }) => points.length > 1)
    .sort((a, b) => b.points.length - a.points.length)
    .slice(0, MOST_AIMS)
    .map(({ normal, points }) => {
      const across =
        Math.abs(normal[1]!) < 0.9
          ? unit([normal[2]!, 0, -normal[0]!])
          : unit([0, -normal[2]!, normal[1]!]);
      const along = [
        normal[1]! * across[2]! - normal[2]! * across[1]!,
        normal[2]! * across[0]! - normal[0]! * across[2]!,
        normal[0]! * across[1]! - normal[1]! * across[0]!,
      ];
      const on = (way: number[]): [number, number] => {
        const at = points.map((p) => p[0]! * way[0]! + p[1]! * way[1]! + p[2]! * way[2]!);
        return [Math.min(...at) - cell, Math.max(...at) + cell];
      };
      const [a0, a1] = on(across);
      const [b0, b1] = on(along);
      const deep =
        points.reduce(
          (sum, p) => sum + p[0]! * normal[0]! + p[1]! * normal[1]! + p[2]! * normal[2]!,
          0,
        ) / points.length;
      const at = normal.map(
        (x, c) => x * deep + across[c]! * ((a0 + a1) / 2) + along[c]! * ((b0 + b1) / 2),
      );
      return [
        ...at,
        ...across.map((x) => (x * (a1 - a0)) / 2),
        ...along.map((x) => (x * (b1 - b0)) / 2),
        0,
        0,
        0,
        0,
        0,
        0,
      ];
    });

  function hitIsClear(tri: number): boolean {
    const m = (triMaterial[tri] as number) * MATERIAL;
    return (materials[m + M.through] as number) > 0;
  }
  /** Whether most of what is over a place is shut: seven ways up. */
  function isIndoors(at: number[]): boolean {
    let shut = 0;
    for (let k = 0; k < 7; k++) {
      const spin = (k / 6) * 2 * Math.PI;
      const way = k === 6 ? [0, 1, 0] : unit([Math.cos(spin), 1, Math.sin(spin)]);
      if (rays.any(at[0]!, at[1]!, at[2]!, way[0]!, way[1]!, way[2]!, Infinity)) shut += 1;
    }
    return shut >= 4;
  }
}

function unit(v: readonly number[]): number[] {
  const long = Math.hypot(...v) || 1;
  return v.map((x) => x / long);
}
