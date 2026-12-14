/**
 * A game being played on a page: its scenes one after another, its screens, its sound and its saves.
 *
 * The one thing that runs a game, wherever it runs: pressed Play on in the editor, opened from a folder, installed
 * from a store. What differs between those is where the files come from, which is `assets`, and who drew the first
 * frame, which is `view`.
 */
import { createRenderer, startLoop } from '@driftengine/core';
import type { KeyValueStore, SplashOptions } from '@driftengine/core';
import { Controls } from './hud/controls.ts';
import { HudOverlay } from './hud/overlay.ts';
import { Sound } from './hud/sound.ts';
import { touchPad } from './hud/touchPad.ts';
import { inputsOf } from './project/inputs.ts';
import { actionsUsed } from './project/references.ts';
import type { ProjectData, VariableValue } from './project/types.ts';
import { bounces, contentsOf, gradeFor, onBackend, qualityFor } from './quality.ts';
import { activeCamera } from './runtime/aim.ts';
import { compileScripts, linkScripts } from './runtime/compile.ts';
import type { CompiledScript, LinkedScript } from './runtime/compile.ts';
import type { Cue } from './runtime/cues.ts';
import type { InputFrame } from './runtime/input.ts';
import { Play } from './runtime/play.ts';
import { DriftScripts } from './runtime/scriptHost.ts';
import { GameView } from './view/gameView.ts';
import type { AssetSource } from './view/images.ts';

/** A line for the console: what a script printed, or what went wrong. */
export interface LogLine {
  readonly level: 'info' | 'warning' | 'error';
  readonly text: string;
  /** The id of the thing it is about, where it is about one. */
  readonly thing: string | null;
}

/** What a player is given: where to draw, the game, and where its files are. */
export interface GamePlayerOptions {
  readonly canvas: HTMLCanvasElement;
  readonly project: ProjectData;
  readonly assets: AssetSource;
  /** Scripts compiled already. Without them the project's sources are compiled here. */
  readonly scripts?: readonly CompiledScript[];
  /** The scene to start in instead of the game's own. */
  readonly scene?: string;
  /** Draw with a view that is there already, as the editor does. It is not disposed with the player. */
  readonly view?: GameView;
  /** Skip the first screen. */
  readonly immediate?: boolean;
  /** Where saved variables are kept. Without one nothing is. */
  readonly store?: KeyValueStore | null;
  readonly log?: (line: LogLine) => void;
  /** Called after every step, for whoever keeps a record of the run. */
  readonly stepped?: (play: Play, input: InputFrame) => void;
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

/** A game on a page, from loading to its end: the canvas, the sound, the buttons and what is written over it. */
export class GamePlayer {
  play: Play | null = null;
  readonly view: GameView;
  readonly controls: Controls;
  readonly sound: Sound;
  readonly overlay: HudOverlay;
  private readonly ownsView: boolean;
  private readonly project: ProjectData;
  private linked: readonly LinkedScript[] = [];
  private stopLoop: (() => void) | null = null;
  private dropTouch: (() => void) | null = null;
  private paused = false;
  private started = false;
  private next: string | null = null;
  private sceneId: string;
  private seed = 1;
  private alpha = 1;
  private readonly addresses = new Map<string, string>();
  private readonly listeners: (() => void)[] = [];

