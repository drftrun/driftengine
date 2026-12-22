/**
 * What is drawn over the picture: the scene's own words, bars and buttons, the labels that hang in the world, and the
 * screens every game has, to start, to pause and to end.
 *
 * **Elements of the page and not pixels of the canvas**, so letters are sharp at any size, a button is a button to a
 * screen reader and to a thumb, and a game in another alphabet needs no font file. It lives in a shadow root, where
 * nothing of the page it is put in can reach it.
 */
import type { Crowd, MatchKind } from '@driftengine/network';
import type { ScreenAsked } from '../code/contract.ts';
import type { StageChoice } from '../project/stages.ts';
import type { HudItem, ProjectData, SceneData } from '../project/types.ts';
import { hudKind } from '../project/hudTable.ts';
import { inputsOf, keyName } from '../project/inputs.ts';
import { actionsUsed } from '../project/references.ts';
import { filled } from '../project/fields.ts';
import type { ComponentData } from '../project/types.ts';
import { filledWords } from '../runtime/rules.ts';
import type { Play } from '../runtime/play.ts';
import { HUD_CSS } from './style.ts';
import { SETTINGS } from '../project/worldTable.ts';
import { wordsOf } from '../project/wordsTable.ts';
import { nextDetail } from '../quality.ts';
import type { Detail } from '../quality.ts';

type Place = (x: number, y: number, z: number) => readonly [number, number] | null;

/** The word each choice of detail is said in. */
const DETAIL_WORDS: Readonly<Record<Detail, string>> = {
  auto: 'wordDetailAuto',
  low: 'wordDetailLow',
  medium: 'wordDetailMedium',
  high: 'wordDetailHigh',
  extra: 'wordDetailExtra',
};
export interface OverlayCalls {
  /** A button on the screen was pressed: the message it says, and the input it stands for. */
  readonly press: (message: string, action: string) => void;
  readonly start: () => void;
  readonly resume: () => void;
  readonly again: () => void;
  readonly next: () => void;
  readonly mute: (muted: boolean) => void;
  /** The player chose how finely the game is drawn. Absent where the game's renderer is not the player's to change. */
  readonly detail?: (detail: Detail) => void;
  /** Address of an asset for an `<img>`, or null while it loads. */
  readonly image: (path: string) => string | null;
  /** Choose another stage. Absent where a game has none to choose between. */
  readonly stages?: () => void;
  /** The first screen of a game for several has opened where somebody can be found, or has gone. */
  readonly door?: (open: boolean) => void;
  /** The game's own code may draw a screen itself. Answers whether it did. */
  readonly own?: (asked: ScreenAsked) => boolean;
  /** And takes its own away again. */
  readonly ownGone?: () => void;
  /** Make a room, go into one, and go out of it. Absent where there are no rooms. */
  readonly rooms?: {
    readonly make: (name: string) => void;
    readonly join: (name: string, code: string) => void;
    readonly leave: () => void;
    /** Copy the way into a room, for sending it to somebody. */
    readonly copy: (code: string) => void;
    /** Find somebody to play with, for each kind of match this game has here. */
    readonly find: Partial<Record<MatchKind, (name: string) => void>>;
  };
}

/** Who is in a room, as its screen shows them. */
export interface RoomShown {
  readonly code: string;
  readonly people: readonly { readonly id: number; readonly name: string; readonly me: boolean }[];
  /** The one who begins, by name, or null where that is whoever looks. */
  readonly host: string | null;
  readonly most: number;
  /** Whether there is a way to everybody yet. */
  readonly ready: boolean;
}

interface Shown {
  readonly item: ComponentData & HudItem;
  readonly element: HTMLElement;
  said: string;
  visible: boolean;
}

const make = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = '',
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== '') element.textContent = text;
  return element;
};

/** Letters as large as they were asked to be, and no larger than the screen has room for: a title on a phone still fits. */
/** `#rrggbb` at an opacity, as CSS. Anything else is black at it. */
const seen = (color: unknown, opacity: number): string => {
  const hex = typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : '#000000';
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255);
  return `${hex}${alpha.toString(16).padStart(2, '0')}`;
};

const sized = (points: number): string =>
  points <= 28 ? `${points}px` : `min(${points}px, max(28px, ${(points / 8.4).toFixed(1)}cqw))`;

