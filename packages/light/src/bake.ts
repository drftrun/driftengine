/** Bake a level's light: laid out, traced on every thread there is, and made into pages. */
import type { DrftLightBind, DrftLightPage, DrftLightSamples, MeshData } from '@driftengine/drft';
import { placesOn } from '@driftengine/drft';
import { type LightBefore, carriedOver, keptFrom, placesIn, thingsOf } from './again.ts';
import { cellsOf } from './clean.ts';
import { LOOKS, PATCHES, madeGuide, planGuide } from './guide.ts';
import { betweenOf } from './between.ts';
import { createRays } from './wide.ts';
import { type CornerLight, cornersOn, takeCorners } from './corners.ts';
import { type Grade, type LightParts, grade, gradeSamples, heldBy } from './grade.ts';
import { type Layout, type LayoutOptions, determinant, layOut } from './layout.ts';
import { prepare } from './prepare.ts';
import type { BakeMesh, BakeScene } from './scene.ts';
import { type Placed, texelsOf } from './texels.ts';
import type { Asked } from './texelWork.ts';
import { canThread, startThreads } from './threads.ts';
import { BURIED, GATHERED, PLACE } from './traceData.ts';

/** How sure, how fine and on how many threads. */
export interface BakeOptions extends LayoutOptions {
  /** Rays a texel: 64 to look, 256 for good, where absent 256. Twice as sure takes four times as many. */
  readonly rays?: number;
  /** How often light is given on: 6 where absent. */
  readonly bounces?: number;
  readonly seed?: number;
  /** Threads to trace on. All but one of what the machine has where absent; 0 for none, which is slower and never in the way. */
  readonly threads?: number;
  /** What begins a thread in a page: `spawnLightWorker` of `@driftengine/light/workers`. A page that gives none bakes on its own thread, a stretch at a time. In Node there is no need of it. */
  readonly worker?: () => Worker;
  readonly grade?: Grade;
  /** Places in the air to keep the light of, three numbers each. Those inside of something are left out. */
  readonly samples?: Float32Array;
  /** A layout made before, where the pages are to be the same ones. */
  readonly layout?: Layout;
  /** What the last bake left, `BakedLight.before`: only what has changed since and what is round it is traced, and the rest keeps the light it had. */
  readonly before?: LightBefore;
  /** How far round a change that is, in metres: 3 where absent. */
  readonly reach?: number;
  readonly signal?: AbortSignal;
  /** Heard now and then: which step it is at and how much of it is done, from 0 to 1. */
  readonly onProgress?: (step: 'laying out' | 'tracing' | 'cleaning', done: number) => void;
}

/** What a bake made: pages, who wears which, the light in the air, and what the next bake can go on from. */
export interface BakedLight {
  readonly layout: Layout;
  /** The level's meshes with `lightmapUvs`, in the order they came; one that got no light as it was. */
  readonly meshes: readonly MeshData[];
  readonly pages: readonly DrftLightPage[];
  /** The light of what was to have it at its corners and on no page. */
  readonly corners: readonly CornerLight[];
  /** What wears which page, by the level's own order of meshes. */
  readonly binds: readonly DrftLightBind[];
  readonly samples: DrftLightSamples | null;
  /** The parts, for `grade` to make other pages of. */
  readonly parts: LightParts;
  readonly notes: readonly string[];
  /** For the next bake of the same level: see `BakeOptions.before`. */
  readonly before: LightBefore;
  readonly numbers: {
    readonly texels: number;
    /** How many of them were traced: all, unless `before` was given. */
    readonly traced: number;
    readonly buried: number;
    readonly rays: number;
    readonly seconds: number;
  };
}

/** Texels a thread does before it is heard of again. */
const STRETCH = 512;
/** The most rays each part of space looks round with: a fifth of what the bake itself takes, where that is less. */
const LEARNT = 1536;

