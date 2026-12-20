/**
 * The things a scene has on its screen, its hints, what is said in it and the labels that hang in it, drawn by the engine: the
 * same items of the same file as `hud/overlay.ts` makes elements of, in the same places and the same sizes.
 *
 * They are made of a screen's own parts and differ in two things. Each is held to an edge at so many pixels from it, as its
 * file says, where a screen has no coordinates; and they keep their size whatever the screen is, as they do on a page.
 */
import { setUiPlane } from '@driftengine/ui2d/interface';
import type { Camera } from '@driftengine/core';
import type { GlyphAtlas } from '@driftengine/ui2d/interface';
import { filled } from '../project/fields.ts';
import { hudKind } from '../project/hudTable.ts';
import { THEME } from '../project/screenTable.ts';
import type { ComponentData, FieldValue, ScreenNode } from '../project/types.ts';
import type { Play } from '../runtime/play.ts';
import type { Seat } from '../runtime/seats.ts';
import type { Thing } from '../runtime/thing.ts';
import { filledWords } from '../runtime/rules.ts';
import type { Files } from './files.ts';
import { Made } from './made.ts';
import type { Room } from './made.ts';
import { paintMade } from './paint.ts';
import type { Painting } from './paint.ts';
import { blankPart, hang, makePart, textLook } from './parts.ts';
import type { Making, Part } from './parts.ts';
import { Pointing } from './pointing.ts';
import { wordsOf } from './words.ts';
import { faceOf, inkOf } from './style.ts';

/** What is behind words that are on a plate, as the page has it. */
const PLATE = '#0b0d12';
const DARK = '#14110a';

/** Somebody on a list of who plays, as they were when it was last written. */
interface Listed {
  readonly seat: Seat;
  readonly name: string;
  readonly value: number;
}

interface Item {
  readonly id: string;
  /** Its bar, where it is one, which is made shorter where half the screen is. */
  readonly bar: Part | null;
  /** Where it is a list of who plays, who was on it. */
  listed: readonly Listed[] | null;
  readonly at: string;
  readonly made: Made;
  readonly pointing: Pointing | null;
  readonly data: ComponentData;
  x: number;
  y: number;
  shown: boolean;
  /** The number of a counter, which swells as it changes, and how long ago that was. */
  count: Part | null;
  said: string;
  swollen: number;
}

/** Words over a place in the world, as they were last made. */
interface Label {
  readonly item: Item;
  readonly words: string;
  readonly size: number;
  readonly color: string;
  seen: boolean;
}

const word = (data: ComponentData, name: string): string =>
  typeof data[name] === 'string' ? data[name] : '';
const number = (data: ComponentData, name: string): number => Number(data[name] ?? 0);

/** Letters as large as they were asked to be, and no larger than the screen has room for, as the page has it. */
const sized = (points: number, width: number): number =>
  points <= 28 ? points : Math.min(points, Math.max(28, (points / 8.4) * (width / 100)));

const padded = (part: Part, down: number, across: number): void => {
  const { ui } = part;
  ui.paddingTop = ui.paddingBottom = down;
  ui.paddingLeft = ui.paddingRight = across;
};

/** Where a press goes: the message a button says, and the input it stands for. */
export type HudPress = (message: string, action: string) => void;

export class HudDrawn {
  private readonly items: Item[] = [];
  private on = false;
  private census = -1;
  private play: Play | null = null;
  private width = 0;
  private theme: ComponentData = {};
  private press: HudPress = () => undefined;
  private talk: {
    readonly item: Item;
    /** The mark that says a press goes on, in the corner of it. */
    readonly more: Part | null;
    left: number;
    readonly waits: boolean;
  } | null = null;
  /** How much of each side of the bottom of the screen is under somebody's thumbs, in CSS pixels. */
  sides = 0;
  private hint: Item | null = null;
  private hinted = '';
  private readonly labels = new Map<string, Label>();

  constructor(private readonly files: Files) {}

  /** Whether the game has its HUD drawn by the engine. */
  set drawn(on: boolean) {
    if (on !== this.on) this.forget();
    this.on = on;
  }

