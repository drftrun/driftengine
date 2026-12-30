#!/usr/bin/env node
/**
 * A page filmed to one video file, picture by picture, however long each of them takes.
 *
 *     node node_modules/@driftengine/media/scripts/film.mjs http://localhost:5173/ --seconds=10 --fps=60 --size=1920x1080 --out=film.mp4
 *
 * or from a script of your own, which is how a trailer of many shots is made:
 *
 *     import { film } from '@driftengine/media/scripts/film.mjs';
 *
 *     await film({
 *       url: 'http://localhost:5173/',
 *       ready: 'globalThis.game',
 *       seconds: 6,
 *       out: 'shots/1.mp4',
 *       script: [
 *         { at: 0.5, hold: ['KeyW'] },
 *         { at: 2, tap: 'Space' },
 *         { at: 3, hold: [] },
 *       ],
 *     });
 *
 * or from a list of shots, which it cuts on the beat, joins and makes in every size a store wants (`filmShots.mjs`):
 *
 *     node node_modules/@driftengine/media/scripts/film.mjs trailer.json
 *
 * A screen recorder keeps what a machine managed. Here the page's clock stands still between two pictures (`filmClock.mjs`), so every one of them is
 * there and each is exactly one picture later than the one before, on a machine that draws eight a second as on one that draws two hundred. What the page
 * sounds like is rendered by the same clock (`filmSound.mjs`), so it is as exact. Nothing is asked of the page: a deployed build is filmed as it is.
 *
 * **What it needs is Chrome, Chromium or Edge, and a hardware GPU.** The browser encodes the H.264, through this package's `ClipEncoder`. ffmpeg is used
 * where it is installed, for two things: AAC sound, which Chrome cannot encode on Linux and writes as Opus there, and the pictures, where the browser has
 * no H.264 or where `encoder: 'ffmpeg'` asks for a finer file than a bitrate gives. Without it there is a film all the same.
 *
 * What it gives up is time: a film takes a second for its sixty pictures at the least, and as much longer as they take to draw. And one that the browser
 * encodes is held in memory until it is finished, which for minutes at 4K is a gigabyte and more: film those in parts, or with ffmpeg.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import { launch, requireHardwareGpu } from '@driftengine/core/scripts/browser.mjs';
import { MOBILE_DEVICE, connect } from '@driftengine/core/scripts/cdp.mjs';
import { gpuFlagsFor } from '@driftengine/core/scripts/look.mjs';
import { keyOf, touchesBetween } from '@driftengine/core/scripts/play.mjs';

import { installFilmClock, momentOf } from './filmClock.mjs';
import { installFilmPictures } from './filmPictures.mjs';
import { planScript } from './filmScript.mjs';
import { installFilmSound } from './filmSound.mjs';

/** Bits a pixel a picture. Twice what a clip for a phone is given, since a film is what the others are made from, and no more than 120 million a second. */
const BITS = 0.2;
const MOST_BITS = 120_000_000;
/** How long the page may keep one question waiting, in milliseconds: the first picture of a place compiles whatever it draws with. */
const PATIENCE_MS = 120_000;
const HEARD = 48_000;

const FFMPEG = process.env['FFMPEG_PATH'] || 'ffmpeg';
const hasFfmpeg = () => spawnSync(FFMPEG, ['-version'], { stdio: 'ignore' }).status === 0;

