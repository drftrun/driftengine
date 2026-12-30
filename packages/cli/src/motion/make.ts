/** Clips out of recordings, for one body: brought over, cut, made to go round, fitted to what it wears, and looked over. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { readBvh } from '@driftengine/assets';
import {
  PersonRetarget,
  bindPose,
  checkClip,
  checkTouch,
  fitClip,
  restsOf,
  retargetPersonClip,
  takeClip,
  calmed,
  withoutBuilt,
  createPose,
  sampleHeld,
  FigureWatch,
} from '@driftengine/animation';
import type {
  FaultKind,
  FigureFound,
  Fitted,
  PersonJoints,
  RetargetPerson,
  Take,
  TakeNotes,
  TakeOptions,
} from '@driftengine/animation';
import type { AnimationClip } from '@driftengine/drft';
import { openModel } from '../model/disk.ts';
import type { Model } from '../model/step.ts';
import { Refusal } from '../task.ts';
import type { Body } from './body.ts';
import { maker } from './maker.ts';
import { settled } from './settle.ts';
import { personIn } from './who.ts';

/** One clip as a plan asks for it. */
export interface Wanted extends TakeOptions {
  /** The recording: BVH, FBX, GLB, or a `.drft`. `engine` is the engine's own movements, which are nobody's: walk, run, sit and the rest. */
  readonly recording: string;
  /** Which movement of it. The only one, where there is one. */
  readonly clip?: string;
  /** The left does what the right did. */
  readonly mirrored?: boolean;
  /** Arms and the rest are moved out of the body and off what it wears. True unless said. */
  readonly fit?: boolean;
  /** What may give for that. */
  readonly gives?: 'arms' | 'all';
  /** What is let by, by the kind of fault, as `FigureWatch` has it. */
  readonly lets?: Partial<Readonly<Record<FaultKind, number>>>;
  /** Joints that are past where they go on purpose. */
  readonly except?: readonly string[];
  /** Whether what is so all along is taken for how the recording's skeleton was built: see `settle.ts`. True unless said. */
  readonly settles?: boolean;
  /** What is quicker than so many times a second there and back is the cameras' and not theirs. 12 unless said, 20 for a blow, and 0 leaves it in. */
  readonly calm?: number;
  /** It is in the air, on the floor or hangs: nothing is asked of its feet. */
  readonly afoot?: boolean;
}

export interface Recording {
  readonly of: RetargetPerson;
  readonly clips: readonly AnimationClip[];
  /** How a clip of it is asked for where nothing else is said, by its name: who made them knows which go round. */
  readonly asks?: (clip: string) => Omit<Wanted, 'recording'>;
}

/** What the engine's own movements are asked for by. */
export const ENGINE = 'engine';
const read = new Map<string, Promise<Recording>>();
/** The engine's own are quick on purpose, and nobody was recorded for them: nothing in them is a camera's or a suit's. */
const OWN: Omit<Wanted, 'recording'> = {
  settles: false,
  calm: 0,
  lets: { leaps: 400, races: 60, slides: 4000, jerks: 180 },
};
/** A recording once, however many clips come out of it. */
export function recordingIn(file: string, root: string, told?: PersonJoints): Promise<Recording> {
  const key = path.resolve(root, file);
  let found = read.get(key);
  if (found === undefined) {
    /* One with nobody on it is read as it is: there is nothing in it to bake. */
    const opened: Promise<{
      readonly model: Pick<Model, 'skins' | 'clips'>;
      readonly asks?: Recording['asks'];
    }> =
      file === ENGINE || path.basename(file) === ENGINE
        ? maker().then(({ MOTIONS, goesRound, motionClips }) => {
            const { skin, clips } = motionClips();
            return {
              model: { skins: [skin], clips: [...clips] },
              asks: (clip) =>
                clip in MOTIONS && goesRound(clip as keyof typeof MOTIONS)
                  ? { ...OWN, loops: true }
                  : OWN,
            };
          })
        : /\.bvh$/i.test(file)
          ? Promise.resolve().then(() => {
              if (!existsSync(key)) throw new Refusal(`There is no ${file}`);
              const { skin, clip } = readBvh(
                readFileSync(key, 'utf8'),
                path.basename(file).slice(0, -4),
              );
              return { model: { skins: [skin], clips: [clip] } };
            })
          : openModel(file, root);
    found = opened.then(({ model, asks }) => {
      const { skin, person } =
        told === undefined
          ? personIn(model, file)
          : { skin: (model.skins ?? [])[0]!, person: told };
      return {
        of: { joints: skin.joints, rest: bindPose(skin.joints, skin.inverseBind), person },
        clips: model.clips ?? [],
        ...(asks === undefined ? {} : { asks }),
      };
    });
    read.set(key, found);
  }
  return found;
}

