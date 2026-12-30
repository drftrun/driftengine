/** The middle of the studio: the scene, drawn by the game's own view, and everything a pointer does to it. */
import { FrameRecorder, createEnvironment, createRenderer } from '@driftengine/core';
import type { Camera, RendererApi, Vec3 } from '@driftengine/core';
import {
  MOTIONS,
  NO_INPUT,
  Play,
  hostFor,
  linkScripts,
  sayError,
  addEntity,
  momentOf,
  movesOf,
  roadOf,
  worldPosition,
} from '@driftengine/game';
import {
  Doing,
  EVERYTHING,
  GamePlayer,
  GameView,
  bounces,
  contentsOf,
  cloudsFor,
  mirrorsFor,
  finenessFor,
  gradeFor,
  modelsIn,
  onBackend,
  qualityFor,
  RoomsHere,
  openGame,
} from '@driftengine/game/player';
import type { AboutModel, OpenedGame } from '@driftengine/game/player';
import { warm } from './warm.ts';
import type { EditPath, EntityData, GameCode, ModelFacts, Thing, Triple } from '@driftengine/game';
import type { LookAt } from '../agent/tools.ts';
import type { MoveShown } from '../panels/moves.ts';
import type { Session } from '../session.ts';
import { readyToDraw } from './ready.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { writing } from '../commands.ts';
import { liftOf } from '../panels/kinds.ts';
import type { IconName } from '../ui/icons.ts';
import { EditScene, entityOf } from './editScene.ts';
import { compass } from './compass.ts';
import { Eye } from './eye.ts';
import { heldAlong } from './carried.ts';
import { Handles } from './handles.ts';
import { LinePen } from './lines.ts';
import { PointMarks } from './points.ts';
import { frameOf, placeFrame } from './frames.ts';
import { Bones } from './bones.ts';
import { ScreenStage } from './screenStage.ts';
import type { Frame } from './frames.ts';

/** A colour that comes out as it was said, whatever the scene's exposure does to the picture. */
export const inked = (color: Vec3, brightness: number): Vec3 =>
  color.map((one) => one / Math.max(0.4, brightness)) as Vec3;

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** What stands for a thing that has nothing to show of itself. */
const MARKS: readonly (readonly [string, IconName])[] = [
  ['camera', 'camera'],
  ['light', 'light'],
  ['particles', 'sparkles'],
  ['birds', 'bird'],
  ['decal', 'image'],
  ['room', 'sound'],
  ['sound', 'sound'],
  ['spawner', 'boxes'],
  ['water', 'water'],
  ['timeline', 'animation'],
  ['scatter', 'trees'],
  ['terrain', 'mountain'],
  ['buildings', 'boxes'],
  ['match', 'flag'],
  ['race', 'flag'],
];

export interface ViewportCalls {
  readonly menu: (x: number, y: number, at: Triple) => void;
  /** The view is moved another way now, so what says which is drawn again. */
  readonly handed: () => void;
  /** Something was dropped from the files or the Add menu. */
  readonly dropped: (data: DataTransfer, at: Triple) => void;
}

/** Right, up and ahead, by the keys that go there. */
const STEPS: Readonly<Record<string, Triple>> = {
  ArrowLeft: [-1, 0, 0],
  ArrowRight: [1, 0, 0],
  ArrowUp: [0, 0, 1],
  ArrowDown: [0, 0, -1],
  PageUp: [0, 1, 0],
  PageDown: [0, -1, 0],
};

const blankCanvas = (): HTMLCanvasElement =>
  h('canvas', {
    class: 'stage-canvas',
    tabindex: 0,
    attrs: { 'aria-label': 'The scene' },
  });

/**
 * Wait for what is drawn over a finished frame, which an interface is: WebGPU sends that off once the call that drew it has
 * returned, so a canvas read right after the draw has the picture without it. No longer than that, since a canvas is empty
 * again after the page has shown it.
 */
const afterFrame = (): Promise<void> => Promise.resolve();

/** What is in a canvas now, filling a picture of another shape. It is read before this answers, and packed after. */
function fitted(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  type: string,
): Promise<Blob> {
  const copy = new OffscreenCanvas(width, height);
  const { width: w, height: t } = canvas;
  const scale = Math.max(width / w, height / t);
  copy
    .getContext('2d')
    ?.drawImage(canvas, (width - w * scale) / 2, (height - t * scale) / 2, w * scale, t * scale);
  return copy.convertToBlob({ type, quality: 0.9 });
}

export class Viewport {
  readonly element: HTMLElement;
  /** What is drawn on now. A picture made another way is made on a canvas of its own, which then takes its place. */
  canvas: HTMLCanvasElement;
  readonly eye = new Eye();
  readonly compass = compass(this.eye);
  handles!: Handles;
  view!: GameView;
  scene!: EditScene;
  player: GamePlayer | null = null;
  /** A game whose code has the whole page, while it is tried. */
  private own: OpenedGame | null = null;
  /** Whether the grid, the marks and the links are drawn over the scene. */
  helpers = true;
  /** A drag slides the view and takes hold of nothing. */
  hand = false;
  /** The space bar is down, which is the same for as long as it is. */
  private space = false;
  private renderer!: RendererApi;
  private readonly marks: HTMLElement;
  private readonly points: PointMarks;
  private readonly markOf = new Map<string, HTMLElement>();
  private readonly pens = {} as Record<
    'grid' | 'axisX' | 'axisZ' | 'outline' | 'reach' | 'links',
    LinePen
  >;
  private readonly env = createEnvironment({ fogDensity: 0 });
  private frame = 0;
  private last = 0;
  private readonly origin = new Float32Array(3);
  private readonly direction = new Float32Array(3);
  private hovered: string | null = null;
  private disposed = false;

  constructor(
    private readonly session: Session,
    private readonly calls: ViewportCalls,
  ) {
    this.canvas = blankCanvas();
    this.marks = h('div', { class: 'marks' });
    this.points = new PointMarks(session, {
      play: () => this.scene.play,
      project: (x, y, z) => this.view.project(x, y, z),
      level: (event, y) => {
        this.ray(event);
        const down = this.direction[1] as number;
        const t = (y - (this.origin[1] as number)) / (Math.abs(down) < 1e-4 ? 1e-4 : down);
        return t <= 0 || t > 5000
          ? null
          : [
              (this.origin[0] as number) + (this.direction[0] as number) * t,
              (this.origin[2] as number) + (this.direction[2] as number) * t,
            ];
      },
      scale: (at) => {
        const eye = this.view.camera.position;
        const far = Math.hypot(
          at[0] - (eye[0] as number),
          at[1] - (eye[1] as number),
          at[2] - (eye[2] as number),
        );
        return (
          (far * Math.tan((this.view.camera.fovYDeg * Math.PI) / 360) * 2) /
          Math.max(1, this.canvas.clientHeight)
        );
      },
    });
    this.bones = new Bones({
      project: (x, y, z) => this.view.project(x, y, z),
      onPlane: (clientX, clientY, through) => {
        this.ray({ clientX, clientY });
        const [ox, oy, oz] = this.origin as unknown as Triple;
        const [dx, dy, dz] = this.direction as unknown as Triple;
        /* The plane faces whoever looks: its line is the one from the eye to the joint. */
        const n = [through[0] - ox, through[1] - oy, through[2] - oz];
        const across = dx * (n[0] as number) + dy * (n[1] as number) + dz * (n[2] as number);
        if (Math.abs(across) < 1e-9) return null;
        const t = ((n[0] as number) ** 2 + (n[1] as number) ** 2 + (n[2] as number) ** 2) / across;
        return t <= 0 ? null : [ox + dx * t, oy + dy * t, oz + dz * t];
      },
    });
    this.element = h(
      'div',
      { class: 'stage' },
      this.canvas,
      this.marks,
      this.points.element,
      this.bones.element,
      this.screens.element,
      this.working,
    );
  }

