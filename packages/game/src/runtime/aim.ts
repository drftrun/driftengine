/**
 * Which camera is looked through, and which way "forward" is for whoever walks by it.
 *
 * **The turn of the view is part of the game and the place of the camera is not.** A character that walks the way the
 * camera looks needs the turn on the step, the same on every machine. Where the camera stands is drawn from it
 * afterwards (`view/camera.ts`), as often as the screen asks.
 */
import { exactCos, exactSin } from '@driftengine/core';
import { matchOf } from '../fight/match.ts';
import { pairOf } from '../fight/pair.ts';
import { angleTo, exactAtan2, headingFrom, headingOf } from './math.ts';
import type { InputFrame } from './input.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

export interface CameraState {
  /** Where an orbiting or a first person view is turned, in radians. Yaw 0 looks along -z. */
  yaw: number;
  pitch: number;
  /** The camera a rule asked for, until it is gone or another is asked for. */
  chosen: Thing | null;
  shake: number;
  shakeLeft: number;
  /** Goes up where the view belongs somewhere else at once, as at the start of a round. */
  cut: number;
}

const MOST_PITCH = 1.45;

/** The camera that is looked through: the one asked for, or the highest priority that is shown. */
export function activeCamera(play: Play): Thing | undefined {
  if (play.camera.chosen?.shown === true) return play.camera.chosen;
  let best: Thing | undefined;
  for (const one of play.having('camera')) {
    if (
      one.shown &&
      (best === undefined || one.number('camera', 'priority') > best.number('camera', 'priority'))
    )
      best = one;
  }
  return best;
}

/** Who a camera follows. */
export function cameraTarget(play: Play, camera: Thing): Thing | undefined {
  const named = camera.text('camera', 'target');
  /* Everybody's own camera looks at themselves, by whichever of the player's names it was given. */
  const { hero } = play;
  if (named === '' || (play.mould !== null && named === play.mould.root)) return hero;
  if (named.startsWith('#')) {
    const tag = named.slice(1);
    return hero?.tags.has(tag) === true ? hero : play.firstTagged(tag);
  }
  return play.find(named, camera) ?? hero;
}

/** The turn a camera is placed at: it looks along its own -z, and where that is straight down, along its own up. */
function ownYaw(camera: Thing): number {
  const m = camera.node.worldMatrix;
  const [x, z] = [m[8] as number, m[10] as number];
  if (x * x + z * z > 0.01) return exactAtan2(x, z);
  return exactAtan2(-(m[4] as number), -(m[6] as number));
}

/** How far up the view of this computer looks, where it can be turned that way. */
export function viewPitch(play: Play): number {
  const kind = activeCamera(play)?.text('camera', 'kind');
  return kind === 'orbit' || kind === 'first' ? play.camera.pitch : 0;
}

/**
 * Which way a view looks over the ground, in radians, 0 along -z and positive to the left: that of whoever plays a thing,
 * or the one at this computer.
 */
export function viewYaw(play: Play, thing: Thing | null = null): number {
  const seat = play.seatOf(thing);
  if (seat !== null) return seat.yaw;
  const camera = activeCamera(play);
  if (camera === undefined) return 0;
  switch (camera.text('camera', 'kind')) {
    case 'orbit':
    case 'first':
    case 'versus':
      return play.camera.yaw;
    case 'follow': {
      if (!camera.on('camera', 'behind')) return ownYaw(camera);
      return play.camera.yaw;
    }
    default:
      return ownYaw(camera);
  }
}