export interface MadeClip extends Take {
  /** What of the recording was taken for its skeleton's. */
  readonly built: readonly string[];
  /** What is wrong with it, in sentences. */
  readonly wrong: readonly string[];
  /** What it was given to be out of its body, in words. */
  readonly gave: string | null;
}

export function makeClip(name: string, said: Wanted, recording: Recording, body: Body): MadeClip {
  const { loops, ...asked } = recording.asks?.(said.clip ?? '') ?? {};
  /* A stretch of what goes round does not: only the whole of it ends where it begins. */
  const isWhole = said.from === undefined && said.to === undefined;
  const wanted: Wanted = {
    ...asked,
    ...(isWhole && loops !== undefined ? { loops } : {}),
    ...said,
    ...(asked.lets === undefined ? {} : { lets: { ...asked.lets, ...said.lets } }),
  };
  const {
    clip: which,
    mirrored = false,
    fit = true,
    gives,
    lets,
    except,
    afoot = true,
    settles = true,
    calm = 12,
    from = 0,
    ...rest
  } = wanted;
  const { clips } = recording;
  const own =
    which === undefined
      ? clips.length === 1
        ? clips[0]
        : undefined
      : clips.find((one) => one.name === which);
  if (own === undefined)
    throw new Refusal(
      which === undefined
        ? `${wanted.recording} has ${clips.length} movements, and "${name}" does not say which`
        : `${wanted.recording} has no movement "${which}"`,
      {
        fix:
          clips.length === 0
            ? 'It was exported without its movements'
            : `"clip": one of ${clips.map((one) => one.name).join(', ')}`,
      },
    );
  const { clip: begun, isWithout } = withoutBuilt(own);
  const found = calm > 0 ? calmed(begun, calm) : begun;
  const to = rest.to ?? found.durationSec;
  if (!(to > from) || from < 0 || to > found.durationSec + 0.05)
    throw new Refusal(
      `"${name}" is asked for from ${from} s to ${to} s, and ${wanted.recording} is ${found.durationSec.toFixed(2)} s long`,
    );
  const { of, says } = settles
    ? settled(recording.of, found)
    : { of: recording.of, says: [] as string[] };
  const built = [...says];
  const over = new PersonRetarget(of, body, { isMirrored: mirrored });
  /* Only what is asked for, at twice what it is kept at, so that what is read between two of its pictures is right. */
  const brought = retargetPersonClip(
    cut(found, from, Math.min(to, found.durationSec)),
    over,
    Math.max(120, (rest.rate ?? 60) * 2),
  );
  const take = takeClip({ ...brought, name }, body, { ...rest, from: 0, to: brought.durationSec });
  let { clip } = take;
  let gave: string | null = null;
  if (fit && body.touch !== null) {
    const rests = restsOf(clip, body.touch, { person: body.person, rest: body.rest });
    const fitted = fitClip({ ...clip, ...(rests.length === 0 ? {} : { rests }) }, body.touch, {
      person: body.person,
      rest: body.rest,
      limits: body.limits,
      gives,
      rate: take.notes.rate,
    });
    clip = fitted.clip;
    if (fitted.gave.length > 0)
      gave = `${mm(fitted.before)} deep before, ${mm(fitted.after)} after${pastOf(fitted.past)}; ${fitted.gave
        .slice(0, 3)
        .map(({ name: joint, degrees }) => `${joint} ${Math.round(degrees)}°`)
        .join(', ')}`;
  }
  const slack = { rest: body.rest, slack: 5, frames: 3 };
  const wrong = [
    ...checkClip(clip, body.limits, { ...slack, ...(except === undefined ? {} : { except }) }),
    ...(body.touch === null ? [] : checkTouch(clip, body.touch, slack)),
    ...watched(clip, take.notes, body, afoot, lets),
  ].map(({ says }) => says);
  if (isWithout)
    built.unshift('its first picture is the pose its skeleton was built in, and is left out');
  return { ...take, built, clip, wrong: [...new Set(wrong)], gave };
}

/** What a fit did to the joints themselves, where any was or is past where it goes. */
const pastOf = ({ before, after, joint }: Fitted['past']): string =>
  Math.max(before, after) < 1
    ? ''
    : `; ${joint} ${Math.round(before)}° past where it goes before, ${Math.round(after)}° after`;