  private constructor(
    private readonly options: GamePlayerOptions,
    view: GameView,
  ) {
    this.project = options.project;
    this.view = view;
    this.ownsView = options.view === undefined;
    this.sceneId = options.scene ?? options.project.game.start;
    const { canvas } = options;
    this.controls = new Controls(canvas, inputsOf(options.project));
    this.sound = new Sound(options.assets, (text) => this.log('warning', text));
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
      image: (path) => this.address(path),
    });
  }

  static async create(options: GamePlayerOptions): Promise<GamePlayer> {
    const report = (text: string): void => options.log?.({ level: 'warning', text, thing: null });
    let { view } = options;
    if (view === undefined) {
      const grade = gradeFor(options.project);
      const { renderer } = await createRenderer(
        options.canvas,
        (backend) =>
          onBackend(
            qualityFor(grade, contentsOf(options.project), options.project.game.settings),
            backend,
          ),
        { splash: markFor(globalThis.location?.hostname ?? '') },
      );
      renderer.resize();
      view = new GameView(renderer, options.assets, {
        report,
        bounced: bounces(grade, options.project.game.settings),
        detail: grade === 'high' ? 1 : grade === 'medium' ? 0.5 : 0,
        siblings: (path) => siblingsOf(options.project, path),
      });
    }
    const player = new GamePlayer(options, view);
    await Promise.all([
      view.prepare(modelsIn(options.project)),
      view.prepareProject(options.project),
      player.linkScripts(),
    ]);
    player.openScene(player.sceneId, player.remembered());
    player.listen();
    player.stopLoop = startLoop({
      simulate: () => player.advance(),
      render: (alpha, dt) => player.render(player.part(alpha), dt),
      shouldSimulate: () => player.running,
    });
    if (options.immediate === true) player.begin();
    else player.overlay.showStart();
    return player;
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
    this.sceneId = id;
    this.seed += 1;
    this.next = null;
    /* Read only where a prefab arrives with a model no scene shows: everything else was read before the start. */
    const host =
      this.linked.length === 0
        ? null
        : new DriftScripts(this.linked, (path, message) =>
            this.log('error', path === '' ? message : `${path}: ${message}`),
          );
    this.play = new Play({
      project: this.project,
      scene: id,
      seed: this.seed,
      variables,
      model: (path) => this.view.models.facts(path),
      scripts: host,
    });
    this.overlay.open(scene);
    this.view.lens.cut();
    this.dropTouch?.();
    this.dropTouch = null;
    const touches = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    if (touches && this.project.game.settings['touch'] !== false)
      this.dropTouch = touchPad(
        this.overlay.touchRoot,
        inputsUsed(this.project),
        this.controls.touch,
        this.looks(),
      );
  }

  private goTo(scene: string | null, reset: boolean): void {
    const kept = this.play === null || reset ? undefined : Object.fromEntries(this.play.variables);
    this.overlay.hideScreens();
    this.openScene(scene ?? this.sceneId, kept);
  }

  /** From the first scene, with every variable as it starts. What was saved is kept. */
  restart(): void {
    this.overlay.hideScreens();
    this.paused = false;
    this.sound.setPaused(false);
    this.openScene(this.options.scene ?? this.project.game.start, this.remembered());
  }

  begin(): void {
    this.started = true;
    this.overlay.hideScreens();
    this.sound.wake();
    if (this.locks()) this.controls.source.requestPointerLock();
  }

  get running(): boolean {
    return this.started && !this.paused && this.play !== null && this.play.over === null;
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    this.sound.setPaused(paused);
    if (paused) this.overlay.showPause();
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
    on(window, 'resize', () => this.view.renderer.resize());
    on(window, 'keydown', (event) => {
      if (this.started) this.sound.wake();
      if (
        event.code === 'Escape' &&
        this.started &&
        this.project.game.settings['pause'] !== false &&
        this.play?.over === null
      )
        this.setPaused(!this.paused);
      if (
        (event.code === 'Space' || event.code === 'Enter') &&
        this.started &&
        this.overlay.dismiss()
      )
        event.stopPropagation();
    });
    on(canvas, 'pointerdown', (event) => {
      this.sound.wake();
      if (!this.running) return;
      if (this.overlay.dismiss()) return;
      if (this.locks() && !this.controls.source.hasPointerLock && event.pointerType === 'mouse')
        this.controls.source.requestPointerLock();
      else this.clickAt(event);
    });
    on(window, 'blur', () => {
      if (this.running && this.project.game.settings['pause'] !== false && this.ownsView)
        this.setPaused(true);
    });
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

  // ---------------------------------------------------------------- frames

  /** How much of the next step has gone by, where time goes slower than the clock. */
  private due = 0;

  private advance(): void {
    const pace = this.play?.pace ?? 1;
    this.due = pace >= 1 ? 1 : this.due + pace;
    if (this.due < 1) return;
    this.due -= 1;
    this.step();
  }

  private part(alpha: number): number {
    const pace = this.play?.pace ?? 1;
    return pace >= 1 ? alpha : Math.min(1, this.due + alpha * pace);
  }

  private step(): void {
    const { play } = this;
    if (play === null) return;
    const input = this.controls.take();
    try {
      play.step(input);
    } catch (error) {
      this.log(
        'error',
        `The game stopped: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.overlay.showTrouble('Something in it went wrong. The console says what.');
      this.paused = true;
      return;
    }
    this.options.stepped?.(play, input);
    for (const cue of play.takeCues()) this.answer(cue);
  }

  private answer(cue: Cue): void {
    switch (cue.kind) {
      case 'sound':
        this.sound.once(cue.file, cue.built, cue.volume, cue.at);
        return;
      case 'burst':
        this.view.sparks.burst(cue.look, cue.at, cue.amount);
        return;
      case 'say':
        this.overlay.say(cue.text, cue.who, cue.seconds);
        return;
      case 'screen':
        this.overlay.show(cue.item, cue.shown);
        return;
      case 'scene':
        this.goTo(cue.scene, cue.reset);
        return;
      case 'save':
        this.save();
        return;
      case 'over':
        this.next = cue.next;
        this.sound.once(null, cue.won ? 'win' : 'lose', 0.6, null);
        if (this.controls.source.hasPointerLock) document.exitPointerLock();
        this.save();
        this.overlay.showEnd(cue.won, cue.text, cue.next !== null);
        return;
      case 'log':
        this.log(cue.level, cue.text, cue.thing);
        return;
      default:
    }
  }

  private render(alpha: number, dt: number): void {
    const { play, view } = this;
    if (play === null) return;
    this.controls.poll(this.looks());
    this.alpha = this.running ? alpha : 1;
    view.draw(play, this.alpha, this.paused ? 0 : dt);
    this.overlay.update(play, (x, y, z) => view.project(x, y, z), this.paused ? 0 : dt);
    this.sound.update(play, view.camera);
  }

  /** One step and no more, for an editor that holds the game still. */
  stepOnce(): void {
    this.step();
  }

  // ---------------------------------------------------------------- saves

  private get saveKey(): string {
    return `driftgame:${this.project.game.id}`;
  }

  private remembered(): Record<string, VariableValue> | undefined {
    const said = this.options.store?.read(this.saveKey);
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
      this.project.game.saved.map((name) => [name, play.variables.get(name) ?? 0]),
    );
    this.options.store?.write(this.saveKey, JSON.stringify(kept));
  }

  dispose(): void {
    this.stopLoop?.();
    for (const stop of this.listeners) stop();
    this.dropTouch?.();
    if (this.controls.source.hasPointerLock) document.exitPointerLock();
    this.controls.dispose();
    this.sound.dispose();
    this.overlay.dispose();
    this.play?.dispose();
    this.play = null;
    for (const address of this.addresses.values()) if (address !== '') URL.revokeObjectURL(address);
    if (this.ownsView) this.view.dispose();
  }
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
