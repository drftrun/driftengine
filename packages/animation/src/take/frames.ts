/** A movement as a row of whole poses, evenly in time, which is what everything that is done to a recording is done on. */
import type { AnimationClip, Joint, JointTrack } from '@driftengine/drft';
import { standIn, places } from '../alive/standing.ts';
import { sampleHeld } from '../clip.ts';
import type { Pose } from '../pose.ts';
import { createPose } from '../pose.ts';

export interface Frames {
  readonly rate: number;
  count: number;
  readonly joints: number;
  /** Four numbers a joint, joint after joint, picture after picture; and three. */
  turns: Float32Array;
  moves: Float32Array;
}

/** `clip` from one second to another, at `rate` pictures a second. The last picture is at `to` or before it. */
export function framesOf(
  clip: AnimationClip,
  rest: Pose,
  {
    from = 0,
    to = clip.durationSec,
    rate = 30,
    speed = 1,
  }: {
    readonly from?: number;
    readonly to?: number;
    readonly rate?: number;
    readonly speed?: number;
  } = {},
): Frames {
  const joints = rest.rotation.length / 4;
  const count = Math.max(2, Math.floor(((to - from) / speed) * rate + 1e-6) + 1);
  const frames: Frames = {
    rate,
    count,
    joints,
    turns: new Float32Array(count * joints * 4),
    moves: new Float32Array(count * joints * 3),
  };
  const pose = createPose(joints);
  for (let f = 0; f < count; f += 1) {
    pose.translation.set(rest.translation);
    pose.rotation.set(rest.rotation);
    pose.scale.set(rest.scale);
    sampleHeld(clip, Math.min(to, from + (f / rate) * speed), pose);
    frames.turns.set(pose.rotation, f * joints * 4);
    frames.moves.set(pose.translation, f * joints * 3);
  }
  return frames;
}

/** Only these pictures, in this order: what turns a movement round, cuts it or lets it begin elsewhere. */
export function picked(frames: Frames, order: readonly number[]): Frames {
  const { joints } = frames;
  const out: Frames = {
    ...frames,
    count: order.length,
    turns: new Float32Array(order.length * joints * 4),
    moves: new Float32Array(order.length * joints * 3),
  };
  order.forEach((f, i) => {
    out.turns.set(frames.turns.subarray(f * joints * 4, (f + 1) * joints * 4), i * joints * 4);
    out.moves.set(frames.moves.subarray(f * joints * 3, (f + 1) * joints * 3), i * joints * 3);
  });
  return out;
}

/** Where every joint is in every picture, from the ground the skeleton stands on. */
export function placesIn(frames: Frames, skeleton: readonly Joint[], rest: Pose): Float32Array {
  const { count, joints } = frames;
  const out = new Float32Array(count * joints * 3);
  const pose = createPose(joints);
  pose.scale.set(rest.scale);
  for (let f = 0; f < count; f += 1) {
    pose.rotation.set(frames.turns.subarray(f * joints * 4, (f + 1) * joints * 4));
    pose.translation.set(frames.moves.subarray(f * joints * 3, (f + 1) * joints * 3));
    standIn(skeleton, pose);
    out.set(places.subarray(0, joints * 3), f * joints * 3);
  }
  return out;
}

const SAME = 1e-5;

/** The clip again: a joint that never moves has one key, and one that is as it was built has none. */
export function clipOf(frames: Frames, name: string, rest: Pose): AnimationClip {
  const { count, joints, rate } = frames;
  const times = Float32Array.from({ length: count }, (_, f) => f / rate);
  const tracks: JointTrack[] = [];
  for (let joint = 0; joint < joints; joint += 1)
    for (const [path, width, from, own] of [
      ['rotation', 4, frames.turns, rest.rotation],
      ['translation', 3, frames.moves, rest.translation],
    ] as const) {
      const values = new Float32Array(count * width);
      let isStill = true;
      for (let f = 0; f < count; f += 1) {
        const at = (f * joints + joint) * width;
        /* The shorter way from the one before, or what is between two of them goes all the way round. */
        let way = 1;
        if (width === 4 && f > 0) {
          let dot = 0;
          for (let c = 0; c < 4; c += 1)
            dot += (values[(f - 1) * 4 + c] as number) * (from[at + c] as number);
          way = dot < 0 ? -1 : 1;
        }
        for (let c = 0; c < width; c += 1) {
          values[f * width + c] = (from[at + c] as number) * way;
          if (Math.abs((values[f * width + c] as number) - (values[c] as number)) > SAME)
            isStill = false;
        }
      }
      if (!isStill) tracks.push({ joint, path, times, values });
      else if (
        Array.from({ length: width }, (_, c) =>
          Math.abs((values[c] as number) - (own[joint * width + c] as number)),
        ).some((off) => off > SAME)
      )
        tracks.push({ joint, path, times: times.slice(0, 1), values: values.slice(0, width) });
    }
  return { name, durationSec: (count - 1) / rate, tracks };
}