/** Film a page. Answers what was made of it, once the file is there. */
export async function film({
  url,
  seconds,
  out = 'film.mp4',
  fps = 60,
  width = 1920,
  height = 1080,
  /** True in the page once it can be filmed: its clock is stopped in the first frame it is. Where absent, once there is a canvas and a loop that runs. */
  ready = "document.querySelector('canvas') !== null && film.isRunning",
  bootMs = 60_000,
  /** Seconds that are played before the first picture that is kept. */
  skip = 1,
  /** What is pressed when. See `filmScript.mjs`. */
  script = [],
  /** Done in the page before every picture, with the seconds of the film and the picture's number: a function that names nothing outside itself, or its text. */
  each = null,
  /** What answers in the page which keys are held from its first picture on, as text: for whoever knows what is done and not which keys that is. */
  heldBy = null,
  /** Words over the pictures: `{ text, at, for, place, size }`, in seconds, `place` being `middle`, `low` or `high` and `size` a share of its height. */
  titles = [],
  /** `page` for what the page plays, or `none`. */
  sound = 'page',
  /** A file to lay under it from its first picture on, in anything the browser can decode. */
  track = null,
  trackGain = 1,
  /** Which canvas, by a selector: the largest where absent. `page` films the whole page instead, with what lies over the canvas, and is slower. */
  canvas = null,
  page: isWhole = false,
  /** How many times as fine the page is drawn as the film is, each way, for smoother edges. */
  scale = 1,
  backend = null,
  phone = false,
  bitrate = Math.round(Math.min(width * height * fps * BITS, MOST_BITS)),
  /** `browser`, `ffmpeg`, or `auto` for the browser where it can. */
  encoder = 'auto',
  flags = gpuFlagsFor(),
  headless = true,
  say = (line) => console.log(line),
} = {}) {
  const pictures = Math.round(seconds * fps);
  check({ url, seconds, fps, width, height, out, sound, encoder, scale, pictures });
  const before = Math.max(0, Math.round(skip * fps));
  const plan = planScript(script, fps, before);
  const laid = track === null ? null : await readFile(track);
  const doesEach = each === null ? null : typeof each === 'function' ? `(${each})` : each;
  await mkdir(path.dirname(path.resolve(out)), { recursive: true });

  const browser = await launch({
    flags: [...(flags ?? []), '--mute-audio', '--disable-renderer-backgrounding'],
    headless,
  });
  const scratch = await mkdtemp(path.join(tmpdir(), 'driftengine-film-'));
  try {
    const client = await connect(browser.port, { timeoutMs: PATIENCE_MS });
    try {
      const gpu = await requireHardwareGpu(client);
      const page = await client.page('', width, height, {
        beforeLoad: installed({ ready, width, height, canvas, bootMs, skip, seconds }),
        device: { ...(phone ? MOBILE_DEVICE : {}), deviceScaleFactor: scale },
      });
      /* The encoder goes into the page as code of its own, which a page may have forbidden. */
      await page.call('Page.setBypassCSP', { enabled: true });
      const { errorText } = await page.call('Page.navigate', { url: addressOf(url, backend) });
      if (errorText !== undefined) throw new Error(`film: ${url} did not open: ${errorText}`);
      await page.settled('globalThis.film?.isTaken', { timeoutMs: bootMs, settleMs: 0 });

      const shot = await openFilm(page, {
        encoder,
        fps,
        width,
        height,
        bitrate,
        sound,
        laid,
        scratch,
      });
      const player = playerOf(page);
      if (titles.length > 0)
        await page.eval(`film.pictures.write(${JSON.stringify(titles)}, ${fps}), 0`);
      if (heldBy !== null) await player({ hold: await page.eval(heldBy) });
      const from = await page.eval('film.now() / 1000');
      for (let i = -before; i < pictures; i += 1) {
        for (const what of plan.get(i) ?? []) await player(what);
        if (doesEach !== null) await page.eval(`(${doesEach})(${i / fps}, ${i}), 0`);
        const isKept = i >= 0;
        const look = isKept && !isWhole ? `() => film.pictures.take(${i})` : 'undefined';
        /* To the picture's own moment and not a picture further than the last, or a film of an hour ends a second off. */
        const seen = await page.eval(
          `film.step(${from * 1000 + momentOf(i + before + 1, fps)} - film.now(), ${look})`,
        );
        if (!isKept) continue;
        if (isWhole) await shot.whole(i, await photograph(page, width, height, scale));
        else if (typeof seen === 'string') await shot.picture(seen);
      }
      const size = await page.eval('film.pictures.size()');
      const heard = await page.eval(
        `(async () => {
          if (film.sound === null || ${sound === 'none' && laid === null}) return null;
          const track = ${laid === null ? 'null' : `await film.pictures.bytes(${JSON.stringify(laid.toString('base64'))})`};
          const { audio, isSilent } = await film.sound.mix(${from + momentOf(before + 1, fps) / 1000}, ${pictures / fps}, {
            withPage: ${sound === 'page'}, track, trackGain: ${trackGain}, rate: ${HEARD},
          });
          film.heard = audio;
          return isSilent ? 'silent' : 'sound';
        })()`,
      );
      const made = await shot.finish(out, heard === 'sound');
      const unheard = await page.eval('[...(film.sound?.unheard ?? [])]');
      const report = {
        out: path.resolve(out),
        pictures,
        seconds: pictures / fps,
        fps,
        width,
        height,
        drawn: size,
        gpu,
        encoder: made.encoder,
        sound: made.sound,
        unheard,
        complaints: [...new Set(page.complaints())],
      };
      for (const line of formatFilm(report)) say(line);
      await page.close();
      return report;
    } finally {
      client.close();
    }
  } finally {
    await browser.close();
    await rm(scratch, { recursive: true, force: true });
  }
}