  get drawn(): boolean {
    return this.on;
  }

  get any(): boolean {
    return this.on && this.play !== null;
  }

  private forget(): void {
    this.items.length = 0;
    this.labels.clear();
    this.talk = null;
    this.hint = null;
    this.hinted = '';
  }

  /** Another scene, or the same from its start: its own things, and nothing of the last one's. */
  open(play: Play): void {
    this.forget();
    this.play = play;
    if (!this.on) return;
    this.theme = {};
    for (const one of THEME.fields) this.theme[one.name] = one.default;
    const accent = play.project.game.settings['accent'];
    if (typeof accent === 'string') this.theme['accent'] = accent;
    this.build(play);
  }

  private build(play: Play): void {
    this.census = -1;
    this.items.length = 0;
    for (const [id, item] of Object.entries(play.scene.hud)) {
      const kind = hudKind(item.type);
      if (kind !== undefined) this.items.push(this.itemOf(id, item.type, filled(kind, item)));
    }
  }

  /** One of the scene's own by its id, and where it stands, in CSS pixels. */
  item(id: string): Readonly<Item> | null {
    return this.items.find((one) => one.id === id) ?? null;
  }

  private making(data: ComponentData): Making {
    const theme = { ...this.theme, face: data['face'] ?? 'plain', font: data['font'] ?? null };
    return { theme, files: this.files };
  }

  private made(id: string, at: string, root: Part, data: ComponentData, pressed = false): Item {
    const made = new Made(id, { name: id, scales: 'none', root: root.node }, root, null);
    made.shown = 1;
    return {
      id,
      bar: made.all.find((part) => part.bar !== null) ?? null,
      listed: data['least'] === undefined ? null : [],
      at,
      made,
      pointing: pressed
        ? new Pointing(made, () => this.press(word(data, 'message'), word(data, 'action')))
        : null,
      data,
      x: 0,
      y: 0,
      shown: true,
      count: null,
      said: '',
      swollen: 0,
    };
  }

  private words(
    text: string,
    size: number,
    weight: number,
    color: FieldValue | undefined,
    making: Making,
    at: string,
    edge: boolean,
    line = 1.15,
  ): Part {
    const part = blankPart('text', { type: 'text', width: 'fit' }, [], false);
    const align = at.endsWith('right') ? 1 : ['top', 'middle', 'bottom'].includes(at) ? 0.5 : 0;
    const face = faceOf(making.theme['face'], making.theme['font'], weight, (file) =>
      this.files.family(file),
    );
    part.text = textLook(text, size, face, inkOf(color), align, edge, line);
    return part;
  }

  private plate(opacity: number, radius: number, children: readonly Part[]): Part {
    const node: ScreenNode = {
      type: 'panel',
      width: 'fit',
      color: PLATE,
      opacity,
      radius,
      lineWidth: 0,
      lifted: false,
      padding: 0,
      gap: 0,
    };
    const part = makePart(node, [], { theme: this.theme, files: this.files }, true);
    for (const child of children) hang(part, child);
    return part;
  }

