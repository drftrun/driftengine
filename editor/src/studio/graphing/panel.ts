/**
 * A script or a shader open as words, as nodes, or as both beside one another. The words are the code editor as it was; the nodes are the same thing, and each change in one is there in the other.
 */
import { flowWatch, isShader } from '@driftengine/game';
import type { CodeEditor } from '../panels/code.ts';
import type { Session } from '../session.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { openMenu } from '../ui/popover.ts';
import { Board } from './board.ts';
import { Sheet } from './sheet.ts';

export type Shown = 'words' | 'nodes' | 'both';
const WAYS: readonly (readonly [Shown, string])[] = [
  ['words', 'Words'],
  ['nodes', 'Nodes'],
  ['both', 'Both'],
];
/** What each is opened as is remembered by itself: whoever writes their scripts may well draw their shaders. */
const KEPT = {
  script: 'driftengine.studio.scripts',
  shader: 'driftengine.studio.shaders',
} as const;
/** How long a node stays lit after it was come to, in pictures: long enough to be seen of something that happens once. */
const LIT = 14;

const kept = (key: string): Shown => {
  const said = localStorage.getItem(key);
  return said === 'nodes' || said === 'both' ? said : 'words';
};

/** `picture` is where the game is seen, which is borrowed while it is played. A shader has a picture of its own beside it, and none is given. */
export function flowEditor(
  session: Session,
  words: CodeEditor,
  picture?: () => HTMLElement,
): CodeEditor {
  const { path } = words;
  const key = isShader(path) ? KEPT.shader : KEPT.script;
  const what = isShader(path) ? 'shader' : 'script';
  let shown = kept(key);
  let board: Board | null = null;
  let sheet: Sheet | null = null;
  let isGone = false;
  const drops: (() => void)[] = [];

  const stage = h('div', { class: 'flow-stage' });
  const said = h('p', { class: 'flow-said', role: 'status', hidden: true });
  const tool = (
    name: Parameters<typeof icon>[0],
    title: string,
    act: () => void,
  ): HTMLButtonElement =>
    h(
      'button',
      {
        class: 'tool',
        title,
        attrs: { type: 'button', 'aria-label': title },
        on: { click: act },
      },
      icon(name, 15),
    );
  const add = h(
    'button',
    {
      class: 'button',
      attrs: { type: 'button' },
      on: {
        click: () =>
          board?.offer({
            clientX: add.getBoundingClientRect().left,
            clientY: add.getBoundingClientRect().bottom + 6,
          }),
      },
    },
    icon('add', 14),
    'Add',
  );
  const tools = h(
    'div',
    { class: 'flow-tools' },
    add,
    tool('further', 'Look from farther off', () => board?.zoomBy(1 / 1.25)),
    tool('nearer', 'Look closer', () => board?.zoomBy(1.25)),
    tool('frame', 'All of it in view (F)', () => board?.fit()),
    tool('tree', 'Lay the nodes out again', () => sheet?.tidy()),
  );
  /* The game in a corner of the board, to be played there: what a node does is seen beside the node. */
  const corner = h('div', { class: 'flow-corner', hidden: true });
  const nodes = h('div', { class: 'flow-side' }, stage, said, corner);
  const ways = h('div', {
    class: 'segments flow-ways',
    role: 'tablist',
    attrs: { 'aria-label': `Show the ${what} as` },
  });
  const top = h('div', { class: 'flow-top' }, ways, tools);
  const body = h('div', { class: 'flow-body' }, words.element, nodes);
  const element = h('div', { class: 'flow' }, top, body);

  /** Where the picture is at home, while it is here. */
  let home: ParentNode | null = null;
  const borrow = (is: boolean): void => {
    if (picture === undefined) return;
    const own = picture();
    if (is === (own.parentNode === corner)) return;
    if (is) {
      home = own.parentNode;
      corner.append(own);
    } else home?.append(own);
    corner.hidden = !is;
  };
  const isDrawn = (): boolean => shown !== 'words' && element.offsetParent !== null;
  const beside = (): void => borrow(session.playing !== 'stopped' && isDrawn());
  /* Another tab is in front, or this one is again. */
  const seen = new IntersectionObserver(beside);
  seen.observe(element);

  /* What is seen is seen under numbers, which are of the script as it was when the game was started. */
  let frame = 0;
  const live = (): void => {
    frame = requestAnimationFrame(live);
    if (board === null || sheet === null || element.offsetParent === null) return;
    const numbers = session.watching.get(path);
    flowWatch.now = Math.round(performance.now() / 16.7);
    if (numbers === undefined || numbers.source !== session.project.scripts[path]) return;
    board.live((id) => {
      const number = numbers.numbers.get(id);
      const one = number === undefined ? undefined : flowWatch.of(number);
      return one === undefined
        ? undefined
        : {
            isNow: flowWatch.now - one.at < LIT,
            ...(one.value === undefined ? {} : { value: one.value }),
          };
    });
  };
  const playing = (): void => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (session.playing === 'stopped' || picture === undefined) board?.live(null);
    else frame = requestAnimationFrame(live);
    beside();
    draw();
  };

  const draw = (): void => {
    if (sheet === null || board === null) return;
    board.draw();
    const { problem, flows } = sheet.drawing;
    const isUnwatched =
      picture !== undefined && session.playing !== 'stopped' && !session.watching.has(path);
    said.hidden = problem === null && flows.length > 0 && !isUnwatched;
    said.classList.toggle('is-bad', problem !== null);
    said.textContent =
      problem !== null
        ? `${problem} The nodes are as they were before that.`
        : isUnwatched
          ? 'Stop the game and play it again to see this script at work here.'
          : `Nothing happens in this ${what} yet. Double-click to add something.`;
  };

  const show = async (next: Shown): Promise<void> => {
    shown = next;
    localStorage.setItem(key, next);
    element.dataset['shown'] = next;
    if (picture !== undefined) session.watches(path, next !== 'words');
    beside();
    for (const one of ways.children)
      one.setAttribute('aria-selected', String((one as HTMLElement).dataset['way'] === next));
    if (next === 'words' || sheet !== null) return;
    const opened = await Sheet.open(session, path);
    if (isGone) {
      opened.dispose();
      return;
    }
    sheet = opened;
    board = new Board(opened);
    board.onMenu = (event, id) => {
      const node = opened.node(id);
      openMenu({ x: event.clientX, y: event.clientY }, [
        { label: 'Show its words', icon: 'braces', act: () => void goTo(node?.at.start ?? 0) },
        { label: 'The same again', icon: 'copy', keys: 'Ctrl D', act: () => board?.again() },
        'line',
        {
          label: board !== null && board.selection.length > 1 ? 'Delete them' : 'Delete',
          icon: 'delete',
          keys: 'Del',
          danger: true,
          act: () => board?.cut(),
        },
      ]);
    };
    fill(stage, board.element);
    drops.push(opened.on(draw), session.on('locked', draw));
    draw();
    if (session.playing !== 'stopped') playing();
  };
  /** Goes to a place in the words, beside the nodes where there is room for both. */
  const goTo = async (at: number): Promise<void> => {
    if (shown === 'nodes') await show(element.clientWidth > 900 ? 'both' : 'words');
    words.goTo({ from: at });
  };

  fill(
    ways,
    WAYS.map(([way, label]) =>
      h(
        'button',
        {
          role: 'tab',
          data: { way },
          attrs: { type: 'button' },
          on: { click: () => void show(way) },
        },
        label,
      ),
    ),
  );
  drops.push(session.on('play', playing));
  void show(shown);

  return {
    ...words,
    element,
    /* Asked as a game is about to be started, which wants a picture it can be seen in from the first. */
    isDrawn: () => {
      const is = isDrawn();
      if (is) borrow(true);
      return is;
    },
    goTo: (place) => {
      if (shown === 'nodes') void show(element.clientWidth > 900 ? 'both' : 'words');
      words.goTo(place);
    },
    dispose: () => {
      isGone = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
      borrow(false);
      if (picture !== undefined) session.watches(path, false);
      for (const drop of drops) drop();
      sheet?.dispose();
      words.dispose();
    },
  };
}
