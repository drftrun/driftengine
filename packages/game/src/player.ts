/**
 * A game being played on a page: its scenes one after another, its screens, its sound and its saves.
 *
 * The one thing that runs a game, wherever it runs: pressed Play on in the editor, opened from a folder, installed
 * from a store. What differs between those is where the files come from, which is `assets`, and who drew the first
 * frame, which is `view`.
 */
import { completeProject } from './project/create.ts';
import {
  DensityGovernor,
  LevelGovernor,
  createRenderer,
  holdSplash,
  startLoop,
  whenSettled,
} from '@driftengine/core';
import type { CreateRendererOptions, KeyValueStore, SplashOptions } from '@driftengine/core';
import type { ScreenAsked, GameCode } from './code/contract.ts';
import { hostFor } from './code/hosts.ts';
import { sayError } from './code/trace.ts';
import { Controls } from './hud/controls.ts';
import { HudOverlay } from './hud/overlay.ts';
import { Foley } from './hud/foley.ts';
import { stagesIn } from './project/stages.ts';
import type { StageChoice } from './project/stages.ts';
import { FrameMeasure } from './measure.ts';
import type { Measured } from './measure.ts';
import { Sound } from './hud/sound.ts';
import { sounds } from './runtime/noises.ts';
import { touchPad } from './hud/touchPad.ts';
import type { Attached } from './interface/layer.ts';
import { NoMatch, NotLetIn, Room, findMatch, madeOf, readCode } from '@driftengine/network';
import type {
  FoundMatch,
  MatchKind,
  MeetOptions,
  OnlinePlace,
  PlayerPass,
  Settled,
} from '@driftengine/network';
import { InStep } from './online/instep.ts';
import { Standing } from './online/standing.ts';
import { Table } from './online/table.ts';
import type { MakePlay } from './online/table.ts';
import { TALK } from './online/talk.ts';
import { isFor } from './online/told.ts';
import { useOwnKinds } from './project/componentTable.ts';
import { shaderKinds } from './shading/compile.ts';
import type { CompiledShader } from './shading/compile.ts';
import { loadShaders } from './shading/load.ts';
import { inputsOf } from './project/inputs.ts';
import { onlineOf } from './project/onlineTable.ts';
import type { Online } from './project/onlineTable.ts';
import { actionsUsed } from './project/references.ts';
import type { ProjectData, SceneData, VariableValue } from './project/types.ts';
import {
  bounces,
  cloudsFor,
  dropsFor,
  mirrorsFor,
  finenessFor,
  contentsOf,
  detailFrom,
  gradeFor,
  GRADES,
  onBackend,
  qualityFor,
} from './quality.ts';
import type { Detail, Grade } from './quality.ts';
import { activeCamera } from './runtime/aim.ts';
import { compileScripts, linkScripts } from './runtime/compile.ts';
import type { CompiledScript, LinkedScript } from './runtime/compile.ts';
import type { Cue } from './runtime/cues.ts';
import { NO_INPUT } from './runtime/input.ts';
import type { InputFrame } from './runtime/input.ts';
import { prepareWays } from './runtime/paths.ts';
import { STEP, Play } from './runtime/play.ts';
import { replayIn } from './view/replay.ts';
import { GameView } from './view/gameView.ts';
import type { AssetSource } from './view/images.ts';

/** Where a player's name is kept between games, for all the games of one address. */
const NAME = 'driftgame:name';
/** Where the player's choice of detail is kept: a grade, or auto. */
const DETAIL = 'driftgame:detail';
/** The highest grade this machine held, by the card it was held on: one that was too much is not tried again the next time. */
const HIGHEST = 'driftgame:highest';

/** A line for the console: what a script printed, or what went wrong. */
export interface LogLine {
  readonly level: 'info' | 'warning' | 'error';
  readonly text: string;
  /** The id of the thing it is about, where it is about one. */
  readonly thing: string | null;
}

/** What a start is made of, told as a share of it all. */
class Steps {
  private behind = 0;
  constructor(
    private readonly all: number,
    private readonly tell: ((done: number) => void) | undefined,
  ) {}
  readonly done = (): void => {
    this.behind += 1;
    this.tell?.(Math.min(1, this.behind / this.all));
  };
  readonly end = (): void => this.tell?.(1);
}

/** What a player is given: where to draw, the game, and where its files are. */
export interface GamePlayerOptions {
  readonly canvas: HTMLCanvasElement;
  readonly project: ProjectData;
  readonly assets: AssetSource;
  /** Scripts compiled already. Without them the project's sources are compiled here. */
  readonly scripts?: readonly CompiledScript[];
  /** Shaders made ready already. Without them the project's are made here, from what is in its files. */
  readonly shaders?: readonly CompiledShader[];
  /** What `code/main.ts` exports, where the game has code of its own. `loadCode` makes it of a bundle. */
  readonly code?: GameCode | null;
  /** Puts an error of that code in words: `sayError` with the bundle says its file and line. */
  readonly explain?: (error: unknown) => string;
  /** The scene to start in instead of the game's own. */
  readonly scene?: string;
  /** Draw with a view that is there already, as the editor does. It is not disposed with the player. */
  readonly view?: GameView;
  /** Skip the first screen. */
  readonly immediate?: boolean;
  /** How much of starting is done, 0 to 1, for whoever shows a bar. A game that is a program says nothing, as it alone would know. */
  readonly onProgress?: (done: number) => void;
  /**
   * Keep how long frames take and where the graphics card spends them, which `measured` says: for whoever makes the game
   * faster. The renderer is asked to time its passes, which WebGPU can only be asked as it starts, so it is said here.
   */
  readonly measure?: boolean;
  /** Draw the buttons of a touch screen, or not, whatever the device says: an editor shows a phone's on a desktop. */
  readonly touch?: boolean;
  /** Where things are kept on this device. Without one nothing is. */
  readonly store?: KeyValueStore | null;
  /** Where what follows whoever plays is kept, as `savesFor` answers it. Without one it is `store`, and stays on the device. */
  readonly saves?: KeyValueStore | null;
  readonly log?: (line: LogLine) => void;
  /** Hears the name of every scene as it opens, the first one too: how far somebody is, for whoever keeps count of that. */
  readonly onScene?: (name: string) => void;
  /**
   * Where the rooms of a game for several are. Without it such a game is played alone. `code` is the room somebody was
   * invited to, and `link` the address that invites to one.
   */
  readonly rooms?: {
    readonly relay: string;
    readonly code?: string | null;
    readonly link: (code: string) => string;
    /** Off where nobody's internet address may be seen by the others. */
    readonly direct?: boolean;
    /** Another way to the rooms than a `WebSocket`: `RoomsHere` is one inside the page. */
    readonly socket?: MeetOptions['socket'];
    /** Whether they were invited to watch, which only a game with a page of its own can show. */
    readonly watch?: boolean;
    /** Who is playing, where somebody can say: `known` is whether there is anybody to ask. */
    readonly known?: boolean;
    readonly pass?: () => Promise<PlayerPass | null>;
  } | null;
  /** Called after every step, for whoever keeps a record of the run. */
  readonly stepped?: (play: Play, input: InputFrame) => void;
}