  private itemOf(id: string, type: string, data: ComponentData): Item {
    const making = this.making(data);
    const at = type === 'cross' ? 'middle' : word(data, 'at');
    const size = sized(number(data, 'size'), this.width);
    const color = data['color'];
    switch (type) {
      case 'bar': {
        const bar = makePart(
          {
            type: 'bar',
            value: word(data, 'value'),
            most: number(data, 'most'),
            width: number(data, 'width'),
            height: number(data, 'height'),
            color: word(data, 'color'),
            back: PLATE,
            flip: data['flip'] === true,
            trail: data['trail'] === true,
          },
          [],
          making,
          true,
        );
        if (bar.bar !== null) {
          bar.bar.back[3] = 0.69;
          bar.bar.line = Float32Array.of(1, 1, 1, 0.18);
          bar.bar.lineWidth = 1.5;
        }
        const label = word(data, 'label');
        if (label === '') return this.made(id, at, bar, data);
        const root = makePart({ type: 'column', gap: 4 }, [], making, false);
        root.ui.align = data['flip'] === true ? 'end' : 'start';
        hang(root, this.words(label, 13, 600, '#ffffff', making, 'top-left', true, 1.2));
        hang(root, bar);
        return this.made(id, at, root, data);
      }
      case 'counter': {
        const root = makePart({ type: 'row', gap: size * 0.35 }, [], making, false);
        const icon = word(data, 'icon');
        hang(
          root,
          icon === ''
            ? this.words(word(data, 'sign'), size, 700, this.theme['accent'], making, '', true)
            : makePart(
                { type: 'picture', file: icon, width: 'fit', height: size * 1.1 },
                [],
                making,
                true,
              ),
        );
        const count = this.words(`{${word(data, 'value')}}`, size, 700, color, making, '', true);
        hang(root, count);
        const made = this.made(id, at, root, data);
        made.count = count;
        return made;
      }
      case 'button': {
        const ink = word(data, 'color');
        const node: ScreenNode = {
          type: 'button',
          text: word(data, 'text'),
          look: 'main',
          color: ink,
          padding: size * 0.6,
        };
        const theme = { ...making.theme, text: size, onAccent: DARK, radius: 15 };
        const root = makePart(node, [], { theme, files: this.files }, true);
        padded(root, size * 0.6, size * 1.2);
        if (root.box !== null) root.box.lifted = true;
        return this.made(id, at, root, data, true);
      }
      case 'picture':
        return this.made(
          id,
          at,
          makePart(
            {
              type: 'picture',
              file: word(data, 'file'),
              width: number(data, 'width'),
              opacity: number(data, 'opacity'),
            },
            [],
            making,
            true,
          ),
          data,
        );
      case 'players': {
        const plate = data['panel'] === true;
        const root = plate
          ? this.plate(0.72, 10, [])
          : makePart({ type: 'column', gap: 0 }, [], making, false);
        if (plate) padded(root, size * 0.45, size * 0.7);
        return this.made(id, at, root, data);
      }
      case 'cross':
        return this.made(id, at, this.cross(data), data);
      default: {
        const plate = data['panel'] === true;
        const text = this.words(
          word(data, 'text'),
          size,
          data['bold'] === true ? 700 : 500,
          color,
          making,
          at,
          !plate,
        );
        if (!plate) return this.made(id, at, text, data);
        const root = this.plate(0.72, 10, [text]);
        padded(root, size * 0.45, size * 0.7);
        return this.made(id, at, root, data);
      }
    }
  }

  private cross(data: ComponentData): Part {
    const size = number(data, 'size');
    const ink = inkOf(data['color']);
    const mark = (w: number, h: number, radius: number, hollow = false): Part => {
      const part = blankPart('mark', { type: 'spacer' }, [], false);
      [part.ui.width, part.ui.height] = [w, h];
      part.box = {
        ink,
        hovered: ink,
        pressed: ink,
        opacity: hollow ? 0 : 1,
        radius,
        line: ink,
        lineWidth: hollow ? 2 : 0,
        lifted: false,
        picture: null,
      };
      return part;
    };
    const kind = word(data, 'kind');
    if (kind !== 'cross') return mark(size, size, size / 2, kind === 'ring');
    const root = blankPart('mark', { type: 'spacer' }, [], false);
    [root.ui.width, root.ui.height] = [size, size];
    for (const one of [mark(2, size, 0), mark(size, 2, 0)]) {
      one.ui.absolute = true;
      one.ui.x = (size - Number(one.ui.width)) / 2;
      one.ui.y = (size - Number(one.ui.height)) / 2;
      hang(root, one);
    }
    return root;
  }

  // ---------------------------------------------------------------- what is said

