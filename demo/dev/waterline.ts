/**
 * Where water meets things: a wall, posts, steps, a shore and a hull, each in a small game of its own, held at one tick.
 *
 * The edge of water is judged by eye, near and far, in a calm and in a storm, and over time. So the page steps a game a
 * known number of ticks with nobody at the controls, draws it from a place it is told, and redraws that one frame until
 * it is asked to go on: two runs are the same picture, and `advance(n)` makes a strip of the frames that follow.
 *
 *     /waterline.html?scene=pond|canal|court|sunk|lumpy|lantern|corner|moored|beach|storm|boat   which game
 *     &cam=x,y,z,tx,ty,tz&fov=50                        the eye and what it looks at
 *     &of=player                                        both measured from a thing, turned with it
 *     &ticks=240&warm=180                               how long it has run, and how much of that was drawn
 *     &edge=off|cheap|full                              the edge of the water, against none
 *     &grade=high|medium|low&q={"sceneSamples":1}       the game's own quality, and options laid over it
 *     &time=1                                           what each frame costs the GPU, milliseconds, into `costs`, and on
 *                                                       WebGPU what each of its passes does, into `passes`
 *     &world={"wind":2}&water={"waves":1}               the scene's world and its water, laid over
 *     &drain=0.5,2                                      its level falling, at so many metres a second and so far
 *     &project=/tmp/some.json                           another game: a file of its paths and their text, under public/
 *     &template=garden&in=main                          or one the studio starts people with, and which of its scenes
 *
 * Nothing here is engine API and nothing under `src/` may import it.
 */
import { createRenderer } from '@driftengine/core';
import type { RenderQualityOptions } from '@driftengine/core';
import { createProject, fromFiles } from '@driftengine/game';
import { GameView, contentsOf, qualityFor } from '@driftengine/game/player';
import type { Grade } from '@driftengine/game/player';
import type { ComponentData, EntityData, ProjectData } from '@driftengine/game';
import { TEMPLATES } from '../../editor/src/studio/templates/index.ts';
import { Play } from '../../packages/game/src/runtime/play.ts';
import { NO_INPUT } from '../../packages/game/src/runtime/input.ts';

const asked = new URLSearchParams(location.search);
const told = <T>(name: string, otherwise: T): T =>
  asked.get(name) === null ? otherwise : (JSON.parse(asked.get(name) as string) as T);
const numbers = (name: string, otherwise: readonly number[]): readonly number[] =>
  asked.get(name)?.split(',').map(Number) ?? otherwise;

type Vec = [number, number, number];
const solid = (
  name: string,
  position: Vec,
  size: Vec,
  color: string,
  shape: Record<string, unknown> = {},
  more: Partial<EntityData> = {},
): EntityData => ({
  name,
  position,
  ...more,
  components: { shape: { size, color, roughness: 0.9, ...shape } as ComponentData, body: {} },
});

/** What each scene is, and where it is looked at from when nobody says. */
interface Set {
  readonly world: Record<string, unknown>;
  readonly entities: Record<string, EntityData>;
  readonly cam: readonly number[];
}

const post = (x: number, z: number): EntityData =>
  solid('Post', [x, 0.2, z], [0.3, 4, 0.3], '#7a5a3c', { kind: 'cylinder', pattern: 'planks' });