export class HudOverlay {
  readonly host: HTMLElement;
  private readonly root: ShadowRoot;
  private readonly layer: HTMLElement;
  private readonly labels: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly talk: HTMLElement;
  private readonly notices: HTMLElement;
  private readonly shade: HTMLElement;
  private readonly card: HTMLElement;
  private readonly edition: HTMLElement;
  private readonly items = new Map<string, Shown>();
  private readonly labelOf = new Map<string, { readonly element: HTMLElement; said: string }>();
  private talkLeft = 0;
  private talkWaits = false;
  private muted = false;
  /** How finely the game is drawn now, as the pause screen says it. */
  private detail: Detail = 'auto';
  /** Each word the game says by itself, as its settings have it. */
  readonly word: ReturnType<typeof wordsOf>;
  /** How its menus look, every setting filled in. */
  private readonly look: ComponentData;
  /** The scene's own things, its labels, its hints and what is said are the engine's to draw, and none of them is made here. */
  private readonly drawn: boolean;
  /** Fonts of the game's own by their file: the family once it is ready, and '' while it is read. */
  private readonly families = new Map<string, string>();

  constructor(
    parent: HTMLElement,
    private readonly project: ProjectData,
    private readonly calls: OverlayCalls,
  ) {
    this.host = document.createElement('div');
    this.host.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden';
    this.root = this.host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = HUD_CSS;
    this.layer = make('div', 'layer');
    this.labels = make('div', 'labels');
    this.labels.setAttribute('aria-hidden', 'true');
    this.hint = make('div', 'hint');
    this.hint.setAttribute('role', 'status');
    this.talk = make('div', 'talk');
    this.talk.setAttribute('role', 'status');
    this.notices = make('div', 'notices');
    this.notices.setAttribute('role', 'status');
    this.shade = make('div', 'shade');
    this.card = make('div', 'card');
    this.card.setAttribute('role', 'dialog');
    this.edition = make('p', 'version');
    this.shade.append(this.card, this.edition);
    this.shade.hidden = true;
    this.hint.hidden = true;
    this.talk.hidden = true;
    this.drawn = project.game.settings['hud'] === 'engine';
    const accent = project.game.settings['accent'];
    if (typeof accent === 'string') this.host.style.setProperty('--accent', accent);
    this.word = wordsOf(project.game.settings);
    const look = (this.look = filled(SETTINGS, project.game.settings));
    const set = (name: string, value: string): void => this.host.style.setProperty(name, value);
    set('--menu-ink', typeof look['menuInk'] === 'string' ? look['menuInk'] : '#ffffff');
    const dim = Number(look['menuDim']);
    set('--shade-near', seen(look['menuShade'], dim * 0.66));
    set('--shade-far', seen(look['menuShade'], Math.min(1, dim * 1.09)));
    set('--touch-size', String(Number(look['touchSize']) || 1));
    set('--touch-opacity', String(Number(look['touchOpacity']) || 0.9));
    set('--logo-width', `${Number(look['logoWidth']) || 420}px`);
    if (look['touchSide'] === 'right') this.layer.classList.add('stick-right');
    this.shade.classList.add(`face-${String(look['menuFace'])}`);
    const menuFont = look['menuFont'];
    if (look['menuFace'] === 'own' && typeof menuFont === 'string')
      this.useFont(menuFont, (family) => (this.shade.style.fontFamily = family));
    const behind = look['menuPicture'];
    if (typeof behind === 'string' && behind !== '')
      this.whenRead(behind, (address) => set('--menu-picture', `url("${address}")`));
    /* Asked for now, so that it is there by the time the first screen is. */
    if (typeof look['logo'] === 'string') this.calls.image(look['logo']);
    this.root.append(
      style,
      this.edges,
      this.labels,
      this.layer,
      this.hint,
      this.talk,
      this.shade,
      this.notices,
    );
    parent.append(this.host);
  }

  /** Where the touch buttons are put, under the screens that stop the game. */
  get touchRoot(): HTMLElement {
    return this.layer;
  }

  /** Make the things a scene shows on the screen, and forget the last scene's. */
  open(scene: SceneData): void {
    for (const { element } of this.items.values()) element.remove();
    this.items.clear();
    for (const { element } of this.labelOf.values()) element.remove();
    this.labelOf.clear();
    this.talk.hidden = true;
    this.talkLeft = 0;
    if (this.drawn) return;
    for (const [id, item] of Object.entries(scene.hud)) {
      const kind = hudKind(item.type);
      if (kind === undefined) continue;
      const whole = { ...filled(kind, item), type: item.type } as ComponentData & HudItem;
      const element = this.build(whole);
      element.dataset['id'] = id;
      this.layer.append(element);
      this.items.set(id, {
        item: whole,
        element,
        said: '\u0000',
        visible: whole['shown'] !== false,
      });
    }
  }