  /** One of the game's screens while it is worked on. */
  readonly screens = new ScreenStage(() => (this.view as GameView | undefined)?.interface ?? null);

  /** Work on one of the game's screens, with one of its parts picked, or on none of them. */
  showScreen(id: string | null, picked: readonly number[] | null): void {
    this.screens.show(id, picked);
    if (id !== null) void this.view?.prepareInterface(this.session.project);
  }

  /** What of the game's interface is drawn while nothing is played: the screen that is worked on, and the signs in the scene. */
  private face(): void {
    const { interface: face } = this.view;
    if (face === null) return;
    const id = this.screens.showing;
    const now = face.showing;
    if (id === null) face.showing = 'none';
    else if (typeof now === 'string' || now.only !== id) face.showing = { only: id };
  }

  /** Bones over the view: a person's while an animation is made, a model's marks while it is given a skeleton. */
  readonly bones: Bones;

  /** Whom an animation is shown on, and at what moment of it, or nobody. */
  private posing: {
    readonly thing: string;
    readonly animation: string;
    readonly seconds: number;
  } | null = null;

  /** Show an animation on a thing at a moment of it, as it would be played; or let it be as the file has it. */
  showPose(
    pose: { readonly thing: string; readonly animation: string; readonly seconds: number } | null,
  ): void {
    const play = this.scene?.play;
    if (play === undefined) return;
    if (this.posing !== null && this.posing.thing !== pose?.thing)
      play.find(this.posing.thing)?.memory.delete('acting');
    this.posing = pose;
    if (pose === null) return;
    play.find(pose.thing)?.memory.set('acting', {
      motion: MOTIONS.stand,
      clip: pose.animation,
      seconds: pose.seconds,
      serial: 1,
      blend: 0.001,
    });
  }

  /** The shape or device the view is seen in, or null where it fills its room. */
  private shape: Frame | null = null;

  get seenAs(): Frame | null {
    return this.shape;
  }

  /** See the game in a shape or on a device: a game played then draws a touch screen's buttons where it has one. */
  set seenAs(frame: Frame | null) {
    this.shape = frame;
    this.fit();
  }

  /** Put the view in its frame, in the middle of its room, or let it fill the room again. */
  private fit(): void {
    const { element: stage, shape: shown } = this;
    const room = stage.parentElement;
    if (room === null) return;
    room.classList.toggle('is-framed', shown !== null);
    if (shown === null) {
      for (const name of ['position', 'width', 'height', 'left', 'top', 'transform'])
        stage.style.removeProperty(name);
      delete room.dataset['frame'];
    } else {
      const at = placeFrame(shown, { width: room.clientWidth, height: room.clientHeight });
      Object.assign(stage.style, {
        position: 'absolute',
        width: `${at.width}px`,
        height: `${at.height}px`,
        left: `${at.left}px`,
        top: `${at.top}px`,
        transform: at.scale === 1 ? '' : `scale(${at.scale})`,
        transformOrigin: '0 0',
      });
      room.dataset['frame'] = shown.device
        ? `${shown.label}, ${shown.width} × ${shown.height}`
        : `${shown.label}, ${at.width} × ${at.height}`;
    }
    this.renderer?.resize();
  }

  async start(): Promise<string> {
    const backend = await this.make(this.canvas);
    if (backend === 'webgl2') await this.warm();
    this.scene = new EditScene(this.session.project, this.session.place, (path) =>
      this.view.models.facts(path),
    );
    this.session.on('change', (paths) => this.follow(paths));
    this.session.on('place', () => {
      this.scene.renew(this.session.project, this.session.place);
      this.syncMarks();
    });
    this.session.on('replaced', (path) => {
      this.view.renew(path);
      void this.loadModels();
    });
    this.session.on('select', () => {
      this.syncMarks();
      this.points.sync();
    });
    this.session.on('code', () => this.takeCode());
    this.session.on('shaders', () => this.takeShaders());
    this.takeCode();
    /* Behind a script's tab it measures nothing, and it comes back the size it was. */
    new ResizeObserver(() => this.element.clientWidth > 0 && this.renderer.resize()).observe(
      this.element,
    );
    const room = this.element.parentElement;
    if (room !== null) new ResizeObserver(() => this.shape !== null && this.fit()).observe(room);
    this.listen();
    this.listenForFiles();
    this.listenForSpace();
    void this.loadModels();
    this.syncMarks();
    this.frameAll();
    this.tick(performance.now());
    return backend;
  }

  /** What the renderer is asked for, as the game asks for it on this machine: what is seen here is what is played. */
  private wanted(): ReturnType<typeof qualityFor> {
    const { project } = this.session;
    const { panorama } = contentsOf(project);
    return qualityFor(gradeFor(project), { ...EVERYTHING, panorama }, project.game.settings);
  }

  private asked(): string {
    const { project } = this.session;
    const { settings } = project.game;
    const grade = gradeFor(project);
    return JSON.stringify([this.wanted(), bounces(grade, settings), cloudsFor(grade, settings)]);
  }

  /** Everything that can be added, compiled before it is, with a bar over the view for as long as that takes. */
  private warming = false;

  private async warm(): Promise<void> {
    this.warming = true;
    const words = h('span', null, 'Getting everything ready');
    const bar = h('progress', {
      attrs: { max: 1, value: 0, 'aria-label': 'Getting everything ready' },
    });
    const what = h('small', null, '');
    const cover = h('div', { class: 'warming', role: 'status' }, words, bar, what);
    this.element.append(cover);
    this.renderer.resize();
    const began = performance.now();
    /* The grid and the handles are drawn from a scene, and there is none yet. */
    const { overlay, onTop } = this.view;
    this.view.overlay = this.view.onTop = null;
    try {
      await warm(
        this.view,
        (part, next) => {
          bar.value = part;
          what.textContent = next === '' ? '' : `Now ${next}`;
        },
        () => !this.disposed,
      );
    } catch (error) {
      /* Then each is compiled when it is first added, as it was. */
      this.session.log({ level: 'info', text: String(error), thing: null });
    }
    this.warming = false;
    this.view.overlay = overlay;
    this.view.onTop = onTop;
    this.view.lens.cut();
    /* A bar that comes and goes in a blink is a flash: one that was quick is gone at once, and the other fades. */
    if (performance.now() - began < 400) cover.remove();
    else {
      cover.classList.add('is-done');
      setTimeout(() => cover.remove(), 260);
    }
  }

  /** A renderer on a canvas, and all that is drawn with it. */
  private async make(canvas: HTMLCanvasElement): Promise<string> {
    /*
     * Nothing somebody does here may hold the page. What has to be compiled first comes a moment later, and no shader is
     * cut down for what was just added: a driver finishes those where they are drawn, a third of a second for each.
     */
    const quality = {
      ...this.wanted(),
      pipelineCompile: 'skip' as const,
      leanShaders: false,
    };
    const { renderer, backend } = await createRenderer(
      canvas,
      (backend) => onBackend(quality, backend),
      { splash: false },
    );
    this.made = this.asked();
    const before = this.view as GameView | undefined;
    const { project } = this.session;
    const view = new GameView(renderer, this.session.source, {
      during: this.doing.during,
      bounced: bounces(gradeFor(project), project.game.settings),
      clouds: cloudsFor(gradeFor(project), project.game.settings),
      mirrors: mirrorsFor(gradeFor(project), project.game.settings),
      people: finenessFor(gradeFor(project)),
      report: (text) => this.session.log({ level: 'warning', text, thing: null }),
      siblings: this.session.siblings,
    });
    if (before !== undefined) {
      /* The old picture is drawn until the new one has everything to draw, so nothing is seen to go and come back. */
      await readyToDraw(view, this.session.project, (path) => this.session.assets.has(path));
      const old = this.renderer;
      this.canvas.replaceWith(canvas);
      this.canvas = canvas;
      before.dispose();
      old.dispose();
      this.listen();
    }
    this.renderer = renderer;
    renderer.resize();
    this.view = view;
    this.handles = new Handles(this.session, renderer);
    for (const [name, capacity] of Object.entries({
      grid: 400,
      axisX: 2,
      axisZ: 2,
      outline: 2400,
      reach: 1200,
      links: 1200,
    }))
      this.pens[name as keyof typeof this.pens] = new LinePen(renderer, capacity, name);
    this.drawGrid();
    this.drawsFor = null;
    view.shading.use(this.session.shaders.shaders);
    void view.prepareInterface(project);
    if (before !== undefined) this.takeCode();
    view.overlay = (_, camera) => this.drawUnder(camera);
    view.onTop = (_, camera) => this.drawOver(camera);
    return backend;
  }