/** Where a game is played with others, for `findMatch` and the rest, or null where it is not. */
export function placeOf({ rooms, project }: GamePlayerOptions): OnlinePlace | null {
  if (rooms == null) return null;
  return {
    relay: rooms.relay,
    game: project.game.id,
    code: rooms.code ?? null,
    watch: rooms.watch ?? false,
    link: rooms.link,
    pass: rooms.pass ?? (() => Promise.resolve(null)),
    ...(rooms.direct === undefined ? {} : { direct: rooms.direct }),
    ...(rooms.socket === undefined ? {} : { socket: rooms.socket }),
  };
}

/** Every model the project's scenes and prefabs name. */
export function modelsIn(project: ProjectData): Set<string> {
  const paths = new Set<string>();
  const entities = [...Object.values(project.scenes), ...Object.values(project.prefabs)].flatMap(
    (one) => Object.values(one.entities),
  );
  for (const one of entities) {
    const { model, person } = one.components ?? {};
    for (const file of [model?.['file'], model?.['clips'], person?.['clips']])
      if (typeof file === 'string' && file !== '') paths.add(file);
  }
  return paths;
}

/** As wide as the buttons under a thumb are, with what is left beside them, in CSS pixels: `.pads` in `hud/style.ts`. */
const THUMB = 212;

/** As long as a game waits, in milliseconds, for its first picture to move before it is shown all the same. */
const SETTLES = 6000;

/** A game on a page, from loading to its end: the canvas, the sound, the buttons and what is written over it. */
export class GamePlayer {
  play: Play | null = null;
  /** What draws it. **Another one once the graphics card was lost and is back**, so ask for it each time and keep none. */
  view: GameView;
  readonly controls: Controls;
  readonly sound: Sound;
  private readonly foley: Foley;
  readonly overlay: HudOverlay;
  private readonly ownsView: boolean;
  /** Draws fewer pixels where this machine cannot keep up. Not over a view somebody lent, whose size is theirs. */
  private density: DensityGovernor | null = null;
  /** The card was taken away: nothing is drawn, and a game played alone waits. And when that was, in the page's milliseconds. */
  private isAway = false;
  private readonly lostAt: number[] = [];
  private shaders: GamePlayerOptions['shaders'];
  /** How finely the game is drawn: the player's choice, the grade in force, and the governor that moves it under auto. */
  private detailChoice: Detail = 'auto';
  private grade: Grade = 'high';
  private levels: LevelGovernor | null = null;
  /** Where `measure` was asked: see `measured`. */
  private readonly measuring: FrameMeasure | null;
  private readonly project: ProjectData;
  private linked: readonly LinkedScript[] = [];
  private stopLoop: (() => void) | null = null;
  private dropTouch: (() => void) | null = null;
  private paused = false;
  private started = false;
  private next: string | null = null;
  /** How it ended for whoever plays here, while the last screen is up. */
  private ending: 'won' | 'lost' | null = null;
  private sceneId: string;
  private seed = 1;
  private alpha = 1;
  /** What points at the screens the engine draws and reads them aloud. Null where a game has none. */
  private hands: Attached | null = null;
  private readonly addresses = new Map<string, string>();
  private readonly listeners: (() => void)[] = [];
  private readonly online: Online | null;
  /** What can be chosen between before it begins. Nothing where one scene was asked for, as the editor does. */
  private readonly stages: readonly StageChoice[];
  private chosen: string | null = null;
  /** The room this is played in with others, or null for a game played alone. */
  table: Table | null = null;
  /** The match this is, where whoever is in the room was found and not invited, and what came of it. */
  private matched: {
    readonly found: FoundMatch;
    readonly name: string;
    begun: boolean;
    said: boolean;
  } | null = null;
  private looking: AbortController | null = null;
  /** Counts this player as there while they are at the first screen, or null where nobody else can be. */
  private readonly standing: Standing | null;

  private constructor(
    private readonly options: GamePlayerOptions,
    view: GameView,
  ) {
    this.project = options.project;
    this.measuring = options.measure === true ? new FrameMeasure() : null;
    this.view = view;
    this.ownsView = options.view === undefined;
    if (this.ownsView) this.watchCard();
    this.sceneId = options.scene ?? options.project.game.start;
    view.replay.expect(replayIn(options.project));
    this.online = onlineOf(options.project.game);
    const place = placeOf(options);
    this.standing =
      this.online === null || place === null
        ? null
        : new Standing(
            place,
            (crowd) => this.overlay.showHere(crowd),
            () => document.visibilityState !== 'hidden',
          );
    this.stages = options.scene === undefined ? stagesIn(options.project) : [];
    const { canvas } = options;
    this.controls = new Controls(canvas, inputsOf(options.project));
    this.sound = new Sound(options.assets, (text) => this.log('warning', text));
    this.foley = new Foley((cue) => this.answer(cue));
    this.overlay = new HudOverlay(canvas.parentElement ?? document.body, this.project, {
      press: (message, action) => {
        if (message !== '') this.controls.say(message);
        if (action !== '') this.controls.press(action);
      },
      start: () => this.begin(),
      resume: () => this.setPaused(false),
      again: () => this.restart(),
      next: () => this.goTo(this.next, false),
      mute: (muted) => this.sound.setMuted(muted),
      ...(this.ownsView ? { detail: (detail: Detail) => this.setDetail(detail) } : {}),
      image: (path) => this.address(path),
      ...(this.stages.length === 0 ? {} : { stages: () => this.pickStage() }),
      door: (open) => this.standing?.at(open),
      own: (asked) => this.ownScreen(asked),
      ownGone: () => this.screenOfTheirs?.remove(),
      ...(this.online === null || options.rooms == null
        ? {}
        : {
            rooms: {
              make: (name) => void this.meet(name, null),
              join: (name, code) => void this.meet(name, code),
              leave: () => this.leave(),
              copy: (code) => this.copy(code),
              find: {
                ...(this.online.quick
                  ? { quick: (name: string) => void this.find('quick', name) }
                  : {}),
                ...(this.online.ranked && options.rooms.known === true
                  ? { ranked: (name: string) => void this.find('ranked', name) }
                  : {}),
              },
            },
          }),
    });
  }

  /** The engine's badge stays over it until its first screen is up, and not only its first frame, which has nothing on it yet. */
  static async create(given: GamePlayerOptions): Promise<GamePlayer> {
    let lift = (): void => undefined;
    try {
      return await GamePlayer.make(given, () => {
        holdSplash(new Promise<void>((done) => (lift = done)));
      });
    } finally {
      lift();
    }
  }

