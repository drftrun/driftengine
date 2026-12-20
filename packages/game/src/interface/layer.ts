/**
 * All of a game's screens, drawn by the engine: the ones that are up over the picture, and those that stand on things in it.
 *
 * **After the frame, and in it only where it has to be.** Drawn after, a colour is the one that was picked and a letter is as
 * sharp as the canvas, whatever the scene's exposure and its upscale do. Where the game lays a shader over the whole
 * picture a screen is drawn into the frame, before that shader, so that what it does to the picture it does to the score;
 * there it is part of the picture, and its halo and its curve are the picture's too.
 *
 * Whoever has no interface never fetches this: it is a file of its own, read when a game has a screen.
 */
import type { Camera, RendererApi } from '@driftengine/core';
import {
  GlyphAtlas,
  UiStore,
  createPagePainter,
  createPixelPainter,
  createUiPass,
  setUiPlane,
} from '@driftengine/ui2d/interface';
import type { UiPass } from '@driftengine/ui2d/interface';
import type { PassHandle } from '@driftengine/core';
import { themeOf } from '../project/screenTable.ts';
import type { ProjectData, ScreenData } from '../project/types.ts';
import { pressWord } from '../runtime/screens.ts';
import type { Play } from '../runtime/play.ts';
import type { AssetSource } from '../view/images.ts';
import { Displays } from './displays.ts';
import type { Ray } from './displays.ts';
import { Files } from './files.ts';
import { ScreenHands } from './hands.ts';
import type { HandsAbout } from './hands.ts';
import { HudDrawn } from './hud.ts';
import { Made } from './made.ts';
import type { Room } from './made.ts';
import { paintMade } from './paint.ts';
import type { Painting } from './paint.ts';
import { makePart } from './parts.ts';
import type { Part } from './parts.ts';
import { Pointing } from './pointing.ts';
import { ScreenReader } from './reader.ts';
import { inkOf } from './style.ts';
import { numberNow } from './values.ts';

/** One that is up, with what points at it. */
export interface Up {
  readonly made: Made;
  readonly pointing: Pointing;
  /** Going: it is drawn until it is gone, and nothing on it can be pressed. */
  leaving: boolean;
}

export interface InterfaceCalls {
  /** Something was pressed: the word for the run, and the sound it makes. */
  readonly press: (word: string, sound: string) => void;
  /** A button of the scene's own `hud`: the message it says and the input it stands for. */
  readonly hud: (message: string, action: string) => void;
}

/** What a page lends an interface, and how it is taken back. */
export interface Attached {
  /** Once a drawn frame, after the devices were read. */
  frame(play: Play, dt: number): void;
  dispose(): void;
}

interface Pass {
  readonly pass: UiPass;
  readonly handle: PassHandle;
}

/** What draws a game's screens, and its HUD where its settings say so: a view has one while the game has any. */
export class Interface {
  readonly files: Files;
  private readonly atlas: GlyphAtlas;
  private readonly store: UiStore;
  private readonly passes = new Map<'over' | 'under' | 'world', Pass>();
  private readonly ups: Up[] = [];
  private readonly displays: Displays;
  readonly hud: HudDrawn;
  private project: ProjectData | null = null;
  private play: Play | null = null;
  private census = -1;
  private screens: ProjectData['screens'] | null = null;
  private themed: ProjectData['game'] | null = null;
  private readonly room: Room = {
    width: 0,
    height: 0,
    density: 1,
    safe: { left: 0, top: 0, right: 0, bottom: 0 },
  };
  /** The keys were used last, so what they are on is drawn round. A pointer takes that away again. */
  keyed = false;
  /** Goes up when what is there to read or to press is something else, for whoever says it aloud. */
  revision = 0;
  /**
   * Which are drawn. An editor draws none while a scene is worked on, or the one that is, whether it is up or not, with its
   * values as the game starts them.
   */
  showing: 'up' | 'none' | { readonly only: string } = 'up';
  calls: InterfaceCalls = { press: () => undefined, hud: () => undefined };

  constructor(
    private readonly renderer: RendererApi,
    source: AssetSource,
    report: (message: string) => void,
    options: { readonly pixel?: boolean } = {},
  ) {
    const painter = options.pixel === true ? null : createPagePainter();
    this.atlas = new GlyphAtlas(painter ?? createPixelPainter());
    this.store = new UiStore(this.atlas);
    this.files = new Files(this.store, source, report);
    this.displays = new Displays(this.files);
    this.hud = new HudDrawn(this.files);
  }