  /** Words at the bottom of the screen. Zero seconds waits for a press. */
  say(text: string, who: string, seconds: number): void {
    const making = this.making({});
    const waits = seconds <= 0;
    const root = this.plate(0.88, 14, []);
    padded(root, 16, 22);
    root.ui.align = 'stretch';
    if (root.box !== null) root.box.lifted = true;
    if (who !== '') {
      const name = this.words(who, 14, 700, this.theme['accent'], making, '', false, 1.6);
      hang(root, name);
    }
    hang(root, this.words(text, 19, 500, '#ffffff', making, '', false, 1.45));
    const more = waits ? this.words('▾', 16, 500, '#ffffff', making, '', false, 1) : null;
    if (more !== null) {
      more.ui.absolute = true;
      hang(root, more);
    }
    this.talk = {
      more,
      item: this.made('(said)', 'bottom', root, {}),
      left: waits ? Number.POSITIVE_INFINITY : seconds,
      waits,
    };
  }

  /** Whether a press is for the words on the screen, which it then puts away. */
  dismiss(): boolean {
    if (this.talk?.waits !== true) return false;
    this.talk = null;
    return true;
  }

  // ---------------------------------------------------------------- a frame

  /** Bring it up to date. Answers whether what there is to read changed. */
  update(play: Play, atlas: GlyphAtlas, arrived: number, room: Room, dt: number): boolean {
    if (!this.on) return false;
    /* Sizes go by the width of the screen, so another width is other sizes. */
    if (room.width !== this.width) {
      this.width = room.width;
      this.build(play);
    }
    let other = false;
    for (let i = 0; i < this.items.length; i += 1) {
      const one = this.items[i] as Item;
      if (play.screens.census !== this.census) {
        const shown = play.screens.isUp(one.id);
        if (shown !== one.shown) other = true;
        one.shown = shown;
      }
      if (!one.shown) continue;
      if (one.listed !== null && this.othersIn(play, one, one.listed)) this.list(play, one);
      other = this.lay(one, play, atlas, arrived, room, dt) || other;
      const { count } = one;
      if (count?.text == null) continue;
      if (count.text.words.text !== one.said) {
        if (one.said !== '') one.swollen = 0.22;
        one.said = count.text.words.text;
      }
      one.swollen = Math.max(0, one.swollen - dt);
      const t = 1 - one.swollen / 0.22;
      count.text.swell = one.swollen <= 0 ? 1 : 1 + 0.28 * (t < 0.4 ? t / 0.4 : (1 - t) / 0.6);
    }
    this.census = play.screens.census;
    const hint = play.over === null ? play.rules.hint : '';
    if (hint !== this.hinted) {
      this.hinted = hint;
      this.hint = hint === '' ? null : this.hintOf(hint);
      other = true;
    }
    if (this.hint !== null) this.lay(this.hint, play, atlas, arrived, room, dt);
    if (this.talk !== null) {
      this.talk.left -= dt;
      if (this.talk.left <= 0) {
        this.talk = null;
        other = true;
      } else {
        const { item } = this.talk;
        /* Between the stick and the buttons of a touch screen, which are the page's and lie over the canvas. */
        item.made.root.ui.width = Math.min(680, room.width - 32 - this.sides * 2);
        const { more } = this.talk;
        if (more !== null) {
          const { rect } = item.made.root.ui;
          const [x, y] = [rect.w - 44 - 8, rect.h - 32 - 10];
          if (more.ui.x !== x || more.ui.y !== y) item.made.moved();
          [more.ui.x, more.ui.y] = [x, y];
        }
        other = this.lay(item, play, atlas, arrived, room, dt) || other;
      }
    }
    return other;
  }

  private hintOf(hint: string): Item {
    const text = this.words(hint, 16, 650, '#ffffff', this.making({}), 'middle', false, 1.35);
    const root = this.plate(0.8, 10, [text]);
    padded(root, 8, 16);
    return this.made('(hint)', 'bottom', root, {});
  }

  /** Whether a list of who plays says something else than it did: somebody came, or a number is another one. */
  private othersIn(play: Play, one: Item, was: readonly Listed[]): boolean {
    if (was.length !== play.seats.length || one.made.root.parts.length === 0) return true;
    const value = word(one.data, 'value');
    for (let i = 0; i < was.length; i += 1) {
      const { seat, name, value: before } = was[i] as Listed;
      if (seat.name !== name || play.number(value, seat) !== before || !play.seats.includes(seat))
        return true;
    }
    return false;
  }

