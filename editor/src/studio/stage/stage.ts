/**
 * The games of the first page, played behind its words by the same player everything else is played by.
 *
 * Each comes into the picture as its sentence is typed (`reel.ts`), plays itself for a while, and makes room for the next,
 * which was made ready meanwhile. Nothing here is heard and nothing is saved. Where the machine cannot keep up it says so
 * once and stops, and the page shows pictures instead.
 */
import { createRenderer } from '@driftengine/core';
import type { RendererApi } from '@driftengine/core';
import { NO_INPUT, Play } from '@driftengine/game';
import type { Thing } from '@driftengine/game';
import { EVERYTHING, GameView, qualityFor } from '@driftengine/game/player';
import { SCENES, Seen } from './acts.ts';
import type { Scene } from './acts.ts';
import {
  BEFORE,
  LEAVES,
  arrivalsOf,
  arriving,
  beginsAt,
  eased,
  lasts,
  typed,
  wordsAt,
} from './reel.ts';
import type { Arrival } from './reel.ts';

const STEP = 1 / 60;
/** Frames slower than this on the whole are not shown to anybody. */
const TOO_SLOW = 0.034;

export interface StageCalls {
  readonly act: (scene: Scene) => void;
  readonly words: (text: string) => void;
  /** The first picture is there. */
  readonly live: () => void;
  readonly slow: () => void;
}

interface Run {
  readonly scene: Scene;
  readonly play: Play;
  readonly seen: Seen;
  readonly arrivals: readonly (Arrival & { readonly thing: Thing })[];
  readonly starts: readonly number[];
}

function times(a: ArrayLike<number>, b: ArrayLike<number>, out: Float32Array): void {
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
      out[c * 4 + r] = sum;
    }
}

