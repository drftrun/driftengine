/**
 * The first thing anybody sees: a box to say a game in, over a game that is being made out of a sentence.
 *
 * The page is whole before the engine is there: a picture of each game stands behind the words, and the same sentences
 * type themselves. The engine takes over when it is ready. For somebody who asked for less motion, or on a machine that
 * is not up to it, the pictures stay, and for the first of them they stay still.
 */
import { fill, h } from '../ui/dom.ts';
import type { Child } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { BY_AI, TEMPLATES } from '../templates/index.ts';
import { SCENES } from './acts.ts';
import type { Scene } from './acts.ts';
import { BEFORE, PLAYS, typed, wordsAt } from './reel.ts';
import type { Stage } from './stage.ts';

export interface HeroCalls {
  readonly bar: Child;
  readonly describe: (words: string) => void;
  readonly ideas: (choose: (words: string) => void) => void;
  /** What somebody had already written when they got here. */
  readonly said?: string;
  /** Open the starter that is on show. */
  readonly open: (id: string) => void;
  /** The ways to begin with no game in it, at the button that was pressed. */
  readonly empty: (from: Element) => void;
}

const nameOf = (id: string): string => TEMPLATES.find((one) => one.id === id)?.name ?? id;

export class Hero {
  readonly element: HTMLElement;
  private readonly words: HTMLTextAreaElement;
  private readonly canvas = h('canvas', { class: 'hero-live', attrs: { 'aria-hidden': 'true' } });
  private readonly pictures: readonly HTMLImageElement[];
  private readonly now = h('span', { class: 'hero-name' });
  private readonly hold: HTMLButtonElement;
  private stage: Stage | null = null;
  private scene: Scene = SCENES[0] as Scene;
  private held = false;
  private seen = true;
  private timer = 0;
  private began = 0;
  private gone = false;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly watch: IntersectionObserver;