/** Trace a level's light and make pages of it. */
export async function bakeLight(level: BakeScene, options: BakeOptions = {}): Promise<BakedLight> {
  const began = performance.now();
  const {
    rays = 256,
    bounces,
    seed,
    samples: air = new Float32Array(0),
    signal,
    onProgress = () => {},
  } = options;
  const threads = options.threads ?? Math.max(1, (await processors()) - 1);
  /* Said nothing, a page bakes on its own thread. Asked for some and given none, it would do the same and take minutes for it, and nobody would know why. */
  if ((options.threads ?? 0) > 0 && options.worker === undefined && !canThread())
    throw new Error(
      `bakeLight: ${options.threads} threads were asked for and a page has to say what begins one: { worker: spawnLightWorker }, out of @driftengine/light/workers. Or ask for 0`,
    );
  onProgress('laying out', 0);
  const layout = options.layout ?? layOut(level.meshes, options);
  const notes = [...layout.notes];
  const placed = level.meshes.flatMap((one, i) =>
    placedAs(one, layout.meshes[i]?.mesh ?? one.mesh, i),
  );
  const lit = placed.filter(({ mesh }) => layout.meshes[mesh] !== null);
  const texels = texelsOf(layout, lit);
  /*
   * A texel here and there is a corner that was rounded, and on a small mesh the four of one corner are a large share; from one
   * in two hundred on, somebody laid pieces over each other. What this lets by is said below, by name.
   */
  const own = new Uint32Array(lit.length);
  for (const i of texels.placed) own[i] = own[i]! + 1;
  const said = texels.twice.map(({ placed: i, texels: n }) => ({
    isWrong: n > own[i]! / 4 || n > Math.max(4, own[i]! / 200),
    text: `mesh ${lit[i]!.mesh} has pieces that lie on each other in its lightmapUvs, on ${n} texels of ${own[i]}`,
  }));
  const wrong = said.filter(({ isWrong }) => isWrong);
  if (wrong.length > 0)
    throw new Error(
      `${wrong.map(({ text }) => text).join('; ')}. Lay them apart, or say layout: 'shared' where they are meant to`,
    );
  notes.push(...said.map(({ text }) => text));
  const world = placed.map(({ positions, normals, indices, mesh }) => {
    const { mesh: own, material } = level.meshes[mesh]!;
    const laid = layout.meshes[mesh]?.mesh ?? own;
    return {
      mesh: { ...laid, positions, normals, indices },
      ...(material === undefined ? {} : { material }),
    };
  });
  const { scene, parts, size } = prepare(
    { ...level, meshes: world },
    { ...(bounces === undefined ? {} : { bounces }), ...(seed === undefined ? {} : { seed }) },
  );
  const count = texels.at.length;
  const plan = planGuide(texels.places, PLACE, size);
  const light = parts.map(() => new Float32Array(count * GATHERED));
  const marks = new Uint8Array(count);
  const inAir = air.length / 3;
  const airLight = new Float32Array(inAir * parts.length * 27);
  const airMarks = new Uint8Array(inAir);
  const known = {
    ...thingsOf(level, placed, [rays, bounces, seed]),
    places: placesIn(texels),
    parts,
  };
  const { before, reach = 3 } = options;
  const kept = before === undefined ? null : keptFrom(before, known, level.sun, reach);
  const left =
    kept === null || before === undefined
      ? Array.from({ length: Math.ceil(count / STRETCH) }, (_, i) => ({
          from: i * STRETCH,
          count: Math.min(STRETCH, count - i * STRETCH),
        }))
      : carriedOver(before, kept, light, marks, STRETCH);
  const traced = left.reduce((sum, one) => sum + one.count, 0);
  const jobs: Asked[] = left.map((one) => ({ kind: 'texels', ...one, rays }));
  for (let from = 0; from < inAir; from += 64)
    jobs.push({
      kind: 'air',
      from,
      count: Math.min(64, inAir - from),
      rays: Math.max(512, rays * 4),
    });
  const pool = await startThreads(
    {
      scene,
      first: texels.first,
      places: texels.places,
      isBack: texels.isBack,
      right: texels.right,
      down: texels.down,
      air,
      looks: plan.looks,
    },
    threads,
    options.worker,
  );
  let done = 0;
  let made: LightParts;
  onProgress('tracing', 0);
  try {
    /* First where light comes from in every part of its space, from a few places in each; then the light. */
    const spaces = plan.looks.length / LOOKS;
    const found = new Float32Array(spaces * PATCHES);
    const looks = Math.min(
      LEARNT,
      Math.max(LOOKS * 8, Math.ceil((traced * rays * 0.2) / Math.max(1, spaces))),
    );
    const learning: Asked[] = [];
    for (let from = 0; from < spaces; from += 16)
      learning.push({ kind: 'learn', from, count: Math.min(16, spaces - from), rays: looks });
    await pool.run(learning, ({ from }, answer) => found.set(answer.light, from * PATCHES), signal);
    pool.learnt(madeGuide(plan, found));
    await pool.run(
      jobs,
      ({ kind, from, count: many }, answer) => {
        if (kind === 'air') {
          airLight.set(answer.light, from * parts.length * 27);
          airMarks.set(answer.marks, from);
        } else {
          marks.set(answer.marks, from);
          for (let i = 0; i < many; i++)
            for (let part = 0; part < parts.length; part++) {
              const at = (i * parts.length + part) * GATHERED;
              for (let k = 0; k < GATHERED; k++)
                light[part]![(from + i) * GATHERED + k] = answer.light[at + k]!;
            }
        }
        done += many;
        onProgress('tracing', done / (traced + inAir));
      },
      signal,
    );
    const cells = cellsOf(
      texels,
      marks,
      (options.gutter ?? 2) + 1,
      betweenOf(createRays(scene.bvh), texels, scene.skin),
    );
    onProgress('cleaning', 0);
    made = {
      names: parts,
      pages: layout.pages,
      corners: cornersOn(layout),
      cells: { page: cells.page, at: cells.at, normals: cells.normals },
      light: await pool.cleaned(cells, light),
      ...(inAir === 0 ? {} : { air: inTheOpen(air, airLight, airMarks, parts.length) }),
    };
  } finally {
    pool.close();
  }
  const { pages, corners } = takeCorners(
    made,
    grade(made, options.grade),
    level.meshes.map(({ mesh }) => mesh),
  );
  let buried = 0;
  for (const mark of marks) if (mark & BURIED) buried += 1;
  const meshes = level.meshes.map(({ mesh }, i) => {
    const laid = layout.meshes[i];
    return laid == null || laid.isCorners ? mesh : laid.mesh;
  });
  const binds = layout.meshes.flatMap((laid, mesh): DrftLightBind[] =>
    laid === null || laid.isCorners
      ? []
      : [
          {
            mesh,
            page: laid.page,
            region: laid.region,
            ...(laid.copies === undefined ? {} : { copies: laid.copies }),
            places: placesOn(laid.mesh),
          },
        ],
  );
  onProgress('cleaning', 1);
  return {
    layout,
    meshes,
    pages,
    corners,
    binds,
    samples: gradeSamples(made, options.grade ?? {}, heldBy(pages)),
    parts: made,
    notes,
    before: { ...known, marks, light },
    numbers: { texels: count, traced, buried, rays, seconds: (performance.now() - began) / 1000 },
  };
}

