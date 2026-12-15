/** What would make a loaded project easier to work with here, with a fix for each that is seen before it is written. */
import { diffView } from '../ui/diff.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { openDialog, tell } from '../ui/popover.ts';
import type { Finding } from './fit.ts';

export interface FitCalls {
  /** What a file says now, or null where there is none. */
  readonly text: (path: string) => Promise<string | null>;
  readonly write: (files: ReadonlyMap<string, string>) => Promise<void>;
  readonly remove: (path: string) => Promise<void>;
  /** Hand a finding nobody can mend without thinking to the agent. */
  readonly ask: (task: string) => void;
  /** How many there are now, for the tab. */
  readonly count: (n: number) => void;
}

export interface FitPanel {
  readonly element: HTMLElement;
  show(findings: readonly Finding[]): void;
}

export function fitPanel(calls: FitCalls): FitPanel {
  const list = h('ul', { class: 'fit' });

  /** Show a fix, and write it where somebody says so. What was there can be had back until the window is closed. */
  const mend = async (one: Finding): Promise<void> => {
    if (one.changes === null) return;
    const before = new Map<string, string | null>();
    for (const path of Object.keys(one.changes)) before.set(path, await calls.text(path));
    const write = async (): Promise<void> => {
      open.close();
      try {
        await calls.write(new Map(Object.entries(one.changes ?? {})));
      } catch (error) {
        tell(error instanceof Error ? error.message : String(error), 'bad');
        return;
      }
      tell(
        one.after === undefined
          ? 'It is written.'
          : `It is written. Now run ${one.after} in the folder, and start the game again.`,
        'good',
        {
          label: 'Take it back',
          act: () =>
            void (async () => {
              const held = [...before].filter((each): each is [string, string] => each[1] !== null);
              await calls.write(new Map(held));
              for (const [path, text] of before) if (text === null) await calls.remove(path);
            })(),
        },
      );
    };
    const open = openDialog(
      one.title,
      [
        h('p', null, one.why),
        Object.entries(one.changes).map(([path, after]) =>
          diffView(path, before.get(path) ?? null, after),
        ),
        one.after === undefined
          ? null
          : h('p', null, 'Afterwards, in the folder of the project: ', h('code', null, one.after)),
      ],
      {
        wide: true,
        actions: [
          h('button', { class: 'button', on: { click: () => open.close() } }, 'Leave it'),
          h(
            'button',
            { class: 'button is-main', on: { click: () => void write() } },
            Object.keys(one.changes).length === 1 ? 'Write it' : 'Write them',
          ),
        ],
      },
    );
  };

  const show = (findings: readonly Finding[]): void => {
    calls.count(findings.length);
    fill(
      list,
      findings.length === 0
        ? h(
            'li',
            { class: 'empty is-lead' },
            'Nothing to mend: the studio has all it needs of this project.',
          )
        : findings.map((one) =>
            h(
              'li',
              null,
              h('div', null, h('b', null, one.title), h('p', null, one.why)),
              one.changes === null
                ? h(
                    'button',
                    {
                      class: 'button is-small',
                      on: { click: () => calls.ask(one.task ?? one.why) },
                    },
                    icon('agent', 14),
                    'Have the agent do it',
                  )
                : h(
                    'button',
                    { class: 'button is-small', on: { click: () => void mend(one) } },
                    'See the fix',
                  ),
            ),
          ),
    );
  };
  return { element: list, show };
}
