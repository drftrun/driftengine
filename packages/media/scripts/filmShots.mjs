/**
 * A trailer out of a list of shots: each filmed by itself, cut on the beat of the music, joined, and in as many sizes as a store wants.
 *
 *     { "url": "http://localhost:5173/", "out": "trailer.mp4", "sizes": { "wide": "1920x1080", "tall": "1080x1920" },
 *       "music": { "file": "song.opus", "bpm": 112, "begins": 0.35 },
 *       "shots": [
 *         { "name": "gate", "beats": 8, "place": "gate", "camera": [
 *             { "eye": [0, 2, 9], "at": [0, 1.5, 0] }, { "eye": [3, 2.4, 6], "at": [0, 1.5, 0], "fov": 40 } ] },
 *         { "name": "run", "beats": 4, "place": "bridge", "act": "run", "title": { "text": "OUT NOW", "at": 0.4, "for": 1.6 } } ] }
 *
 * The game says where its places are, what is done there and whose the camera is with `forTools()` of `@driftengine/core`, as for `driftengine shoot`. A shot may be
 * a `script` of keys as well, or an address of its own.
 *
 * **A shot is filmed again when it has changed, or the page has**, and is otherwise the one that was filmed: a trailer of thirty shots is minutes, and one of its cuts
 * is a second. What says that the page has changed is its first file, which a build names its code in. A page that is being worked on says nothing there: `again` films all.
 *
 * What it gives up is a crossfade, for which two shots would have to be drawn at once: a cut is a cut. It needs ffmpeg, which joins them and lays the music under.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const FFMPEG = process.env.FFMPEG_PATH ?? 'ffmpeg';

const refuse = (what) => {
  throw new Error(`shots: ${what}`);
};

/** `1920x1080` as two numbers. */
export function sizeOf(said) {
  const [, width, height] = /^(\d+)x(\d+)$/.exec(said) ?? refuse(`${said} is no size: 1920x1080`);
  return [Number(width), Number(height)];
}

/**
 * Where on its way a camera is, `share` of it gone by: through each of its places, from rest and to rest, with a curve through those between.
 *
 * **This goes into the page as text, so it may name nothing that is not its own.**
 */
export function cameraAt(keys, share) {
  if (keys.length === 1) return keys[0];
  const eased = share * share * (3 - 2 * share);
  const along = Math.min(keys.length - 1.000001, Math.max(0, eased * (keys.length - 1)));
  const i = Math.floor(along);
  const t = along - i;
  const four = [i - 1, i, i + 1, i + 2].map((k) => keys[Math.min(keys.length - 1, Math.max(0, k))]);
  const between = ([a, b, c, d]) =>
    0.5 *
    (2 * b +
      (c - a) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (3 * b - a - 3 * c + d) * t * t * t);
  const three = (name) => [0, 1, 2].map((k) => between(four.map((one) => one[name][k])));
  return { eye: three('eye'), at: three('at'), fovYDeg: between(four.map(({ fov }) => fov ?? 50)) };
}

/** Each shot with where it begins and how long it is, to the picture: a cut is where a beat is, and what a picture is off by is not added up from shot to shot. */
export function planShots({ shots, music, fps = 60 }) {
  if (!Array.isArray(shots) || shots.length === 0) refuse('there is none in the list');
  const names = new Set();
  const beat = music?.bpm === undefined ? null : 60 / music.bpm;
  /* What the music has before its first beat goes to the first shot, so that every cut after it is on one. */
  const lead = beat === null ? 0 : (music.begins ?? 0);
  let beats = 0;
  let free = 0;
  let from = 0;
  return shots.map((shot, i) => {
    const name = shot.name ?? `shot-${i + 1}`;
    if (names.has(name)) refuse(`two are called "${name}"`);
    names.add(name);
    if ((shot.beats === undefined) === (shot.seconds === undefined))
      refuse(`"${name}" says neither or both of beats and seconds`);
    if (shot.beats !== undefined && beat === null)
      refuse(`"${name}" is ${shot.beats} beats long, and "music" has no "bpm"`);
    if (shot.beats === undefined) free += shot.seconds;
    else beats += shot.beats;
    const ends = Math.round((lead + beats * (beat ?? 0) + free) * fps);
    const pictures = ends - from;
    if (!(pictures >= 1)) refuse(`"${name}" is not one picture long`);
    const planned = { ...shot, name, from, pictures, seconds: pictures / fps };
    from = ends;
    return planned;
  });
}

/** What a shot does in the page before each of its pictures, as text: its place and what is done there once, and its camera every time. */
export function eachOf({ name, place, act, camera, seconds }) {
  if (place === undefined && act === undefined && camera === undefined) return null;
  return `(seconds) => {
    const game = globalThis.__driftengineGame;
    if (game === undefined) throw new Error('The game told the tools nothing: call forTools() of @driftengine/core');
    if (globalThis.__shot !== ${JSON.stringify(name)}) {
      globalThis.__shot = ${JSON.stringify(name)};
      const place = ${JSON.stringify(place ?? null)}, act = ${JSON.stringify(act ?? null)};
      if (place !== null) {
        if (!(game.places ?? []).includes(place)) throw new Error('There is no place "' + place + '": ' + (game.places ?? []).join(', '));
        void game.put(place);
      }
      if (act !== null) {
        const does = game.acts?.[act];
        if (does === undefined) throw new Error('Nothing is called "' + act + '": ' + Object.keys(game.acts ?? {}).join(', '));
        does.begin?.();
      }
    }
    const keys = ${JSON.stringify(camera ?? null)};
    if (keys !== null) game.camera((${cameraAt})(keys, Math.min(1, Math.max(0, seconds / ${seconds}))));
  }`;
}

