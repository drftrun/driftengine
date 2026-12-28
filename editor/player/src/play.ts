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
import { defaultStore } from '@driftengine/core';
import { fillThisPage } from './fill.ts';
import { Held, ownFolder, roomForBlobs, sweepFolders } from './held.ts';
import { showMeasured } from './measured.ts';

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
const loading = find<HTMLElement>('#loading');
const progress = find<HTMLProgressElement>('progress');
const words = find<HTMLElement>('#loading p');

/** Where the game's files are. The hub keeps them elsewhere and says so. */
const base = new URL(document.documentElement.dataset['game'] ?? './game/', document.baseURI).href;
const at = (path: string): string => base + path.split('/').map(encodeURIComponent).join('/');

/** Whoever holds the page in a frame hears what happens, and is told nothing it could not see. */
const tell = (message: Record<string, unknown>): void => {
  if (parent !== window) parent.postMessage({ driftgame: true, ...message }, '*');
};

let knowWay: (way: ScreenWay) => void = () => undefined;
fillThisPage(new Promise((resolve) => (knowWay = resolve)), tell);

/*
 * **The engine's badge takes over the moment it is up**, and this plate goes from under it: it is the same plate, and
 * showing it again once the badge leaves was a second start that went back to the first. It is hidden and not removed,
 * because what goes wrong after that is still said on it.
 */
const badge = new MutationObserver(() => {
  if (document.querySelector('[data-drift-splash]') === null) return;
  badge.disconnect();
  loading.hidden = true;
});
badge.observe(document.body, { childList: true });

async function start(run: CodeRunner | null): Promise<void> {
  const held = new Held({
    get: (path) => fetch(at(path)),
    place: ownFolder,
    room: roomForBlobs,
    wait: (ms) => new Promise((done) => setTimeout(done, ms)),
  });
  /* What the game is comes the same way as what it is made of, and is asked for again as that is. */
  await held.load('game.json');
  const list = await held.read('game.json');
  if (list === null) throw new Error('There is no game here.');
  const { project, scripts, shaders, code = null } = JSON.parse(await list.text()) as Packed;
  knowWay(screenWayOf(project.game.settings));
  /* Asked for while the files come, and only where the game keeps anything that could follow somebody. */
  const device = defaultStore();
  const keeps = code !== null || project.game.saved.length > 0;
  const saves = savesFor(project.game, keeps ? savesHolder() : null, device);

  /* All of it before the first frame: a game that stops to fetch a sound is a game that stops. */
  const paths = Object.entries(project.assets);
  const total = paths.reduce((sum, [, one]) => sum + one.size, 0) || 1;
  held.expect(total);
  let have = 0;
  const queue = [...paths];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        const [path, asset] = next;
        await held.load(path);
        have += asset.size;
        progress.value = 0.05 + (have / total) * 0.75;
      }
    }),
  );
  progress.value = 0.85;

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
    /* `?measure=1`: how long frames take and where the graphics card spends them, in a corner. See `measured.ts`. */
    measure: asked.get('measure') === '1',
    rooms: roomsFor(project, thisPage()),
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
  progress.value = 1;
  badge.disconnect();
  loading.style.opacity = '0';
  setTimeout(() => loading.remove(), 520);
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
    badge.disconnect();
    loading.hidden = false;
    progress.hidden = true;
    const said = error instanceof Error ? error.message : String(error);
    const why = gaveUp
      ? 'The graphics of this device stopped on the way, most often because its memory was full. Close other tabs and apps.'
      : said;
    words.textContent = `It could not start here. ${why} Load the page again to try once more.`;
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
