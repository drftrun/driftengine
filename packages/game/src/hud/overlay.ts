/**
 * What is drawn over the picture: the scene's own words, bars and buttons, the labels that hang in the world, and the
 * screens every game has, to start, to pause and to end.
 *
 * **Elements of the page and not pixels of the canvas**, so letters are sharp at any size, a button is a button to a
 * screen reader and to a thumb, and a game in another alphabet needs no font file. It lives in a shadow root, where
 * nothing of the page it is put in can reach it.
 */
import type { HudItem, ProjectData, SceneData } from '../project/types.ts';
import { hudKind } from '../project/hudTable.ts';
import { inputsOf } from '../project/inputs.ts';
import { actionsUsed } from '../project/references.ts';
import { filled } from '../project/fields.ts';
import type { ComponentData } from '../project/types.ts';
import { filledWords } from '../runtime/rules.ts';
import type { Play } from '../runtime/play.ts';
import { HUD_CSS } from './style.ts';

type Place = (x: number, y: number, z: number) => readonly [number, number] | null;

export interface OverlayCalls {
  /** A button on the screen was pressed: the message it says, and the input it stands for. */
  readonly press: (message: string, action: string) => void;
  readonly start: () => void;
  readonly resume: () => void;
  readonly again: () => void;
  readonly next: () => void;
  readonly mute: (muted: boolean) => void;
  /** Address of an asset for an `<img>`, or null while it loads. */
  readonly image: (path: string) => string | null;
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
const sized = (points: number): string =>
  points <= 28 ? `${points}px` : `min(${points}px, max(28px, ${(points / 8.4).toFixed(1)}cqw))`;

export class HudOverlay {
  readonly host: HTMLElement;
  private readonly root: ShadowRoot;
  private readonly layer: HTMLElement;
  private readonly labels: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly talk: HTMLElement;
  private readonly shade: HTMLElement;
  private readonly card: HTMLElement;
  private readonly edition: HTMLElement;
  private readonly items = new Map<string, Shown>();
  private readonly labelOf = new Map<string, { readonly element: HTMLElement; said: string }>();
  private talkLeft = 0;
  private talkWaits = false;
  private muted = false;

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
    this.shade = make('div', 'shade');
    this.card = make('div', 'card');
    this.card.setAttribute('role', 'dialog');
    this.edition = make('p', 'version');
    this.shade.append(this.card, this.edition);
    this.shade.hidden = true;
    this.hint.hidden = true;
    this.talk.hidden = true;
    const accent = project.game.settings['accent'];
    if (typeof accent === 'string') this.host.style.setProperty('--accent', accent);
    this.root.append(style, this.labels, this.layer, this.hint, this.talk, this.shade);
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
        element.classList.add(`face-${text('face')}`);
        if (item['bold'] === true) element.classList.add('bold');
        if (item['panel'] === true) element.classList.add('panel');
      }
    }
    return element;
  }

  show(id: string, shown: boolean): void {
    const one = this.items.get(id);
    if (one !== undefined) one.visible = shown;
  }

  /** Words at the bottom of the screen. Zero seconds waits for a press. */
  say(text: string, who: string, seconds: number): void {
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

  update(play: Play, place: Place, dt: number): void {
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
        Math.min(1, play.number(String(item['value'])) / Math.max(1e-6, Number(item['most']))),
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
    for (const [id, one] of this.labelOf) {
      if (seen.has(id)) continue;
      if (play.find(id) === undefined) {
        one.element.remove();
        this.labelOf.delete(id);
      } else one.element.hidden = true;
    }
  }

  private screen(
    name: string,
    title: string,
    note: string,
    buttons: readonly (readonly [string, () => void])[],
  ): void {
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
    this.edition.textContent = `Version ${this.project.game.version}`;
    this.shade.hidden = false;
    (row.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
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
    this.screen('start', game.name, game.description, [['Play', this.calls.start]]);
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    if (!coarse && keys.length > 0) {
      const list = make('ul', 'keys');
      for (const key of keys) list.append(make('li', '', key));
      this.card.append(list);
    }
  }

  showPause(): void {
    this.screen('pause', 'Paused', '', [
      ['Carry on', this.calls.resume],
      ['Start again', this.calls.again],
      [
        this.muted ? 'Sound on' : 'Sound off',
        () => {
          this.muted = !this.muted;
          this.calls.mute(this.muted);
          this.showPause();
        },
      ],
    ]);
  }

  showEnd(won: boolean, text: string, next: boolean): void {
    this.screen(
      won ? 'won' : 'lost',
      text,
      '',
      next
        ? [
            ['Go on', this.calls.next],
            ['Again', this.calls.again],
          ]
        : [['Play again', this.calls.again]],
    );
  }

  showTrouble(text: string): void {
    this.screen('trouble', 'This game cannot start', text, []);
  }

  hideScreens(): void {
    this.shade.hidden = true;
  }

  get stopped(): boolean {
    return !this.shade.hidden;
  }

  dispose(): void {
    this.host.remove();
  }
}

/** A key as it is written on a keyboard. */
export function keyName(code: string | undefined): string {
  if (code === undefined) return '';
  const known: Record<string, string> = {
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Space: 'Space',
    ShiftLeft: 'Shift',
    Mouse0: 'Click',
    Mouse1: 'Wheel',
    Mouse2: 'Right click',
    Enter: 'Enter',
    Escape: 'Esc',
  };
  return known[code] ?? code.replace(/^(Key|Digit)/, '');
}
