/**
 * The last seconds of a game shown again, beside the same moments as they were drawn the first time.
 *
 *     /replayed.html                   the game goes by itself, and shows its last three seconds again at
 *                                      half their speed, over and over
 *     /replayed.html?step=1            nothing moves until it is told to, for a capture:
 *         again.live(150)              play on to step 150, drawing each, and leave the last one there
 *         again.past(120)              the moment of step 120 out of the pictures that were kept
 *         again.now()                  the game as it is, a frame on: the same after a replay as without one
 *     &real=1                          the runner is one of the closely modelled people, with hair that swings
 *
 * **Why it exists.** A replay is right when a moment of it is the picture that was there, and that is two
 * captures of one page: step 120 live, then step 120 again after the game has gone on to 150. A runner goes
 * round, a ball falls and bounces, a crate is taken away at step 100 and something is made at step 110, a car
 * rolls, and a camera follows the runner. What is simulated on them, hair and dust, need not be the same.
 *
 * Nothing under `src/` may import this.
 */
import { createRenderer } from '../../packages/core/src/index';
import { createProject } from '../../packages/game/src/index';
import type { EntityData, ProjectData } from '../../packages/game/src/index';
import { NO_INPUT } from '../../packages/game/src/runtime/input';
import { Play } from '../../packages/game/src/runtime/play';
import { GameView } from '../../packages/game/src/view/gameView';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const KEPT = 3;

function game(): ProjectData {
  const project = createProject('Again');
  const scene = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
  scene.world = { hour: 15.5, clouds: 0, fog: 0.05 };
  const thing = (
    name: string,
    position: [number, number, number],
    components: EntityData['components'],
  ): EntityData => ({ name, position, components });
  const loose = { kind: 'loose', bounce: 0.6 };
  scene.entities = {
    ground: thing('Ground', [0, -0.5, 0], {
      shape: { size: [60, 1, 60], color: '#8a9a72' },
      body: {},
    }),
    runner: thing('Runner', [0, 0, 0], {
      person: {
        hair: 'ponytail',
        top: 'coat',
        topColor: '#8a3a2c',
        motion: 'run',
        ...(ASKED.get('real') === '1' ? { body: 'real' } : {}),
      },
      motion: {
        kind: 'path',
        points: [
          [0, 0, 0],
          [4, 0, -3],
          [8, 0, 0],
          [4, 0, 3],
        ],
        ends: 'around',
        speed: 4,
      },
    }),
    watcher: thing('Watcher', [2, 0, -5], { person: { hair: 'curly', motion: 'wave' } }),
    ball: thing('Ball', [5, 5, -1], {
      shape: { kind: 'sphere', color: '#e0a030', roughness: 0.3 },
      body: loose,
    }),
    crate: thing('Crate', [1.5, 0.5, 2], { shape: { color: '#a5713c' }, body: loose }),
    car: {
      ...thing('Car', [-5, 1.2, -4], { car: { color: '#2f62b8' }, vehicle: { control: 'none' } }),
      rotation: [0, 120, 0],
    },
    camera: thing('Camera', [2, 3.4, 9], {
      camera: { kind: 'follow', target: 'runner', distance: 8, height: 2.6, smooth: 6 },
    }),
  };
  scene.rules = [
    { when: { type: 'after', seconds: 100 / 60 }, do: [{ type: 'destroy', who: 'crate' }] },
    {
      when: { type: 'after', seconds: 110 / 60 },
      do: [{ type: 'make', prefab: 'ring', at: 'ball', offset: [1, 0.4, 0] }],
    },
    { when: { type: 'start' }, do: [{ type: 'push', who: 'car', speed: [6, 0, -3] }] },
  ];
  project.prefabs['ring'] = {
    name: 'Ring',
    root: 'ring',
    entities: {
      ring: thing('Ring', [0, 0, 0], {
        shape: { kind: 'ring', size: [1, 0.3, 1], color: '#e8e2d0' },
        motion: { kind: 'spin', speed: 180 },
      }),
    },
  };
  return project;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const created = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  const { renderer } = created;
  renderer.resize();
  const project = game();
  const view = new GameView(renderer, { read: () => Promise.resolve(null) });
  await view.prepareProject(project);
  const play = new Play({ project, scene: 'main' });
  view.replay.expect(KEPT);
  const asked = { seconds: KEPT, speed: 1, way: 'forwards', camera: null } as const;
  const say = (what: string): void => {
    stats.textContent = `${created.backend} · ${what} · step ${play.tick}`;
  };
  const draw = (): void => view.draw(play, 1, 1 / 60);

  const step = (): void => {
    play.step(NO_INPUT);
    play.takeCues();
    draw();
  };
  let shown = 0;
  const again = {
    ready: true,
    live(until: number): void {
      while (play.tick < until) step();
      say('live');
    },
    /** A step of it at a time from the first, so that what hangs off everybody has followed them there. */
    past(moment: number): void {
      if (!view.replay.showing) {
        view.replay.begin(play, asked);
        shown = Math.max(1, play.tick - KEPT * 60);
      }
      for (; shown < moment; shown += 1) {
        view.replay.pass(1 / 60, () => undefined);
        draw();
      }
      say(`step ${moment} again`);
    },
    now(): void {
      view.replay.stop();
      draw();
      say('live again');
    },
  };
  (globalThis as unknown as { again: object }).again = again;
  if (ASKED.get('step') === '1') return;

  let rest = 0;
  const frame = (): void => {
    requestAnimationFrame(frame);
    if (view.replay.showing) {
      view.replay.pass(1 / 60, () => undefined);
      draw();
      say('again');
      return;
    }
    step();
    say('live');
    rest = (rest + 1) % 240;
    if (rest === 0) view.replay.begin(play, { ...asked, speed: 0.5 });
  };
  requestAnimationFrame(frame);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = `failed to mount: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`;
});