  /** What a device keeps of the screen at its edges, in CSS pixels: a notch, a round corner, the line one swipes home by. */
  setSafe(left: number, top: number, right: number, bottom: number): void {
    Object.assign(this.room.safe, { left, top, right, bottom });
  }

  private pass(name: 'over' | 'under' | 'world'): Pass {
    let one = this.passes.get(name);
    if (one === undefined) {
      const pass = createUiPass(this.store, {
        label: `interface ${name}`,
        inWorld: name === 'world',
        /* Said to read the picture so that it comes after an enlarged frame is enlarged, where the shader over it does too. */
        ...(name === 'under' ? { reads: ['colorSnapshot'] as const } : {}),
      });
      one = { pass, handle: this.renderer.registerPass(pass) };
      this.passes.set(name, one);
    }
    return one;
  }

  // ---------------------------------------------------------------- which are up

  private make(id: string, screen: ScreenData): Up {
    const { project } = this;
    const theme = project === null ? {} : themeOf(project, screen);
    const root = makePart(screen.root, [], { theme, files: this.files }, false);
    const made = new Made(id, screen, root, null);
    return {
      made,
      pointing: new Pointing(made, (one, part, value) => this.say(one, part, value)),
      leaving: false,
    };
  }

  private say(made: Made, part: Part, value: number | null): void {
    this.calls.press(pressWord(made.id, part.at, value, made.thing?.id ?? null), part.sound);
  }

  private readonly wanted: string[] = [];

  /** Make what came up, let go what went, and make again what is another one in the files. */
  private follow(play: Play): void {
    const { project } = play;
    const { showing } = this;
    const other =
      play !== this.play ||
      project.screens !== this.screens ||
      project.game !== this.themed ||
      play.screens.census !== this.census ||
      this.showingWas !== showing;
    if (!other) return;
    const renewed = project.screens !== this.screens || project.game !== this.themed;
    if (play !== this.play || renewed) this.displays.forget();
    this.hud.drawn = project.game.settings['hud'] === 'engine';
    if (play !== this.play) this.hud.open(play);
    [this.project, this.play, this.screens] = [project, play, project.screens];
    [this.themed, this.census, this.showingWas] = [project.game, play.screens.census, showing];
    const { wanted } = this;
    if (showing === 'up') play.screens.up(wanted);
    else {
      wanted.length = 0;
      if (showing !== 'none') wanted.push(showing.only);
    }
    const before = [...this.ups];
    this.ups.length = 0;
    for (const id of wanted) {
      const screen = project.screens[id];
      if (screen === undefined) continue;
      const at = before.findIndex((one) => one.made.id === id && !one.leaving);
      const known = at < 0 ? undefined : before[at];
      if (known !== undefined && known.made.screen === screen && !renewed) this.ups.push(known);
      else {
        const made = this.make(id, screen);
        /* The same one changed, by whoever edits it: it does not come in again. */
        if (known !== undefined) made.made.shown = known.made.shown;
        this.ups.push(made);
      }
      if (at >= 0) before.splice(at, 1);
    }
    /* What went is drawn over what stays until it is gone. */
    for (const one of before) {
      if (showing !== 'up' || renewed) continue;
      one.leaving = true;
      one.pointing.leave();
      this.ups.push(one);
    }
    this.revision += 1;
  }

  private showingWas: Interface['showing'] = 'none';

  // ---------------------------------------------------------------- a frame

  /** Bring everything up to date with the game, and lay out what has to be. Before anything of the frame is drawn. */
  update(play: Play, camera: Camera, alpha: number, dt: number): void {
    const { renderer, room } = this;
    this.follow(play);
    room.width = renderer.cssWidth;
    room.height = renderer.cssHeight;
    /* As the renderer sizes its canvas: the screen's own pixels, as many of them as this device is asked to fill. */
    const ratio = (globalThis as { devicePixelRatio?: number }).devicePixelRatio ?? 1;
    room.density = Math.min(ratio, renderer.quality.maxDevicePixelRatio) * renderer.resolutionScale;
    for (let i = this.ups.length - 1; i >= 0; i -= 1) {
      const one = this.ups[i] as Up;
      const { made } = one;
      const near = 1 - Math.exp(-dt * 22);
      made.shown += ((one.leaving ? 0 : 1) - made.shown) * near;
      if (!one.leaving && made.shown > 0.995) made.shown = 1;
      if (one.leaving && made.shown < 0.02) {
        this.ups.splice(i, 1);
        continue;
      }
      made.update(play, dt);
      if (made.lay(this.atlas, this.files.arrived, room)) this.revision += 1;
    }
    /* Letters of one that were asked for after the page was begun again are on it, and those of the others may not be. */
    for (let i = 0; i < this.ups.length; i += 1)
      (this.ups[i] as Up).made.lay(this.atlas, this.files.arrived, room);
    const shown = this.showing === 'up';
    if (shown && this.hud.update(play, this.atlas, this.files.arrived, room, dt))
      this.revision += 1;
    if (shown && this.hud.any)
      this.hud.hangLabels(play, camera, this.atlas, this.files.arrived, room);
    this.displays.update(play, shown || this.showing === 'none', camera, alpha, dt, this.atlas);
  }