  private list(play: Play, one: Item): void {
    const value = word(one.data, 'value');
    const side = one.data['least'] === true ? 1 : -1;
    const seats = [...play.seats].sort(
      (a, b) => (play.number(value, a) - play.number(value, b)) * side || a.id - b.id,
    );
    one.listed = seats.map((seat) => ({ seat, name: seat.name, value: play.number(value, seat) }));
    const { root } = one.made;
    root.parts.length = root.ui.children.length = 0;
    const making = this.making(one.data);
    const size = sized(number(one.data, 'size'), this.width);
    const edge = one.data['panel'] !== true;
    const title = word(one.data, 'title');
    if (title !== '') {
      const head = this.words(title, size, 700, one.data['color'], making, one.at, edge, 1.4);
      head.ui.width = size * 9;
      hang(root, head);
    }
    const row = (seat: Seat): Part => {
      const mine = seat === play.me;
      const ink = mine ? this.theme['accent'] : one.data['color'];
      const made = makePart({ type: 'row', width: size * 9, justify: 'between' }, [], making, true);
      const weight = mine ? 700 : 500;
      hang(made, this.words(seat.name || 'You', size, weight, ink, making, '', edge, 1.4));
      const held = filledWords(play, `{${value}}`, seat);
      hang(made, this.words(held, size, weight, ink, making, '', edge, 1.4));
      return made;
    };
    for (const seat of seats) hang(root, row(seat));
    one.made.again();
  }

  private lay(
    one: Item,
    play: Play,
    atlas: GlyphAtlas,
    arrived: number,
    room: Room,
    dt: number,
  ): boolean {
    const { made, at, data } = one;
    made.update(play, dt);
    const x = number(data, 'x');
    const y = number(data, 'y');
    const corner = at.includes('-');
    made.longest = room.width - 24;
    if (one.bar !== null && corner)
      one.bar.ui.width = Math.min(number(data, 'width'), room.width / 2 - x - 34);
    const other = made.layFree(atlas, arrived, room);
    const { w, h } = made.root.ui.rect;
    const { safe, width, height } = room;
    const left = at.endsWith('left');
    const right = at.endsWith('right');
    const top = at.startsWith('top');
    const bottom = at.startsWith('bottom');
    const down = one.id === '(hint)' ? height * 0.22 : one.id === '(said)' ? 28 : y;
    const aside = one.id.startsWith('(') || one.data['kind'] !== undefined ? 24 : x;
    one.x = left
      ? Math.max(aside, safe.left)
      : right
        ? width - w - Math.max(aside, safe.right)
        : (width - w) / 2 + aside - 24;
    one.y = top
      ? Math.max(down, safe.top)
      : bottom
        ? height - h - Math.max(down, safe.bottom)
        : (height - h) / 2 + (one.data['kind'] === undefined ? down - 24 : 0);
    return other;
  }

  // ---------------------------------------------------------------- labels in the world

  private readonly spot: [number, number] = [0, 0];

  /** What hangs over things, at the places they are seen at. */
  hangLabels(play: Play, camera: Camera, atlas: GlyphAtlas, arrived: number, room: Room): void {
    if (!this.on) return;
    for (const one of this.labels.values()) one.seen = false;
    const things = play.having('label');
    for (let i = 0; i < things.length; i += 1) {
      const thing = things[i] as Thing;
      if (!thing.shown) continue;
      const m = thing.drawn;
      const far =
        ((m[12] as number) - (camera.position[0] as number)) ** 2 +
        ((m[13] as number) - (camera.position[1] as number)) ** 2 +
        ((m[14] as number) - (camera.position[2] as number)) ** 2;
      if (far > thing.number('label', 'range') ** 2) continue;
      let one = this.labels.get(thing.id);
      const words = thing.text('label', 'text');
      const size = thing.number('label', 'size');
      const color = thing.text('label', 'color');
      if (one?.words !== words || one.size !== size || one.color !== color)
        one = this.label(thing.id, words, size, color, false);
      this.put(one, play, camera, m, 0, atlas, arrived, room);
    }
    if (play.online?.names === true && play.seats.length > 1)
      for (const seat of play.seats) {
        const { thing } = seat;
        if (seat === play.me || thing === null || !thing.shown) continue;
        const half = play.solids.outline(thing);
        const over = (half?.offset[1] ?? 0) + (half?.half[1] ?? 0.9) + 0.25;
        const key = `(seat ${seat.id})`;
        let one = this.labels.get(key);
        if (one?.words !== seat.name) one = this.label(key, seat.name, 13, '#ffffff', true);
        this.put(one, play, camera, thing.drawn, over, atlas, arrived, room);
      }
    if (this.labels.size > things.length + play.seats.length)
      for (const [key, one] of this.labels)
        if (!one.seen && play.find(key) === undefined) this.labels.delete(key);
  }