const SETS: Readonly<Record<string, () => Set>> = {
  /* Still water between walls, with a post, a crate and steps in it. */
  pond: () => ({
    world: { hour: 10.5, clouds: 0.3, wind: 0.15, fog: 0, bloom: 0.2 },
    entities: {
      floor: solid('Floor', [0, -1.5, 0], [30, 0.4, 30], '#8a8f86', { pattern: 'concrete' }),
      back: solid('Wall', [0, 0.2, -6], [14, 3, 0.6], '#b7a68c', { pattern: 'bricks' }),
      side: solid('Wall', [-6, 0.2, 0], [0.6, 3, 12], '#a9b0b5', { pattern: 'concrete' }),
      steps: solid('Steps', [3.6, -0.4, -4.2], [3, 1.8, 3], '#a9a39a', { kind: 'stairs' }),
      ramp: solid('Slope', [-2.5, -0.55, -3.8], [3, 1.6, 4], '#9c8f78', { kind: 'ramp' }),
      ball: solid('Boulder', [1.1, -0.6, -0.4], [1.6, 1.4, 1.6], '#77736b', {
        kind: 'sphere',
        pattern: 'rock',
      }),
      post: post(-1.4, 0.8),
      water: {
        name: 'Water',
        position: [0, 0, 0],
        components: { water: { size: 26, waves: 0.12, clarity: 0.6 } },
      },
    },
    cam: [3.4, 2.1, 5.2, -0.4, -0.2, -2],
  }),
  /* A basin between dark walls, eighteen metres long, seen from half a metre over waves: what lies between the foot of the far wall and its picture is that wall, and no strip of sky. */
  canal: () => ({
    world: { hour: 11, clouds: 0, wind: 0.3, fog: 0, bloom: 0 },
    entities: {
      floor: solid('Floor', [0, -2.5, -8], [30, 0.4, 40], '#4a4d48', { pattern: 'concrete' }),
      back: solid('Wall', [0, 1, -18], [14, 8, 0.6], '#5a3a30', { pattern: 'bricks' }),
      left: solid('Wall', [-5, 1, -6], [0.6, 8, 24], '#4c4f55', { pattern: 'concrete' }),
      water: {
        name: 'Water',
        position: [0, 0, -6],
        components: { water: { size: 40, waves: 0.5, clarity: 0.3 } },
      },
    },
    cam: [0.5, 0.5, 0, 0, 0.3, -18],
  }),
  /* A court of dark stone standing in still water under a pale sky, seen along a wall from a hand over the water: what the wet foot of that wall mirrors is the wall at its end, and no sky. */
  court: () => ({
    world: { hour: 15, clouds: 0.5, wind: 0.15, fog: 0.1, bloom: 0 },
    entities: {
      floor: solid('Floor', [0, -1.5, -6], [30, 0.4, 40], '#6a6c66', { pattern: 'concrete' }),
      back: solid('Wall', [0, 2, -16], [12, 9, 0.6], '#8d8474', { pattern: 'bricks' }),
      left: solid('Wall', [-4, 2, -6], [0.6, 9, 22], '#8d8474', { pattern: 'bricks' }),
      right: solid('Wall', [4, 2, -6], [0.6, 9, 22], '#8d8474', { pattern: 'bricks' }),
      water: {
        name: 'Water',
        position: [0, 0, -6],
        components: { water: { size: 40, waves: 0.15, clarity: 0.5, wets: 0.9, dries: 14 } },
      },
    },
    cam: [-3.2, 0.19, 2, -3.75, 0.15, -6],
  }),
  /* Two legs in still water to the hips, one partly before the other: what lies behind a pixel at the nearer one's outline is of two things. */
  legs: () => ({
    world: { hour: 10.5, clouds: 0.3, wind: 0.15, fog: 0, bloom: 0.2 },
    entities: {
      floor: solid('Floor', [0, -1.1, 0], [30, 0.4, 30], '#8a8f86', { pattern: 'concrete' }),
      near: solid('Leg', [0, 0, 0.1], [0.17, 2.4, 0.17], '#3a3f58', { kind: 'cylinder' }),
      far: solid('Leg', [0.14, 0, -0.16], [0.17, 2.4, 0.17], '#3a3f58', { kind: 'cylinder' }),
      water: {
        name: 'Water',
        position: [0, 0, 0],
        components: { water: { size: 26, waves: 0.12, clarity: 0.6 } },
      },
    },
    cam: [0, 1.5, 2.4, 0.06, 0, 0],
  }),
  /* A slope that stops a hand under still water, and nothing in the air for the water to meet. */
  sunk: () => ({
    world: { hour: 10.5, clouds: 0, wind: 0.15, fog: 0, bloom: 0 },
    entities: {
      floor: solid('Floor', [0, -2, 0], [60, 0.4, 60], '#8a8f86'),
      slope: solid('Slope', [0, -0.9, 0], [3, 0.4, 2], '#a9a39a', {}, { rotation: [35, 0, 0] }),
      water: {
        name: 'Water',
        position: [0, 0, 0],
        components: { water: { size: 0, waves: 0.12, clarity: 0.6 } },
      },
    },
    cam: [0, 2.4, 3, 0, -0.6, 0],
  }),
  /* A bed of slabs, each leaning a few degrees its own way, a hand under still water and coming up out of it at the back. */
  lumpy: () => ({
    world: { hour: 10.5, clouds: 0, wind: 0.15, fog: 0, bloom: 0 },
    entities: {
      ...Object.fromEntries(
        Array.from({ length: 12 * 12 }, (_, i) => {
          const [column, row] = [i % 12, Math.floor(i / 12)];
          /* Three numbers from 0 to 1 for each slab, which are its own and the same in every run. */
          const [a, b, c] = [7, 11, 13].map((k) => ((i + 3) * k * 0.6180339887) % 1) as Vec;
          return [
            `slab${i}`,
            solid(
              'Slab',
              [
                (column - 5.5) * 0.4,
                -0.26 - 0.07 * a + Math.max(0, 3 - row) * 0.05,
                (row - 5.5) * 0.4,
              ],
              [0.44, 0.4, 0.44],
              '#a08c6c',
              {},
              { rotation: [(b - 0.5) * 14, 0, (c - 0.5) * 14] },
            ),
          ];
        }),
      ),
      water: {
        name: 'Water',
        position: [0, 0, 0],
        components: { water: { size: 0, waves: 0.05, clarity: 0.1 } },
      },
    },
    cam: [0, 3.2, 2.4, 0, 0, -0.2],
  }),
  /* Two lights far brighter than white over still water at night, whose colour the water has to keep. */
  lantern: () => ({
    world: { hour: 22, clouds: 0, wind: 0.05, fog: 0, bloom: 0 },
    entities: {
      floor: solid('Floor', [0, -3, 0], [60, 0.4, 60], '#30343a'),
      red: solid('Lantern', [-0.9, 0.9, -3], [0.9, 0.9, 0.9], '#ff5a14', { glow: 6 }),
      blue: solid('Lantern', [0.9, 0.9, -3], [0.9, 0.9, 0.9], '#1450ff', { glow: 6 }),
      water: {
        name: 'Water',
        position: [0, 0, 0],
        components: { water: { size: 0, waves: 0.02, clarity: 0.1, mirror: 0.9 } },
      },
    },
    cam: [0, 1.4, 3, 0, 0.1, -3],
  }),
  /* No water, but the deep corner of a white room with thin posts before it: what occlusion has to keep off each other. */
  corner: () => ({
    world: { hour: 12, clouds: 1, wind: 0, fog: 0, bloom: 0 },
    entities: {
      floor: solid('Floor', [0, -0.1, 0], [8, 0.2, 8], '#e8e8e8'),
      back: solid('Wall', [0, 1, -0.6], [8, 2, 0.2], '#e8e8e8'),
      ...Object.fromEntries(
        Array.from({ length: 9 }, (_, i) => [
          `ledge${i}`,
          solid('Ledge', [(i - 4) * 0.42, 0.25, -0.38], [0.3, 0.5, 0.24], '#e8e8e8'),
        ]),
      ),
      ...Object.fromEntries(
        Array.from({ length: 14 }, (_, i) => [
          `post${i}`,
          solid(
            'Post',
            [(i - 6.5) * 0.2, 0.5, 0.7],
            [0.012, 1, 0.012],
            '#e8e8e8',
            {},
            { rotation: [0, 0, (i % 5) * 3 - 6] },
          ),
        ]),
      ),
    },
    cam: [0, 0.8, 2, 0, 0.25, -0.4],
  }),
  /* A boat lying still in a light sea, to be looked into. */
  moored: () => ({
    world: { hour: 11, clouds: 0, wind: 0.5, fog: 0, bloom: 0 },
    entities: {
      bed: solid('Bed', [0, -5, 0], [200, 1, 200], '#5c6052'),
      boat: {
        name: 'Boat',
        position: [0, -0.2, 0],
        components: {
          boat: { length: 5, beam: 1.8, depth: 0.6, color: '#b8402c', seats: 0, floats: false },
        },
      },
      sea: {
        name: 'Sea',
        position: [0, 0, 0],
        components: { water: { size: 0, waves: 0.2, swim: false, clarity: 0.5 } },
      },
    },
    cam: [0, 4, -0.4, 0, 0, 0.1],
  }),
  /* A shore that slopes into a sea, with stones on it. */
  beach: () => ({
    world: { hour: 16.4, clouds: 0.35, wind: 0.5, fog: 0.05, bloom: 0.25 },
    entities: {
      sand: solid(
        'Sand',
        [0, -2.0, -9],
        [60, 1, 46],
        '#cdb98f',
        { pattern: 'sand' },
        { rotation: [-7, 0, 0] },
      ),
      rock: solid('Rock', [-4.5, -0.3, -4], [2.6, 1.9, 2.1], '#6c675f', {
        kind: 'sphere',
        pattern: 'rock',
      }),
      stone: solid('Stone', [3, -0.35, -2.2], [1.3, 1, 1.1], '#75706a', {
        kind: 'sphere',
        pattern: 'rock',
      }),
      sea: {
        name: 'Sea',
        position: [0, -0.2, 0],
        components: {
          water: { size: 0, waves: 0.4, clarity: 0.5, deep: '#0d3442', shallow: '#3f8f88' },
        },
      },
    },
    cam: [6.5, 2.4, -12, -1.5, -0.5, 1],
  }),
  /* A gale about a pier, a wall and a rock. */
  storm: () => ({
    world: { hour: 13, clouds: 0.9, wind: 1.2, weather: 'storm', fog: 0.15, bloom: 0.2 },
    entities: {
      bed: solid('Bed', [0, -6, 0], [200, 1, 200], '#4c5046'),
      quay: solid('Quay', [0, 0, -9], [26, 5, 3], '#8b8f92', { pattern: 'concrete' }),
      rock: solid('Rock', [-6, -0.6, -2], [5, 4, 4], '#5d5850', {
        kind: 'sphere',
        pattern: 'rock',
      }),
      a: post(2, -1),
      b: post(4, -1),
      c: post(2, 2),
      d: post(4, 2),
      deck: solid('Deck', [3, 2.1, 0.5], [2.8, 0.18, 4.4], '#7d5436', { pattern: 'planks' }),
      sea: {
        name: 'Sea',
        position: [0, 0, 0],
        components: {
          water: { size: 0, waves: 1, deep: '#0b2a36', shallow: '#2f6f72', clarity: 0.4 },
        },
      },
    },
    cam: [0.5, 2.4, 11, -0.6, 0.2, -2],
  }),
  /* A boat rowed across a light swell, and one left to itself. */
  boat: () => ({
    world: { hour: 17.2, clouds: 0.4, wind: 0.5, fog: 0.05, bloom: 0.25 },
    entities: {
      bed: solid('Bed', [0, -5, 0], [200, 1, 200], '#5c6052'),
      player: {
        name: 'Rower',
        position: [0, 0, 6],
        tags: ['player'],
        components: {
          character: { height: 1.4, radius: 0.6, speed: 5, jumpHeight: 0, moves: 'turn' },
          boat: { length: 5, beam: 1.8, depth: 0.6, color: '#b8402c', trim: '#ece6da', seats: 4 },
        },
      },
      adrift: {
        name: 'Adrift',
        position: [5, -0.2, -2],
        rotation: [0, 35, 0],
        components: {
          boat: { length: 7, beam: 2.5, depth: 1.1, color: '#2f4a5c', cabin: true, seats: 0 },
          body: {},
        },
      },
      sea: {
        name: 'Sea',
        position: [0, 0, 0],
        components: { water: { size: 0, waves: 0.35, swim: false, clarity: 0.5 } },
      },
    },
    cam: [5, 2.2, 8, 0.5, 0, 0],
  }),
};