  constructor(private readonly calls: HeroCalls) {
    this.words = h('textarea', {
      class: 'prompt-field',
      attrs: {
        rows: 1,
        'aria-label': 'Describe a game',
        spellcheck: 'false',
        placeholder: this.scene.words,
      },
    });
    this.words.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        this.build();
      }
    });
    this.words.addEventListener('focus', () => (this.words.placeholder = this.scene.words));
    this.pictures = SCENES.map((one, i) =>
      h('img', {
        class: i === 0 ? 'is-shown' : '',
        attrs: {
          src: `./stage/${one.id}.webp`,
          alt: '',
          width: 1600,
          height: 900,
          loading: i === 0 ? 'eager' : 'lazy',
          ...(i === 0 ? { fetchpriority: 'high' } : {}),
        },
      }),
    );
    this.hold = h('button', {
      class: 'hero-hold',
      on: { click: () => this.pause(!this.held) },
    });
    this.element = h(
      'section',
      { class: 'hero', attrs: { 'aria-label': 'Make a game' } },
      h(
        'div',
        { class: 'hero-scene', attrs: { 'aria-hidden': 'true' } },
        this.pictures,
        this.canvas,
      ),
      this.calls.bar,
      h(
        'div',
        { class: 'hero-words' },
        h('h1', null, 'Make a game'),
        h(
          'p',
          { class: 'lead' },
          'Say what it is and an agent builds it with you, or start from one that works and change it by hand. Everything stays on this computer until you share it.',
        ),
        h(
          'div',
          { class: 'prompt' },
          this.words,
          h(
            'div',
            { class: 'prompt-row' },
            h(
              'button',
              {
                class: 'button',
                on: {
                  click: () =>
                    this.calls.ideas((text) => {
                      this.words.value = text;
                      this.words.focus();
                    }),
                },
              },
              icon('sparkles', 15),
              'Ideas',
            ),
            h(
              'button',
              { class: 'button is-main', on: { click: () => this.build() } },
              'Build it',
              icon('forward', 15),
            ),
          ),
        ),
        h(
          'div',
          { class: 'hero-now' },
          this.hold,
          this.now,
          h(
            'button',
            { class: 'hero-open', on: { click: () => this.calls.open(this.scene.id) } },
            'Open it',
            icon('forward', 13),
          ),
          h(
            'button',
            {
              class: 'button hero-empty',
              attrs: { 'aria-haspopup': 'menu' },
              on: { click: (event) => this.calls.empty(event.currentTarget as Element) },
            },
            icon('add', 15),
            'Start from an empty project',
          ),
        ),
        h('p', { class: 'by-ai' }, BY_AI),
      ),
    );
    /* A sentence somebody wrote on another page and came here with. It is put in the box, and they press. */
    if (this.calls.said !== undefined) this.words.value = this.calls.said;
    this.show(this.scene);
    this.element.addEventListener('pointermove', (event) =>
      this.stage?.point(
        (event.clientX / innerWidth) * 2 - 1,
        (event.clientY / innerHeight) * 2 - 1,
      ),
    );
    this.watch = new IntersectionObserver(([entry]) => {
      this.seen = entry?.isIntersecting === true;
      this.settle();
    });
    this.watch.observe(this.element);
    document.addEventListener('visibilitychange', this.settle);
    if (this.still) this.pause(true);
    else {
      this.began = performance.now();
      this.slides();
      void this.wake();
    }
  }

  /** What is typed, or the idea that is on show where nothing is: both are a sentence somebody can read before they press. */
  private build(): void {
    const said = this.words.value.trim();
    if (said === '') this.words.value = this.scene.words;
    this.calls.describe(said === '' ? this.scene.words : said);
  }

  private show(scene: Scene): void {
    this.scene = scene;
    const word = this.held ? 'Play' : 'Pause';
    fill(this.hold, icon(this.held ? 'play' : 'pause', 14));
    this.hold.title = word;
    this.hold.setAttribute('aria-label', word);
    /* A picture of a game plays nothing, and does not say so. */
    const said = this.stage === null ? '' : this.held ? 'Paused: ' : 'Playing itself: ';
    fill(this.now, said, h('b', null, nameOf(scene.id)));
    this.pictures.forEach((one, i) => one.classList.toggle('is-shown', SCENES[i] === scene));
  }

  private say(text: string): void {
    /* Somebody who has the box reads the whole of it, and is not typed over. */
    if (document.activeElement === this.words) return;
    if (this.words.placeholder !== text) this.words.placeholder = text;
  }

  private pause(held: boolean): void {
    this.held = held;
    this.show(this.scene);
    if (!held && this.stage === null && this.still) void this.wake();
    this.settle();
  }

  private readonly settle = (): void => {
    if (this.held || !this.seen || document.hidden) this.stage?.stop();
    else this.stage?.go();
  };

  /** Before the engine is there, or without it: the same sentences over a picture of each. */
  private slides(): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      if (this.gone || this.stage !== null) return;
      this.slides();
      if (this.held || !this.seen || document.hidden) return;
      const seconds = (performance.now() - this.began) / 1000;
      /* The first stands as it is: somebody has only just come. */
      if (seconds < BEFORE + typed(this.scene) + PLAYS) {
        if (this.scene !== SCENES[0] || this.began === 0) this.say(wordsAt(this.scene, seconds));
        return;
      }
      this.began = performance.now();
      this.show(SCENES[(SCENES.indexOf(this.scene) + 1) % SCENES.length] as Scene);
    }, 33);
  }

  /** Bring the engine, where it would be welcome: not on a phone, where it costs a battery, nor over a paid line. */
  private async wake(): Promise<void> {
    const line = (navigator as { connection?: { saveData?: boolean } }).connection;
    if (matchMedia('(max-width: 760px), (pointer: coarse)').matches || line?.saveData === true)
      return;
    await new Promise<void>((done) => {
      if (typeof requestIdleCallback === 'function')
        requestIdleCallback(() => done(), { timeout: 1200 });
      else setTimeout(done, 300);
    });
    if (this.gone) return;
    try {
      const { Stage } = await import('./stage.ts');
      if (this.gone) return;
      const stage = new Stage(
        this.canvas,
        {
          act: (scene) => this.show(scene),
          words: (text) => this.say(text),
          live: () => {
            this.element.classList.add('is-live');
            this.show(this.scene);
          },
          slow: () => this.rest(),
        },
        1,
      );
      this.stage = stage;
      await stage.start();
      this.settle();
    } catch {
      /* No device, or one that would not start: the pictures are what there is, and they are all the page needs. */
      this.rest();
    }
  }

  /** Back to the pictures. */
  private rest(): void {
    this.stage?.dispose();
    this.stage = null;
    this.element.classList.remove('is-live');
    if (this.gone) return;
    this.began = performance.now();
    this.slides();
  }

  dispose(): void {
    this.gone = true;
    clearTimeout(this.timer);
    this.watch.disconnect();
    document.removeEventListener('visibilitychange', this.settle);
    this.stage?.dispose();
    this.stage = null;
  }
}