  private label(key: string, words: string, size: number, color: string, plate: boolean): Label {
    const text = this.words(words, size, 650, color, this.making({}), 'middle', !plate, 1.35);
    const root = plate ? this.plate(0.6, 999, [text]) : text;
    if (plate) padded(root, 1.5, 8);
    const one: Label = {
      item: this.made(key, 'label', root, {}),
      words,
      size,
      color,
      seen: false,
    };
    one.item.made.longest = 320;
    this.labels.set(key, one);
    return one;
  }

  private put(
    one: Label,
    play: Play,
    camera: Camera,
    at: Float32Array,
    over: number,
    atlas: GlyphAtlas,
    arrived: number,
    room: Room,
  ): void {
    const { spot } = this;
    const [x, z] = [at[12] as number, at[14] as number];
    if (!camera.project(spot, x, (at[13] as number) + over, z, room.width, room.height)) return;
    one.seen = true;
    const { item } = one;
    item.made.update(play, 0);
    item.made.layFree(atlas, arrived, room);
    const { w, h } = item.made.root.ui.rect;
    item.x = spot[0] - w / 2;
    item.y = spot[1] - h;
  }

  paint(to: Painting): void {
    for (const one of this.labels.values()) if (one.seen) this.paintOne(one.item, to);
    for (let i = 0; i < this.items.length; i += 1) {
      const one = this.items[i] as Item;
      if (one.shown) this.paintOne(one, to);
    }
    if (this.hint !== null) this.paintOne(this.hint, to);
    if (this.talk !== null) this.paintOne(this.talk.item, to);
  }

  private paintOne(one: Item, to: Painting): void {
    /* On a whole pixel of the device, as a page puts an element. */
    const x = Math.round(one.x * to.density) / to.density;
    const y = Math.round(one.y * to.density) / to.density;
    setUiPlane(to.batch, x, y, 0, 1, 0, 0, 0, 1, 0);
    paintMade(one.made, to, 1);
  }

  // ---------------------------------------------------------------- what is pressed

  private pointed: Item | null = null;

  point(x: number, y: number, down: boolean, press: HudPress): boolean {
    if (!this.on) return false;
    this.press = press;
    let found: Item | null = null;
    for (const one of this.items)
      if (one.pointing !== null && one.shown && one.pointing.over(x - one.x, y - one.y))
        found = one;
    const one = this.pointed !== null && down ? this.pointed : found;
    if (this.pointed !== null && this.pointed !== one) this.pointed.pointing?.leave();
    this.pointed = one;
    if (one === null) return false;
    one.pointing?.point(x - one.x, y - one.y, down);
    return true;
  }

  /** What it says, for a screen reader: the words of each item that is shown, and which of them are pressed. */
  *read(): Generator<{ readonly words: string; readonly press: (() => void) | null }> {
    if (!this.on) return;
    for (const one of this.items) {
      if (!one.shown) continue;
      const words = wordsOf(one.made.root);
      const { data } = one;
      if (words !== '')
        yield {
          words,
          press:
            one.pointing === null
              ? null
              : () => this.press(word(data, 'message'), word(data, 'action')),
        };
    }
    for (const one of [this.hint, this.talk?.item ?? null])
      if (one !== null) yield { words: wordsOf(one.made.root), press: null };
  }
}