  /** Those on things, in the world, among what can be seen through. `brightness` is what the scene is exposed by. */
  drawWorld(camera: Camera, brightness: number): void {
    if (!this.displays.any) return;
    const { pass, handle } = this.pass('world');
    pass.reset();
    pass.setCamera(camera.viewProjection);
    /* Less what the scene's curve takes of white: what shows something gives off light, and is not a page lit by the sun. */
    pass.gain = 1.5 / Math.max(0.05, brightness);
    this.displays.paint(this.painting(pass, 1));
    this.renderer.drawPass(handle);
  }

  /** Those that are under a shader over the whole picture, into the frame. Only where there is one. */
  drawUnder(brightness: number): void {
    this.under = true;
    this.paint('under', 1 / Math.max(0.05, brightness));
  }

  private under = false;

  /** The rest, over the finished frame. */
  drawOver(): void {
    this.paint('over', 1);
    this.under = false;
  }

  private readonly brush = {
    batch: null as unknown as UiPass['batch'],
    density: 1,
    focusWidth: 0,
    focusInk: inkOf('#ffffff'),
    focus: null as Part | null,
  };

  private painting(pass: UiPass, density: number): Painting {
    const { brush } = this;
    brush.batch = pass.batch;
    brush.density = density;
    brush.focus = null;
    return brush;
  }

  /** Whether one is drawn in this part of the frame: under a shader over the picture, or over all of it. */
  private here(made: Made, over: boolean): boolean {
    return (this.under && made.screen.under !== false) !== over;
  }

  private paint(name: 'over' | 'under', gain: number): void {
    const over = name === 'over';
    /* The HUD of a scene is under every screen, as the page has it under its menus. */
    const hud = this.showing === 'up' && this.hud.any && over !== this.under;
    let any = hud;
    for (let i = 0; i < this.ups.length; i += 1)
      any = this.here((this.ups[i] as Up).made, over) || any;
    if (!any) return;
    const { pass, handle } = this.pass(name);
    const { density, width, height } = this.room;
    const { menu } = this;
    pass.reset();
    pass.setScreen(width, height);
    pass.gain = gain;
    if (hud) this.hud.paint(this.painting(pass, density));
    for (let i = 0; i < this.ups.length; i += 1) {
      const { made } = this.ups[i] as Up;
      if (!this.here(made, over)) continue;
      const { scale } = made;
      const brush = this.painting(pass, density * scale);
      setUiPlane(brush.batch, 0, 0, 0, scale, 0, 0, 0, scale, 0);
      if (this.keyed && made.input.focused !== null && (menu === null || menu.made === made)) {
        const theme = this.themeFor(made);
        brush.focus = made.partOf(made.input.focused);
        brush.focusWidth = theme.width;
        brush.focusInk = theme.ink;
      }
      paintMade(made, brush, made.shown);
    }
    this.renderer.drawPass(handle);
  }

  private readonly rings = new WeakMap<
    Made,
    { readonly width: number; readonly ink: Float32Array }
  >();

  private themeFor(made: Made): { readonly width: number; readonly ink: Float32Array } {
    let known = this.rings.get(made);
    if (known === undefined) {
      const theme = this.project === null ? {} : themeOf(this.project, made.screen);
      known = { width: Number(theme['focusWidth'] ?? 3), ink: inkOf(theme['focus']) };
      this.rings.set(made, known);
    }
    return known;
  }

  // ---------------------------------------------------------------- what is pointed at

  /** The screen the keys and a controller are on: the one that holds the game, or null. */
  get menu(): Up | null {
    for (let i = this.ups.length - 1; i >= 0; i -= 1) {
      const one = this.ups[i] as Up;
      if (!one.leaving && one.made.screen.holds === true) return one;
    }
    return null;
  }