  /** The code that draws in this view now. */
  private drawsFor: GameCode | null = null;

  /** The game's own code as it runs now: what it draws is drawn here too, and what it adds to things is filled in. */
  private takeCode(): void {
    const { game } = this.session.code;
    if (this.player !== null || this.disposed || game === this.drawsFor) return;
    this.drawsFor = game;
    this.letDraw(game, true);
    this.scene.renew(this.session.project, this.session.place);
    this.syncMarks();
  }

  /** The game's shaders as they are now, on whatever wears them. While it is played they change under it. */
  private takeShaders(): void {
    if (this.disposed) return;
    this.view.shading.use(this.session.shaders.shaders);
    if (this.player !== null) return;
    this.scene.renew(this.session.project, this.session.place);
  }

  private letDraw(game: GameCode | null, editing: boolean): void {
    /* While editing it has a page that nobody sees: an interface belongs to the game that is played. */
    const page = h('div', { class: 'game-page', hidden: true });
    const { canvas } = this;
    const assets = this.session.source;
    this.view.useCode(game, { canvas, page, assets, editing }, (part, error) =>
      this.session.log({
        level: 'error',
        text: `${part} ${this.explain(error)}`,
        thing: null,
      }),
    );
  }

  /** What is on its way, said at the foot of the view for as long as it takes. */
  readonly doing = new Doing(() => this.sayDoing());
  private readonly working = h('div', { class: 'working', role: 'status', hidden: true });
  private sayingAfter: ReturnType<typeof setTimeout> | undefined;

  private sayDoing(): void {
    clearTimeout(this.sayingAfter);
    const { said } = this.doing;
    /* What is there in the blink of an eye needs no word, and one thing after another keeps the line where it is. */
    this.sayingAfter = setTimeout(
      () => {
        const [first] = this.doing.said;
        this.working.hidden = first === undefined;
        if (first === undefined) return;
        const more = this.doing.said.length - 1;
        fill(
          this.working,
          h('span', { class: 'busy' }),
          h('span', null, `${first}${more > 0 ? `, and ${more} more` : ''}`),
        );
      },
      said.length === 0 ? 250 : this.working.hidden ? 120 : 0,
    );
  }

  private readonly explain = (error: unknown): string => sayError(this.session.code.bundle, error);

  /** What the picture is made by now, and whether it is being made again. */
  private made = '';
  private making: ReturnType<typeof setTimeout> | null = null;
  private busy = false;

  /** Make the picture again where a setting that is chosen when it is made has changed. Not while a game is played. */
  private remake(): void {
    if (this.busy || this.player !== null || this.disposed) return;
    if (this.asked() === this.made) return;
    if (this.making !== null) clearTimeout(this.making);
    this.making = setTimeout(() => {
      this.making = null;
      if (this.busy || this.player !== null || this.disposed) return;
      this.busy = true;
      void this.doing
        .during('Making the picture another way', this.make(blankCanvas()))
        .then((backend) => (backend === 'webgl2' ? this.warm() : undefined))
        .catch((error: unknown) =>
          this.session.log({
            level: 'error',
            text: `The picture could not be made that way: ${error instanceof Error ? error.message : String(error)}`,
            thing: null,
          }),
        )
        .finally(() => {
          this.busy = false;
          this.remake();
        });
    }, 250);
  }

  /** Models a change brought in are read, and the scene is made again with their sizes. */
  private async loadModels(): Promise<void> {
    const wanted = [...modelsIn(this.session.project)].filter(
      (path) => this.view.models.facts(path) === undefined && this.session.assets.has(path),
    );
    if (wanted.length === 0) return;
    await this.view.prepare(wanted);
    if (this.disposed) return;
    this.scene.renew(this.session.project, this.session.place);
    this.syncMarks();
    this.session.emit('assets', undefined);
  }

  /** What a model is, once it has been read, or nothing where it could not be. */
  async factsOf(path: string): Promise<ModelFacts | undefined> {
    await this.view.prepare([path]);
    return this.view.models.facts(path);
  }

  /** What a file is, or why it could not be read. */
  async aboutModel(path: string): Promise<AboutModel | string> {
    await this.view.prepare([path]);
    return this.view.models.about(path);
  }

  /** The moment of a timeline being shown instead of the scene as it is in its file. */
  private moment: { readonly timeline: string; readonly at: number } | null = null;

  showMoment(timeline: string | null, at: number): void {
    const was = this.moment;
    this.moment = timeline === null ? null : { timeline, at };
    if (this.moment !== null) this.scene.show(this.session.project, this.moment.timeline, at);
    else if (was !== null) this.scene.renew(this.session.project, this.session.place);
  }

  private shown: MoveShown | null = null;

  /** Hold whoever has a set of moves at one frame of one of them, or let them go. */
  showMove(shown: MoveShown | null): void {
    if (shown === null && this.shown === null) return;
    this.shown = shown;
    const { play } = this.scene;
    for (const thing of play.having('fighter')) {
      if (shown === null || thing.text('fighter', 'moves') !== shown.set) {
        thing.memory.delete('acting');
        continue;
      }
      const move = movesOf(play, shown.set).get(shown.move);
      if (move === undefined) continue;
      thing.memory.set('acting', {
        motion: move.motion,
        clip: move.clip,
        mirrored: move.mirrored,
        seconds: momentOf(move, shown.frame),
        serial: 1,
        blend: 0.001,
      });
    }
  }

  private follow(paths: readonly EditPath[]): void {
    if (!this.scene.follow(this.session.project, paths) || paths.some((path) => path.length <= 4))
      this.syncMarks();
    if (this.moment !== null) this.showMoment(this.moment.timeline, this.moment.at);
    if (this.shown !== null) this.showMove(this.shown);
    if (this.posing !== null) this.showPose(this.posing);
    this.points.sync();
    void this.loadModels();
    void this.view.prepareInterface(this.session.project);
    this.remake();
  }

  // ---------------------------------------------------------------- frames