/** What was made, as lines to read. */
export function formatFilm(report) {
  const { out, pictures, seconds, fps, width, height, drawn, encoder, sound } = report;
  const isFiner = drawn !== null && (drawn[0] !== width || drawn[1] !== height);
  return [
    `${out}: ${pictures} pictures, ${Number(seconds.toFixed(3))} s at ${fps} a second, ${width}x${height}${isFiner ? `, from a canvas of ${drawn[0]}x${drawn[1]}` : ''}`,
    `encoded by ${encoder}, ${sound === null ? 'no sound' : `with ${sound} sound`}`,
    ...(sound === 'Opus'
      ? [
          'Opus in an .mp4 plays in browsers and VLC, and not in every app. With ffmpeg installed the sound is AAC.',
        ]
      : []),
    ...report.unheard.map((what) => `not heard: ${what}`),
    ...report.complaints.map((line) => `the page said: ${line}`),
  ];
}

function check({ url, seconds, fps, width, height, out, sound, encoder, scale, pictures }) {
  const refuse = (what) => {
    throw new Error(`film: ${what}`);
  };
  if (typeof url !== 'string') refuse('pass the address of the running page as `url`');
  if (!(seconds > 0) || !(fps > 0) || !(pictures >= 1))
    refuse(
      `${seconds} seconds at ${fps} pictures a second is no film. Pass \`seconds\` and \`fps\``,
    );
  for (const side of [width, height])
    if (!Number.isInteger(side) || side < 2 || side % 2 !== 0)
      refuse(`${width}x${height} is no size for a film: H.264 wants whole, even numbers`);
  if (path.extname(out).toLowerCase() !== '.mp4') refuse(`it writes an .mp4, and ${out} is none`);
  if (!['page', 'none'].includes(sound))
    refuse(`sound is \`page\` or \`none\`, and not ${sound}. A file is passed as \`track\``);
  if (!['auto', 'browser', 'ffmpeg'].includes(encoder))
    refuse(`encoder is \`auto\`, \`browser\` or \`ffmpeg\`, and not ${encoder}`);
  if (!(scale > 0)) refuse(`${scale} is no scale`);
}

/** The page's address, without the engine's badge, which holds the loop for three seconds and covers the canvas while it does. */
function addressOf(url, backend) {
  const to = new URL(url);
  to.searchParams.set('splash', '0');
  if (backend !== null) to.searchParams.set('backend', backend);
  return to.toString();
}