  private build(item: ComponentData & HudItem): HTMLElement {
    const text = (name: string): string =>
      typeof item[name] === 'string' ? (item[name] as string) : '';
    const element =
      item.type === 'button'
        ? make('button', 'item button', text('text'))
        : make('div', `item ${item.type}`);
    if (item.type === 'cross') {
      element.classList.add(text('kind'), 'at-middle');
      element.style.setProperty('--size', `${Number(item['size'])}px`);
      element.style.color = text('color');
      return element;
    }
    element.classList.add(`at-${text('at')}`);
    element.style.setProperty('--x', `${Number(item['x'])}px`);
    element.style.setProperty('--y', `${Number(item['y'])}px`);
    if (item['size'] !== undefined) element.style.fontSize = sized(Number(item['size']));
    if (item.type === 'button') {
      element.style.setProperty('--paint', text('color'));
      element.addEventListener('click', () => this.calls.press(text('message'), text('action')));
    } else if (item.type === 'bar') {
      element.style.width = `${Number(item['width'])}px`;
      element.style.setProperty('--tall', `${Number(item['height'])}px`);
      element.style.setProperty('--paint', text('color'));
      if (text('label') !== '') element.append(make('span', 'name', text('label')));
      const track = make('div', 'track');
      if (item['trail'] === true) track.append(make('div', 'trail'));
      track.append(make('div', 'full'));
      if (item['flip'] === true) element.classList.add('flip');
      element.append(track);
      element.setAttribute('role', 'meter');
      element.setAttribute('aria-label', text('label') || text('value'));
    } else if (item.type === 'players') {
      element.style.color = text('color');
      if (item['panel'] === true) element.classList.add('panel');
      if (text('title') !== '') element.append(make('b', '', text('title')));
      element.append(make('ol', ''));
    } else if (item.type === 'picture') {
      const image = make('img', '');
      image.alt = '';
      image.style.width = `${Number(item['width'])}px`;
      image.style.opacity = String(item['opacity']);
      element.append(image);
    } else {
      element.style.color = text('color');
      if (item.type === 'counter') {
        element.append(
          text('icon') === '' ? make('span', 'sign', text('sign')) : make('img', 'icon'),
          make('span', 'count'),
        );
      } else {
        if (item['bold'] === true) element.classList.add('bold');
        if (item['panel'] === true) element.classList.add('panel');
      }
    }
    if (item.type !== 'picture' && item.type !== 'bar') this.faceOf(element, item);
    return element;
  }

  /** The letters a thing on the screen asked for: one of ours by a class, or a font of the game's own once it is read. */
  private faceOf(element: HTMLElement, item: ComponentData): void {
    const face = typeof item['face'] === 'string' ? item['face'] : 'plain';
    element.classList.add(`face-${face}`);
    if (face === 'own' && typeof item['font'] === 'string')
      this.useFont(item['font'], (family) => (element.style.fontFamily = family));
  }

  /** A file of the game, once the player has read it. Asked again for a few seconds, and then left. */
  private whenRead(path: string, then: (address: string) => void, tries = 100): void {
    const address = this.calls.image(path);
    if (address !== null) return then(address);
    if (tries > 0) setTimeout(() => this.whenRead(path, then, tries - 1), 60);
  }

  /** A font of the game's own, as the letters of whatever asks for it once it is ready. One that cannot be read is left. */
  private useFont(path: string, apply: (family: string) => void): void {
    const known = this.families.get(path);
    if (known !== undefined && known !== '') return apply(known);
    this.whenRead(path, (address) => {
      const now = this.families.get(path);
      if (now !== undefined && now !== '') return apply(now);
      const family = `game-font-${[...this.families.keys()].indexOf(path) + 1 || this.families.size + 1}`;
      this.families.set(path, '');
      const face = new FontFace(family, `url("${address}")`);
      face.load().then(
        (ready) => {
          document.fonts.add(ready);
          const stack = `"${family}", system-ui, sans-serif`;
          this.families.set(path, stack);
          apply(stack);
        },
        () => this.families.delete(path),
      );
    });
  }

  show(id: string, shown: boolean): void {
    const one = this.items.get(id);
    if (one !== undefined) one.visible = shown;
  }

  /** Words at the bottom of the screen. Zero seconds waits for a press. */
  say(text: string, who: string, seconds: number): void {
    /* Said from the menu itself, which what was said before it waits behind. */
    this.talk.style.visibility = '';
    this.talk.replaceChildren();
    if (who !== '') this.talk.append(make('strong', '', who));
    this.talk.append(make('p', '', text));
    this.talkWaits = seconds <= 0;
    if (this.talkWaits) this.talk.append(make('span', 'more', '▾'));
    this.talkLeft = seconds <= 0 ? Number.POSITIVE_INFINITY : seconds;
    this.talk.hidden = false;
  }

