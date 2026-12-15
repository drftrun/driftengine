/** The console, with the game's variables beside it while it runs, and the list of what is wrong. */
import type { Problem, VariableValue } from '@driftengine/game';
import type { Session } from '../session.ts';
import { copyEntry, giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';

export function consolePanel(
  session: Session,
  variables: () => ReadonlyMap<string, VariableValue> | null,
  set: (name: string, value: VariableValue) => void,
): { readonly element: HTMLElement; readonly tools: HTMLElement } {
  const lines = h('div', { class: 'log', role: 'log', tabindex: 0 });
  const watch = h('div', { class: 'watch' });
  const add = (text: string, level: string, thing: string | null): void => {
    const near = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 30;
    const name = thing === null ? null : (session.entities[thing]?.name ?? thing);
    const line = giveMenu(
      h(
        'div',
        { class: `log-line is-${level}` },
        level === 'info' ? icon('right', 12) : icon(level === 'error' ? 'error' : 'warning', 13),
        h('span', null, text),
        name === null || thing === null
          ? null
          : h(
              'button',
              {
                class: 'link',
                on: {
                  click: () => session.entities[thing] !== undefined && session.select([thing]),
                },
              },
              name,
            ),
      ),
      () => [copyEntry('Copy this line', () => text)],
      true,
    );
    lines.append(line);
    while (lines.childElementCount > 500) lines.firstElementChild?.remove();
    if (near) lines.scrollTop = lines.scrollHeight;
  };
  const drawAll = (): void => {
    fill(lines);
    if (session.logs.length === 0)
      lines.append(
        h(
          'p',
          { class: 'empty is-lead' },
          'What the game says while it runs is written here: rules that could not act, scripts that stopped, files that did not load.',
        ),
      );
    for (const one of session.logs) add(one.text, one.level, one.thing);
  };
  session.on('log', (line) => {
    if (line === null || session.logs.length === 1) drawAll();
    else add(line.text, line.level, line.thing);
  });

  giveMenu(lines, () =>
    session.logs.length === 0
      ? []
      : [
          copyEntry('Copy everything', () =>
            session.logs.map((one) => `${one.level}: ${one.text}`).join('\n'),
          ),
          { label: 'Clear', icon: 'delete', act: () => session.clearLog() },
        ],
  );

  const cells = new Map<string, HTMLInputElement>();
  const tick = (): void => {
    const now = variables();
    if (now === null) return;
    if (cells.size !== now.size || [...now.keys()].some((name) => !cells.has(name))) {
      cells.clear();
      fill(
        watch,
        h('h3', null, 'Variables now'),
        [...now].map(([name, value]) => {
          const input = h('input', {
            class: 'field',
            attrs: { 'aria-label': name, value: String(value) },
          });
          input.addEventListener('change', () => {
            const typed = input.value.trim();
            set(
              name,
              typeof value === 'boolean'
                ? typed === 'true'
                : typeof value === 'number' && Number.isFinite(Number(typed))
                  ? Number(typed)
                  : typed,
            );
          });
          cells.set(name, input);
          return h('label', { class: 'row' }, h('span', { class: 'row-label' }, name), input);
        }),
      );
    }
    for (const [name, value] of now) {
      const cell = cells.get(name);
      const said =
        typeof value === 'number' ? String(Math.round(value * 1000) / 1000) : String(value);
      if (cell !== undefined && cell !== document.activeElement && cell.value !== said)
        cell.value = said;
    }
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  session.on('play', (state) => {
    clearInterval(timer);
    watch.hidden = state === 'stopped';
    if (state === 'stopped') cells.clear();
    else timer = setInterval(tick, 120);
  });
  watch.hidden = true;
  drawAll();
  return {
    element: h('div', { class: 'console' }, lines, watch),
    tools: h(
      'div',
      { class: 'tools' },
      h('button', { class: 'button is-small', on: { click: () => session.clearLog() } }, 'Clear'),
    ),
  };
}

/** Go to what a problem is about. */
export function goToProblem(
  session: Session,
  problem: Problem,
  openScript: (path: string, line?: number) => void,
): void {
  const [kind, id, part, thing] = problem.path as readonly (string | number | undefined)[];
  if ((kind === 'scripts' || kind === 'code') && typeof id === 'string') {
    openScript(id, typeof part === 'number' ? part : undefined);
    return;
  }
  if ((kind === 'scenes' || kind === 'prefabs') && typeof id === 'string') {
    session.open([kind, id]);
    if (part === 'entities' && typeof thing === 'string') session.select([thing]);
  }
}

export function problemsPanel(
  session: Session,
  openScript: (path: string, line?: number) => void,
): HTMLElement {
  const list = h('div', { class: 'log' });
  const draw = (): void =>
    fill(
      list,
      session.problems.length === 0
        ? h(
            'p',
            { class: 'empty is-lead' },
            'Nothing is wrong that can be seen without playing it.',
          )
        : null,
      session.problems.map((one) =>
        giveMenu(
          h(
            'button',
            {
              class: `log-line is-${one.severity}`,
              on: { click: () => goToProblem(session, one, openScript) },
            },
            icon(one.severity === 'error' ? 'error' : 'warning', 13),
            h('span', null, one.message),
          ),
          () => [
            {
              label: 'Go to it',
              icon: 'right',
              act: () => goToProblem(session, one, openScript),
            },
            copyEntry('Copy it', () => one.message),
          ],
          true,
        ),
      ),
    );
  giveMenu(list, () =>
    session.problems.length < 2
      ? []
      : [
          copyEntry('Copy all of them', () =>
            session.problems.map((one) => `${one.severity}: ${one.message}`).join('\n'),
          ),
        ],
  );
  session.on('problems', soon(draw, list));
  draw();
  return list;
}