/** What goes into the page before anything of its own. Only into the page itself: a frame inside of it is not what is filmed, and nobody would step it. */
function installed({ ready, width, height, canvas, bootMs, skip, seconds }) {
  return `if (window.top === window) {
    const clock = (${installFilmClock})(window, { ready: () => (${ready}) });
    clock.sound = (${installFilmSound})(window, clock, { seconds: ${bootMs / 1000 + skip + seconds + 2} });
    clock.pictures = (${installFilmPictures})(window, clock, ${JSON.stringify({ width, height, canvas })});
  }`;
}

async function photograph(page, width, height, scale) {
  const { data } = await page.call('Page.captureScreenshot', {
    format: 'png',
    optimizeForSpeed: true,
    clip: { x: 0, y: 0, width, height, scale: 1 },
    captureBeyondViewport: false,
  });
  return { data, isLarger: scale !== 1 };
}

/** Whoever presses the page's keys, holds what is held and lets go of what is not. The machine's own are never touched. */
function playerOf(page) {
  let held = new Set();
  const pressed = new Set();
  let down = new Set();
  let fingers = new Map();
  const keys = async () => {
    const wanted = new Set([...held, ...pressed]);
    for (const code of down)
      if (!wanted.has(code))
        await page.call('Input.dispatchKeyEvent', { type: 'keyUp', ...keyOf(code) });
    for (const code of wanted)
      if (!down.has(code))
        await page.call('Input.dispatchKeyEvent', { type: 'keyDown', ...keyOf(code) });
    down = wanted;
  };
  let isDown = false;
  return async (what) => {
    if (what.hold !== undefined) held = new Set(what.hold);
    if (what.press !== undefined) pressed.add(what.press);
    if (what.release !== undefined) pressed.delete(what.release);
    if (what.hold !== undefined || what.press !== undefined || what.release !== undefined)
      return void (await keys());
    if (what.run !== undefined) return void (await page.eval(`(${what.run}), 0`));
    if (what.touch !== undefined) {
      const after = new Map();
      what.touch.forEach((at, id) => {
        if (at !== null) after.set(id, at);
      });
      for (const message of touchesBetween(fingers, after))
        await page.call('Input.dispatchTouchEvent', message);
      fingers = after;
      return;
    }
    const [x, y] = what.at;
    if (what.mouse === 'mousePressed') {
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      isDown = true;
    }
    await page.call('Input.dispatchMouseEvent', {
      type: what.mouse,
      x,
      y,
      ...(isDown ? { button: 'left', buttons: 1 } : {}),
      ...(what.mouse === 'mouseMoved' ? {} : { clickCount: 1 }),
    });
    if (what.mouse === 'mouseReleased') isDown = false;
  };
}

/**
 * Where the pictures go: `picture` takes a JPEG that the page handed out, `whole` a photograph of the page, and `finish` writes the file with what was
 * heard, or without.
 */
async function openFilm(page, { encoder, fps, width, height, bitrate, sound, laid, scratch }) {
  const wantsSound = sound === 'page' || laid !== null;
  const canFfmpeg = hasFfmpeg();
  if (encoder === 'ffmpeg' && !canFfmpeg)
    throw new Error(
      `film: ${FFMPEG} does not run. Install ffmpeg, set FFMPEG_PATH to it, or leave \`encoder\` out for the browser's own`,
    );
  if (encoder !== 'ffmpeg') {
    await page.eval(`(async () => { ${mediaInPage()} })()`);
    const can = await page.eval(
      `(async () => (await film.media.framesReachEncoder()) !== 'empty' && (await film.media.clipEncodingSupported(${JSON.stringify({ width, height, fps, bitrate })})))()`,
    );
    const hasAac =
      can &&
      (await page.eval(
        `AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: ${HEARD}, numberOfChannels: 2, bitrate: 192000 }).then((one) => one.supported === true, () => false)`,
      ));
    if (can)
      return openInBrowser(page, {
        fps,
        bitrate,
        scratch,
        wantsSound,
        isAdded: canFfmpeg && !hasAac,
      });
    if (encoder === 'browser' || !canFfmpeg)
      throw new Error(
        `film: this browser encodes no H.264 of ${width}x${height} at ${fps} a second${canFfmpeg ? '. Leave `encoder` out and ffmpeg does it' : ', and ffmpeg, which could, is not installed'}`,
      );
  }
  return openInFfmpeg(page, { fps, width, height, scratch });
}