export class Stage {
  private renderer: RendererApi | null = null;
  private view: GameView | null = null;
  private run: Run | null = null;
  private next: Promise<Run> | null = null;
  private ready: Run | null = null;
  private index: number;
  private seconds = 0;
  private owed = 0;
  private last = 0;
  private frame = 0;
  private slow = 0;
  private counted = 0;
  private going = false;
  private gone = false;
  private readonly lean = [0, 0];
  private readonly wanted = [0, 0];
  private readonly eye = new Float32Array(6);
  private readonly coming = new Float32Array(16);
  private readonly sized = new ResizeObserver(() => this.renderer?.resize());

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly calls: StageCalls,
    first: number,
  ) {
    this.index = first;
  }

  async start(): Promise<void> {
    const { renderer } = await createRenderer(
      this.canvas,
      {
        ...qualityFor('high', {
          ...EVERYTHING,
          lamps: 48,
          lampShadows: false,
          blur: false,
          focus: false,
          haze: false,
        }),
        maxDevicePixelRatio: 1.25,
      },
      { splash: false },
    );
    if (this.gone) return renderer.dispose();
    this.renderer = renderer;
    renderer.resize();
    this.sized.observe(this.canvas);
    this.view = new GameView(renderer, { read: () => Promise.resolve(null) });
    this.run = await this.make(this.index);
    if (this.gone) return;
    this.begin(this.run);
    this.calls.live();
    this.go();
  }

  private async make(index: number): Promise<Run> {
    const scene = SCENES[index % SCENES.length] as Scene;
    const project = scene.make();
    await this.view?.prepareProject(project);
    const play = new Play({ project, scene: project.game.start });
    /* A few steps in which nobody has come yet: a race puts its cars on the grid, and what stands on the ground lands. */
    for (let i = 0; i < 4; i += 1) play.step(NO_INPUT);
    scene.ready?.(play);
    const arrivals = arrivalsOf(
      scene,
      play.things.map((one) => one.id),
    ).flatMap((one) => {
      const thing = play.find(one.id);
      return thing === undefined ? [] : [{ ...one, thing }];
    });
    return {
      scene,
      play,
      seen: new Seen(play),
      arrivals,
      starts: scene.cues.map((cue) => beginsAt(scene, cue)),
    };
  }

  private begin(run: Run): void {
    this.seconds = 0;
    this.owed = 0;
    this.eye.fill(NaN);
    for (const { thing } of run.arrivals) thing.hidden = true;
    this.calls.act(run.scene);
    this.calls.words('');
    this.ready = null;
    this.next = this.make(this.index + 1);
    void this.next.then((one) => (this.ready = one)).catch(() => undefined);
  }

  /** Where the pointer is over the page, from -1 to 1: the picture leans a little after it. */
  point(x: number, y: number): void {
    [this.wanted[0], this.wanted[1]] = [x, y];
  }

  get playing(): boolean {
    return this.going;
  }

  go(): void {
    if (this.going || this.gone || this.run === null) return;
    this.going = true;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.going = false;
    cancelAnimationFrame(this.frame);
  }

  private readonly tick = (now: number): void => {
    if (!this.going) return;
    this.frame = requestAnimationFrame(this.tick);
    const took = (now - this.last) / 1000;
    this.last = now;
    this.draw(Math.min(0.05, took));
    /* The first frames of a scene make what it needs, and say nothing of the rest. */
    if (this.seconds < 1.5) return;
    this.slow += took;
    this.counted += 1;
    if (this.counted < 90) return;
    const each = this.slow / this.counted;
    [this.slow, this.counted] = [0, 0];
    if (each > TOO_SLOW) this.calls.slow();
  };

  /** One frame, `dt` seconds after the last. */
  draw(dt: number): void {
    const { run, view } = this;
    if (run === null || view === null) return;
    const { scene, play, seen } = run;
    this.seconds += dt;
    const { seconds } = this;
    this.calls.words(wordsAt(scene, seconds));
    const start = BEFORE + typed(scene) - 0.2;
    if (seconds > start && play.over === null) {
      this.owed = Math.min(this.owed + dt * play.pace, 0.1);
      while (this.owed >= STEP) {
        this.owed -= STEP;
        play.step(scene.drive(play));
      }
      play.takeCues();
    }
    seen.alpha = this.owed / STEP;
    this.bring(run, seconds);
    this.aim(run, dt);
    const left = lasts(scene) - seconds;
    this.canvas.style.opacity = String(Math.min(eased(seconds / 0.6), eased(left / LEAVES)));
    view.draw(play, seen.alpha, dt, false);
    if (left > 0 || this.ready === null) return;
    play.dispose();
    this.index += 1;
    this.run = this.ready;
    this.begin(this.run);
  }

  /** Everything that is coming, so far along as it is, and the air as the words have made it. */
  private bring(run: Run, seconds: number): void {
    for (const { thing, way, at, long } of run.arrivals) {
      const part = (seconds - at) / long;
      if (part <= 0) continue;
      thing.hidden = false;
      if (part >= 1) {
        if (thing.carried !== null) this.leave(thing);
        continue;
      }
      const outline = run.play.solids.outline(thing);
      const foot =
        outline === undefined
          ? thing.y
          : thing.y + (outline.offset[1] ?? 0) - (outline.half[1] ?? 0);
      arriving(way, part, thing.node.worldMatrix, foot, this.coming);
      this.hang(thing, this.coming);
    }
    const air: Record<string, number> = { ...run.scene.air };
    run.scene.cues.forEach((cue, i) => {
      const part = eased((seconds - (run.starts[i] as number)) / (cue.long ?? 1));
      for (const [name, value] of Object.entries(cue.world ?? {}))
        air[name] = (air[name] ?? value) + (value - (air[name] ?? value)) * part;
    });
    for (const [name, value] of Object.entries(air)) run.play.setWorld(name, value);
  }

  private hang(thing: Thing, at: Float32Array): void {
    const own = (thing.carried ??= { in: new Float32Array(16), at: new Float32Array(16) });
    own.at.set(at);
    const below = new Float32Array(16);
    for (const child of thing.children) {
      times(own.at, child.node.localMatrix, below);
      this.hang(child, below);
    }
  }

  private leave(thing: Thing): void {
    thing.carried = null;
    for (const child of thing.children) this.leave(child);
  }

  private aim({ scene, seen }: Run, dt: number): void {
    const view = this.view as GameView;
    const { camera } = view;
    const { from, to, wide } = scene.shot(seen, this.seconds);
    const soft = Number.isNaN(this.eye[0]) ? 1 : 1 - Math.exp(-dt * 5);
    [...from, ...to].forEach((value, i) => {
      const was = this.eye[i] as number;
      this.eye[i] = soft === 1 ? value : was + (value - was) * soft;
    });
    const [ex, ey, ez, tx, ty, tz] = this.eye as unknown as number[] as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    for (let i = 0; i < 2; i += 1)
      this.lean[i] =
        (this.lean[i] as number) +
        ((this.wanted[i] as number) - (this.lean[i] as number)) * (1 - Math.exp(-dt * 3));
    camera.near = 0.08;
    camera.far = 4000;
    camera.fovYDeg = wide;
    camera.roll = 0;
    camera.position[0] = ex;
    camera.position[1] = ey;
    camera.position[2] = ez;
    camera.lookAt(tx, ty, tz);
    /* The words are at the left and below, so what is looked at goes to the right and up. A tall page has them all below. */
    const half = Math.tan((wide * Math.PI) / 360);
    const aspect = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
    const across = Math.max(0, Math.min(1, (aspect - 0.9) / 0.8));
    camera.yaw += -Math.atan(half * aspect * 0.4 * across) + (this.lean[0] as number) * 0.035;
    camera.pitch += -Math.atan(half * (0.34 - 0.1 * across)) - (this.lean[1] as number) * 0.018;
  }

  dispose(): void {
    this.gone = true;
    this.stop();
    this.sized.disconnect();
    this.run?.play.dispose();
    void this.next?.then((one) => one.play.dispose()).catch(() => undefined);
    this.view?.dispose();
    this.renderer?.dispose();
  }
}