/** What a shot is kept under: all that it is made from. */
export const shotKey = (shot, how) =>
  createHash('sha256')
    .update(JSON.stringify([shot, how]))
    .digest('hex')
    .slice(0, 16);

const run = (args, what) => {
  const { status, stderr, error } = spawnSync(FFMPEG, ['-v', 'error', '-y', ...args], {
    encoding: 'utf8',
  });
  if (status !== 0) refuse(`ffmpeg could not ${what}: ${error?.message ?? stderr}`);
};

/** Film every shot of a list that is not filmed yet, and join them. Answers the files that were made. `film` is this package's. */
export async function filmShots(
  list,
  { film, folder = '.driftengine/shots', again = false, say = (line) => console.log(line) },
) {
  const {
    url,
    out = 'trailer.mp4',
    fps = 60,
    music,
    sound = music === undefined ? 'page' : 'none',
  } = list;
  if (typeof url !== 'string') refuse('"url" is the address of the running game');
  const plan = planShots(list);
  if (spawnSync(FFMPEG, ['-version'], { stdio: 'ignore' }).status !== 0)
    refuse(
      `${FFMPEG} does not run, and it is what joins them. Install ffmpeg, or set FFMPEG_PATH to it`,
    );
  if (music !== undefined && !existsSync(music.file)) refuse(`there is no ${music.file}`);
  await mkdir(folder, { recursive: true });
  const sizes = Object.entries(list.sizes ?? { '': list.size ?? '1920x1080' });
  const pages = new Map();
  const pageOf = async (address) => {
    if (!pages.has(address)) pages.set(address, await (await fetch(address)).text());
    return pages.get(address);
  };
  const made = [];
  for (const [called, said] of sizes) {
    const [width, height] = sizeOf(said);
    const files = [];
    for (const shot of plan) {
      const address = new URL(shot.url ?? '', url).toString();
      const { name, pictures, seconds, from: _, ...told } = shot;
      const key = shotKey(
        { ...told, name, pictures },
        { width, height, fps, sound, page: await pageOf(address) },
      );
      const file = path.resolve(folder, `${name}-${width}x${height}-${key}.mp4`);
      files.push(file);
      if (!again && existsSync(file)) {
        say(`${name}: as it was`);
        continue;
      }
      say(`${name}: ${pictures} pictures`);
      await film({
        url: address,
        seconds,
        fps,
        width,
        height,
        out: file,
        sound,
        encoder: 'ffmpeg',
        skip: shot.skip ?? list.skip ?? 1,
        ready:
          shot.ready ??
          list.ready ??
          'globalThis.__driftengineGame?.ready() ?? (document.querySelector("canvas") !== null && film.isRunning)',
        heldBy:
          shot.act === undefined
            ? null
            : `globalThis.__driftengineGame?.acts?.[${JSON.stringify(shot.act)}]?.held ?? []`,
        script: shot.script ?? [],
        each: eachOf(shot),
        titles: shot.title === undefined ? [] : [shot.title].flat(),
        say: () => {},
      });
    }
    const joined = path.resolve(called === '' ? out : out.replace(/\.mp4$/i, `-${called}.mp4`));
    const written = path.resolve(folder, `list-${width}x${height}.txt`);
    await writeFile(
      written,
      files.map((file) => `file '${file.replaceAll("'", "'\\''")}'`).join('\n'),
    );
    const length = plan.reduce((sum, { pictures }) => sum + pictures, 0) / fps;
    const isHeard = sound === 'page';
    run(
      [
        ...['-f', 'concat', '-safe', '0', '-i', written],
        ...(music === undefined ? [] : ['-i', music.file]),
        ...['-map', '0:v', '-c:v', 'copy', '-t', String(length)],
        ...(music === undefined
          ? isHeard
            ? ['-map', '0:a?', '-c:a', 'aac', '-b:a', '256k']
            : []
          : [
              '-filter_complex',
              `[1:a]volume=${music.gain ?? 1},afade=t=out:st=${Math.max(0, length - (music.fade ?? 1))}:d=${music.fade ?? 1}[m]${isHeard ? ';[0:a][m]amix=inputs=2:duration=first:normalize=0[a]' : ''}`,
              ...['-map', isHeard ? '[a]' : '[m]', '-c:a', 'aac', '-b:a', '256k'],
            ]),
        ...['-movflags', '+faststart', joined],
      ],
      'join them',
    );
    say(`${joined}: ${plan.length} shots, ${length.toFixed(2)} s, ${width}x${height}`);
    made.push(joined);
  }
  return made;
}