/**
 * It is watched as a game plays it: carried along as far as it goes, and round once more where it goes round, so that a foot which slides, a
 * leap at the seam and a limp are seen here and not by whoever plays.
 */
function watched(
  clip: AnimationClip,
  { path: way, rate, loops, travelled, footfalls }: TakeNotes,
  { joints, person, rest, limits, touch }: Body,
  stands: boolean,
  lets: Wanted['lets'],
): readonly FigureFound[] {
  const watch = new FigureWatch(joints, person, rest, {
    limits,
    ...(touch === null ? {} : { touch }),
    ...(lets === undefined ? {} : { lets }),
  });
  const pose = createPose(joints.length);
  const isOut = clip.tracks.every(
    ({ path: of, joint, values }) =>
      of !== 'translation' ||
      (joints[joint]?.parent ?? 0) >= 0 ||
      Math.hypot(values.at(-3)! - values[0]!, values.at(-1)! - values[2]!) < 0.05,
  );
  const hz = 60;
  const each = clip.durationSec;
  const last = Math.round(each * (loops ? 2 : 1) * hz);
  const [endX, endZ, endYaw] = way.slice(-3) as [number, number, number];
  let [x0, z0, yaw0, round] = [0, 0, 0, 0];
  for (let f = 0; f <= last; f += 1) {
    const now = f / hz;
    if (loops && now > (round + 1) * each + 1e-6) {
      const [c, s] = [Math.cos(yaw0), Math.sin(yaw0)];
      [x0, z0, yaw0, round] = [
        x0 + c * endX + s * endZ,
        z0 + c * endZ - s * endX,
        yaw0 + endYaw,
        round + 1,
      ];
    }
    const at = now - round * each;
    pose.translation.set(rest.translation);
    pose.rotation.set(rest.rotation);
    pose.scale.set(rest.scale);
    sampleHeld(clip, Math.min(at, each), pose);
    const k = Math.min(at * rate, travelled.length - 1);
    const a = Math.min(Math.floor(k), travelled.length - 2);
    const [x, z, yaw] = [0, 1, 2].map(
      (c) => way[a * 3 + c]! + (way[a * 3 + 3 + c]! - way[a * 3 + c]!) * (k - a),
    ) as [number, number, number];
    const [c, s] = [Math.cos(yaw0), Math.sin(yaw0)];
    watch.see(
      pose,
      isOut ? standing(x0 + c * x + s * z, z0 + c * z - s * x, yaw0 + yaw) : standing(0, 0, 0),
      1 / hz,
      { stands: stands && footfalls.some((one) => at >= one.at - NEAR && at <= one.until + NEAR) },
    );
  }
  /* An arm that is flung is its elbow, its hand and every finger of that hand: said once, of what the rest hangs from. */
  const found = watch.found();
  return found.filter(({ kind, name, seconds }) => {
    let up = joints.findIndex((one) => one.name === name);
    if (up < 0 || (kind !== 'leaps' && kind !== 'races' && kind !== 'shakes')) return true;
    while ((up = joints[up]!.parent) >= 0)
      if (
        found.some(
          (one) =>
            one.kind === kind &&
            one.name === joints[up]!.name &&
            Math.abs(one.seconds - seconds) < 0.12,
        )
      )
        return false;
    return true;
  });
}
/** So long before a foot comes down and after it left, in seconds, somebody is still on their feet: a run is, and a jump is not. */
const NEAR = 0.16;
const standing = (x: number, z: number, yaw: number): number[] => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, 0, z, 1];
};
const mm = (metres: number): string => `${Math.round(metres * 1000)} mm`;

/** Its keys from one second to another and one more at each side of them, begun at nought. */
function cut(clip: AnimationClip, from: number, to: number): AnimationClip {
  if (from <= 0 && to >= clip.durationSec) return clip;
  const tracks = clip.tracks.map((track) => {
    const width = track.values.length / track.times.length;
    let [a, b] = [0, track.times.length];
    while (a + 1 < b && track.times[a + 1]! <= from) a += 1;
    while (b - 1 > a && track.times[b - 2]! >= to) b -= 1;
    return {
      ...track,
      times: Float32Array.from(track.times.subarray(a, b), (t) => t - from),
      values: track.values.slice(a * width, b * width),
    };
  });
  return {
    ...clip,
    durationSec: to - from,
    tracks,
    ...(clip.rests === undefined ? {} : { rests: [] }),
  };
}