/** The places in the air that are not inside of something, and their light part by part. */
function inTheOpen(
  at: Float32Array,
  light: Float32Array,
  marks: Uint8Array,
  parts: number,
): NonNullable<LightParts['air']> {
  const kept = Array.from(marks, (_, i) => i).filter((i) => !(marks[i]! & BURIED));
  return {
    positions: Float32Array.from(kept.flatMap((i) => [...at.subarray(i * 3, i * 3 + 3)])),
    light: Array.from({ length: parts }, (_, part) =>
      Float32Array.from(
        { length: kept.length * 27 },
        (_unused, k) => light[(kept[Math.floor(k / 27)]! * parts + part) * 27 + (k % 27)]!,
      ),
    ),
  };
}

/** A mesh as it lies in the world, once for each copy. */
function placedAs({ material, copies }: BakeMesh, mesh: MeshData, index: number): Placed[] {
  const isTwoSided = material?.twoSided === true;
  if (copies === undefined)
    return [
      {
        mesh: index,
        copy: 0,
        positions: mesh.positions,
        normals: mesh.normals,
        indices: mesh.indices,
        isTwoSided,
      },
    ];
  return copies.map((m, copy) => {
    const positions = new Float32Array(mesh.positions.length);
    const normals = new Float32Array(mesh.normals.length);
    const d = determinant(m);
    /* What is squashed one way faces more that way, so facings go by what undoes the placement. */
    const c = [
      m[5]! * m[10]! - m[6]! * m[9]!,
      m[6]! * m[8]! - m[4]! * m[10]!,
      m[4]! * m[9]! - m[5]! * m[8]!,
      m[2]! * m[9]! - m[1]! * m[10]!,
      m[0]! * m[10]! - m[2]! * m[8]!,
      m[1]! * m[8]! - m[0]! * m[9]!,
      m[1]! * m[6]! - m[2]! * m[5]!,
      m[2]! * m[4]! - m[0]! * m[6]!,
      m[0]! * m[5]! - m[1]! * m[4]!,
    ];
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = mesh.positions.subarray(i, i + 3) as unknown as [number, number, number];
      const [a, b, e] = mesh.normals.subarray(i, i + 3) as unknown as [number, number, number];
      const n = [0, 1, 2].map(
        (k) => (c[k]! * a + c[3 + k]! * b + c[6 + k]! * e) * Math.sign(d || 1),
      );
      const long = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) {
        positions[i + k] = m[k]! * x + m[4 + k]! * y + m[8 + k]! * z + m[12 + k]!;
        normals[i + k] = n[k]! / long;
      }
    }
    const indices = mesh.indices.slice();
    if (d < 0)
      for (let i = 0; i < indices.length; i += 3) {
        const second = indices[i + 1]!;
        indices[i + 1] = indices[i + 2]!;
        indices[i + 2] = second;
      }
    return { mesh: index, copy, positions, normals, indices, isTwoSided };
  });
}

async function processors(): Promise<number> {
  const seen = (globalThis as { navigator?: { hardwareConcurrency?: number } }).navigator
    ?.hardwareConcurrency;
  if (seen !== undefined) return seen;
  if (typeof process === 'undefined') return 2;
  const name = 'node:os';
  return (
    (await import(/* @vite-ignore */ name)) as typeof import('node:os')
  ).availableParallelism();
}