  private static async make(given: GamePlayerOptions, covered: () => void): Promise<GamePlayer> {
    /* A game kept before some part of a project existed is played as one with that part empty. */
    const options = { ...given, project: completeProject(given.project) };
    const report = (text: string): void => options.log?.({ level: 'warning', text, thing: null });
    let { view } = options;
    /* The player's own choice, kept from the last time: auto starts at what this device is given. */
    const chosen = detailFrom(options.store?.read(DETAIL) ?? null);
    const grade = chosen === 'auto' ? gradeFor(options.project) : chosen;
    if (view === undefined) {
      view = await viewFor(
        options,
        grade,
        { splash: markFor(globalThis.location?.hostname ?? '') },
        covered,
      );
    }
    const models = [...modelsIn(options.project)];
    /* The renderer, the shaders, each model, the project's own, its scripts, and frames that come as fast as they will. */
    const steps = new Steps(2 + models.length + 2 + 3, options.onProgress);
    steps.done();
    let { shaders } = options;
    if (shaders === undefined) {
      const made = await loadShaders(options.project.shaders, view.renderer.backend === 'webgpu');
      for (const one of made.problems) report(`${one.path}:${one.line} ${one.message}`);
      ({ shaders } = made);
    }
    useOwnKinds([...(options.code?.components ?? []), ...shaderKinds(shaders)]);
    view.shading.use(shaders);
    steps.done();
    const player = new GamePlayer(options, view);
    player.shaders = shaders;
    if (player.ownsView) player.startDetail(chosen, grade);
    player.startCode();
    view.models.expect(options.project);
    await Promise.all([
      ...models.map((path) => view.prepare([path]).then(steps.done)),
      view.prepareProject(options.project).then(steps.done),
      player.linkScripts().then(steps.done),
    ]);
    player.openScene(player.sceneId, player.remembered());
    player.useInterface();
    player.listen();
    player.stopLoop = startLoop({
      simulate: () => player.advance(),
      render: (alpha, dt) => player.render(alpha, dt),
      shouldSimulate: () =>
        (player.running && !player.held && !player.isAway) || player.table !== null,
      timeScale: () => player.pace,
    });
    /* Drawn under whatever covers the load until it moves: what is seen first is compiled first, and that is seconds on a phone. */
    if (player.ownsView) await whenSettled(view.renderer, { frames: 10, mostMs: SETTLES });
    steps.end();
    if (options.immediate === true) player.begin();
    else player.showFirst();
    return player;
  }

  /** What goes by the renderer there is: how many pixels it draws, and what is done when its card is taken away. */
  private watchCard(): void {
    const { renderer } = this.view;
    this.density = new DensityGovernor({
      ceiling: renderer.resolutionScale,
      apply: (scale) => renderer.applyResolutionScale(scale),
    });
    renderer.onContextLost(() => {
      if (this.view.renderer !== renderer || this.stopLoop === null) return;
      this.isAway = true;
      this.log(
        'warning',
        'The graphics card was taken away. The picture is built again once it is back.',
      );
    });
    renderer.onContextRestored(() => {
      if (this.view.renderer === renderer && this.stopLoop !== null) void this.renew();
    });
  }

  /** The picture built again on a card that is back: the game itself went nowhere, so it goes on where it was. */
  private async renew(): Promise<void> {
    const now = performance.now();
    this.lostAt.push(now);
    while (now - (this.lostAt[0] as number) > LOST_WITHIN) this.lostAt.shift();
    const { view: old, options, project } = this;
    this.hands?.dispose();
    this.hands = null;
    if (this.page !== null) {
      const { canvas, assets } = options;
      old.useCode(null, { canvas, page: this.page, assets, editing: false }, () => undefined);
    }
    old.dispose();
    try {
      if (this.lostAt.length > LOST_MOST)
        throw new Error(`the graphics card was lost ${this.lostAt.length} times within a minute`);
      const view = await viewFor(options, this.grade, { splash: false });
      if (this.stopLoop === null) {
        view.dispose();
        return;
      }
      if (this.shaders !== undefined) view.shading.use(this.shaders);
      this.view = view;
      this.watchCard();
      this.giveCode();
      view.models.expect(project);
      await Promise.all([
        ...[...modelsIn(project)].map((path) => view.prepare([path])),
        view.prepareProject(project),
      ]);
      /* Gone again in the meantime: whoever brings it back begins anew, and this one is not drawn with. */
      if (this.view !== view || view.renderer.contextLost) return;
      view.lens.cut();
      view.replay.expect(replayIn(project));
      this.useInterface();
      this.isAway = false;
    } catch (error) {
      this.log('error', `The picture does not come back: ${this.explain(error)}`);
      this.overlay.showTrouble(
        'This device took the picture away and does not give it back. Open the page again to go on.',
      );
    }
  }