async function openInBrowser(page, { fps, bitrate, scratch, wantsSound, isAdded }) {
  const codec = await page.eval(
    `film.pictures.open(film.media, ${JSON.stringify({ fps, bitrate, sound: wantsSound && !isAdded })})`,
  );
  return {
    picture: async () => {},
    whole: async (i, { data }) => {
      await page.eval(`film.pictures.give(${i}, ${JSON.stringify(data)})`);
    },
    async finish(out, isHeard) {
      const file = await held(
        page,
        `film.pictures.finish(${codec === null ? 'null' : 'film.heard ?? null'})`,
      );
      if (!isAdded || !isHeard) await writeFile(out, file);
      else {
        const silent = path.join(scratch, 'pictures.mp4');
        await writeFile(silent, file);
        await addSound(page, silent, out, scratch);
      }
      const isAac = codec === 'aac' || (isAdded && isHeard);
      return {
        encoder: isAdded && isHeard ? 'the browser, its sound by ffmpeg' : 'the browser',
        sound: isAac ? 'AAC' : codec === 'opus' ? 'Opus' : null,
      };
    },
  };
}

async function openInFfmpeg(page, { fps, width, height, scratch }) {
  const silent = path.join(scratch, 'pictures.mp4');
  let child = null;
  let failed = null;
  const start = (kind) => {
    child = spawn(
      FFMPEG,
      [
        ...[
          '-v',
          'error',
          '-y',
          ...(kind === 'png' ? ['-f', 'image2pipe', '-c:v', 'png'] : ['-f', 'mjpeg']),
        ],
        ...['-framerate', String(fps), '-i', '-'],
        /* Said in full, since a picture that is not said to be in the colours of a film is shown in those of a television of 1990. */
        ...[
          '-vf',
          `scale=${width}:${height}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`,
        ],
        ...[
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          '-color_range',
          'tv',
        ],
        ...['-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-r', String(fps)],
        ...['-movflags', '+faststart', silent],
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    child.done = new Promise((go) => {
      child.on('error', (error) => go((failed = error)));
      child.on('close', (code) =>
        go(code === 0 ? null : (failed = new Error(`ffmpeg ended with ${code}`))),
      );
    });
    child.stdin.on('error', (error) => (failed ??= error));
  };
  const write = async (kind, base64) => {
    if (child === null) start(kind);
    if (failed !== null) throw failed;
    if (!child.stdin.write(Buffer.from(base64, 'base64')))
      await Promise.race([new Promise((go) => child.stdin.once('drain', go)), child.done]);
  };
  return {
    picture: (jpeg) => write('jpeg', jpeg),
    whole: (_, { data }) => write('png', data),
    async finish(out, isHeard) {
      child.stdin.end();
      await child.done;
      if (failed !== null) throw failed;
      if (isHeard) await addSound(page, silent, out, scratch);
      else await writeFile(out, await readFile(silent));
      return { encoder: 'ffmpeg', sound: isHeard ? 'AAC' : null };
    },
  };
}

/** The pictures as they are, and what was heard as AAC beside them. */
async function addSound(page, silent, out, scratch) {
  const heard = path.join(scratch, 'heard.f32');
  await writeFile(heard, await held(page, 'film.pictures.hold(film.heard)'));
  const { status, stderr } = spawnSync(
    FFMPEG,
    [
      ...[
        '-v',
        'error',
        '-y',
        '-i',
        silent,
        '-f',
        'f32le',
        '-ar',
        String(HEARD),
        '-ac',
        '2',
        '-i',
        heard,
      ],
      ...[
        '-map',
        '0:v',
        '-map',
        '1:a',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '256k',
        '-movflags',
        '+faststart',
        out,
      ],
    ],
    { encoding: 'utf8' },
  );
  if (status !== 0) throw new Error(`film: ffmpeg could not add the sound: ${stderr}`);
}

/** What the page holds after `expression`, which answers how many bytes that is, a piece at a time. */
async function held(page, expression) {
  const size = await page.eval(expression);
  const piece = await page.eval('film.pictures.PIECE');
  const parts = [];
  for (let from = 0; from < size; from += piece)
    parts.push(Buffer.from(await page.eval(`film.pictures.piece(${from})`), 'base64'));
  return Buffer.concat(parts);
}

/** This package's encoder as code that puts it into a page that never installed it: each module at an address made for it, those it imports first. */
function mediaInPage() {
  const built = new URL('../dist/', import.meta.url);
  if (!existsSync(new URL('clipEncoder.js', built)))
    throw new Error(
      `film: ${fileURLToPath(built)} is not there. In a checkout of the engine, npm run build makes it`,
    );
  const sources = {
    muxer: readFileSync(new URL(import.meta.resolve('mp4-muxer')), 'utf8'),
    support: readFileSync(new URL('clipSupport.js', built), 'utf8'),
    encoder: readFileSync(new URL('clipEncoder.js', built), 'utf8'),
    delivery: readFileSync(new URL('frameDelivery.js', built), 'utf8'),
  };
  return `
    const at = {};
    const put = (name, source) => {
      const known = { './clipSupport.js': at.support, 'mp4-muxer': at.muxer };
      const text = source.replace(/(['"])(\\.\\/clipSupport\\.js|mp4-muxer)\\1/g, (_, quote, from) => quote + known[from] + quote);
      at[name] = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
    };
    for (const [name, source] of Object.entries(${JSON.stringify(sources)})) put(name, source);
    film.media = { ...(await import(at.encoder)), ...(await import(at.support)), ...(await import(at.delivery)) };`;
}

/** The command line: the page's address, and each of the options above by its name. */
async function main() {
  const text = { type: 'string' };
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      ...{
        seconds: text,
        fps: text,
        size: text,
        out: { ...text, short: 'o' },
        ready: text,
        skip: text,
      },
      ...{ script: text, sound: text, track: text, 'track-gain': text, canvas: text, scale: text },
      ...{ backend: text, bitrate: text, encoder: text },
      ...{
        page: { type: 'boolean' },
        phone: { type: 'boolean' },
        headed: { type: 'boolean' },
        again: { type: 'boolean' },
      },
    },
  });
  /* A script is a list of moments, or an object with that and any other option. What is typed goes before what is written. */
  let written = {};
  if (values.script !== undefined) {
    const file = path.resolve(values.script);
    const said = file.endsWith('.json')
      ? JSON.parse(await readFile(file, 'utf8'))
      : (await import(pathToFileURL(file).href)).default;
    written = Array.isArray(said) ? { script: said } : said;
  }
  const typed = {};
  for (const name of ['seconds', 'fps', 'skip', 'scale', 'bitrate'])
    if (values[name] !== undefined) typed[name] = Number(values[name]);
  for (const name of [
    'out',
    'ready',
    'sound',
    'track',
    'canvas',
    'backend',
    'encoder',
    'page',
    'phone',
  ])
    if (values[name] !== undefined) typed[name] = values[name];
  if (values['track-gain'] !== undefined) typed.trackGain = Number(values['track-gain']);
  if (values.headed) typed.headless = false;
  if (values.size !== undefined) [typed.width, typed.height] = values.size.split('x').map(Number);
  /* A list of shots is a file and no address. */
  if (positionals[0]?.endsWith('.json')) {
    const list = JSON.parse(await readFile(positionals[0], 'utf8'));
    const { filmShots } = await import('./filmShots.mjs');
    await filmShots({ ...list, ...typed }, { film, again: values.again === true });
    return;
  }
  if (positionals[0] !== undefined) typed.url = positionals[0];
  await film({ ...written, ...typed });
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
