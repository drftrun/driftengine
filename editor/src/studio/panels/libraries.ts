/** The libraries a game has from npm: ask for one, see what each is and under what terms, and take one out again. */
import { mainOf } from '@driftengine/game';
import type { Session } from '../session.ts';
import {
  fetchLibrary,
  filesOf,
  getText,
  homeOf,
  librariesIn,
  withLibrary,
  withoutLibrary,
} from '../code/library.ts';
import type { Fetched } from '../code/library.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { confirmFirst, openDialog } from '../ui/popover.ts';

/** Have one brought and put in the project, as one change. */
export async function addLibrary(
  session: Session,
  said: string,
  told: (words: string) => void = () => undefined,
  merge?: string,
): Promise<Fetched> {
  let files = 0;
  let letters = 0;
  const fetched = await fetchLibrary(said, librariesIn(session.project.code), async (url) => {
    const got = await getText(url);
    files += 1;
    letters += got.text.length;
    told(`Fetching: ${files} ${files === 1 ? 'file' : 'files'}, ${Math.ceil(letters / 1024)} KB`);
    return got;
  });
  session.change({
    label: `Add ${fetched.name}`,
    edits: withLibrary(session.project.code, fetched),
    ...(merge === undefined ? {} : { merge }),
  });
  return fetched;
}

/** How many files of the game's own import it. */
export const usersOf = (session: Session, name: string): number =>
  Object.entries(session.project.code).filter(
    ([path, text]) =>
      !path.startsWith('code/lib/') && (text.includes(`'${name}'`) || text.includes(`"${name}"`)),
  ).length;

/** A name an import can have, out of the name of a package. */
const calledIn = (name: string): string =>
  (name.split('/').at(-1) ?? name)
    .replace(/\.js$/, '')
    .replace(/[^\w]+(\w?)/g, (_, next: string) => next.toUpperCase())
    .replace(/^\d+/, '') || 'library';

const IDEAS = ['three', 'tone', 'simplex-noise', 'canvas-confetti', 'gsap', 'peerjs'] as const;

export async function openLibraries(session: Session): Promise<void> {
  const list = h('ul', { class: 'libraries' });
  const status = h('p', { class: 'empty', role: 'status' });
  const field = h('input', {
    class: 'field',
    attrs: {
      placeholder: 'simplex-noise, or three@0.170.0',
      'aria-label': 'Its name on npm',
      spellcheck: 'false',
      autocapitalize: 'off',
    },
  });
  const go = h('button', { class: 'button is-main' }, 'Add');

  const draw = (): void => {
    const { code } = session.project;
    const all = Object.entries(librariesIn(code));
    fill(
      list,
      all.length === 0
        ? h('li', { class: 'empty' }, 'None yet. The whole engine is there without any.')
        : all.map(([name, one]) => {
            const size = filesOf(code, name)
              .filter((path) => path.endsWith('.js'))
              .reduce((sum, path) => sum + (code[path]?.length ?? 0), 0);
            const uses = usersOf(session, name);
            return h(
              'li',
              null,
              h(
                'div',
                null,
                h('b', null, name),
                h(
                  'small',
                  null,
                  `${one.version}, ${one.license}, ${Math.ceil(size / 1024)} KB${uses === 0 ? ', not imported yet' : ''}`,
                ),
                h(
                  'code',
                  null,
                  `import ${/\bdefault\b/.test(code[homeOf(name)] ?? '') ? '' : '* as '}${calledIn(name)} from '${name}';`,
                ),
              ),
              h(
                'button',
                {
                  class: 'tool',
                  title: `Take ${name} out`,
                  on: {
                    click: () => {
                      const out = (): void => {
                        session.change({
                          label: `Take ${name} out`,
                          edits: withoutLibrary(session.project.code, name),
                        });
                        draw();
                      };
                      if (uses === 0) out();
                      else
                        void confirmFirst(
                          `Take ${name} out?`,
                          `${uses === 1 ? 'One file imports' : `${uses} files import`} it and will not run without it.`,
                          'Take it out',
                        ).then((yes) => yes && out());
                    },
                  },
                },
                icon('delete'),
              ),
            );
          }),
    );
  };

  const add = async (): Promise<void> => {
    const said = field.value.trim();
    if (said === '' || go.disabled) return field.focus();
    go.disabled = field.disabled = true;
    fill(go, h('span', { class: 'busy' }), 'Adding');
    status.classList.remove('is-bad');
    try {
      const { name, library } = await addLibrary(
        session,
        said,
        (words) => (status.textContent = words),
      );
      status.textContent = `${name} ${library.version} is in the game.${mainOf(session.project.code) === null ? ' It is used in code: Add, Code makes the first file.' : ''}`;
      field.value = '';
      draw();
    } catch (error) {
      status.classList.add('is-bad');
      status.textContent = error instanceof Error ? error.message : String(error);
    }
    fill(go, 'Add');
    go.disabled = field.disabled = false;
    field.focus();
  };
  go.addEventListener('click', () => void add());
  field.addEventListener('keydown', (event) => event.key === 'Enter' && void add());

  openDialog('Libraries from npm', [
    h(
      'p',
      null,
      'Any package a browser can run. It is fetched once and kept in the game, so nobody who plays asks anybody for it, and its licence goes into the credits. A part of one is asked for by its path, like three/addons/controls/OrbitControls.js. It is a program somebody else wrote: add what you trust.',
    ),
    h('div', { class: 'ask-row' }, field, go),
    h(
      'p',
      { class: 'chips' },
      IDEAS.map((one) =>
        h(
          'button',
          { class: 'chip', on: { click: () => ((field.value = one), field.focus()) } },
          one,
        ),
      ),
    ),
    status,
    list,
  ]);
  draw();
  field.focus();
}