export function stepCamera(play: Play, dt: number, input: InputFrame = play.input): void {
  const state = play.camera;
  const camera = activeCamera(play);
  if (state.shakeLeft > 0) state.shakeLeft = Math.max(0, state.shakeLeft - dt);
  if (camera === undefined) return;
  const kind = camera.text('camera', 'kind');
  if (kind === 'orbit' || kind === 'first') {
    const [right, up] = input.sticks['look'] ?? [0, 0];
    state.yaw -= input.look[0] + right * 2.6 * dt;
    state.pitch = Math.max(
      -MOST_PITCH,
      Math.min(MOST_PITCH, state.pitch + input.look[1] + up * 1.9 * dt),
    );
  } else if (kind === 'versus') aimVersus(play, camera, dt);
  else if (kind === 'follow' && camera.on('camera', 'behind')) {
    const target = cameraTarget(play, camera);
    if (target !== undefined) {
      /* Looking along the way it faces: a thing faces +z and a view looks along -z, half a turn apart. */
      const wanted = headingFrom(target.node.rotation) + Math.PI;
      state.yaw += angleTo(state.yaw, wanted) * Math.min(1, dt * 3.5);
    }
  }
}

/**
 * A view of two from the side: across the line between them, on whichever side it is already, so that it never jumps over
 * when they change places. Before a round it comes round from one side, and after one it looks at who won from the front.
 */
function aimVersus(play: Play, camera: Thing, dt: number): void {
  const state = play.camera;
  const pair = pairOf(play);
  if (pair === null) {
    state.yaw = ownYaw(camera);
    return;
  }
  const fresh = !camera.memory.has('versus');
  if (fresh) {
    camera.memory.set('versus', true);
    state.yaw = ownYaw(camera);
  }
  const [a, b] = pair;
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const [match] = play.having('match');
  const told = match === undefined ? undefined : matchOf(match);
  if (told?.stage === 'result' && told.winner !== null) {
    const winner = pair[told.winner] as Thing;
    const wanted = headingFrom(winner.node.rotation) + (told.winner === 0 ? 0.5 : -0.5);
    state.yaw += angleTo(state.yaw, wanted) * Math.min(1, dt * 3);
    return;
  }
  if (dx * dx + dz * dz < 0.01) return;
  /* The view's right is along the line, one way or the other: the nearer to where it looks now. */
  const along = headingOf(dx, dz) - Math.PI / 2;
  const other = along + Math.PI;
  const wanted =
    Math.abs(angleTo(state.yaw, along)) <= Math.abs(angleTo(state.yaw, other)) ? along : other;
  /* A round starts with the first of them on the left, whichever side the last one ended on. */
  if (told !== undefined && told.stage === 'opening' && told.since <= 1) state.yaw = along;
  else if (fresh) state.yaw = wanted;
  else state.yaw += angleTo(state.yaw, wanted) * Math.min(1, dt * 5);
}

/** The way a view at a yaw and a pitch looks, into `out`. */
/** How high over the middle of whoever it follows a camera that circles them looks. */
const OVER = 0.6;

/**
 * Where a camera that circles somebody looks, and where it is seen from with nothing in the way, both from the middle of
 * who it follows. The middle of the picture is the line from one through the other, and a shot goes where that line does.
 */
export function orbitFrom(
  camera: Thing,
  yaw: number,
  pitch: number,
  focus: [number, number, number],
  eye: [number, number, number],
): void {
  const aside = camera.number('camera', 'aside');
  const distance = camera.number('camera', 'distance');
  lookFrom(yaw, pitch, eye);
  const [x, z] = [exactCos(yaw) * aside, -exactSin(yaw) * aside];
  focus[0] = x;
  focus[1] = OVER;
  focus[2] = z;
  eye[0] = x - eye[0] * distance;
  eye[1] = -eye[1] * distance + Math.min(camera.number('camera', 'height'), 1.4);
  eye[2] = z - eye[2] * distance;
}

export function lookFrom(
  yaw: number,
  pitch: number,
  out: [number, number, number],
): [number, number, number] {
  out[0] = -exactSin(yaw) * exactCos(pitch);
  out[1] = exactSin(pitch);
  out[2] = -exactCos(yaw) * exactCos(pitch);
  return out;
}