  /** The topmost that answers to a pointer at a place of the canvas, in CSS pixels. One that holds the game has all of it. */
  private upAt(x: number, y: number): Up | null {
    for (let i = this.ups.length - 1; i >= 0; i -= 1) {
      const one = this.ups[i] as Up;
      if (one.leaving) continue;
      const { scale, screen } = one.made;
      if (screen.holds === true || one.pointing.over(x / scale, y / scale)) return one;
    }
    return null;
  }

  private pointed: Up | null = null;

  /**
   * A pointer somewhere over the canvas. Answers whether it is this interface's and not the game's: something answers there,
   * or a screen that holds the game covers it. A press that began on one stays with it until it ends.
   */
  point(x: number, y: number, down: boolean, began: boolean): boolean {
    if (began) this.keyed = false;
    if (this.showing === 'up' && this.menu === null && this.hud.point(x, y, down, this.calls.hud))
      return true;
    const held = this.pointed;
    const one = held !== null && this.ups.includes(held) && !began ? held : this.upAt(x, y);
    if (held !== null && held !== one) held.pointing.leave();
    this.pointed = down ? one : null;
    if (one === null)
      return (
        this.play !== null &&
        this.displays.point(this.play, this.said, down, (made, part, value) =>
          this.say(made, part, value),
        )
      );
    one.pointing.point(x / one.made.scale, y / one.made.scale, down);
    return true;
  }

  /** The line from the eye through the pointer, for those that stand in the world. Null where nothing points. */
  private said: Ray | null = null;

  /** Say where the pointer leads into the world, before `point`. */
  aim(ray: Ray | null): void {
    this.said = ray;
  }

  leave(): void {
    for (const one of this.ups) one.pointing.leave();
    this.pointed = null;
  }

  wheel(x: number, y: number, dx: number, dy: number): boolean {
    const one = this.upAt(x, y);
    if (one === null) return false;
    const { scale, screen } = one.made;
    return (
      one.pointing.wheel(x / scale, y / scale, dx / scale, dy / scale) || screen.holds === true
    );
  }

  /** A key for the screen that holds the game. Answers whether there is one. Escape is `back`. */
  key(code: string, shift: boolean): boolean {
    const { menu, play } = this;
    if (menu === null || play === null) return false;
    this.keyed = true;
    menu.pointing.key(code, shift, (part) =>
      part.set === null ? 0 : numberNow(play, part.set.value, menu.made.thing),
    );
    return true;
  }

  /** Close the screen that holds the game, where Escape does. Answers whether there was one to ask. */
  back(): boolean {
    const { menu, play } = this;
    if (menu === null || play === null) return false;
    if (menu.made.screen.back !== false) play.screens.show(menu.made.id, false, play.me);
    return true;
  }

  /** Give it the pointer, the keys and the pads of the page it is on, and say it to a screen reader. */
  attach(about: Omit<HandsAbout, 'face'>): Attached {
    const hands = new ScreenHands({ ...about, face: this });
    // platform: browser default — what a canvas says is kept beside it, on the page it is on
    const reader = new ScreenReader(about.canvas.parentElement ?? document.body, this);
    return {
      frame: (play, dt) => {
        hands.frame(play, dt);
        reader.frame(dt);
      },
      dispose: () => {
        hands.dispose();
        reader.dispose();
      },
    };
  }

  /** What there is to read and to press, for a screen reader. What is in a button is said with it. */
  *read(): Generator<{ readonly made: Made; readonly part: Part }> {
    const walk = function* (part: Part): Generator<Part> {
      if (part.ui.hidden) return;
      yield part;
      if (!part.ui.interactive) for (const one of part.parts) yield* walk(one);
    };
    for (const { made, leaving } of this.ups)
      if (!leaving) for (const part of walk(made.root)) yield { made, part };
  }

  /** Press something as a screen reader does, which points at nothing. */
  press(made: Made, part: Part): void {
    if (part.holds && part.ui.interactive) this.say(made, part, null);
  }

  /** The screens as they were laid out last, for an editor that marks their parts. */
  get laid(): readonly Up[] {
    return this.ups;
  }

  /** The screen that stands on a thing, by the thing's id, or null where it has none that is near enough to be seen. */
  displayed(thing: string): Made | null {
    return this.displays.on(thing);
  }

  renew(path: string): void {
    this.files.renew(path);
  }

  dispose(): void {
    for (const { handle } of this.passes.values()) this.renderer.unregisterPass(handle);
    this.passes.clear();
    this.files.dispose();
    this.store.dispose();
  }
}
