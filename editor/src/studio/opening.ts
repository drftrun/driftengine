/**
 * The top of the editor's first page: what it is, a box to say a game in, and a way to begin empty. Calm and in the
 * theme somebody chose, because on this computer the page is about their own games.
 *
 * A host may put its own in this place (`StudioHost.hero`): the Studio on driftengine.dev opens on a showcase of games
 * playing themselves, which is its own and lives with it.
 */
import { h } from './ui/dom.ts';
import type { Child } from './ui/dom.ts';
import { icon } from './ui/icons.ts';

export interface HeroCalls {
  /** The bar along the top: the name, the theme, and whatever the host adds. */
  readonly bar: Child;
  readonly describe: (words: string) => void;
  readonly ideas: (choose: (words: string) => void) => void;
  /** What somebody had already written when they got here. */
  readonly said?: string;
  /** Open a starter by its id. */
  readonly open: (id: string) => void;
  /** The ways to begin with no game in it, at the button that was pressed. */
  readonly empty: (from: Element) => void;
}

export interface HeroView {
  readonly element: HTMLElement;
  dispose(): void;
}

/** What a host puts at the top of the first page in place of the editor's own. */
export type HeroMaker = (calls: HeroCalls) => HeroView;

export function plainHero(calls: HeroCalls): HeroView {
  const words = h('textarea', {
    class: 'prompt-field',
    attrs: {
      rows: 1,
      'aria-label': 'Describe a game',
      spellcheck: 'false',
      placeholder: 'Say the game: who you are, where, and what you have to do',
    },
  });
  /* Nothing is built from an empty box: there is nothing in it to read before pressing. */
  const build = (): void => {
    const said = words.value.trim();
    if (said === '') words.focus();
    else calls.describe(said);
  };
  words.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      build();
    }
  });
  if (calls.said !== undefined) words.value = calls.said;
  const element = h(
    'section',
    { class: 'begin', attrs: { 'aria-label': 'Make a game' } },
    calls.bar,
    h(
      'div',
      { class: 'begin-words' },
      h('h1', null, 'Make a game'),
      h(
        'p',
        { class: 'lead' },
        'Say what it is and an agent builds it with you, or start from one that works and change it by hand. Everything stays on this computer.',
      ),
      h(
        'div',
        { class: 'prompt' },
        words,
        h(
          'div',
          { class: 'prompt-row' },
          h(
            'button',
            {
              class: 'button',
              on: {
                click: () =>
                  calls.ideas((text) => {
                    words.value = text;
                    words.focus();
                  }),
              },
            },
            icon('sparkles', 15),
            'Ideas',
          ),
          h(
            'button',
            { class: 'button is-main', on: { click: build } },
            'Build it',
            icon('forward', 15),
          ),
        ),
      ),
      h(
        'div',
        { class: 'begin-more' },
        h(
          'button',
          {
            class: 'button begin-empty',
            attrs: { 'aria-haspopup': 'menu' },
            on: { click: (event) => calls.empty(event.currentTarget as Element) },
          },
          icon('add', 15),
          'Start from an empty project',
        ),
      ),
    ),
  );
  return { element, dispose: () => undefined };
}