  private async linkScripts(): Promise<void> {
    let { scripts } = this.options;
    if (scripts === undefined) {
      const compiled = await compileScripts(this.project.scripts);
      for (const one of compiled.diagnostics)
        if (one.severity === 'error') this.log('error', `${one.path}:${one.line} ${one.message}`);
      scripts = compiled.scripts;
    }
    try {
      this.linked = await linkScripts(scripts);
    } catch (error) {
      this.log(
        'error',
        `The scripts cannot be run: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private readonly explain = (error: unknown): string =>
    (this.options.explain ?? ((one: unknown) => sayError(null, one)))(error);

  /** Where the game's own code puts an interface: over the picture, under our screens, and deaf until it says so. */
  private page: HTMLElement | null = null;

  private startCode(): void {
    const { code, canvas } = this.options;
    if (code === undefined || code === null) return;
    const page = document.createElement('div');
    page.className = 'game-page';
    page.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
    canvas.after(page);
    this.page = page;
    this.giveCode();
  }
  /** What the game's own code draws, handed to the view there is. */
  private giveCode(): void {
    const { code, canvas, assets } = this.options;
    const { page } = this;
    if (code === undefined || code === null || page === null) return;
    this.view.useCode(code, { canvas, page, assets, editing: false }, (part, error) =>
      this.log('error', `${part} ${this.explain(error)}`),
    );
  }

  private screenOfTheirs: HTMLElement | null = null;
  private screensFail = false;

  /** A screen the game's code draws itself. One that fails is said once, and from then on they are ours. */
  private ownScreen(asked: ScreenAsked): boolean {
    this.screenOfTheirs?.remove();
    this.screenOfTheirs = null;
    const make = this.options.code?.screen;
    if (make === undefined || this.page === null || this.screensFail) return false;
    try {
      const made = make(asked);
      if (made === null || made === undefined) return false;
      made.style.pointerEvents = 'auto';
      this.page.append(made);
      this.screenOfTheirs = made;
      return true;
    } catch (error) {
      this.screensFail = true;
      this.log('error', `screen ${this.explain(error)}`);
      return false;
    }
  }

  private log(level: LogLine['level'], text: string, thing: string | null = null): void {
    this.options.log?.({ level, text, thing });
  }

  private address(path: string): string | null {
    const known = this.addresses.get(path);
    if (known !== undefined) return known === '' ? null : known;
    this.addresses.set(path, '');
    void this.options.assets.read(path).then((blob) => {
      if (blob !== null) this.addresses.set(path, URL.createObjectURL(blob));
    });
    return null;
  }

  // ---------------------------------------------------------------- scenes

  private openScene(
    id: string,
    variables: Readonly<Record<string, VariableValue>> | undefined,
  ): void {
    const scene = this.project.scenes[id];
    if (scene === undefined) {
      this.log('error', `There is no scene called ${id}.`);
      this.overlay.showTrouble(`It asks for a scene called “${id}”, which is not in it.`);
      return;
    }
    this.play?.dispose();
    this.sound.silence();
    this.view.replay.stop();
    this.waiting.length = 0;
    this.ending = null;
    this.options.onScene?.(scene.name || id);
    this.sceneId = id;
    this.seed += 1;
    this.next = null;
    this.play = this.runOf({ scene: id, seed: this.seed, variables });
    prepareWays(this.play);
    this.dress(scene);
  }

  /** The run of a scene. One that another computer makes is told of here, and runs no rule and no script of its own. */
  private runOf(about: {
    readonly scene: string;
    readonly seed: number;
    readonly variables?: Readonly<Record<string, VariableValue>>;
    readonly seats?: Parameters<MakePlay>[0]['seats'];
    readonly me?: number;
    readonly role?: Parameters<MakePlay>[0]['role'];
  }): Play {
    const along = about.role === 'guest';
    const host = hostFor({
      scripts: along ? [] : this.linked,
      code: this.options.code ?? null,
      say: (text) => this.log('error', text),
      explain: this.explain,
    });
    return new Play({
      ...about,
      project: this.project,
      touch: this.touches(),
      model: (path) => this.view.models.facts(path),
      scripts:
        !along || host === null
          ? host
          : {
              begin: (play) => host.begin(play),
              own: (play) => host.own?.(play),
              end: () => host.end(),
              enter: () => undefined,
              leave: () => undefined,
              hear: () => undefined,
              step: () => undefined,
            },
    });
  }

  /** Everything around a run that belongs to its scene: its screen, its view, and the buttons of a touch screen. */
  private dress(scene: SceneData): void {
    this.overlay.open(scene);
    this.view.lens.cut();
    this.dropTouch?.();
    this.dropTouch = null;
    if (this.touches())
      this.dropTouch = touchPad(
        this.overlay.touchRoot,
        inputsUsed(this.project),
        this.controls.touch,
        this.looks(),
      );
    const size = Number(this.project.game.settings['touchSize']) || 1;
    if (this.view.interface !== null)
      this.view.interface.hud.sides = this.dropTouch === null ? 0 : THUMB * size;
  }

  /** Whether this game is played by touch here: a screen a finger works, and a game that has not said no to it. */
  private touches(): boolean {
    const coarse =
      this.options.touch ??
      (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
    return coarse && this.project.game.settings['touch'] !== false;
  }

  private goTo(scene: string | null, reset: boolean): void {
    if (this.table !== null) {
      this.seed += 1;
      this.table.begin(scene ?? this.sceneId, this.seed);
      return;
    }
    const kept = this.play === null || reset ? undefined : Object.fromEntries(this.play.variables);
    this.overlay.hideScreens();
    this.openScene(scene ?? this.sceneId, kept);
  }

  // ---------------------------------------------------------------- with others

  private showFirst(wrong = ''): void {
    const { rooms, store } = this.options;
    if (this.online === null || rooms == null) this.overlay.showStart();
    else this.overlay.showDoor(store?.read(NAME) ?? '', rooms.code ?? null, wrong);
  }

  /** Into a room: one of this player's own, or somebody else's by its code. */
  async meet(typed: string, asked: string | null): Promise<void> {
    const { rooms, store } = this.options;
    const { online, project } = this;
    if (online === null || rooms == null || this.table !== null) return;
    const name = typed.trim().slice(0, 20);
    if (name === '') return this.showFirst('Say what the others may call you.');
    store?.write(NAME, name);
    const code = asked === null ? null : readCode(asked);
    if (asked !== null && code === null)
      return this.showFirst('A code is five letters, such as ABCDE.');
    this.overlay.showWaiting(this.overlay.word(asked === null ? 'wordMaking' : 'wordGoingIn'));
    this.sound.wake();
    const meeting: MeetOptions = {
      relay: rooms.relay,
      game: project.game.id,
      made: madeOf(TALK, { ...project, assets: Object.keys(project.assets) }),
      version: project.game.version,
      name,
      most: online.players,
      ...(rooms.direct === undefined ? {} : { direct: rooms.direct }),
      ...(rooms.socket === undefined ? {} : { socket: rooms.socket }),
    };
    try {
      const room = code === null ? await Room.make(meeting) : await Room.join(meeting, code);
      this.sit(room, online);
    } catch (error) {
      this.showFirst(error instanceof NotLetIn ? error.message : String(error));
    }
  }

  /** Find somebody who looks for a game as well, and play with them. */
  async find(kind: MatchKind, typed: string): Promise<void> {
    const { online, project } = this;
    const { store } = this.options;
    const place = placeOf(this.options);
    if (online === null || place === null || this.looking !== null) return;
    const name = typed.trim().slice(0, 20);
    if (name === '' && kind === 'quick') return this.showFirst('Say what the others may call you.');
    if (name !== '') store?.write(NAME, name);
    if (this.table !== null) this.leave();
    const looking = (this.looking = new AbortController());
    this.overlay.hideScreens();
    this.overlay.showLooking(null, () => looking.abort());
    this.sound.wake();
    try {
      const found = await findMatch(place, {
        name,
        made: madeOf(TALK, { ...project, assets: Object.keys(project.assets) }),
        version: project.game.version,
        kind,
        most: online.players,
        signal: looking.signal,
        judge: (log) =>
          InStep.again(
            log,
            (scene, seed, seats, me) => this.runOf({ scene, seed, seats, me, role: 'together' }),
            () => new Promise((resolve) => setTimeout(resolve, 8)),
          ),
        heard: (crowd) => this.overlay.showLooking(crowd, () => looking.abort()),
      });
      this.matched = { found, name, begun: false, said: false };
      this.sit(found.room, online);
    } catch (error) {
      const stopped = error instanceof NoMatch && error.why === 'stopped';
      this.showFirst(stopped ? '' : error instanceof Error ? error.message : String(error));
    } finally {
      this.looking = null;
    }
  }

  /** Two who were found begin by themselves, once there is a way between them. */
  private beginMatch(table: Table): boolean {
    const { matched } = this;
    if (matched === null) return false;
    const { others } = matched.found;
    this.overlay.showWaiting(
      this.overlay.word('wordFound', { name: others.map((one) => one.name).join(', ') }),
    );
    if (matched.begun || !table.runs || !table.ready || table.room.people.size <= others.length)
      return true;
    matched.begun = true;
    this.seed += 1;
    table.begin(this.first, this.seed);
    return true;
  }

  /**
   * How a match went, said to whoever counts it. `winner` is their number in the room, or null where nobody won. The other
   * one says it as well, from their own computer, and it counts when the two say the same.
   */
  private async settle(winner: number | null, won: boolean | null, text: string): Promise<void> {
    const { matched, table } = this;
    if (matched === null || table === null || matched.said) return;
    matched.said = true;
    const { found, name } = matched;
    const another = (): void => void this.find(found.kind, name);
    let mine = won;
    const show = (note: string): void => {
      if (this.matched === matched) this.overlay.showMatch(mine, text, note, another);
    };
    show(this.overlay.word('wordSettling'));
    const seat = winner === null ? null : (table.room.people.get(winner)?.seat ?? null);
    const record = table.record() ?? { log: new Uint8Array(), digest: '' };
    let settled: Settled;
    try {
      settled = await found.report({ winner: seat, ...record });
    } catch (error) {
      settled = { state: 'void', why: error instanceof Error ? error.message : String(error) };
    }
    /* Whose line it was that broke is for the service to say, and not for either of them. */
    if (settled.state === 'counted') mine = settled.won;
    show(
      settled.state === 'counted'
        ? this.overlay.word('wordRating', {
            before: settled.before.rating,
            after: settled.after.rating,
          })
        : settled.state === 'checking'
          ? this.overlay.word('wordChecking')
          : settled.why,
    );
  }

  private sit(room: Room, online: Online): void {
    this.play?.dispose();
    this.play = null;
    this.started = false;
    this.table = new Table(room, online, (about) => this.runOf(about), {
      changed: () => this.showRoom(),
      opened: (play) => this.opened(play),
      came: (who) => this.overlay.notice(this.overlay.word('wordCame', { name: who.name })),
      went: (who) => {
        this.overlay.notice(this.overlay.word('wordWent', { name: who.name }));
        this.forfeit();
      },
      /*
       * The room is over for this player, and that is no defeat of the other one: whose line it was is for the service to
       * say. Where the other has left before, how it went was said then, and is still being read.
       */
      closed: (why) => {
        if (this.matched?.said !== true) this.leave(why);
      },
    });
    this.showRoom();
  }

  /** Whoever was played with has gone. A ranked match is this player's then. */
  private forfeit(): void {
    const { matched, table } = this;
    if (matched?.found.kind !== 'ranked' || table === null || matched.said) return;
    if (this.controls.source.hasPointerLock) document.exitPointerLock();
    const names = matched.found.others.map((one) => one.name).join(', ');
    void this.settle(table.room.id, true, this.overlay.word('wordWent', { name: names }));
  }

  /** The room's own screen, while nothing is played in it. */
  private showRoom(): void {
    const { table, online } = this;
    if (table === null || online === null || this.started || this.beginMatch(table)) return;
    const people = table.room.list();
    this.overlay.showRoom({
      code: table.room.code,
      people: people.map((one) => ({ ...one, me: one.id === table.room.id })),
      host: table.runs ? null : (people.find((one) => one.id === table.room.host)?.name ?? ''),
      most: online.players,
      ready: table.ready,
    });
  }

  /** A scene begins for everybody, here or at the computer that runs it. */
  private opened(play: Play): void {
    const scene = this.project.scenes[play.sceneId];
    if (this.play !== play) this.play?.dispose();
    this.sound.silence();
    this.ending = null;
    this.play = play;
    this.sceneId = play.sceneId;
    this.next = null;
    this.paused = false;
    this.started = true;
    this.overlay.hideScreens();
    if (scene !== undefined) this.dress(scene);
    if (this.locks()) this.controls.source.requestPointerLock();
  }

  /** Out of the room, by choice or because it is over, and back to the first screen. */
  private leave(why = ''): void {
    const { table } = this;
    if (table === null) return;
    this.table = null;
    this.matched = null;
    table.leave();
    this.started = false;
    this.paused = false;
    this.chosen = null;
    if (this.controls.source.hasPointerLock) document.exitPointerLock();
    this.openScene(this.first, this.remembered());
    this.showFirst(why);
  }

  private copy(code: string): void {
    const link = this.options.rooms?.link(code) ?? code;
    const said = (text: string): void => this.overlay.notice(text);
    navigator.clipboard?.writeText(link).then(
      () => said('Copied. Send it to whoever should come.'),
      () => said(link),
    );
  }

  /** A step of a game for several, which goes on whatever anybody has open over it. */
  private sitStep(table: Table): void {
    const { play } = this;
    const input = this.paused || !this.started ? NO_INPUT : this.controls.take();
    if (this.paused) this.controls.take();
    let cues: Cue[];
    try {
      cues = table.step(input);
    } catch (error) {
      this.log(
        'error',
        `The game stopped: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.leave('Something in it went wrong, so the room was left.');
      return;
    }
    if (this.table !== table) return;
    /* Nobody's hands for most of a second: said, or it looks like the game that has stopped. */
    if (table.waited === 45) this.overlay.notice(this.overlay.word('wordWaiting'));
    if (play !== null && play === this.play) {
      this.options.stepped?.(play, input);
      this.foley.step(play, STEP);
    }
    for (const cue of cues) if (isFor(cue, this.play?.me ?? null)) this.answer(cue);
  }

  /** From the first scene, with every variable as it starts. What was saved is kept. */
  restart(): void {
    if (this.table !== null) {
      this.goTo(this.first, true);
      return;
    }
    this.overlay.hideScreens();
    this.paused = false;
    this.sound.setPaused(false);
    this.openScene(this.first, this.remembered());
  }

  /** Where a game begins, and begins again. */
  private get first(): string {
    return this.chosen ?? this.options.scene ?? this.project.game.start;
  }

  /** Ask which stage, and go there. Where several play it is for whoever runs the room. */
  private pickStage(): void {
    if (this.stages.length === 0 || (this.table !== null && !this.table.runs)) return;
    if (this.started && this.table === null) this.paused = true;
    if (this.controls.source.hasPointerLock) document.exitPointerLock();
    this.overlay.showStages(this.stages, this.chosen ?? this.sceneId, (id) => {
      this.chosen = id;
      if (this.started) {
        this.restart();
        return;
      }
      if (this.table === null && id !== this.sceneId) this.openScene(id, this.remembered());
      this.begin();
    });
  }

  begin(): void {
    if (this.stages.length > 0 && this.chosen === null) {
      this.pickStage();
      return;
    }
    if (this.table !== null) {
      this.seed += 1;
      this.table.begin(this.first, this.seed);
      return;
    }
    this.started = true;
    this.overlay.hideScreens();
    this.sound.wake();
    if (this.locks()) this.controls.source.requestPointerLock();
  }

  /** Whether the run waits for what is shown: the last seconds, again. */
  private get held(): boolean {
    return this.view.replay.showing;
  }

  get running(): boolean {
    return this.started && !this.paused && this.play !== null && this.play.over === null;
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    const { table } = this;
    /* With others it is only a menu: nobody's game stops because somebody looks for a button. */
    if (table === null) this.sound.setPaused(paused);
    if (paused && table !== null) {
      if (this.controls.source.hasPointerLock) document.exitPointerLock();
      this.overlay.showMenu(
        table.room.code,
        table.runs,
        this.matched?.found.kind === 'ranked' && !this.matched.said,
      );
    } else if (paused) this.overlay.showPause();
    else {
      this.overlay.hideScreens();
      if (this.locks()) this.controls.source.requestPointerLock();
    }
  }

  /** Whether the camera is turned by the mouse. */
  private looks(): boolean {
    const camera = this.play === null ? undefined : activeCamera(this.play);
    const kind = camera?.text('camera', 'kind');
    return kind === 'orbit' || kind === 'first';
  }

  private locks(): boolean {
    return this.looks() || this.project.game.settings['pointer'] === true;
  }

  private listen(): void {
    const { canvas } = this.options;
    const on = <K extends keyof WindowEventMap>(
      target: Window | HTMLElement,
      name: K,
      act: (event: WindowEventMap[K]) => void,
    ): void => {
      target.addEventListener(name, act as EventListener);
      this.listeners.push(() => target.removeEventListener(name, act as EventListener));
    };
    const look = (): void => this.standing?.look();
    document.addEventListener('visibilitychange', look);
    this.listeners.push(() => document.removeEventListener('visibilitychange', look));
    on(window, 'resize', () => {
      this.view.renderer.resize();
      this.measureEdges();
    });
    /* The page is given the mouse a moment after it asks, and by then a game may be over: a screen with buttons needs it. */
    const held = (): void => {
      if (this.controls.source.hasPointerLock && !this.running) document.exitPointerLock();
    };
    document.addEventListener('pointerlockchange', held);
    this.listeners.push(() => document.removeEventListener('pointerlockchange', held));
    /* A page that holds a game in a part of it would go up and down under whoever plays. */
    const still = (event: Event): void => {
      const middle = !(event instanceof MouseEvent) || event.type === 'wheel' || event.button === 1;
      if (this.running && middle && event.cancelable) event.preventDefault();
    };
    for (const name of ['wheel', 'mousedown', 'touchmove']) {
      canvas.addEventListener(name, still, { passive: false });
      this.listeners.push(() => canvas.removeEventListener(name, still));
    }
    on(window, 'keydown', (event) => {
      if (this.started) this.sound.wake();
      if (
        event.code === 'Escape' &&
        this.started &&
        this.project.game.settings['pause'] !== false &&
        this.play?.over === null
      )
        this.setPaused(!this.paused);
      if ((event.code === 'Space' || event.code === 'Enter') && this.started && this.dismiss())
        event.stopPropagation();
    });
    on(canvas, 'pointerdown', (event) => {
      this.sound.wake();
      if (!this.running) return;
      if (this.dismiss()) return;
      if (this.locks() && !this.controls.source.hasPointerLock && event.pointerType === 'mouse')
        this.controls.source.requestPointerLock();
      else this.clickAt(event);
    });
    on(window, 'blur', () => {
      if (
        this.table === null &&
        this.running &&
        this.project.game.settings['pause'] !== false &&
        this.ownsView
      )
        this.setPaused(true);
    });
  }

  /** Whether a press is for the words on the screen, which it then puts away. */
  private dismiss(): boolean {
    return this.overlay.dismiss() || this.view.interface?.hud.dismiss() === true;
  }

  /** Tell the game what was clicked: the nearest thing under the pointer, of any kind. */
  private clickAt(event: PointerEvent): void {
    const box = this.options.canvas.getBoundingClientRect();
    const thing = this.pick(event.clientX - box.left, event.clientY - box.top);
    if (thing !== null) this.controls.click(thing);
  }

  /** The id of what is drawn at a place on the canvas, in CSS pixels. */
  pick(x: number, y: number): string | null {
    if (this.play === null) return null;
    const [origin, direction] = [new Float32Array(3), new Float32Array(3)];
    this.view.camera.rayThrough(
      origin,
      direction,
      x,
      y,
      this.view.renderer.cssWidth,
      this.view.renderer.cssHeight,
    );
    const far = 400;
    const hit = this.play.solids.along(
      origin,
      [
        (origin[0] as number) + (direction[0] as number) * far,
        (origin[1] as number) + (direction[1] as number) * far,
        (origin[2] as number) + (direction[2] as number) * far,
      ],
      7,
    );
    return hit?.thing?.id ?? null;
  }

  // ---------------------------------------------------------------- the screens the engine draws

  private useInterface(): void {
    const face = this.view.interface;
    if (face === null) return;
    const { canvas } = this.options;
    face.showing = 'up';
    face.calls = {
      press: (word, sound) => {
        this.sound.wake();
        this.controls.say(word);
        if (sound !== '' && sound !== 'none')
          sounds({ cue: (one) => this.answer(one) }, sound, 0.5, null);
      },
      hud: (message, action) => {
        if (message !== '') this.controls.say(message);
        if (action !== '') this.controls.press(action);
      },
    };
    this.hands = face.attach({
      canvas,
      controls: this.controls,
      view: this.view,
      running: () => this.running && !this.overlay.stopped,
      overPage: (event) => this.overlay.has(event),
    });
    this.measureEdges();
  }

  private measureEdges(): void {
    this.view.interface?.setSafe(...this.overlay.safe());
  }

  private menu = false;

  /** A screen that holds the game came up or went: the pointer is needed for it, and given back to the game after. */
  private followMenu(play: Play): void {
    const menu = play.screens.held !== null;
    if (menu === this.menu) return;
    this.menu = menu;
    this.overlay.under(menu);
    const { source } = this.controls;
    if (menu && source.hasPointerLock) document.exitPointerLock();
    else if (!menu && this.running && this.locks()) source.requestPointerLock();
  }

  // ---------------------------------------------------------------- frames

  /**
   * How fast time goes here. Where one computer runs it the others keep its time, so it keeps the clock's. In step, all of
   * them slow down together. A game that ended in a slow moment counts no step towards the end of that, so its last screen
   * would stay slow: it is at full speed.
   */
  private get pace(): number {
    const { play } = this;
    if (play === null || play.over !== null) return 1;
    return this.table !== null && this.online?.way === 'host' ? 1 : play.pace;
  }

  private advance(): void {
    if (this.table !== null) this.sitStep(this.table);
    else this.step();
  }

  private step(): void {
    const { play } = this;
    /* Asked for by the step before this one, in the same frame. */
    if (play === null || this.held) return;
    const input = this.controls.take();
    try {
      play.step(input);
    } catch (error) {
      this.log(
        'error',
        `The game stopped: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.overlay.showTrouble(this.overlay.word('wordBroken'));
      this.paused = true;
      return;
    }
    this.options.stepped?.(play, input);
    for (const cue of play.takeCues()) {
      /* What follows a replay is seen after it: the words that it was won, the scene that comes next. */
      if (this.held) this.waiting.push(cue);
      else {
        this.view.replay.heard(cue);
        this.answer(cue);
      }
    }
    if (play === this.play) this.foley.step(play, STEP);
  }

  /** What was asked for after a replay that is still shown. */
  private readonly waiting: Cue[] = [];

  /** The last seconds go by, and any button is enough of them. Then whatever waited for them happens. */
  private passReplay(dt: number): void {
    const { replay } = this.view;
    const pressed = this.controls.take().pressed.size > 0;
    this.sinceReplay += dt;
    /* Not the press that was on its way as it began. */
    if (pressed && this.sinceReplay > 0.4) replay.stop();
    else replay.pass(dt, (cue) => this.answer(cue));
    while (!this.held && this.waiting.length > 0) this.answer(this.waiting.shift() as Cue);
  }
  private sinceReplay = 0;

  private answer(cue: Cue): void {
    switch (cue.kind) {
      case 'sound':
        this.sound.once(cue.file, cue.built, cue.volume, cue.at, cue.pitch, cue.voice);
        return;
      case 'burst':
        this.view.burst(this.play, cue);
        return;
      case 'say':
        if (this.view.interface?.hud.drawn === true)
          this.view.interface.hud.say(cue.text, cue.who, cue.seconds);
        else this.overlay.say(cue.text, cue.who, cue.seconds);
        return;
      case 'screen':
        /* Where the run is made here it knows already. */
        if (this.play?.role === 'guest')
          this.play.screens.told(cue.item, cue.shown, cue.to === undefined ? null : this.play.me);
        this.overlay.show(cue.item, cue.shown);
        return;
      case 'camera':
        if (this.play !== null)
          this.play.camera.chosen =
            cue.camera === null ? null : (this.play.find(cue.camera) ?? null);
        return;
      case 'shake':
        /* Where the run is made here it was shaken as it was said. */
        if (this.play !== null && this.play.role === 'guest') {
          this.play.camera.shake = cue.strength;
          this.play.camera.shakeLeft = cue.seconds;
        }
        return;
      case 'replay':
        /* With others nobody's game waits for a picture, so there is nothing to show it in place of. */
        if (this.table === null && this.view.replay.begin(this.play, cue)) this.sinceReplay = 0;
        return;
      case 'rumble':
        /* A cue for another seat goes to that one's computer, so what arrives here is for whoever plays here. */
        this.controls.rumble(cue.seconds, cue.strong, cue.weak);
        return;
      case 'scene':
        if (this.table === null || this.table.runs) this.goTo(cue.scene, cue.reset);
        return;
      case 'stages':
        this.pickStage();
        return;
      case 'save':
        this.save();
        return;
      case 'over':
        this.end(cue);
        return;
      case 'log':
        this.log(cue.level, cue.text, cue.thing);
        return;
      default:
    }
  }

  private end(cue: Extract<Cue, { kind: 'over' }>): void {
    const { play, table } = this;
    this.next = cue.next;
    if (play !== null && play.role === 'guest') play.over = cue.won ? 'won' : 'lost';
    /* Won by one of several: the others lost it, and are told by whom. */
    const who =
      cue.whose === undefined ? undefined : play?.seats.find((one) => one.id === cue.whose);
    const won = who === undefined || who === play?.me ? cue.won : !cue.won;
    this.ending = won ? 'won' : 'lost';
    const heard = won === cue.won ? cue.sound : won ? 'win' : 'lose';
    sounds({ cue: (one) => this.answer(one) }, heard, 0.6, null);
    if (this.controls.source.hasPointerLock) document.exitPointerLock();
    this.save();
    if (table === null) {
      this.overlay.showEnd(won, cue.text, cue.next !== null);
      return;
    }
    const text =
      who === undefined || who === play?.me || !cue.won
        ? cue.text
        : `${who.name} wins: ${cue.text}`;
    if (this.matched?.found.kind === 'ranked') {
      const other = table.room.list().find((one) => one.id !== cue.whose);
      const winner = cue.whose === undefined ? null : cue.won ? cue.whose : (other?.id ?? null);
      void this.settle(winner, who === undefined ? null : won, text);
      return;
    }
    const host = table.runs ? null : (table.room.people.get(table.room.host)?.name ?? '');
    const { matched } = this;
    const another = matched === null ? null : (): void => void this.find('quick', matched.name);
    this.overlay.showOutcome(won, text, host, cue.next !== null, another);
  }

  /** The choice the player starts with, and the grade the renderer was made at. */
  private startDetail(chosen: Detail, grade: Grade): void {
    this.detailChoice = chosen;
    this.grade = grade;
    this.overlay.setDetail(chosen);
    this.levels = chosen === 'auto' ? this.governLevels() : null;
  }

  /**
   * How finely the game is drawn, as the player chose it on the pause screen: a grade, applied while it plays, or auto,
   * which starts where it is and moves to the highest this machine holds. Kept for the next time.
   */
  setDetail(detail: Detail): void {
    if (!this.ownsView) return;
    this.detailChoice = detail;
    this.options.store?.write(DETAIL, detail);
    this.overlay.setDetail(detail);
    if (detail === 'auto') {
      this.levels = this.governLevels();
      return;
    }
    this.levels = null;
    this.applyGrade(detail);
  }

  /** A governor over the grades, from the one in force. See `LevelGovernor`. */
  private governLevels(): LevelGovernor {
    const { store } = this.options;
    const card = this.view.renderer.rendererName;
    const [on, highest] = (store?.read(HIGHEST) ?? '').split('|');
    const governor = new LevelGovernor({
      levels: GRADES.length,
      start: GRADES.indexOf(this.grade),
      ...(on === card && GRADES.includes(highest as Grade)
        ? { highest: GRADES.indexOf(highest as Grade) }
        : {}),
      apply: (level) => {
        this.applyGrade(GRADES[level] ?? this.grade);
        if (governor.highest < GRADES.length - 1)
          store?.write(HIGHEST, `${card}|${GRADES[governor.highest]}`);
      },
    });
    /* It was built for more than this machine held the last time. */
    const start = GRADES[governor.level] ?? this.grade;
    if (start !== this.grade) this.applyGrade(start);
    return governor;
  }

  /** A grade, while the game plays: what the renderer is asked for, and the view's own work. */
  private applyGrade(grade: Grade): void {
    this.grade = grade;
    const { renderer } = this.view;
    const { project } = this;
    void renderer.setQuality(
      onBackend(qualityFor(grade, contentsOf(project), project.game.settings), renderer.backend),
    );
    this.view.setGrade(grade, project.game.settings);
  }

  private render(alpha: number, dt: number): void {
    const { play, view } = this;
    if (play === null || this.isAway) return;
    /* Only what is played is judged: a first screen waits for what is still being made ready behind it. */
    const timed = this.levels !== null || this.measuring !== null;
    /* Polled once for all three: a sample read is a sample gone. */
    const sample = timed ? view.renderer.gpuTimer.poll() : null;
    const gpuMs = sample === null ? null : sample.shadows + sample.reflection + sample.rest;
    this.density?.observe(dt, !this.running, gpuMs);
    this.levels?.observe(dt, gpuMs, !this.running);
    this.measuring?.observe(dt, sample);
    this.controls.poll(this.looks());
    this.followMenu(play);
    /* A screen that holds the game is drawn over the last step there was, and moves by itself. */
    this.alpha = this.running && !this.menu ? alpha : 1;
    const gone = (this.paused && this.table === null) || this.menu ? 0 : dt;
    if (this.held && gone > 0) {
      this.passReplay(dt);
      /* What waited for it may have been another scene. */
      if (this.play !== play) return;
    }
    /*
     * Everything in the picture goes as fast as the game: what burns, falls, blows and walks, and the camera as well, which
     * hangs behind whoever it follows by how fast they go and would creep up on them as time slowed, and fall back after.
     * What is written over it is read by somebody whose time has not slowed. The last seconds shown again have a pace of their
     * own, so a slow moment they are asked for in does not slow them twice.
     */
    view.interfaceDt = this.menu ? dt : gone;
    this.hands?.frame(play, dt);
    view.draw(play, this.alpha, this.held ? gone : gone * this.pace);
    view.replay.during(play, () =>
      this.overlay.update(play, (x, y, z) => view.project(x, y, z), gone),
    );
    this.sound.update(
      play,
      view.camera,
      this.ending ?? (this.started ? 'game' : 'menu'),
      view.clock,
    );
  }

  /** One step and no more, for an editor that holds the game still. */
  /** What was measured since the game opened or since `measureAgain`, where it was opened with `measure`; else null. */
  measured(): Measured | null {
    return this.measuring?.report() ?? null;
  }

  /** Start the measure again: after a scene has settled, or a setting changed. */
  measureAgain(): void {
    this.measuring?.reset();
  }

  stepOnce(): void {
    this.step();
  }

  // ---------------------------------------------------------------- saves

  /** What was reached in the game follows whoever plays. How it is drawn, and what others may call them, are the device's. */
  private get saves(): KeyValueStore | null {
    return this.options.saves ?? this.options.store ?? null;
  }

  private get saveKey(): string {
    return `driftgame:${this.project.game.id}`;
  }

  private remembered(): Record<string, VariableValue> | undefined {
    const said = this.saves?.read(this.saveKey);
    if (said === null || said === undefined) return undefined;
    try {
      const read = JSON.parse(said) as Record<string, VariableValue>;
      return Object.fromEntries(
        Object.entries(read).filter(([name]) => this.project.game.saved.includes(name)),
      );
    } catch {
      return undefined;
    }
  }

  private save(): void {
    const { play } = this;
    if (play === null || this.project.game.saved.length === 0) return;
    const kept = Object.fromEntries(
      this.project.game.saved.map((name) => [name, play.value(name, play.me) ?? 0]),
    );
    this.saves?.write(this.saveKey, JSON.stringify(kept));
  }

  dispose(): void {
    this.looking?.abort();
    this.stopLoop?.();
    this.view.replay.expect(0);
    this.table?.leave();
    this.table = null;
    for (const stop of this.listeners) stop();
    this.dropTouch?.();
    this.hands?.dispose();
    if (!this.ownsView && this.view.interface !== null) this.view.interface.showing = 'none';
    if (this.controls.source.hasPointerLock) document.exitPointerLock();
    this.controls.dispose();
    this.sound.dispose();
    this.overlay.dispose();
    this.play?.dispose();
    this.play = null;
    if (this.page !== null) {
      const { canvas, assets } = this.options;
      const { page } = this;
      this.view.useCode(null, { canvas, page, assets, editing: false }, () => undefined);
      page.remove();
      this.page = null;
    }
    for (const address of this.addresses.values()) if (address !== '') URL.revokeObjectURL(address);
    if (this.ownsView) this.view.dispose();
  }
}

/** So often in so many milliseconds a card may be lost before it is taken to be no accident. */
const LOST_MOST = 3;
const LOST_WITHIN = 60_000;

/** A renderer on the game's canvas and the view over it, drawn as finely as `grade` says. */
async function viewFor(
  options: GamePlayerOptions,
  grade: Grade,
  creating: CreateRendererOptions,
  covered: () => void = () => undefined,
): Promise<GameView> {
  const { project, canvas, assets } = options;
  const { settings } = project.game;
  const { renderer } = await createRenderer(
    canvas,
    (backend) => ({
      ...onBackend(qualityFor(grade, contentsOf(project), settings), backend),
      ...(options.measure === true ? { gpuTiming: true } : {}),
    }),
    creating,
  );
  covered();
  renderer.resize();
  return new GameView(renderer, assets, {
    report: (text) => options.log?.({ level: 'warning', text, thing: null }),
    bounced: bounces(grade, settings),
    detail: grade === 'high' || grade === 'extra' ? 1 : grade === 'medium' ? 0.5 : 0,
    clouds: cloudsFor(grade, settings),
    drops: dropsFor(grade),
    mirrors: mirrorsFor(grade, settings),
    people: finenessFor(grade),
    siblings: (path) => siblingsOf(project, path),
  });
}

/**
 * The engine's mark, which a game made of files shows while it loads wherever it is played: there is no setting for it. On
 * the machine it is made on `?splash=0` still hides it, for whoever photographs a game to check it.
 */
export const markFor = (host: string): SplashOptions =>
  /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(host)
    ? { enabled: true }
    : { enabled: true, search: '' };

/** What a touch screen shows: the inputs the game asks for and not every one it could have. */
function inputsUsed(project: ProjectData): ProjectData['game']['input'] {
  const used = actionsUsed(project);
  return Object.fromEntries(Object.entries(inputsOf(project)).filter(([name]) => used.has(name)));
}

/** The files beside a model, for the formats that keep their pictures and materials outside themselves. */
export function siblingsOf(project: ProjectData, path: string): string[] {
  const folder = path.slice(0, path.lastIndexOf('/') + 1);
  return Object.keys(project.assets).filter((one) => one !== path && one.startsWith(folder));
}
