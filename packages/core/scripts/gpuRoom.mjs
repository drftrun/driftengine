/**
 * Whether the graphics card has room for one more browser.
 *
 * A card that is full does not refuse whoever fills it: the next to ask for memory is refused, and on a desktop that is what draws the desktop. Two tools that
 * photographed two games at once, each of them right to, once ended with every window closed. So a browser is opened only while there is memory left for it, and
 * waits for it where there is not.
 *
 * It is read where Linux says it, for AMD cards. Anywhere else nothing is known, and nothing is held back: a guard that guesses would stop work that is fine.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const CARDS = '/sys/class/drm';
/** A chip that has less than this of its own draws in the machine's memory, and what it says here is nothing about that. In MB. */
const OWN = 3000;
/** What a page of a large game takes on the whole, and what one that was opened a moment ago has yet to take. */
const NEEDS = 2500;
const TO_COME = 1500;

/** The largest card's memory in MB, or null where it is not told. */
export function gpuMemory(from = CARDS) {
  if (!existsSync(from)) return null;
  let found = null;
  for (const name of readdirSync(from)) {
    if (!/^card\d+$/.test(name)) continue;
    const of = (what) =>
      Number(readFileSync(path.join(from, name, 'device', what), 'utf8')) / 1_048_576;
    try {
      const [total, used] = [of('mem_info_vram_total'), of('mem_info_vram_used')];
      if (total >= OWN && (found === null || total > found.total))
        found = { total, used, free: total - used };
    } catch {
      /* another make of card, which says it otherwise or not at all */
    }
  }
  return found;
}

/**
 * Comes back once there is room, and throws with what there is where there is none for `waitMs`. `young` is how many browsers were opened just now and have not
 * taken what they will.
 */
export async function roomOnGpu({
  waitMs = 90_000,
  young = () => 0,
  read = gpuMemory,
  pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  say = (line) => process.stderr.write(`${line}\n`),
} = {}) {
  let waited = 0;
  for (;;) {
    const memory = read();
    if (memory === null) return;
    const least = Math.min(NEEDS, memory.total * 0.3) + young() * TO_COME;
    if (memory.free >= least) return;
    const gb = (mb) => (mb / 1024).toFixed(1);
    const is = `the graphics card has ${gb(memory.free)} GB free of ${gb(memory.total)}, and a browser is opened with ${gb(least)}`;
    if (waited >= waitMs)
      throw new Error(
        `${is}. Something else is drawing: close it, or run this again once it is done. DRIFTENGINE_GPU_ROOM=0 opens one all the same.`,
      );
    if (waited === 0) say(`Waiting: ${is}.`);
    await pause(1000);
    waited += 1000;
  }
}

/** What stays free for whoever draws the desktop, in MB: less of a small card, whose desktop takes less as well. */
const FLOOR = 1200;
/**
 * Watched for as long as a browser of ours is open, since what it takes comes later: a tool that leaves its pages open fills a card that was half empty when it
 * began. `close` is called once, when there was too little left twice in a row, so that a page that frees its memory as another opens is let be. Answers how to stop.
 */
export function watchGpu(
  close,
  { read = gpuMemory, every = 500, say = (line) => process.stderr.write(`${line}\n`) } = {},
) {
  let low = 0;
  const timer = setInterval(() => {
    const memory = read();
    if (memory === null) return stop();
    low = memory.free < Math.min(FLOOR, memory.total * 0.08) ? low + 1 : 0;
    if (low < 2) return;
    stop();
    say(
      `The browser was closed: ${(memory.free / 1024).toFixed(1)} GB were left of the graphics card's ${(memory.total / 1024).toFixed(1)}, and the desktop draws with it too. Does what runs here close its pages?`,
    );
    close();
  }, every);
  /* It keeps nobody waiting who is done otherwise. */
  timer.unref?.();
  const stop = () => clearInterval(timer);
  return stop;
}
