/**
 * A finished game on a page of its own: what a web build, an installed app and the hub all open.
 *
 * Everything it needs is beside it in `game/`, so it runs from any folder of any host, and from none of ours. It is
 * built once with the studio and copied into every game: a game is its files and this.
 */
import { GamePlayer } from '@driftengine/game/player';
import type { CompiledScript, ProjectData } from '@driftengine/game';
import type { LogLine } from '@driftengine/game/player';
import { defaultStore } from '@driftengine/core';

interface Packed {
  readonly project: ProjectData;
  readonly scripts: readonly CompiledScript[];
}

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

async function start(): Promise<void> {
  const answer = await fetch(`${base}game.json`);
  if (!answer.ok) throw new Error(`The game's files did not load (${answer.status}).`);
  const { project, scripts } = (await answer.json()) as Packed;

  /* All of it before the first frame: a game that stops to fetch a sound is a game that stops. */
  const paths = Object.entries(project.assets);
  const total = paths.reduce((sum, [, one]) => sum + one.size, 0) || 1;
  const held = new Map<string, Blob>();
  let have = 0;
  const queue = [...paths];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        const [path, asset] = next;
        const file = await fetch(at(path));
        if (file.ok) held.set(path, await file.blob());
        have += asset.size;
        progress.value = 0.05 + (have / total) * 0.75;
      }
    }),
  );
  progress.value = 0.85;

  const asked = new URLSearchParams(location.search);
  const player = await GamePlayer.create({
    canvas,
    project,
    scripts,
    assets: { read: (path) => Promise.resolve(held.get(path) ?? null) },
    store: defaultStore(),
    immediate: asked.get('go') === '1',
    log: (line: LogLine) => {
      if (line.level === 'error') console.error(line.text);
      else if (line.level === 'warning') console.warn(line.text);
      tell({ log: line });
    },
  });
  (globalThis as { game?: GamePlayer }).game = player;
  progress.value = 1;
  loading.style.opacity = '0';
  setTimeout(() => loading.remove(), 520);
  canvas.focus();
  tell({ ready: true, name: project.game.name });
}

start().catch((error: unknown) => {
  progress.hidden = true;
  words.textContent = `It could not start here. ${error instanceof Error ? error.message : String(error)}`;
  tell({ failed: String(error) });
});

/* Where it is a page of its own on a real host it can be installed, and then it opens with no network. */
if (
  'serviceWorker' in navigator &&
  parent === window &&
  document.querySelector('link[rel=manifest]') !== null
)
  navigator.serviceWorker.register('./sw.js').catch(() => undefined);
