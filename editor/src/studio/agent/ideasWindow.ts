/** Where a person looks for something to make: whole prompts by genre, and the ones they kept. */
import type { Library } from '../store/library.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { askName, openDialog, tell } from '../ui/popover.ts';
import { GENRES, idea, keepPrompts, ownPrompts } from './ideas.ts';
import type { Genre, OwnPrompt } from './ideas.ts';

export async function openIdeas(library: Library, choose: (words: string) => void): Promise<void> {
  let own: readonly OwnPrompt[] = await ownPrompts(library);
  let genre: Genre | null = GENRES[Math.floor(Math.random() * GENRES.length)] ?? null;
  const nav = h('nav', { class: 'settings-nav' });
  const field = h('textarea', {
    class: 'field idea-field',
    attrs: { rows: 12, 'aria-label': 'The prompt' },
  });
  const list = h('div', { class: 'own-prompts' });
  if (genre !== null) field.value = idea(genre);

  const keep = async (next: readonly OwnPrompt[]): Promise<void> => {
    try {
      await keepPrompts(library, next);
      own = next;
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
    }
    draw();
  };
  const draw = (): void => {
    fill(
      nav,
      GENRES.map((one) =>
        h(
          'button',
          {
            class: 'nav-item',
            attrs: { 'aria-current': genre?.id === one.id ? 'page' : undefined },
            on: { click: () => ((genre = one), (field.value = idea(one)), draw()) },
          },
          one.name,
        ),
      ),
      h(
        'button',
        {
          class: 'nav-item',
          attrs: { 'aria-current': genre === null ? 'page' : undefined },
          on: { click: () => ((genre = null), draw()) },
        },
        icon('user', 15),
        'Yours',
      ),
    );
    list.hidden = genre !== null;
    field.hidden = genre === null && own.length === 0;
    fill(
      list,
      own.length === 0
        ? h(
            'p',
            { class: 'empty' },
            'Prompts you keep are here. Write one on any page of this window, or change one you were given, and press Keep.',
          )
        : null,
      own.map((one, i) =>
        h(
          'div',
          { class: 'own-prompt' },
          h('button', { class: 'link', on: { click: () => (field.value = one.text) } }, one.name),
          h(
            'button',
            {
              class: 'tool',
              title: 'Delete',
              on: { click: () => void keep(own.filter((_, k) => k !== i)) },
            },
            icon('close', 13),
          ),
        ),
      ),
    );
    again.hidden = genre === null;
  };
  const again = h(
    'button',
    { class: 'button', on: { click: () => genre !== null && (field.value = idea(genre)) } },
    icon('refresh', 14),
    'Another',
  );
  const open = openDialog(
    'Ideas',
    h('div', { class: 'settings ideas' }, nav, h('div', { class: 'settings-body' }, list, field)),
    {
      wide: true,
      actions: [
        h(
          'button',
          {
            class: 'button',
            on: {
              click: () =>
                void askName(
                  'Keep this prompt',
                  'Name',
                  field.value.trim().split(/[.\n]/)[0]?.slice(0, 40) ?? 'Mine',
                  'Keep',
                ).then(async (name) => {
                  if (name === null || field.value.trim() === '') return;
                  await keep([
                    ...own.filter((one) => one.name !== name),
                    { name, text: field.value.trim() },
                  ]);
                  tell('Kept, under Yours.', 'good');
                }),
            },
          },
          icon('save', 14),
          'Keep',
        ),
        again,
        h(
          'button',
          {
            class: 'button is-main',
            on: { click: () => (choose(field.value.trim()), open.close()) },
          },
          'Use this',
          icon('forward', 14),
        ),
      ],
    },
  );
  draw();
}