  /** Whether a press is for the words on the screen, which it then puts away. */
  dismiss(): boolean {
    if (!this.talkWaits || this.talk.hidden) return false;
    this.talk.hidden = true;
    this.talkWaits = false;
    this.talkLeft = 0;
    return true;
  }

  /** Out of the way of a screen the engine draws that holds the game: what is of the page is over all of the canvas. */
  under(menu: boolean): void {
    const hidden = menu ? 'hidden' : '';
    if (this.layer.style.visibility === hidden) return;
    for (const one of [this.layer, this.labels, this.hint, this.talk])
      one.style.visibility = hidden;
  }

  /** Whether an event is on something here that is pressed. */
  has(event: Event): boolean {
    return event
      .composedPath()
      .some((one) => one instanceof HTMLElement && one.matches('button, input, .stick, .pad'));
  }

  /** What the device keeps of the screen at its edges, in CSS pixels: left, top, right, bottom. */
  safe(): readonly [number, number, number, number] {
    const said = getComputedStyle(this.edges);
    return [said.paddingLeft, said.paddingTop, said.paddingRight, said.paddingBottom].map(
      (one) => Number.parseFloat(one) || 0,
    ) as [number, number, number, number];
  }

  private readonly edges = make('div', 'edges');

  update(play: Play, place: Place, dt: number): void {
    if (this.drawn) return;
    for (const one of this.items.values()) this.refresh(one, play);
    const hint = play.over === null ? play.rules.hint : '';
    if (this.hint.hidden !== (hint === '')) this.hint.hidden = hint === '';
    if (hint !== '' && this.hint.textContent !== hint) this.hint.textContent = hint;
    if (!this.talk.hidden) {
      this.talkLeft -= dt;
      if (this.talkLeft <= 0) this.talk.hidden = true;
    }
    this.placeLabels(play, place);
  }

  private refresh(one: Shown, play: Play): void {
    const { item, element } = one;
    if (element.hidden === one.visible) element.hidden = !one.visible;
    if (!one.visible) return;
    if (item.type === 'text') {
      const words = filledWords(play, String(item['text']));
      if (words !== one.said) {
        one.said = words;
        element.textContent = words;
      }
    } else if (item.type === 'bar') {
      const part = Math.max(
        0,
        Math.min(
          1,
          play.number(String(item['value']), play.me) / Math.max(1e-6, Number(item['most'])),
        ),
      );
      const said = part.toFixed(3);
      if (said !== one.said) {
        one.said = said;
        element.style.setProperty('--part', said);
        element.setAttribute('aria-valuenow', String(Math.round(part * 100)));
      }
    } else if (item.type === 'counter') {
      const said = filledWords(play, `{${String(item['value'])}}`);
      if (said !== one.said) {
        one.said = said;
        (element.querySelector('.count') as HTMLElement).textContent = said;
        element.classList.remove('bump');
        void element.offsetWidth;
        element.classList.add('bump');
      }
      const icon = element.querySelector('img');
      if (icon !== null && icon.src === '') icon.src = this.calls.image(String(item['icon'])) ?? '';
    } else if (item.type === 'players') {
      const value = (seat: Play['seats'][number]): number =>
        play.number(String(item['value']), seat);
      const side = item['least'] === true ? 1 : -1;
      const seats = [...play.seats].sort((a, b) => (value(a) - value(b)) * side || a.id - b.id);
      const said = seats.map((seat) => `${seat.id}|${seat.name}|${value(seat)}`).join('\n');
      if (said === one.said) return;
      one.said = said;
      element.querySelector('ol')?.replaceChildren(
        ...seats.map((seat) => {
          const row = make('li', seat === play.me ? 'is-me' : '');
          row.append(
            make('span', '', seat.name || 'You'),
            make('span', '', filledWords(play, `{${String(item['value'])}}`, seat)),
          );
          return row;
        }),
      );
    } else if (item.type === 'picture') {
      const image = element.querySelector('img');
      if (
        image !== null &&
        image.getAttribute('src') === null &&
        typeof item['file'] === 'string'
      ) {
        const address = this.calls.image(item['file']);
        if (address !== null) image.src = address;
      }
    }
  }