  private tick = (now: number): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (
      this.warming ||
      this.player !== null ||
      this.own !== null ||
      !this.element.isConnected ||
      this.element.offsetParent === null
    )
      return;
    this.eye.update(dt);
    this.eye.apply(this.view.camera);
    this.compass.draw();
    this.face();
    this.view.draw(this.scene.play, 1, dt, false);
    this.screens.draw();
    this.placeMarks();
    this.points.place(this.helpers);
    this.bones.draw();
  };

  private drawGrid(): void {
    const { grid, axisX, axisZ } = this.pens;
    for (let i = -50; i <= 50; i += 1) {
      if (i === 0) continue;
      grid.line([i, 0, -50], [i, 0, 50]);
      grid.line([-50, 0, i], [50, 0, i]);
    }
    axisX.line([-50, 0.001, 0], [50, 0.001, 0]);
    axisZ.line([0, 0.001, -50], [0, 0.001, 50]);
  }

  private pen(pen: LinePen, camera: Camera, color: Vec3, opacity: number, width = 0.0012): void {
    if (pen.data.count > 0)
      this.renderer.drawLines(
        pen.batch,
        pen.data,
        IDENTITY,
        camera,
        this.env,
        inked(color, this.view.air.brightness),
        0.0005,
        opacity,
        0.3,
        width,
      );
  }

  private drawUnder(camera: Camera): void {
    if (!this.helpers || this.player !== null) return;
    this.pen(this.pens.grid, camera, [0.5, 0.53, 0.6], 0.16, 0.0008);
    this.pen(this.pens.axisX, camera, [0.9, 0.22, 0.24], 0.55);
    this.pen(this.pens.axisZ, camera, [0.22, 0.4, 0.95], 0.55);
    this.traceLinks();
    this.pen(this.pens.links, camera, [1.2, 0.75, 0.15], 0.8, 0.0016);
  }

  private drawOver(camera: Camera): void {
    if (this.player !== null || this.screens.showing !== null) return;
    this.traceSelection();
    this.pen(this.pens.outline, camera, [0.06, 0.85, 0.5], 0.95, 0.0015);
    if (this.helpers) this.pen(this.pens.reach, camera, [1, 0.85, 0.45], 0.55, 0.0011);
    /* While its bones are shown the thing itself is not moved, and its handles would hide them. */
    if (this.bones.element.hidden && this.handles.place(this.scene, camera))
      this.handles.draw(camera, this.view.air.brightness);
  }

  /** A box round each selected thing, and the reach of whatever reaches. */
  private traceSelection(): void {
    const { outline, reach } = this.pens;
    outline.clear();
    reach.clear();
    const { play } = this.scene;
    const wanted =
      this.hovered !== null && !this.session.selection.includes(this.hovered)
        ? [...this.session.selection]
        : this.session.selection;
    for (const id of wanted) {
      const thing = play.find(id);
      if (thing === undefined) continue;
      this.traceBranch(thing, outline);
      const at = [...thing.drawn.subarray(12, 15)] as unknown as Triple;
      if (thing.components.has('light')) {
        const range = thing.number('light', 'range');
        if (thing.text('light', 'kind') === 'spot')
          this.traceCone(thing, range, thing.number('light', 'angle') / 2);
        else for (const axis of [0, 1, 2] as const) reach.circle(at, range, axis);
      }
      if (thing.components.has('sound') && thing.number('sound', 'range') > 0)
        reach.circle(at, thing.number('sound', 'range'), 1);
      if (thing.components.has('mind') && ['chase', 'flee'].includes(thing.text('mind', 'kind')))
        reach.circle(at, thing.number('mind', 'sight'), 1);
      if (thing.components.has('pickup')) reach.circle(at, thing.number('pickup', 'reach'), 1);
      if (thing.components.has('launcher') && thing.text('launcher', 'control') === 'near')
        reach.circle(at, thing.number('launcher', 'range'), 1);
      if (thing.components.has('camera'))
        this.traceCone(thing, 2.2, thing.number('camera', 'fov') / 2, true);
      for (const [type, field] of [
        ['motion', 'points'],
        ['mind', 'points'],
      ] as const) {
        const kind = thing.text(type, 'kind');
        if (kind !== 'path' && kind !== 'patrol') continue;
        const points = thing.components.get(type)?.[field] as readonly Triple[];
        const placed = points.map((p) => [at[0] + p[0], at[1] + p[1], at[2] + p[2]] as const);
        placed.forEach((p, i) => {
          if (i > 0) reach.arrow(placed[i - 1] as Triple, p as Triple);
          reach.circle(p, 0.16, 1, 12);
        });
      }
      if (thing.components.has('road')) {
        const line = play.roads.length === 0 ? null : roadOf(thing);
        if (line !== null)
          for (let i = line.loop ? 0 : 1; i < line.count; i += 1) {
            const j = (i + line.count - 1) % line.count;
            reach.line(
              [
                line.at[j * 3] as number,
                (line.at[j * 3 + 1] as number) + 0.06,
                line.at[j * 3 + 2] as number,
              ],
              [
                line.at[i * 3] as number,
                (line.at[i * 3 + 1] as number) + 0.06,
                line.at[i * 3 + 2] as number,
              ],
            );
          }
      }
      if (thing.components.has('match') && thing.number('match', 'arena') > 0)
        reach.circle(at, thing.number('match', 'arena'), 1);
      if (thing.components.has('fighter') && this.shown !== null) {
        const move = movesOf(play, this.shown.set).get(this.shown.move);
        if (move !== undefined && thing.text('fighter', 'moves') === this.shown.set) {
          const m = thing.node.worldMatrix;
          const far = move.reach + 0.31;
          const up = move.height === 'low' ? 0.35 : move.height === 'mid' ? 1.05 : 1.5;
          reach.arrow(
            [at[0], at[1] + up, at[2]],
            [at[0] + (m[8] as number) * far, at[1] + up, at[2] + (m[10] as number) * far],
          );
          reach.circle(at, far, 1);
        }
      }
      if (thing.components.has('spawner')) {
        const area = thing.triple('spawner', 'area');
        if (area.some((one) => one > 0))
          reach.box(
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at, 1],
            [area[0] / 2, area[1] / 2, area[2] / 2],
            [0, 0, 0],
          );
      }
    }
  }

  private traceBranch(thing: Thing, pen: LinePen): void {
    const outline = this.scene.play.solids.outline(thing);
    if (outline !== undefined && outline.placed !== true) {
      const scale = [0, 4, 8].map(
        (c) =>
          Math.hypot(
            thing.drawn[c] as number,
            thing.drawn[c + 1] as number,
            thing.drawn[c + 2] as number,
          ) || 1,
      ) as [number, number, number];
      pen.box(
        thing.drawn,
        outline.half.map((one, i) => one / (scale[i] as number)) as [number, number, number],
        outline.offset.map((one, i) => one / (scale[i] as number)) as [number, number, number],
      );
    } else if (thing.components.has('water')) {
      const size = thing.number('water', 'size') || 200;
      pen.box(thing.drawn, [size / 2, 0.02, size / 2], [0, 0, 0]);
    } else if (thing.components.has('scatter')) {
      const size = thing.number('scatter', 'area');
      pen.box(thing.drawn, [size / 2, 0.4, size / 2], [0, 0.4, 0]);
    } else pen.box(thing.drawn, [0.25, 0.25, 0.25], [0, 0, 0]);
    for (const child of thing.children) this.traceBranch(child, pen);
  }

  private traceCone(thing: Thing, length: number, angle: number, square = false): void {
    const m = thing.drawn;
    const at: Triple = [m[12] as number, m[13] as number, m[14] as number];
    const unit = (c: number): Triple => {
      const l = Math.hypot(m[c] as number, m[c + 1] as number, m[c + 2] as number) || 1;
      return [(m[c] as number) / l, (m[c + 1] as number) / l, (m[c + 2] as number) / l];
    };
    const [x, y, z] = [unit(0), unit(4), unit(8)];
    const wide = Math.tan((Math.min(85, angle) * Math.PI) / 180) * length;
    const rim = (a: number): Triple => {
      const [c, s] = square
        ? [Math.sign(Math.cos(a)) * 1.6 * wide, Math.sign(Math.sin(a)) * 0.9 * wide]
        : [Math.cos(a) * wide, Math.sin(a) * wide];
      return [0, 1, 2].map(
        (i) =>
          (at[i] as number) -
          (z[i] as number) * length +
          (x[i] as number) * c +
          (y[i] as number) * s,
      ) as Triple;
    };
    const sides = square ? 4 : 32;
    const turn = square ? Math.PI / 4 : 0;
    for (let i = 0; i < sides; i += 1) {
      const [a, b] = [
        rim((i / sides) * Math.PI * 2 + turn),
        rim(((i + 1) / sides) * Math.PI * 2 + turn),
      ];
      this.pens.reach.line(a, b);
      if (square || i % 8 === 0) this.pens.reach.line(at, a);
    }
  }

  /** An arrow from each thing to whatever its rules act on: the wiring of the scene, seen. */
  private traceLinks(): void {
    const { links } = this.pens;
    links.clear();
    const { play } = this.scene;
    const { entities, selection } = this.session;
    const arrow = (from: string, to: string): void => {
      if (
        from === to ||
        (selection.length > 0 && !selection.includes(from) && !selection.includes(to))
      )
        return;
      const [a, b] = [play.find(from), play.find(to)];
      if (a === undefined || b === undefined) return;
      const [p, q] = [
        [a.x, a.y + 0.2, a.z],
        [b.x, b.y + 0.2, b.z],
      ] as [Triple, Triple];
      const bow: Triple = [
        (p[0] + q[0]) / 2,
        Math.max(p[1], q[1]) + Math.hypot(p[0] - q[0], p[2] - q[2]) * 0.16,
        (p[2] + q[2]) / 2,
      ];
      let before = p;
      for (let i = 1; i <= 12; i += 1) {
        const t = i / 12;
        const next = p.map(
          (one, k) =>
            one * (1 - t) ** 2 + (bow[k] as number) * 2 * t * (1 - t) + (q[k] as number) * t * t,
        ) as Triple;
        if (i === 12) links.arrow(before, next, 0.35);
        else links.line(before, next);
        before = next;
      }
    };
    for (const [id, one] of Object.entries(entities)) {
      for (const rule of one.rules ?? []) {
        for (const step of [rule.when, ...(rule.if ?? []), ...rule.do])
          for (const value of Object.values(step))
            if (typeof value === 'string' && entities[value] !== undefined) arrow(id, value);
      }
      const target = one.components?.['camera']?.['target'];
      if (typeof target === 'string' && entities[target] !== undefined) arrow(id, target);
    }
  }

  // ---------------------------------------------------------------- marks

  private syncMarks(): void {
    const { play } = this.scene;
    const seen = new Set<string>();
    for (const [id, one] of Object.entries(this.session.entities)) {
      const types = Object.keys(one.components ?? {});
      const shows =
        one.hidden !== true &&
        types.some((type) =>
          [
            'shape',
            'model',
            'person',
            'car',
            'road',
            'picture',
            'prefab',
            'label',
            'display',
          ].includes(type),
        ) &&
        play.find(id) !== undefined;
      const mark =
        MARKS.find(([type]) => types.includes(type))?.[1] ??
        (one.hidden === true ? 'eyeOff' : types.length === 0 ? 'axis' : 'shape');
      if (shows && !types.some((type) => type === 'camera')) continue;
      seen.add(id);
      let element = this.markOf.get(id);
      if (element === undefined || element.dataset['mark'] !== mark) {
        element?.remove();
        element = h(
          'button',
          {
            class: 'mark',
            title: one.name,
            tabindex: -1,
            data: { mark },
            on: {
              click: (event) =>
                this.session.select([id], event.shiftKey || event.ctrlKey || event.metaKey),
              dblclick: () => this.focusOn([id]),
            },
          },
          icon(mark, 15),
        );
        this.marks.append(element);
        this.markOf.set(id, element);
      }
      element.title = one.name;
      element.classList.toggle('is-on', this.session.selection.includes(id));
    }
    for (const [id, element] of this.markOf) {
      if (seen.has(id)) continue;
      element.remove();
      this.markOf.delete(id);
    }
  }

  private placeMarks(): void {
    const { hidden } = this.screens.element;
    this.marks.hidden = !this.helpers || !hidden;
    if (this.marks.hidden) return;
    for (const [id, element] of this.markOf) {
      const thing = this.scene.play.find(id);
      const m = thing?.drawn;
      const at =
        m === undefined
          ? null
          : this.view.project(m[12] as number, m[13] as number, m[14] as number);
      element.hidden = at === null;
      if (at !== null)
        element.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  // ---------------------------------------------------------------- the pointer

  private ray(event: { readonly clientX: number; readonly clientY: number }): void {
    const box = this.canvas.getBoundingClientRect();
    this.view.camera.rayThrough(
      this.origin,
      this.direction,
      event.clientX - box.left,
      event.clientY - box.top,
      box.width,
      box.height,
    );
  }

  /** What is under the pointer, and where on it. */
  private under(): { readonly id: string; readonly at: Triple } | null {
    const far = 2000;
    const to = [0, 1, 2].map(
      (i) => (this.origin[i] as number) + (this.direction[i] as number) * far,
    ) as Triple;
    const hit = this.scene.play.solids.along(this.origin, to, 7);
    const held = heldAlong(this.scene.play, this.origin, to);
    let thing = hit?.thing;
    let along = hit?.at ?? 1;
    /* To the run what is held stands at its holder's feet, so being hit there is hitting them. */
    while (thing !== undefined && thing.carried !== null) thing = thing.parent;
    /* A body is picked by a rough box, and what is in its hand by its own: where a click is on both, it is on that. */
    let holder = held?.thing.parent;
    while (holder !== undefined && holder.carried !== null) holder = holder.parent;
    if (held !== null && (thing === undefined || holder === thing || held.at < along))
      [thing, along] = [held.thing, held.at];
    if (thing === undefined) return null;
    return {
      id: entityOf(thing.id),
      at: to.map(
        (one, i) => (this.origin[i] as number) + (one - (this.origin[i] as number)) * along,
      ) as Triple,
    };
  }

  /** Where something put down under the pointer would stand. */
  placeUnder(event: { readonly clientX: number; readonly clientY: number }): Triple {
    this.ray(event);
    const hit = this.under();
    const round = (one: number): number => Math.round(one * 100) / 100;
    if (hit !== null) return hit.at.map(round) as Triple;
    const down = this.direction[1] as number;
    const t = down < -0.01 ? -(this.origin[1] as number) / down : 12;
    return [0, 1, 2].map((i) =>
      round((this.origin[i] as number) + (this.direction[i] as number) * Math.min(t, 200)),
    ) as Triple;
  }

  private listen(): void {
    const { canvas } = this;
    let held: 'look' | 'orbit' | 'slide' | 'handle' | 'press' | 'pinch' | null = null;
    let moved = 0;
    let button = 0;
    /* Two fingers slide the view with them, and bring it nearer as they part. */
    const fingers = new Map<number, readonly [number, number]>();
    const pinch = (): readonly [number, number, number] => {
      const [[ax, ay], [bx, by]] = [...fingers.values()] as [
        readonly [number, number],
        readonly [number, number],
      ];
      return [(ax + bx) / 2, (ay + by) / 2, Math.hypot(ax - bx, ay - by)];
    };

    canvas.addEventListener('pointerdown', (event) => {
      if (this.player !== null) return;
      canvas.focus();
      canvas.setPointerCapture(event.pointerId);
      if (event.pointerType === 'touch') {
        fingers.set(event.pointerId, [event.clientX, event.clientY]);
        if (fingers.size === 2) {
          if (held === 'handle') this.handles.end();
          held = 'pinch';
          moved = 100;
        }
        if (fingers.size > 1) return;
      }
      moved = 0;
      button = event.button;
      this.ray(event);
      if (event.button === 2) {
        held = 'look';
        this.eye.flying = true;
      } else if (event.button === 1 || (event.button === 0 && event.altKey))
        held = event.shiftKey ? 'slide' : 'orbit';
      else if (this.space) held = 'slide';
      else if (this.hand) held = 'press';
      else if (
        this.handles.tool !== 'select' &&
        this.handles.place(this.scene, this.view.camera) &&
        this.handles.begin(this.scene, this.origin, this.direction)
      )
        held = 'handle';
      else held = 'press';
      event.preventDefault();
    });
    canvas.addEventListener('pointermove', (event) => {
      if (this.player !== null) return;
      if (held === 'pinch') {
        if (fingers.size !== 2 || !fingers.has(event.pointerId)) return;
        const [x, y, apart] = pinch();
        fingers.set(event.pointerId, [event.clientX, event.clientY]);
        const [nowX, nowY, now] = pinch();
        this.eye.slide(nowX - x, nowY - y, canvas.clientHeight);
        this.eye.zoom((apart - now) * 3);
        return;
      }
      moved += Math.abs(event.movementX) + Math.abs(event.movementY);
      if (held === 'look') this.eye.look(event.movementX, event.movementY);
      else if (held === 'orbit') this.eye.orbit(event.movementX, event.movementY);
      else if (held === 'slide')
        this.eye.slide(event.movementX, event.movementY, canvas.clientHeight);
      else {
        this.ray(event);
        if (held === 'handle')
          this.handles.drag(
            this.origin,
            this.direction,
            this.handles.snap.on !== (event.ctrlKey || event.metaKey),
          );
        else if (held === null) {
          const onHandle =
            !this.hand &&
            this.handles.tool !== 'select' &&
            this.session.selection.length > 0 &&
            this.handles.hover(this.origin, this.direction);
          this.hovered = onHandle ? null : (this.under()?.id ?? null);
          canvas.style.cursor =
            this.space || this.hand || onHandle ? 'grab' : this.hovered === null ? '' : 'pointer';
        } else if (held === 'press' && moved > 6) {
          /* A press that goes somewhere was never for what is under it: it moves the view. */
          held = this.hand ? 'slide' : 'orbit';
          canvas.style.cursor = 'grabbing';
        }
      }
    });
    const up = (event: PointerEvent): void => {
      fingers.delete(event.pointerId);
      /* The finger that is left does not start anything: it is on its way up too. */
      if (held === 'pinch' && fingers.size > 0) return;
      if (held === 'handle') this.handles.end();
      else if (held === 'press' && moved < 6) {
        this.ray(event);
        const hit = this.under();
        const add = event.shiftKey || event.ctrlKey || event.metaKey;
        if (hit !== null && this.session.entities[hit.id]?.locked !== true)
          this.session.select([hit.id], add);
        else if (!add) this.session.select([]);
      } else if (held === 'look' && moved < 6 && button === 2)
        this.calls.menu(event.clientX, event.clientY, this.placeUnder(event));
      held = null;
      canvas.style.cursor = this.space || this.hand ? 'grab' : '';
      this.eye.letGo();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      /* A finger held still asks for the menu, where a mouse has a button for it. */
      if (fingers.size !== 1 || moved >= 6 || this.player !== null) return;
      held = null;
      this.calls.menu(event.clientX, event.clientY, this.placeUnder(event));
    });
    canvas.addEventListener(
      'dblclick',
      () =>
        this.session.selection.length > 0 &&
        this.player === null &&
        this.focusOn(this.session.selection),
    );
    canvas.addEventListener(
      'wheel',
      (event) => {
        if (this.player !== null) return;
        event.preventDefault();
        /* A trackpad slides with two fingers and says a pinch with Ctrl; a wheel goes in whole notches. */
        const notched =
          event.deltaMode !== 0 || (Math.abs(event.deltaY) >= 50 && event.deltaX === 0);
        if (event.ctrlKey) this.eye.zoom(event.deltaY * 6);
        else if (notched) this.eye.zoom(event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY);
        else this.eye.slide(-event.deltaX, -event.deltaY, canvas.clientHeight);
      },
      { passive: false },
    );
    canvas.addEventListener('keydown', (event) => {
      if (this.eye.flying) {
        this.eye.key(event.code, true);
        event.stopPropagation();
        event.preventDefault();
        return;
      }
      if (this.player !== null || event.ctrlKey || event.metaKey || event.altKey) return;
      const way = STEPS[event.code];
      if (way === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      if (this.session.selection.length > 0 && !this.hand) this.nudge(way, event.shiftKey);
      else this.eye.slide(-way[0] * 40, (way[1] + way[2]) * 40, canvas.clientHeight);
    });
    canvas.addEventListener('keyup', (event) => this.eye.key(event.code, false));
  }

  /** The space bar, wherever the focus is but in words: held, a drag slides the view. */
  private listenForSpace(): void {
    const over = (): boolean => this.player === null && this.canvas.matches(':hover');
    const set = (down: boolean): void => {
      this.space = down;
      this.canvas.style.cursor = down || this.hand ? 'grab' : '';
    };
    const down = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' || writing(event.target) || !(this.space || over())) return;
      event.preventDefault();
      if (!this.space) set(true);
    };
    const up = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' || !this.space) return;
      event.preventDefault();
      set(false);
    };
    const away = (): void => set(false);
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', away);
    this.stopSpace = () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', away);
    };
  }

  private stopSpace: () => void = () => undefined;

  /** Move what is selected one step along the axis of the world nearest to that way in the picture. */
  private nudge([right, up, ahead]: Triple, far: boolean): void {
    const { session, handles, eye } = this;
    const size = (handles.snap.on ? handles.snap.move : 0.1) * (far ? 5 : 1);
    const turn = Math.round(eye.yaw / (Math.PI / 2)) * (Math.PI / 2);
    const [c, s] = [Math.round(Math.cos(turn)), Math.round(Math.sin(turn))];
    const by = [right * c + ahead * s, up, right * s - ahead * c];
    const edits = session.selection.flatMap((id) => {
      const one = session.entities[id];
      if (one === undefined || one.locked === true) return [];
      const at = one.position ?? [0, 0, 0];
      return [
        {
          set: [...session.place, 'entities', id, 'position'],
          to: at.map((was, i) => Math.round((was + (by[i] as number) * size) * 1e4) / 1e4),
        },
      ];
    });
    if (edits.length > 0)
      session.change({ label: 'Move', edits, merge: `nudge/${session.selection.join()}` });
  }

  /** One way of moving the view or the other, for the buttons and the keys. */
  setHand(on: boolean): void {
    this.hand = on;
    this.canvas.style.cursor = on ? 'grab' : '';
    this.calls.handed();
  }

  /** Everything there is, from far enough to see it. */
  seeAll(): void {
    const ids = Object.keys(this.session.entities);
    if (ids.length > 0) this.focusOn(ids);
  }

  private listenForFiles(): void {
    this.element.addEventListener('dragover', (event) => {
      event.preventDefault();
      if (event.dataTransfer !== null) event.dataTransfer.dropEffect = 'copy';
    });
    this.element.addEventListener('drop', (event) => {
      event.preventDefault();
      if (event.dataTransfer !== null)
        this.calls.dropped(event.dataTransfer, this.placeUnder(event));
    });
  }

  // ---------------------------------------------------------------- looking

  /** Look at things from far enough to see them whole. */
  focusOn(ids: readonly string[]): void {
    const { play } = this.scene;
    const boxes = ids.flatMap((id) => {
      const thing = play.find(id);
      if (thing === undefined) return [];
      if (thing.components.has('road')) {
        const line = roadOf(thing);
        return Array.from({ length: Math.ceil(line.count / 8) }, (_, i) => ({
          at: [
            line.at[i * 24] as number,
            line.at[i * 24 + 1] as number,
            line.at[i * 24 + 2] as number,
          ] as Triple,
          r: line.width / 2,
        }));
      }
      const half = play.solids.outline(thing)?.half ?? [0.5, 0.5, 0.5];
      const huge = thing.components.has('terrain') || Math.max(...half) > 60;
      const r = huge ? 14 : Math.hypot(...half);
      return [
        {
          at: [
            thing.drawn[12] as number,
            (thing.drawn[13] as number) + (play.solids.outline(thing)?.offset[1] ?? 0),
            thing.drawn[14] as number,
          ] as Triple,
          r,
        },
      ];
    });
    if (boxes.length === 0) return;
    const low = [0, 1, 2].map((i) =>
      Math.min(...boxes.map((one) => (one.at[i] as number) - one.r)),
    );
    const high = [0, 1, 2].map((i) =>
      Math.max(...boxes.map((one) => (one.at[i] as number) + one.r)),
    );
    const middle = low.map((one, i) => (one + (high[i] as number)) / 2) as Triple;
    const radius = Math.max(0.5, Math.hypot(...high.map((one, i) => one - (low[i] as number))) / 2);
    /* A road is looked at from over it, where its points can be taken hold of, and it fills the view lying down. */
    const road = ids.length === 1 && play.find(ids[0] as string)?.components.has('road') === true;
    if (road) this.eye.face(this.eye.yaw, -1.05);
    this.eye.goTo(middle, road ? radius * 0.62 : radius);
  }

  private frameAll(): void {
    const entities = Object.entries(this.session.entities).filter(
      ([, one]) =>
        !['terrain', 'scatter', 'water', 'camera'].some(
          (type) => one.components?.[type] !== undefined,
        ),
    );
    const near = entities
      .map(([id]) => worldPosition(this.session.entities, id))
      .filter((at) => Math.hypot(...at) < 60);
    if (near.length === 0) return;
    const player = Object.entries(this.session.entities).find(
      ([, one]) => one.tags?.includes('player') === true,
    );
    const middle =
      player === undefined
        ? ([0, 1, 2].map(
            (i) => near.reduce((sum, at) => sum + (at[i] as number), 0) / near.length,
          ) as Triple)
        : worldPosition(this.session.entities, player[0]);
    this.eye.focus.splice(0, 3, ...middle);
    this.eye.distance = Math.max(
      10,
      Math.min(
        28,
        Math.max(...near.map((at) => Math.hypot(at[0] - middle[0], at[2] - middle[2]))) * 1.1,
      ),
    );
  }

  /**
   * A picture of the scene as it is seen now, without the handles.
   *
   * Larger than the view and it is drawn again at that size, a few frames long so that its edges are as smooth as they
   * are while nothing moves.
   */
  /**
   * Start a recording of what is played, at the size it is shown and sixty frames a second, with what the game plays
   * heard in it. Answers how to stop it, which answers the clip, or why this browser cannot record, in words.
   *
   * The view as it is, and not the engine's paced frame of a fixed size: that one is handed each frame by the loop that
   * draws it, and the player's loop is the game's. What it gives up is a clip of one shape whatever the window is.
   */
  record(): (() => Promise<Blob | null>) | string {
    let recorder: FrameRecorder;
    try {
      recorder = new FrameRecorder({
        fps: 60,
        audio: this.player?.sound.capture() ?? null,
        canvas: this.canvas,
      });
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
    recorder.start();
    return () => recorder.stop();
  }

  async picture(width = 640, height = 360, type = 'image/jpeg'): Promise<Blob | null> {
    const program = this.element.querySelector<HTMLCanvasElement>('.game-own canvas');
    if (program !== null) {
      /* A game that draws by itself is read as it has just drawn: what is in a canvas is gone again after the frame. */
      await new Promise((resolve) => requestAnimationFrame(resolve));
      return fitted(program, width, height, type);
    }
    const { canvas, view, renderer } = this;
    const { helpers } = this;
    const { onTop } = view;
    this.helpers = false;
    view.onTop = null;
    const ratio = window.devicePixelRatio || 1;
    const large = width > canvas.width || height > canvas.height;
    const most = Math.min(1, 4096 / Math.max(width, height));
    if (large) {
      canvas.style.width = `${(width * most) / ratio}px`;
      canvas.style.height = `${(height * most) / ratio}px`;
      renderer.resize();
      view.lens.cut();
    }
    /* The last of them in the same breath as it is read: a canvas is empty again after that. */
    for (let i = 0; i < (large ? 8 : 1); i += 1) {
      if (i > 0) await new Promise((resolve) => requestAnimationFrame(resolve));
      view.draw(this.player?.play ?? this.scene.play, 1, large ? 1 / 60 : 0, this.player !== null);
    }
    await afterFrame();
    const made = fitted(canvas, width, height, type);
    if (large) {
      canvas.style.width = '';
      canvas.style.height = '';
      renderer.resize();
      view.lens.cut();
    }
    this.helpers = helpers;
    view.onTop = onTop;
    return made;
  }

  /**
   * What a scene looks like after some seconds of nobody playing it, or from a place in it, for somebody who is not
   * looking at the screen. The scene being worked on is drawn again in the next frame, as it was.
   */
  async look(view: LookAt): Promise<Blob | null> {
    const { session } = this;
    /* One view for the whole picture, whatever happens to this.view meanwhile. */
    const seen = this.view;
    /* The picture is drawn in one go, so what the view makes later (people, patterns, models) is waited for first. */
    await readyToDraw(seen, session.project, (path) => session.assets.has(path));
    const [compiled, { game }] = await Promise.all([session.compile(), session.compileCode()]);
    const scripts = hostFor({
      scripts: await linkScripts(compiled.scripts),
      code: game,
      say: () => undefined,
    });
    const play = new Play({
      project: session.project,
      scene: view.scene ?? session.project.game.start,
      model: (path) => seen.models.facts(path),
      scripts,
    });
    const { helpers } = this;
    /* The frame the view was in, where this picture is made in another. */
    let before: Frame | null | undefined;
    const { onTop, overlay, camera } = seen;
    try {
      const steps = Math.round((view.seconds ?? 1) * 60);
      /* Nothing is drawn while it runs ahead, and the last of it is, so that fire burns and an eye has settled. */
      const drawn = 24;
      if (steps === 0) play.settle();
      for (let i = 0; i < steps - drawn && play.over === null; i += 1) {
        play.step(NO_INPUT);
        play.takeCues();
      }
      this.helpers = false;
      seen.onTop = null;
      seen.overlay = null;
      seen.lens.cut();
      if (game?.view !== undefined) this.letDraw(game, false);
      const copy = new OffscreenCanvas(960, 540);
      const context = copy.getContext('2d');
      const place = (): void => {
        /* The view goes on drawing its scene between these, and with none of the game's screens. */
        if (seen.interface !== null)
          seen.interface.showing = view.screen === undefined ? 'up' : { only: view.screen };
        if (view.at === undefined) return;
        const to = view.towards ?? [0, 1, 0];
        for (let k = 0; k < 3; k += 1) camera.position[k] = view.at[k] as number;
        camera.fovYDeg = 60;
        camera.near = 0.05;
        camera.far = 4000;
        camera.roll = 0;
        camera.lookAt(to[0] as number, to[1] as number, to[2] as number);
      };
      /*
       * On WebGPU a pipeline met for the first time is compiled beside the picture, and a draw that needs it is left out
       * until it lands (the view is made with pipelineCompile 'skip'). A live view draws again a frame later; a picture
       * taken in one go does not, and missed everything new to this view: a game just loaded came out as an empty sea under
       * its sky. So a frame is drawn, which asks for what it lacks, and the compiles are waited for, a few times over for
       * what a first frame only reaches (shadows, what is seen through), before the frames that make the picture.
       */
      for (let round = 0; round < 3; round += 1) {
        place();
        seen.draw(play, 1, 0, view.at === undefined);
        await Promise.all([seen.renderer.ready(), seen.interface?.files.ready()]);
      }
      /*
       * A screen is laid out by the size it is seen at, and one that is cut at its edges is not seen. So a picture with any is
       * of a whole desk or a whole phone, made at that size, in one go: the view is its own size again before it is shown.
       */
      const size = view.size ?? (seen.interface === null ? undefined : 'desk');
      if (size !== undefined) {
        before = this.seenAs;
        this.seenAs = frameOf(size);
        const { width, height } = frameOf(size);
        const most = Math.min(1280 / width, 900 / height);
        [copy.width, copy.height] = [Math.round(width * most), Math.round(height * most)];
      }
      for (let i = 0; i < drawn; i += 1) {
        if (steps > 0 && play.over === null) {
          play.step(NO_INPUT);
          play.takeCues();
        }
        place();
        seen.draw(play, 1, 1 / 10, view.at === undefined);
      }
      await afterFrame();
      const { width: w, height: t } = this.canvas;
      const scale = Math.max(copy.width / w, copy.height / t);
      context?.drawImage(
        this.canvas,
        (copy.width - w * scale) / 2,
        (copy.height - t * scale) / 2,
        w * scale,
        t * scale,
      );
      return await copy.convertToBlob({ type: 'image/jpeg', quality: 0.82 });
    } finally {
      this.helpers = helpers;
      if (before !== undefined) this.seenAs = before;
      seen.onTop = onTop;
      seen.overlay = overlay;
      seen.lens.cut();
      if (game?.view !== undefined) this.letDraw(this.drawsFor, true);
      play.dispose();
    }
  }

  // ---------------------------------------------------------------- play

  /** The other of two, while a game for several is played as two here: on a canvas of its own, beside the first. */
  second: GamePlayer | null = null;
  private secondStage: HTMLElement | null = null;
  readonly rooms = new RoomsHere();

  /**
   * Play as two on this computer, side by side, as two people would over a network: each has a game of their own, and they
   * talk as they would from far away. The keys go to whichever of them was pressed last.
   */
  async playTwo(scene: string): Promise<void> {
    if (this.player !== null || this.starting) return;
    this.starting = true;
    try {
      await this.doing.during('Starting both games', this.beginTwo(scene));
    } finally {
      this.starting = false;
    }
  }

  private async beginTwo(scene: string): Promise<void> {
    this.marks.hidden = true;
    const [compiled, { game }] = await Promise.all([
      this.session.compile(),
      this.session.compileCode(),
    ]);
    this.session.clearLog();
    const canvas = blankCanvas();
    canvas.setAttribute('aria-label', 'The second player');
    this.secondStage = h('div', { class: 'stage-second' }, canvas);
    this.element.append(this.secondStage);
    this.element.classList.add('is-two');
    this.renderer.resize();
    const rooms = { relay: 'ws://here', link: (code: string) => code, direct: false } as const;
    const common = {
      project: this.session.project,
      assets: this.session.source,
      scripts: compiled.scripts,
      shaders: this.session.shaders.shaders,
      code: game,
      explain: this.explain,
      scene,
      rooms: { ...rooms, socket: this.rooms.socket },
    };
    try {
      this.player = await GamePlayer.create({
        ...common,
        canvas: this.canvas,
        view: this.view,
        log: (line) => this.session.log(line),
      });
      this.session.setPlaying('playing');
      this.second = await GamePlayer.create({
        ...common,
        canvas,
        log: (line) => this.session.log({ ...line, text: `Second player: ${line.text}` }),
      });
      const [first, other] = [this.player, this.second];
      await first.meet('One', null);
      const code = first.table?.room.code;
      if (code === undefined) throw new Error('the room could not be made');
      await other.meet('Two', code);
      for (let i = 0; i < 200 && first.table?.ready === false; i += 1)
        await new Promise((done) => setTimeout(done, 20));
      first.begin();
      const listen = (one: GamePlayer): void => {
        for (const each of [first, other]) each.controls.deaf = each !== one;
        this.element.dataset['hears'] = one === first ? 'first' : 'second';
      };
      this.canvas.addEventListener('pointerdown', () => listen(first));
      canvas.addEventListener('pointerdown', () => listen(other));
      listen(first);
      this.canvas.focus();
    } catch (error) {
      this.session.log({
        level: 'error',
        text: `It could not be played as two: ${error instanceof Error ? error.message : String(error)}`,
        thing: null,
      });
      this.stop();
    }
  }

  /** Being started: asked for, and not yet seen. */
  private starting = false;

  async play(scene: string): Promise<void> {
    if (this.player !== null || this.own !== null || this.starting) return;
    this.starting = true;
    try {
      await this.doing.during('Starting the game', this.begin(scene));
    } finally {
      this.starting = false;
    }
  }

  private async begin(scene: string): Promise<void> {
    /* A game is played as it is, however its light was being looked at. */
    this.view.baked.show('all');
    this.marks.hidden = true;
    this.screens.element.hidden = true;
    const [compiled, { game }] = await Promise.all([
      this.session.compilePlayed(),
      this.session.compileCode(),
    ]);
    this.session.clearLog();
    if (game?.run !== undefined) {
      this.own = await openGame({
        canvas: this.canvas,
        project: this.session.project,
        assets: this.session.source,
        shaders: this.session.shaders.shaders,
        code: game,
        explain: this.explain,
        log: (line) => this.session.log(line),
      });
      this.session.setPlaying('playing');
      return;
    }
    this.player = await GamePlayer.create({
      canvas: this.canvas,
      project: this.session.project,
      assets: this.session.source,
      scripts: compiled.scripts,
      shaders: this.session.shaders.shaders,
      code: game,
      explain: this.explain,
      scene,
      view: this.view,
      immediate: true,
      ...(this.shape === null ? {} : { touch: this.shape.touch }),
      log: (line) => this.session.log(line),
    });
    this.canvas.focus();
    this.session.setPlaying('playing');
  }

  pause(paused: boolean): void {
    if (this.player === null && this.own === null) return;
    (this.player ?? this.own)?.setPaused(paused);
    this.session.setPlaying(paused ? 'paused' : 'playing');
  }

  stop(): void {
    if (this.own !== null) {
      this.own.dispose();
      this.own = null;
      this.marks.hidden = false;
      this.renderer.resize();
      this.session.setPlaying('stopped');
      return;
    }
    if (this.player === null) return;
    this.second?.dispose();
    this.second = null;
    this.secondStage?.remove();
    this.secondStage = null;
    this.element.classList.remove('is-two');
    this.player.dispose();
    this.player = null;
    this.renderer.resize();
    this.marks.hidden = false;
    this.screens.element.hidden = this.screens.showing === null;
    this.view.lens.cut();
    this.drawsFor = null;
    this.takeCode();
    this.session.setPlaying('stopped');
    this.remake();
  }

  /** Put a new thing where the pointer is, or before the camera, and select it. */
  add(entity: EntityData, at?: Triple): string {
    const { session } = this;
    const round = (one: number, to: number): number => Math.round(one * to) / to;
    const ground =
      at ?? ([round(this.eye.focus[0], 2), 0, round(this.eye.focus[2], 2)] satisfies Triple);
    const place: Triple = [
      ground[0],
      round(ground[1] + liftOf(session.project, entity), 1000),
      ground[2],
    ];
    const change = addEntity(session.project, session.place, { ...entity, position: place });
    session.change(change);
    session.select([change.id]);
    return change.id;
  }

  /** Put a thing exactly here and turned so: what is seen now, made a camera. */
  addExactly(entity: EntityData): void {
    const change = addEntity(this.session.project, this.session.place, entity);
    this.session.change(change);
    this.session.select([change.id]);
  }

  dispose(): void {
    this.disposed = true;
    this.stopSpace();
    cancelAnimationFrame(this.frame);
    this.stop();
    this.scene.dispose();
    this.view.dispose();
  }
}
