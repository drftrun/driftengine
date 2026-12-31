/**
 * A finished game on a page of its own: what a web build, an installed app and the hub all open.
 *
 * Everything it needs is beside it in `game/`, so it runs from any folder of any host, and from none of ours. It is
 * built once with the studio and copied into every game: a game is its files and this.
 *
 * Twice, in fact. `main.ts` plays a game of files, and `code.ts` one that has code of its own, which may ask for any part of
 * the engine: told apart when a game is delivered, so that the first is not larger for what it does not use.
 */
import { screenWayOf } from '@driftengine/game';
import { openGame, roomsFor, savesFor, savesHolder, thisPage } from '@driftengine/game/player';
import type {
  CodeBundle,
  CompiledScript,
  CompiledShader,
  GameCode,
  ScreenWay,
  ProjectData,
} from '@driftengine/game';
import type { LogLine } from '@driftengine/game/player';
import { SplashProgress, defaultStore, reached, saySplash } from '@driftengine/core';
import { fillThisPage } from './fill.ts';
import { Fetching } from './fetching.ts';
import { Held, ownFolder, roomForBlobs, sweepFolders } from './held.ts';
import { packed } from './line.ts';
import { showMeasured } from './measured.ts';
import { AGAIN, downloading, lost, quietly, sharesOf, starting, wentWrong } from './saying.ts';

interface Packed {
  readonly project: ProjectData;
  readonly scripts: readonly CompiledScript[];
  /** Its shaders, made for both backends, where it has any. */
  readonly shaders?: readonly CompiledShader[];
  /** The game's own code, made into one module, where it has any. */
  readonly code?: CodeBundle | null;
}

/** Runs a game's code, where this is the player that can. */
export type CodeRunner = (code: CodeBundle) => Promise<{
  readonly code: GameCode;
  readonly explain: (error: unknown) => string;
}>;

const find = <T extends Element>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (found === null) throw new Error(`The page has no ${selector}.`);
  return found;
};

const canvas = find<HTMLCanvasElement>('canvas');
const plate = find<HTMLElement>('[data-drift-plate]');

/** Where the game's files are. The hub keeps them elsewhere and says so. */
const base = new URL(document.documentElement.dataset['game'] ?? './game/', document.baseURI).href;
const at = (path: string): string => base + path.split('/').map(encodeURIComponent).join('/');

/** Whoever holds the page in a frame hears what happens, and is told nothing it could not see. */
const tell = (message: Record<string, unknown>): void => {
  if (parent !== window) parent.postMessage({ driftgame: true, ...message }, '*');
};

const downloadingOf = (name: string) => (have: number, all: number) => downloading(name, have, all);

/** The line is gone: a button on the badge, and it goes on by itself where the device says it has a line again. */
const asksToGoOn = (why: unknown): Promise<void> =>
  new Promise((done) => {
    saySplash({ words: lost(why) });
    const button = document.createElement('button');
    button.textContent = AGAIN;
    button.className = 'again';
    const goOn = (): void => {
      removeEventListener('online', goOn);
      button.remove();
      done();
    };
    button.addEventListener('click', goOn);
    addEventListener('online', goOn);
    plate.append(button);
    button.focus();
  });

let knowWay: (way: ScreenWay) => void = () => undefined;
fillThisPage(new Promise((resolve) => (knowWay = resolve)), tell);

async function start(run: CodeRunner | null): Promise<void> {
  const held = new Held({
    get: (path, signal, rest) =>
      fetch(at(path), { signal, ...(rest === undefined ? {} : { headers: rest }) }),
    pack: packed,
    place: ownFolder,
    room: roomForBlobs,
    wait: (ms) => new Promise((done) => setTimeout(done, ms)),
  });
  /* What the game is comes the same way as what it is made of, and is asked for again as that is. */
  const fetching = new Fetching(held, asksToGoOn);
  await fetching.all([['game.json', 0]]);
  const list = await held.read('game.json');
  if (list === null) throw new Error('There is no game here.');
  const { project, scripts, shaders, code = null } = JSON.parse(await list.text()) as Packed;
  const { name } = project.game;
  document.title = name;
  find('h1').textContent = name;
  knowWay(screenWayOf(project.game.settings));
  /* Asked for while the files come, and only where the game keeps anything that could follow somebody. */
  const device = defaultStore();
  const keeps = code !== null || project.game.saved.length > 0;
  const saves = savesFor(project.game, keeps ? savesHolder() : null, device);

  /* All of it before the first frame: a game that stops to fetch a sound is a game that stops. */
  const paths = Object.entries(project.assets);
  const total = paths.reduce((sum, [, one]) => sum + one.size, 0) || 1;
  held.expect(total);
  const isProgram = code !== null;
  const bar = new SplashProgress(sharesOf(total, isProgram));
  bar.set('files', 0, downloading(name, 0, total));
  await fetching.all(
    paths.map(([path, asset]) => [path, asset.size]),
    (have, isQuiet) =>
      bar.set('files', have / total, (isQuiet ? quietly : downloadingOf(name))(have, total)),
  );
  bar.set('files', 1, starting(name));
  if (isProgram) saySplash({ done: null });

  const asked = new URLSearchParams(location.search);
  const opened = await openGame({
    canvas,
    project,
    scripts,
    ...(shaders === undefined ? {} : { shaders }),
    ...(code === null || run === null ? {} : await run(code)),
    assets: { read: (path) => held.read(path) },
    store: device,
    saves: await saves,
    immediate: asked.get('go') === '1',
    onProgress: (done) => {
      if (!isProgram) bar.set('start', done);
    },
    /* `?measure=1`: how long frames take and where the graphics card spends them, in a corner. See `measured.ts`. */
    measure: asked.get('measure') === '1',
    rooms: roomsFor(project, thisPage()),
    /* Which scene somebody got to, for the page that shows the game and keeps count of it. */
    onScene: (name) => reached(name),
    log: (line: LogLine) => {
      if (line.level === 'error') console.error(line.text);
      else if (line.level === 'warning') console.warn(line.text);
      tell({ log: line });
    },
  });
  /* Its own page would stand there for ever, with whatever it had drawn by then. */
  if (opened.wrong !== null) {
    opened.dispose();
    throw new Error(opened.wrong);
  }
  (globalThis as { game?: unknown }).game = opened.player ?? opened;
  if (asked.get('measure') === '1' && opened.player !== null) showMeasured(opened.player);
  /* The badge takes the plate with it as it leaves. Where there is none, as in an app whose window showed its own, it goes now. */
  if (!plate.hasAttribute('data-drift-splash')) plate.hidden = true;
  void sweepFolders().catch(() => undefined);
  canvas.focus();
  tell({ ready: true, name: project.game.name });
}

/*
 * A device whose graphics give up takes along whatever was being made with them, and every error after that is about
 * something else: a shader that does not compile, a picture that is of another context.
 */
let gaveUp = false;
document.addEventListener('webglcontextlost', () => (gaveUp = true), true);

/** Open the game beside this page. */
export function play(run: CodeRunner | null): void {
  start(run).catch((error: unknown) => {
    saySplash({ words: wentWrong(error, gaveUp), failed: true });
    tell({ failed: String(error) });
  });
  keep();
}

/* Where it is a page of its own on a real host it can be installed, and then it opens with no network. */
function keep(): void {
  if (
    'serviceWorker' in navigator &&
    parent === window &&
    document.querySelector('link[rel=manifest]') !== null
  )
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
