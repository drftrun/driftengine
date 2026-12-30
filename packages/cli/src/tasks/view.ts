import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { decodePng, rgbaOf } from '@driftengine/core/scripts/png.mjs';
import { writeWhole } from '../cache.ts';
import { encoded, sheetOf } from '../game/sheet.ts';
import { EFFECT_LIGHTS, effectLit, momentsOf, soundDrawn } from '../model/alone.ts';
import { describe, inWords } from '../model/describe.ts';
import { openModel } from '../model/disk.ts';
import type { Model } from '../model/step.ts';
import { invertedMatrix } from '@driftengine/animation';
import { type Side, photographed } from '../model/pictures.ts';
import { SHOWN, type Shown } from '../model/shown.ts';
import { measured } from '../sound/level.ts';
import { SOUND } from '../sound/pack.ts';
import { RATE, withStudio } from '../sound/studio.ts';
import { type Answer, Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

const WAYS = Object.keys(SHOWN) as Shown[];

export const view = defineTask({
  name: 'view',
  about: 'A model, an effect or a sound alone: what is in it, what is wrong, a picture',
  takes: '<model | effect.fx.json | sound>',
  examples: [
    'driftengine view hero.glb',
    'driftengine view hall.drft -o hall.png --as light',
    'driftengine view hero.drft -o walk.png --clip walk --sides 1 --moments 8',
    'driftengine view effects/blast.fx.json -o blast.png --moments 8',
    'driftengine view sounds/door.wav -o door.png',
  ],
  notes: [
    'It takes every format the engine reads. Without -o it says what is in the file and takes no picture.',
    'An effect of driftengine fx is shown with a lamp on its right, over it and behind it, and by what it gives off itself. A sound is told by how long and how loud it is and what is wrong with it, and drawn along time, darker where nothing is heard.',
    `--as: ${WAYS.map((way) => `${way} (${SHOWN[way].toLowerCase()})`).join(', ')}.`,
  ],
  options: {
    out: { kind: 'text', short: 'o', about: 'A .png or .jpg for the pictures' },
    as: { kind: 'choice', of: WAYS, about: 'How it is shown' },
    sides: { kind: 'number', least: 1, most: 12, about: 'From how many sides: 4 where left out' },
    from: { kind: 'text', about: 'From one side: degrees round and up, as 40,15' },
    near: { kind: 'number', least: 0.2, most: 50, about: '2 is twice as near' },
    at: { kind: 'text', about: 'The joint it looks at, close to: head' },
    part: { kind: 'text', about: 'Parts to draw a line round' },
    edges: { kind: 'flag', about: 'Its triangles drawn over it' },
    bodies: { kind: 'flag', about: 'What it collides as drawn over it' },
    clip: { kind: 'text', about: 'In one of its movements' },
    shapes: {
      kind: 'text',
      about: 'With shapes on it: smile=0.8,jaw=0.3, or "each" for one picture of each',
    },
    moments: {
      kind: 'number',
      least: 1,
      most: 40,
      about: 'At so many moments of it, from its beginning to its end',
    },
    backend: { kind: 'choice', of: ['webgpu', 'webgl2'], about: 'WebGPU where left out' },
    most: { kind: 'number', least: 1, about: 'How many of its parts are told: 40 where left out' },
  },
  async run({ given, options, root }) {
    const [named] = given;
    if (named === undefined)
      throw new Refusal('No model was named', { fix: 'driftengine view hero.glb' });
    if (/\.fx\.json$/i.test(named))
      return await effectAlone(named, root, options.out, options.moments);
    if (SOUND.test(named)) return await soundAlone(named, root, options.out);
    const {
      out,
      as = 'look',
      sides = 4,
      from,
      near = 1,
      at,
      part,
      edges,
      bodies,
      clip,
      shapes,
      moments = 1,
      backend = 'webgpu',
      most,
    } = options;
    const { model, bytes } = await openModel(named, root);
    const said = describe(model);
    for (const line of inWords(said, path.basename(named), bytes, most)) say(line);
    if (out === undefined) return { file: named, bytes, ...said };
    const movement =
      clip === undefined ? undefined : said.movements.find(({ name }) => name === clip);
    if (clip !== undefined && movement === undefined)
      throw new Refusal(`No movement is called "${clip}"`, {
        fix: `There ${said.movements.length === 1 ? 'is' : 'are'} ${said.movements.map(({ name }) => name).join(', ') || 'none'}`,
      });
    const looks =
      from === undefined
        ? Array.from(
            { length: sides },
            (_, i) => [35 + (i * 360) / sides, sides >= 4 && i === sides - 1 ? 55 : 14] as const,
          )
        : [from.split(',').map(Number) as unknown as readonly [number, number]];
    if (looks.some((one) => one.length !== 2 || one.some((x) => !Number.isFinite(x))))
      throw new Refusal(`--from ${from} is not two numbers`, {
        fix: 'As 40,15: degrees round, and degrees up',
      });
    const close = at === undefined ? undefined : closeAt(model, at, near);
    const asked: Side[] = looks.flatMap(([round, up]) =>
      Array.from({ length: movement === undefined ? 1 : moments }, (_, i) => ({
        how: as,
        round,
        up,
        near,
        ...(close === undefined ? {} : close(round, up)),
        edges: edges === true,
        bodies: bodies === true,
        ...(part === undefined ? {} : { choose: part }),
        ...(movement === undefined
          ? {}
          : {
              clip: movement.name,
              time: moments === 1 ? 0 : (movement.seconds * i) / (moments - 1),
            }),
      })),
    );
    if (shapes !== undefined) {
      const names = [
        ...new Set(
          model.meshes.flatMap((mesh) => ('morphNames' in mesh ? (mesh.morphNames ?? []) : [])),
        ),
      ];
      const each =
        shapes === 'each'
          ? names.map((name) => ({ [name]: 1 }))
          : [
              Object.fromEntries(
                shapes.split(',').map((one) => {
                  const [name = '', much = '1'] = one.split('=');
                  return [name.trim(), Number(much)] as const;
                }),
              ),
            ];
      const [none] = each
        .flatMap((one) => Object.keys(one))
        .filter((name) => !names.includes(name));
      if (none !== undefined)
        throw new Refusal(`It has no shape "${none}"`, {
          fix: `There ${names.length === 1 ? 'is' : 'are'} ${names.join(', ') || 'none'}`,
        });
      asked.splice(
        0,
        asked.length,
        ...asked.flatMap((one) => each.map((on) => ({ ...one, shapes: on }))),
      );
    }
    const pictures = await photographed(model, asked, { root, backend });
    const across = movement === undefined || moments === 1 ? undefined : moments;
    const sheet =
      pictures.length === 1
        ? pictures[0]!
        : sheetOf(
            pictures.map((picture, i) => ({
              picture,
              says: `${Math.round(asked[i]!.round % 360)} ROUND ${asked[i]!.up} UP${movement === undefined ? '' : ` ${asked[i]!.time!.toFixed(2)} S`}${asked[i]!.shapes === undefined ? '' : ` ${Object.keys(asked[i]!.shapes!).join(' ')}`}`,
            })),
            across,
            across === undefined ? 900 : 320,
          );
    writeWhole(path.resolve(root, out), await encoded(sheet, out));
    say(
      `${out}: ${pictures.length} ${pictures.length === 1 ? 'picture' : 'pictures'}, ${SHOWN[as].toLowerCase()}`,
    );
    return { file: named, bytes, picture: out, ...said };
  },
});

/** The bytes of a file that was named, or that there is none. */
function bytesOf(named: string, root: string): Buffer {
  const file = path.resolve(root, named);
  if (!existsSync(file)) throw new Refusal('There is no such file', { where: named });
  return readFileSync(file);
}

/** What `driftengine fx` wrote, by itself: each row with a lamp on another side of it, and the last with none on. */
async function effectAlone(
  named: string,
  root: string,
  out: string | undefined,
  many = 8,
): Promise<Answer> {
  const said = JSON.parse(bytesOf(named, root).toString('utf8')) as {
    readonly picture: string;
    readonly cells: readonly [number, number];
    readonly frames: number;
    readonly seconds: number;
    readonly loops: boolean;
  };
  const png = bytesOf(path.join(path.dirname(named), said.picture), root);
  const { width, height, rgba } = rgbaOf(decodePng(png));
  const side = Math.floor(width / said.cells[0]);
  say(
    `${path.basename(named)}: ${said.frames} pictures of ${side} by ${side} in ${said.seconds} s${said.loops ? ', goes round' : ''}, ${(png.length / 1048576).toFixed(2)} MB`,
  );
  if (out !== undefined) {
    const at = momentsOf(said.frames, Math.max(2, many));
    const sheets = { rgba: new Uint8Array(rgba), width, height, cells: said.cells };
    const sheet = sheetOf(
      EFFECT_LIGHTS.flatMap((light) =>
        at.map((frame, i) => ({
          picture: effectLit(sheets, frame, light),
          /* A caption is no wider than its picture: the lamp over the first of a row, and the time over the rest. */
          says:
            i > 0
              ? `${((frame / said.frames) * said.seconds).toFixed(2)} S`
              : light === 'dark'
                ? 'NO LAMP'
                : `LAMP ${light}`,
        })),
      ),
      at.length,
      320,
    );
    writeWhole(path.resolve(root, out), await encoded(sheet, out));
    say(`${out}: ${at.length} moments, with a lamp to its right, over it, behind it and with none`);
  }
  return {
    file: named,
    bytes: png.length,
    ...said,
    ...(out === undefined ? {} : { picture: out }),
  };
}

/** A recording by itself: how long and how loud it is, what is wrong with it, and its height along time. */
async function soundAlone(named: string, root: string, out: string | undefined): Promise<Answer> {
  const bytes = bytesOf(named, root);
  const channels = await withStudio((studio) => studio.decode(new Uint8Array(bytes), named));
  const heard = measured(channels, RATE);
  const length = channels[0]?.length ?? 0;
  const [before, after] = [heard.from / RATE, (length - heard.to) / RATE];
  const isSilent = heard.loudest <= -69;
  say(
    `${path.basename(named)}: ${(length / RATE).toFixed(2)} s, ${channels.length === 1 ? 'one channel' : `${channels.length} channels`}, ${isSilent ? 'nothing is heard' : `${heard.loudest.toFixed(1)} LUFS where it is loudest, ${(20 * Math.log10(Math.max(1e-6, heard.peak))).toFixed(1)} dB at its highest`}`,
  );
  if (!isSilent && before + after > 0.05)
    say(`  nothing is heard for ${before.toFixed(2)} s before it and ${after.toFixed(2)} s after`);
  if (heard.clipped > 0)
    warn(`  cut off at the top as it was recorded, ${heard.clipped} samples on end`);
  for (const at of heard.clicks.slice(0, 5)) warn(`  a click at ${at.toFixed(3)} s`);
  if (out !== undefined) {
    writeWhole(path.resolve(root, out), await encoded(soundDrawn(channels, RATE, heard), out));
    say(
      `${out}: its height along time${before + after > 0.05 ? ', darker where nothing is heard' : ''}`,
    );
  }
  return {
    file: named,
    bytes: bytes.length,
    seconds: length / RATE,
    channels: channels.length,
    loudness: heard.loudness,
    loudest: heard.loudest,
    peak: heard.peak,
    clipped: heard.clipped,
    clicks: heard.clicks,
    ...(out === undefined ? {} : { picture: out }),
  };
}

/** Where to stand to look at a joint from a side, as it was built: about as near as a face is looked at. */
function closeAt(
  model: Model,
  joint: string,
  near: number,
): (
  round: number,
  up: number,
) => {
  readonly eye: readonly [number, number, number];
  readonly toward: readonly [number, number, number];
} {
  const skins = model.skins ?? [];
  const found = skins.flatMap(({ joints, inverseBind }) =>
    joints.flatMap(({ name }, j) => (name === joint ? [invertedMatrix(inverseBind, j * 16)] : [])),
  )[0];
  if (found === undefined)
    throw new Refusal(`It has no joint "${joint}"`, {
      fix: `There ${
        skins.length === 0
          ? 'is no skeleton in it'
          : `are ${skins[0]!.joints
              .slice(0, 40)
              .map(({ name }) => name)
              .join(', ')}`
      }`,
    });
  const toward = [12, 13, 14].map((k) => found[k]!) as [number, number, number];
  if (/head/i.test(joint)) toward[1] += 0.055;
  return (round, up) => {
    const [yaw, pitch] = [(round * Math.PI) / 180, (up * Math.PI) / 180];
    const far = 0.62 / near;
    return {
      toward,
      eye: [
        toward[0] + Math.sin(yaw) * Math.cos(pitch) * far,
        toward[1] + Math.sin(pitch) * far,
        toward[2] + Math.cos(yaw) * Math.cos(pitch) * far,
      ],
    };
  };
}