async function projectAsked(): Promise<{ project: ProjectData; cam: readonly number[] }> {
  const file = asked.get('project');
  if (file !== null) {
    const files = (await (await fetch(file)).json()) as Record<string, string>;
    const { project } = fromFiles(
      Object.keys(files),
      (path) => files[path],
      (path) => files[path]?.length ?? 0,
    );
    return { project, cam: [0, 3, 10, 0, 0, 0] };
  }
  const template = TEMPLATES.find((one) => one.id === asked.get('template'));
  if (template !== undefined) return { project: template.make(), cam: [0, 3, 10, 0, 0, 0] };
  const set = (SETS[asked.get('scene') ?? 'pond'] ?? SETS['pond'])?.() as Set;
  const project = createProject('Waterline');
  const main = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
  main.world = set.world as ComponentData;
  main.entities = set.entities;
  return { project, cam: set.cam };
}

async function main(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#canvas');
  if (canvas === null) throw new Error('no canvas');
  const { project, cam } = await projectAsked();
  const id = asked.get('in') ?? project.game.start;
  const scene = project.scenes[id] as NonNullable<(typeof project.scenes)[string]>;
  Object.assign(scene.world, told('world', {}));
  for (const one of Object.values(scene.entities))
    if (one.components?.['water'] !== undefined)
      Object.assign(one.components['water'], told('water', {}));

  const grade = (asked.get('grade') ?? 'high') as Grade;
  const edge = asked.get('edge');
  const quality = {
    ...qualityFor(grade, contentsOf(project), project.game.settings),
    ...told('q', {}),
    ...(edge === null ? {} : { waterEdges: edge }),
    gpuTiming: asked.get('time') === '1',
  } as Partial<RenderQualityOptions>;
  const { renderer, backend } = await createRenderer(canvas, quality, { splash: false });
  renderer.resize();
  const assets = { read: (): Promise<Blob | null> => Promise.resolve(null) };
  const view = new GameView(renderer, assets, { detail: grade === 'high' ? 1 : 0.5 });
  await view.prepareProject(project);
  await renderer.ready();

  const play = new Play({ project, scene: id, scripts: null });
  const sticks = told<Record<string, [number, number]>>('sticks', {});
  const input = { ...NO_INPUT, sticks };
  const [ex = 0, ey = 0, ez = 0, tx = 0, ty = 0, tz = 0] = numbers('cam', cam);
  const of = asked.get('of');

  /* The eye, in the world or in the frame of the thing it is told to follow: its heading, and never its tilt. */
  const look = (): void => {
    const { camera } = view;
    camera.fovYDeg = Number(asked.get('fov') ?? 50);
    camera.near = 0.08;
    camera.far = 4000;
    const thing = of === null ? undefined : play.find(of);
    const m = thing?.drawn;
    const [fx, fz] = m === undefined ? [0, 1] : [m[8] as number, m[10] as number];
    const flat = Math.hypot(fx, fz) || 1;
    const [s, c] = [fx / flat, fz / flat];
    const [ox, oz] = m === undefined ? [0, 0] : [m[12] as number, m[14] as number];
    const put = (x: number, z: number): [number, number] => [
      ox + c * x + s * z,
      oz - s * x + c * z,
    ];
    [camera.position[0], camera.position[2]] = put(ex, ez);
    camera.position[1] = ey;
    const [lx, lz] = put(tx, tz);
    camera.lookAt(lx, ty, lz);
  };
  const draw = (dt: number): void => {
    look();
    view.draw(play, 1, dt, false);
  };
  const [falls = 0, fallen = 0] = numbers('drain', []);
  const start = play.having('water')[0]?.y ?? 0;
  const run = (ticks: number, drawn: boolean): void => {
    for (let i = 0; i < ticks; i += 1) {
      play.step(input);
      for (const lake of falls > 0 ? play.having('water') : [])
        lake.node.setPosition(lake.x, Math.max(lake.y - falls / 60, start - fallen), lake.z);
      if (drawn) draw(1 / 60);
    }
  };
  const ticks = Number(asked.get('ticks') ?? 240);
  const warm = Math.min(ticks, Number(asked.get('warm') ?? 120));
  run(ticks - warm, false);
  /* A frame at a time, so what is fetched and compiled off the main thread lands while it runs. */
  for (let i = 0; i < warm; i += 1) {
    run(1, true);
    if (i % 8 === 0) await new Promise(requestAnimationFrame);
  }
  let still = 0;
  const costs: number[] = [];
  const passes: Readonly<Record<string, number>>[] = [];
  const { gpuTimer } = renderer;
  let lastAsked = Infinity;
  const tick = (): void => {
    gpuTimer.beginFrame();
    gpuTimer.begin('rest');
    draw(0);
    gpuTimer.end();
    gpuTimer.endFrame();
    const cost = gpuTimer.poll();
    if (cost !== null) costs.push(cost.rest);
    if (cost?.passes !== undefined) passes.push(cost.passes);
    still += 1;
    if (still === 90) {
      /* What the first frames asked for may still be on its way to be compiled, on a busy machine for seconds, and a picture taken then is of what stands in for it. */
      void renderer.ready().then(() => (lastAsked = still));
    }
    if (still === lastAsked + 90) (globalThis as { held?: string }).held = backend;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  Object.assign(globalThis, {
    view,
    play,
    renderer,
    costs,
    passes,
    advance: (n: number): void => run(n, true),
  });
}

main().catch((error: unknown) => {
  document.body.textContent = error instanceof Error ? (error.stack ?? '') : String(error);
});