  private placeLabels(play: Play, place: Place): void {
    const seen = new Set<string>();
    const camera = play.having('label');
    for (const thing of camera) {
      if (!thing.shown) continue;
      const m = thing.drawn;
      const at = place(m[12] as number, m[13] as number, m[14] as number);
      if (at === null) continue;
      seen.add(thing.id);
      let one = this.labelOf.get(thing.id);
      if (one === undefined) {
        one = { element: make('div', 'label'), said: '' };
        this.labels.append(one.element);
        this.labelOf.set(thing.id, one);
      }
      const words = filledWords(play, thing.text('label', 'text'));
      const look = `${words}|${thing.number('label', 'size')}|${thing.text('label', 'color')}`;
      if (look !== one.said) {
        one.said = look;
        one.element.textContent = words;
        one.element.style.fontSize = `${thing.number('label', 'size')}px`;
        one.element.style.color = thing.text('label', 'color');
      }
      one.element.style.transform = `translate(-50%, -100%) translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px)`;
      one.element.hidden = false;
    }
    if (play.online?.names === true && play.seats.length > 1)
      for (const seat of play.seats) {
        const { thing } = seat;
        if (seat === play.me || thing === null || !thing.shown) continue;
        const m = thing.drawn;
        const half = play.solids.outline(thing);
        const top = (half?.offset[1] ?? 0) + (half?.half[1] ?? 0.9) + 0.25;
        const at = place(m[12] as number, (m[13] as number) + top, m[14] as number);
        if (at === null) continue;
        const key = `(seat ${seat.id})`;
        seen.add(key);
        let one = this.labelOf.get(key);
        if (one === undefined) {
          one = { element: make('div', 'label is-player'), said: '' };
          this.labels.append(one.element);
          this.labelOf.set(key, one);
        }
        if (one.said !== seat.name) one.element.textContent = one.said = seat.name;
        one.element.style.transform = `translate(-50%, -100%) translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px)`;
        one.element.hidden = false;
      }
    for (const [id, one] of this.labelOf) {
      if (seen.has(id)) continue;
      if (play.find(id) === undefined) {
        one.element.remove();
        this.labelOf.delete(id);
      } else one.element.hidden = true;
    }
  }

  /** Whether a screen of the game's own is up in place of one of these. */
  private theirs = false;
  /** How many there are, while somebody is at the door, and the game's own door that wants to know. */
  private crowd: Crowd | null = null;
  private counted: ((crowd: Crowd | null) => void) | null = null;

  /** One of our screens, or the game's own of the same. `more` is what else that one is about. */
  private screen(
    name: ScreenAsked['screen'],
    title: string,
    note: string,
    buttons: readonly (readonly [string, () => void])[],
    more: Partial<ScreenAsked> = {},
  ): void {
    this.atDoor(more.counts !== undefined);
    this.theirs =
      this.calls.own?.({
        screen: name,
        title,
        note,
        choices: buttons.map(([label, act]) => ({ label, act })),
        ...more,
      }) === true;
    this.card.replaceChildren(make('h1', '', title));
    this.card.className = `card ${name}`;
    this.card.setAttribute('aria-label', title);
    if (note !== '') this.card.append(make('p', 'note', note));
    const row = make('div', 'row');
    for (const [label, act] of buttons) {
      const button = make('button', 'choice', label);
      button.addEventListener('click', act);
      row.append(button);
    }
    this.card.append(row);
    /* Where a game stands still: so that somebody can say which one they have, and a friend that they have the same. */
    this.edition.textContent = this.word('wordVersion', { version: this.project.game.version });
    this.edition.hidden = this.edition.textContent === '';
    this.shade.hidden = this.theirs;
    (row.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /** Somebody is at the door, or is no more, and then what they were told of the others is old. */
  private atDoor(open: boolean): void {
    this.counted = null;
    if (!open) this.crowd = null;
    this.calls.door?.(open);
  }

  /** How many there are, for whoever is at the door. */
  showHere(crowd: Crowd | null): void {
    this.crowd = crowd;
    this.counted?.(crowd);
    const line = this.card.querySelector('.door .crowd');
    if (line !== null) line.textContent = this.hereWords();
  }

  private hereWords(): string {
    if (this.crowd === null) return '';
    const { waiting, playing, here } = this.crowd;
    return here > 1
      ? this.word('wordOthersHere', { others: here - 1, waiting, playing })
      : this.word('wordNobodyHere');
  }

  /** The first screen: what the game is called, how it is played, and a press that lets it be heard. */
  showStart(): void {
    const { game } = this.project;
    const used = actionsUsed(this.project);
    const keys = Object.entries(inputsOf(this.project))
      .filter(([name]) => used.has(name))
      .filter(
        ([, one]) =>
          one.label !== undefined &&
          one.label !== '' &&
          (one.keys?.length ?? one.up?.length ?? 0) > 0,
      )
      .map(
        ([, one]) =>
          `${one.label}: ${one.kind === 'stick' ? [one.up?.[0], one.left?.[0], one.down?.[0], one.right?.[0]].map(keyName).join(' ') : keyName(one.keys?.[0])}`,
      );
    this.screen('start', game.name, game.description, [[this.word('wordPlay'), this.calls.start]]);
    this.logoOver();
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    if (!coarse && keys.length > 0) {
      const list = make('ul', 'keys');
      for (const key of keys) list.append(make('li', '', key));
      this.card.append(list);
    }
  }

  /** The first screen of a game for several: alone, a room of one's own, or somebody else's by its code. */
  showDoor(name: string, code: string | null, wrong = ''): void {
    const { rooms } = this.calls;
    if (rooms === undefined) return this.showStart();
    const { game } = this.project;
    const inviting = code !== null;
    /* Whoever was invited came for somebody, and has no use for whoever else there is. */
    const finding = inviting ? [] : this.finding(rooms.find);
    const counts = (heard: (crowd: Crowd | null) => void): void => {
      this.counted = heard;
      heard(this.crowd);
    };
    this.screen(
      'door',
      game.name,
      inviting ? this.word('wordInvited') : game.description,
      [[this.word('wordAlone'), this.calls.start]],
      { rooms, code, ...(finding.length === 0 ? {} : { counts }) },
    );
    this.logoOver();
    /* Ours has it among the rest, below. */
    this.card.querySelector('.row')?.replaceChildren();
    /* Not a form: a page that holds a game in a frame may let it send none, and then it is not even heard. */
    const door = make('div', 'door');
    const field = (label: string, className: string, value: string): HTMLInputElement => {
      const input = make('input', className);
      input.value = value;
      input.autocomplete = 'off';
      input.spellcheck = false;
      const around = make('label', '', label);
      around.append(input);
      door.append(around);
      return input;
    };
    const who = field(this.word('wordName'), '', name);
    who.maxLength = 20;
    const button = (label: string, act: () => void): HTMLButtonElement => {
      const one = make('button', 'choice', label);
      one.type = 'button';
      one.addEventListener('click', act);
      return one;
    };
    const typed = make('input', 'code');
    typed.maxLength = 8;
    typed.placeholder = 'ABCDE';
    typed.setAttribute('aria-label', this.word('wordCode'));
    typed.value = code ?? '';
    const join = (): void => rooms.join(who.value, typed.value);
    const row = make('div', 'join');
    row.append(typed, button(this.word('wordJoin'), join));
    const said = make('p', 'wrong', wrong);
    said.setAttribute('role', 'alert');
    if (inviting) {
      const go = button(this.word('wordJoin'), join);
      door.append(go, said, button(this.word('wordAlone'), this.calls.start));
    } else {
      const ways = [
        ...finding.map(([label, find]) => button(label, () => find(who.value))),
        button(this.word('wordMakeRoom'), () => rooms.make(who.value)),
        button(this.word('wordAlone'), this.calls.start),
      ];
      /* Two beside each other in a low frame, and one that is left over has the width of both. */
      if (ways.length % 2 === 1) ways.at(-1)?.classList.add('is-wide');
      if (finding.length > 0) {
        const line = make('p', 'crowd', this.hereWords());
        line.setAttribute('role', 'status');
        door.append(line);
      }
      door.append(...ways, row, said);
    }
    door.addEventListener('keydown', (event) => {
      /* A key that is a letter here is one of the game's anywhere else. */
      event.stopPropagation();
      if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
        event.preventDefault();
        if (typed.value.trim() !== '') join();
      }
    });
    this.card.append(door, make('p', 'small', this.word('wordRoomNote')));
    who.focus({ preventScroll: true });
  }

  /** The kinds of match there are here, as buttons. */
  private finding(
    find: NonNullable<OverlayCalls['rooms']>['find'],
  ): (readonly [string, (name: string) => void])[] {
    return (
      [
        [this.word('wordQuick'), find.quick],
        [this.word('wordRanked'), find.ranked],
      ] as const
    ).flatMap(([label, act]) => (act === undefined ? [] : [[label, act] as const]));
  }

  /** While somebody is looked for. What it says of the crowd is changed in place, so that nothing pressed is lost. */
  showLooking(crowd: Crowd | null, stop: () => void): void {
    const said =
      crowd === null
        ? ''
        : this.word('wordCrowd', { waiting: crowd.waiting, playing: crowd.playing });
    const note = this.card.querySelector('.crowd');
    if (note !== null && !this.theirs && !this.shade.hidden) {
      note.textContent = said;
      return;
    }
    this.screen('waiting', this.word('wordLooking'), '', [[this.word('wordStop'), stop]], {
      ...(this.calls.rooms === undefined ? {} : { rooms: this.calls.rooms }),
      ...(crowd === null ? {} : { crowd }),
    });
    const line = make('p', 'note crowd', said);
    line.setAttribute('role', 'status');
    this.card.querySelector('.row')?.before(line);
  }

  /** The end of a match with somebody who was found: what it did to a rank, and another. */
  showMatch(won: boolean | null, text: string, note: string, another: () => void): void {
    this.screen(won === true ? 'won' : 'lost', text, note, [
      [this.word('wordAnother'), another],
      ...(this.calls.rooms === undefined
        ? []
        : [[this.word('wordLeave'), this.calls.rooms.leave] as const]),
    ]);
    this.card.querySelector('.note')?.setAttribute('role', 'status');
  }

  /** Every stage there is, as large as it can be told by, and a press on one goes there. */
  showStages(
    stages: readonly StageChoice[],
    now: string | null,
    choose: (id: string) => void,
  ): void {
    this.screen('stages', this.word('wordStages'), '', [], { stages, choose });
    const grid = make('div', 'stage-grid');
    const buttons = stages.map((one) => {
      const button = make('button', 'stage');
      button.type = 'button';
      button.addEventListener('click', () => choose(one.id));
      const picture = make('span', 'stage-picture');
      const [sky, horizon, ground] = one.colors;
      picture.style.background = `linear-gradient(to bottom, ${sky}, ${horizon} 62%, ${ground} 62.5%, ${ground})`;
      if (one.picture !== null) this.pictureIn(picture, one.picture);
      button.append(picture, make('b', '', one.name));
      if (one.words !== '') button.append(make('small', '', one.words));
      grid.append(button);
      return button;
    });
    grid.addEventListener('keydown', (event) => {
      const at = buttons.indexOf(event.target as HTMLButtonElement);
      const across = Math.max(
        1,
        buttons.filter((one) => one.offsetTop === buttons[0]?.offsetTop).length,
      );
      const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[event.key];
      if (at < 0 || by === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      buttons[at + by]?.focus();
    });
    this.card.querySelector('.row')?.replaceWith(grid);
    const first = stages.findIndex((one) => one.id === now);
    buttons[Math.max(0, first)]?.focus({ preventScroll: true });
  }

  /** A picture that is there when it has been read, in a place that looks like something until then. */
  private pictureIn(place: HTMLElement, path: string, tries = 100): void {
    const address = this.calls.image(path);
    if (address === null) {
      if (tries > 0)
        setTimeout(() => place.isConnected && this.pictureIn(place, path, tries - 1), 60);
      return;
    }
    const image = make('img', '');
    image.alt = '';
    image.src = address;
    place.append(image);
  }

  /** The button that goes back to the stages, where there are some. */
  private toStages(): readonly (readonly [string, () => void])[] {
    const { stages } = this.calls;
    return stages === undefined ? [] : [[this.word('wordStages'), stages]];
  }

  showWaiting(text: string): void {
    const { rooms } = this.calls;
    this.screen(
      'waiting',
      text,
      '',
      rooms === undefined ? [] : [[this.word('wordLeave'), rooms.leave]],
      {
        ...(rooms === undefined ? {} : { rooms }),
      },
    );
  }

  /** The room before the game begins: its code, who is in it, and a button for whoever begins. */
  showRoom(room: RoomShown): void {
    const { rooms } = this.calls;
    if (rooms === undefined) return;
    const enough = room.people.length > 1;
    this.screen(
      'room',
      this.project.game.name,
      room.host === null
        ? enough
          ? room.ready
            ? this.word('wordReady')
            : this.word('wordReaching')
          : this.word('wordSend')
        : this.word('wordWaitHost', { name: room.host }),
      [
        ...(room.host === null ? [[this.word('wordBegin'), this.calls.start] as const] : []),
        [this.word('wordCopy'), () => rooms.copy(room.code)],
        [this.word('wordLeave'), rooms.leave],
      ],
      { rooms, code: room.code, people: room.people },
    );
    const row = this.card.querySelector('.row');
    const begin = row?.querySelector('button');
    if (room.host === null && begin instanceof HTMLButtonElement) begin.disabled = !room.ready;
    const people = make('ul', 'here');
    for (const one of room.people) {
      const item = make('li', one.me ? 'is-me' : '', one.name);
      if (one.me) item.append(make('small', '', this.word('wordYou')));
      people.append(item);
    }
    row?.before(make('p', 'room-code', room.code), people);
    this.card.append(
      make('p', 'small', this.word('wordHere', { n: room.people.length, most: room.most })),
    );
  }

  /** The menu of a game that does not stop for one of them. */
  showMenu(code: string, runs: boolean, counts = false): void {
    const { rooms } = this.calls;
    if (rooms === undefined) return;
    this.screen(
      'menu',
      this.word('wordGoesOn'),
      counts ? this.word('wordLeavesMatch') : this.word('wordRoom', { code }),
      [
        [this.word('wordCarryOn'), this.calls.resume],
        ...(runs && !counts
          ? [[this.word('wordStartAgain'), this.calls.again] as const, ...this.toStages()]
          : []),
        ...(counts ? [] : [[this.word('wordCopy'), () => rooms.copy(code)] as const]),
        [this.word('wordLeave'), rooms.leave],
      ],
      { rooms, code },
    );
  }

  /** The end of a game for several. Whoever runs it begins the next, and the others wait for that. */
  showOutcome(
    won: boolean,
    text: string,
    host: string | null,
    next: boolean,
    another: (() => void) | null = null,
  ): void {
    const { rooms } = this.calls;
    this.screen(
      won ? 'won' : 'lost',
      text,
      host === null ? '' : this.word('wordWaitNext', { name: host }),
      [
        ...(host !== null
          ? []
          : next
            ? ([
                [this.word('wordGoOn'), this.calls.next],
                [this.word('wordAgain'), this.calls.again],
              ] as const)
            : ([[this.word('wordPlayAgain'), this.calls.again]] as const)),
        ...(host === null ? this.toStages() : []),
        ...(another === null ? [] : [[this.word('wordAnother'), another] as const]),
        ...(rooms === undefined ? [] : [[this.word('wordLeave'), rooms.leave] as const]),
      ],
    );
  }

  /** A line at the top that goes by itself: who came, who went. */
  notice(text: string): void {
    const one = make('p', '', text);
    one.addEventListener('animationend', () => one.remove());
    setTimeout(() => one.remove(), 6000);
    this.notices.append(one);
    while (this.notices.children.length > 3) this.notices.firstElementChild?.remove();
  }

  showPause(): void {
    this.screen('pause', this.word('wordPaused'), '', [
      [this.word('wordCarryOn'), this.calls.resume],
      [this.word('wordStartAgain'), this.calls.again],
      ...this.toStages(),
      [
        this.word(this.muted ? 'wordSoundOn' : 'wordSoundOff'),
        () => {
          this.muted = !this.muted;
          this.calls.mute(this.muted);
          this.showPause();
        },
      ],
      ...this.detailButton(),
    ]);
  }

  /** How finely the game is drawn, as the pause screen says it. */
  setDetail(detail: Detail): void {
    this.detail = detail;
  }

  /** The button that steps through Auto, Low, Medium, High and Extra high, where the player may choose. */
  private detailButton(): [string, () => void][] {
    const choose = this.calls.detail;
    if (choose === undefined) return [];
    const level = this.word(DETAIL_WORDS[this.detail]);
    return [
      [
        this.word('wordDetail').replace('{level}', level),
        () => {
          this.detail = nextDetail(this.detail);
          choose(this.detail);
          this.showPause();
        },
      ],
    ];
  }

  showEnd(won: boolean, text: string, next: boolean): void {
    this.screen(
      won ? 'won' : 'lost',
      text,
      '',
      next
        ? [
            [this.word('wordGoOn'), this.calls.next],
            [this.word('wordAgain'), this.calls.again],
            ...this.toStages(),
          ]
        : [[this.word('wordPlayAgain'), this.calls.again], ...this.toStages()],
    );
  }

  showTrouble(text: string): void {
    this.screen('trouble', this.word('wordTrouble'), text, []);
  }

  /** The game's logo over its name, once it is read: the name stays, for whoever cannot see the picture. */
  private logoOver(): void {
    const path = this.look['logo'];
    const title = this.card.querySelector('h1');
    if (typeof path !== 'string' || path === '' || title === null) return;
    this.whenRead(path, (address) => {
      if (!title.isConnected) return;
      const image = make('img', 'logo');
      image.alt = '';
      image.addEventListener('load', () => title.classList.add('has-logo'), { once: true });
      image.src = address;
      title.append(image);
    });
  }

  hideScreens(): void {
    this.atDoor(false);
    this.shade.hidden = true;
    if (this.theirs) this.calls.ownGone?.();
    this.theirs = false;
  }

  get stopped(): boolean {
    return this.theirs || !this.shade.hidden;
  }

  dispose(): void {
    this.atDoor(false);
    this.host.remove();
  }
}
