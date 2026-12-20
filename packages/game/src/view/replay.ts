/**
 * The last seconds shown again, from what was drawn and not by playing them again.
 *
 * **It is drawing only, and the run waits for it.** A picture of every step keeps where each thing that moves
 * was drawn, how everybody's joints were turned, and where the camera stood. To show one, those are put in the
 * place of what is there now for as long as it takes to draw a frame, and everything is put back before
 * anybody else can look: no step is taken meanwhile, and the run goes on from the step it was on. So it costs
 * a game played by several nothing it could differ by, and nothing that is kept of a run has to know of it.
 *
 * Hair, cloth, smoke and weather are not in the pictures. They go on being simulated, at the pace of what is
 * shown, on bodies that move so, backwards too: a coat swings the way it would on somebody who went that way,
 * and hangs where it should when the replay stops.
 *
 * What it gives up: what is written on the screen stays as it is now, a morph that a hand-made clip moves
 * stays where it is, and past `MOST` things the rest stand where they are. The pictures are numbers, 48 bytes
 * a thing and a kilobyte a person, so three seconds of a fight are half a megabyte.
 */
import { Reel } from '@driftengine/core';
import type { Camera, ReelLane, ReelTrack } from '@driftengine/core';
import { packPose, poseLanes, unpackPose } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { doKind } from '../project/rulesTable.ts';
import type { EntityData, ProjectData, Rule } from '../project/types.ts';
import type { Cue } from '../runtime/cues.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Car } from '../runtime/vehicle.ts';
import { Lens } from './lens.ts';
import { moved } from './placing.ts';
import { roams } from './still.ts';

/** Somebody as they are drawn: how their joints are turned, and where they stand. */
export interface Posed {
  readonly shown: Pose;
  readonly at: Float32Array;
}

/** Writes how somebody was in the picture that is shown. False, and nothing written, for who is not in it. */
export type PastPose = (thing: Thing, pose: Pose, at: Float32Array) => boolean;

/** What draws bodies, asked how it drew one. */
export interface Bodies {
  posed(thing: Thing): Posed | null;
}

/** What is to be shown again, as the rule that asks for it says it. */
export type ReplayAsked = Pick<
  Extract<Cue, { kind: 'replay' }>,
  'seconds' | 'speed' | 'way' | 'camera'
>;

const STEPS = 60;
/** The longest that can be asked for, in seconds: what a script that says none is given room for. */
export const LONGEST = 10;
/** As many things as have their places kept. */
const MOST = 600;
/** As many sounds and bursts as are kept to be heard again. */
const HEARD = 256;

/** The top three rows of a place, a column at a time. */
const PLACE = 12;
const WHEELS = 9;
const LANES: readonly ReelLane[] = [{ kind: 'value', count: PLACE }];
/** Four wheels' roll, how far each spring is pressed, and the steering. */
const WHEEL_LANES: readonly ReelLane[] = [
  { kind: 'angle', count: 4 },
  { kind: 'value', count: 5 },
];
/** Where the camera is, how it is turned, how wide it sees, and how many times it has been cut. */
const EYE: readonly ReelLane[] = [
  { kind: 'value', count: 3 },
  { kind: 'angle', count: 3 },
  { kind: 'value', count: 1 },
  { kind: 'step', count: 1 },
];

/** One thing in the pictures. */
interface Kept {
  readonly thing: Thing;
  readonly track: ReelTrack;
  readonly joints: number;
  readonly wheels: boolean;
  /** Where it stood before it was first seen to move, for the pictures from before that. Null for what came new. */
  readonly stood: Float32Array | null;
  readonly since: number;
  /** Where it was in the last picture it was in, to tell a jump from a step, and the moment of that one. */
  readonly last: Float64Array;
  /** Where it is put while a picture is shown, and what it had there. */
  readonly past: { readonly in: Float32Array; readonly at: Float32Array };
  readonly before: Float32Array;
  readonly wheelsNow: Float32Array;
  carried: Thing['carried'];
  /** Its numbers at the moment shown, and whether it is in that moment. */
  readonly numbers: Float32Array;
  there: boolean;
}

/** A flag of a thing as it was before a picture was put in its place. */
interface Flag {
  readonly thing: Thing;
  readonly gone: boolean;
  readonly hidden: boolean;
}

export class Replay {
  private reel: Reel | null = null;
  private of: Play | null = null;
  private eye: ReelTrack | null = null;
  private readonly kept = new Map<Thing, Kept>();
  /** The same, to go through without making anything. */
  private readonly all: Kept[] = [];
  /** Things found to stand still, so that they are asked only whether they have moved. */
  private still = new WeakSet<Thing>();
  /** Things that were hidden before they were first kept. */
  private unseen = new WeakSet<Thing>();
  private highest = -1;
  private readonly scratch = new Float32Array(16);
  private readonly eyes = new Float32Array(8);
  private numbers = new Float32Array(256);
  private cutOwed = false;
  private cuts = 0;
  private readonly heardAt = new Float64Array(HEARD);
  private readonly heardCue: (Cue | null)[] = new Array<Cue | null>(HEARD).fill(null);
  private heardNext = 0;

  private asked: ReplayAsked | null = null;
  private gone = 0;
  private begins = 0;
  private ends = 0;
  private at = 0;
  private fresh = false;
  private readonly lens = new Lens();
  private readonly flags: Flag[] = [];
  private readonly ghosts = new Map<string, Thing[]>();
  private tick = 0;
  private chosen: Thing | null = null;
  /** A new shot, for whatever remembers the frame before. Read once by whoever draws. */
  private cut = false;

  /** Keep so many seconds from here on: nothing at all for 0, which is what a game that never asks costs. */
  expect(seconds: number): void {
    const long = Math.min(LONGEST, seconds);
    this.reel = long > 0 ? new Reel({ pictures: Math.ceil(long * STEPS) + 2, apart: 0.9 }) : null;
    this.forget();
  }

  private forget(): void {
    this.reel?.clear();
    for (const one of this.all) this.reel?.release(one.track);
    this.kept.clear();
    this.all.length = 0;
    this.still = new WeakSet();
    this.unseen = new WeakSet();
    this.eye = this.reel?.track(EYE) ?? null;
    this.highest = -1;
    this.heardCue.fill(null);
    this.asked = null;
    this.of = null;
  }

  /** Whether the past is what is shown. */
  get showing(): boolean {
    return this.asked !== null;
  }
  /** How fast what is shown goes by, against the clock: what is simulated on it goes as fast. */
  get pace(): number {
    return this.asked?.speed ?? 1;
  }

  // ---------------------------------------------------------------- keeping

  /** What was just drawn, kept. `alpha` is how far the frame was between two steps, and `cut` whether it is a new shot. */
  keep(play: Play, alpha: number, camera: Camera, cut: boolean, bodies: readonly Bodies[]): void {
    const { reel, eye } = this;
    if (reel === null || eye === null) return;
    if (this.of !== play) {
      this.forget();
      this.of = play;
    }
    this.cutOwed ||= cut;
    if (!reel.begin(play.tick - 1 + alpha)) return;
    const { eyes } = this;
    for (let k = 0; k < 3; k += 1) eyes[k] = camera.position[k] as number;
    eyes[3] = camera.yaw;
    eyes[4] = camera.pitch;
    eyes[5] = camera.roll;
    eyes[6] = camera.fovYDeg;
    if (this.cutOwed) this.cuts += 1;
    eyes[7] = this.cuts;
    eye.put(eyes, this.cutOwed);
    this.cutOwed = false;

    const first = this.highest;
    const moment = reel.to;
    for (const thing of play.things) {
      if (thing.serial > this.highest) this.highest = thing.serial;
      let one = this.kept.get(thing);
      if (!thing.shown) {
        if (one === undefined) this.unseen.add(thing);
        continue;
      }
      if (one === undefined && !this.moves(thing)) continue;
      const posed = bodyOf(bodies, thing);
      const joints = posed === null ? 0 : posed.shown.rotation.length / 4;
      if (one === undefined || (joints > 0 && one.joints !== joints)) {
        if (one === undefined && this.all.length >= MOST) continue;
        if (one !== undefined) this.drop(reel, one);
        const here = first >= 0 && thing.serial <= first && !this.unseen.has(thing);
        one = this.take(reel, thing, joints, here);
      }
      /* A body that is being made again is in no picture until it is. */
      if (one.joints === joints) this.write(one, posed, alpha, moment);
    }
    /* What went is shown again for as long as there is a picture it was in. */
    for (let i = this.all.length - 1; i >= 0; i -= 1) {
      const one = this.all[i] as Kept;
      if (one.thing.gone && (one.last[3] as number) < reel.from) this.drop(reel, one);
    }
  }

  private drop(reel: Reel, one: Kept): void {
    reel.release(one.track);
    this.kept.delete(one.thing);
    const at = this.all.indexOf(one);
    this.all[at] = this.all[this.all.length - 1] as Kept;
    this.all.length -= 1;
  }

  /** Whether its place has to be kept: it is made to move, or it has been seen to. */
  private moves(thing: Thing): boolean {
    if (thing.carried !== null || thing.memory.has('roams')) return true;
    if (!this.still.has(thing)) {
      if (roams(thing)) return true;
      this.still.add(thing);
    }
    return moved(thing);
  }

  private take(reel: Reel, thing: Thing, joints: number, here: boolean): Kept {
    const wheels = thing.memory.has('car');
    const lanes = [
      ...LANES,
      ...(joints === 0 ? [] : [...poseLanes(joints), ...LANES]),
      ...(wheels ? WHEEL_LANES : []),
    ];
    const track = reel.track(lanes);
    if (this.numbers.length < track.width) this.numbers = new Float32Array(track.width * 2);
    const one: Kept = {
      thing,
      track,
      joints,
      wheels,
      /* It stood where it was at the head of the step it first moved in. */
      stood: here ? thing.before.slice() : null,
      since: reel.to,
      last: Float64Array.of(thing.x, thing.y, thing.z, reel.to),
      past: { in: new Float32Array(16), at: new Float32Array(16) },
      before: new Float32Array(16),
      wheelsNow: new Float32Array(WHEELS),
      carried: null,
      numbers: new Float32Array(track.width),
      there: false,
    };
    this.kept.set(thing, one);
    this.all.push(one);
    return one;
  }

  private write(one: Kept, posed: Posed | null, alpha: number, moment: number): void {
    const { thing, last } = one;
    const { numbers, scratch } = this;
    placeOf(thing, alpha, scratch);
    let at = rows(scratch, numbers, 0);
    if (posed !== null) {
      at = packPose(posed.shown, numbers, at);
      at = rows(posed.at, numbers, at);
    }
    if (one.wheels) readWheels(thing, numbers, at);
    /* Somebody put somewhere else did not go there: far from where they were, and not by how fast they go. */
    const x = scratch[12] as number;
    const y = scratch[13] as number;
    const z = scratch[14] as number;
    const { before } = thing;
    const went = far(x - (last[0] as number), y - (last[1] as number), z - (last[2] as number));
    const goes = far(
      thing.x - (before[12] as number),
      thing.y - (before[13] as number),
      thing.z - (before[14] as number),
    );
    one.track.put(numbers, went > goes * 3 + 0.5);
    last[0] = x;
    last[1] = y;
    last[2] = z;
    last[3] = moment;
  }

  /** Something was heard or burst now, to be heard and seen again when its moment comes round. */
  heard(cue: Cue): void {
    if (this.reel === null || this.of === null || (cue.kind !== 'sound' && cue.kind !== 'burst'))
      return;
    this.heardAt[this.heardNext] = this.of.tick - 1;
    this.heardCue[this.heardNext] = cue;
    this.heardNext = (this.heardNext + 1) % HEARD;
  }

  // ---------------------------------------------------------------- showing

  /** Begin to show it. False where there is nothing to show of this run yet. */
  begin(play: Play | null, asked: ReplayAsked): boolean {
    const { reel } = this;
    if (reel === null || play === null || this.of !== play || reel.pictures < 2) return false;
    this.asked = { ...asked, speed: Math.max(0.05, asked.speed) };
    this.ends = reel.to;
    this.begins = Math.max(reel.from, reel.to - asked.seconds * STEPS);
    this.gone = 0;
    this.at = asked.way === 'forwards' ? this.begins : this.ends;
    /* Backwards it begins at the very picture that is there. From another camera nothing is. */
    this.fresh = asked.way === 'forwards' || asked.camera !== null;
    this.lens.cut();
    this.eyes[7] = this.cuts;
    return true;
  }

  /** Enough of it: what is there now is drawn from the next frame on. */
  stop(): void {
    if (this.asked === null) return;
    /* Where it stops is where the game is only if it ran to its last picture, through the game's own camera. */
    this.cut = this.at < this.ends - 1.5 || this.asked.camera !== null;
    this.asked = null;
  }

  /** Go on by `dt` seconds of the clock, and say what is heard on the way. Stops by itself at the end. */
  pass(dt: number, say: (cue: Cue) => void): void {
    const { asked } = this;
    if (asked === null) return;
    const long = this.ends - this.begins;
    const was = this.at;
    this.gone += dt * STEPS * asked.speed;
    const back = asked.way === 'forwards' ? 0 : long;
    if (this.gone >= back + (asked.way === 'backwards' ? 0 : long)) {
      this.at = asked.way === 'backwards' ? this.begins : this.ends;
      this.stop();
      return;
    }
    this.at = this.gone < back ? this.ends - this.gone : this.begins + (this.gone - back);
    /* Going back there is nothing between the two, so nothing is heard. */
    for (let i = 0; i < HEARD; i += 1) {
      const cue = this.heardCue[(this.heardNext + i) % HEARD];
      const at = this.heardAt[(this.heardNext + i) % HEARD] as number;
      if (cue == null || at < was || at >= this.at) continue;
      /* As slow as what is seen, and so as low. */
      say(cue.kind === 'sound' ? { ...cue, pitch: (cue.pitch ?? 1) * asked.speed } : cue);
    }
  }

  /**
   * Draw with the past in the place of the present, and put the present back whatever becomes of the drawing. `draw` is told
   * whether this frame is a new shot.
   */
  during(play: Play, draw: () => void): void {
    const { reel } = this;
    if (reel === null || this.asked === null) return draw();
    reel.seek(this.at);
    this.tick = play.tick;
    this.chosen = play.camera.chosen;
    try {
      this.enter(play);
      draw();
    } finally {
      this.leave(play);
    }
  }

  private enter(play: Play): void {
    const { camera } = this.asked as ReplayAsked;
    play.tick = this.at + 1;
    if (camera !== null) play.camera.chosen = play.find(camera) ?? play.camera.chosen;
    this.ghosts.clear();
    for (const one of this.all) {
      const { thing, numbers, past } = one;
      one.carried = thing.carried;
      one.before.set(thing.before);
      one.there = one.track.read(numbers);
      if (!one.there && one.stood !== null && this.at < one.since) {
        rows(one.stood, numbers, 0);
        one.there = true;
      }
      if (!one.there) {
        if (thing.shown) this.flag(thing, thing.gone, true);
        continue;
      }
      this.bring(thing);
      unrows(numbers, 0, past.at);
      past.in.set(past.at);
      thing.carried = past;
      /* Whoever looks at where it was and where it is, the camera among them, finds it there both times. */
      thing.before.set(past.at);
      if (!one.wheels) continue;
      readWheels(thing, one.wheelsNow, 0);
      writeWheels(thing, numbers, numbers.length - WHEELS);
    }
    if (this.ghosts.size > 0) {
      for (const [type, gone] of this.ghosts) gone.unshift(...play.having(type));
      play.past = this.ghosts;
    }
  }

  /** Something that was there, there again: as it was seen, whoever hides it now, and if it is gone for good as well. */
  private bring(thing: Thing): void {
    if (thing.gone)
      for (const type of thing.components.keys()) {
        const all = this.ghosts.get(type);
        if (all === undefined) this.ghosts.set(type, [thing]);
        else all.push(thing);
      }
    for (let one: Thing | undefined = thing; one !== undefined; one = one.parent)
      if (one.gone || one.hidden) this.flag(one, false, false);
  }

  private flag(thing: Thing, gone: boolean, hidden: boolean): void {
    this.flags.push({ thing, gone: thing.gone, hidden: thing.hidden });
    thing.gone = gone;
    thing.hidden = hidden;
  }

  private leave(play: Play): void {
    play.tick = this.tick;
    play.camera.chosen = this.chosen;
    play.past = null;
    for (const one of this.all) {
      one.thing.carried = one.carried;
      one.thing.before.set(one.before);
      if (one.wheels && one.there) writeWheels(one.thing, one.wheelsNow, 0);
    }
    for (let i = this.flags.length - 1; i >= 0; i -= 1) {
      const { thing, gone, hidden } = this.flags[i] as Flag;
      thing.gone = gone;
      thing.hidden = hidden;
    }
    this.flags.length = 0;
  }

  /** Put the camera where it was, or where the one that was asked for is. Answers whether it is a new shot. */
  aim(play: Play, camera: Camera, dt: number, seconds: number, aspect: number): boolean {
    const { fresh } = this;
    this.fresh = false;
    if (this.asked !== null && this.asked.camera !== null) {
      const shot = this.lens.aim(play, camera, 0, dt, seconds, aspect);
      return fresh || shot;
    }
    const { eye, eyes } = this;
    const cuts = eyes[7];
    if (eye?.read(eyes) !== true) return fresh;
    for (let k = 0; k < 3; k += 1) camera.position[k] = eyes[k] as number;
    camera.yaw = eyes[3] as number;
    camera.pitch = eyes[4] as number;
    camera.roll = eyes[5] as number;
    camera.fovYDeg = eyes[6] as number;
    return fresh || eyes[7] !== cuts;
  }

  /** Whether the frame after a replay is a new shot. Asked once. */
  takeCut(): boolean {
    const { cut } = this;
    this.cut = false;
    return cut;
  }

  /** Somebody's pose and place in the picture that is shown. False for who is not in it. */
  readonly posed: PastPose = (thing, pose, at) => {
    const one = this.kept.get(thing);
    if (one === undefined || !one.there || one.joints * 4 !== pose.rotation.length) return false;
    unrows(one.numbers, unpackPose(one.numbers, pose, PLACE), at);
    return true;
  };
}

/** `Math.hypot` makes a list of what it is given, and this is asked of everything that moves, sixty times a second. */
const far = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

function bodyOf(bodies: readonly Bodies[], thing: Thing): Posed | null {
  for (const one of bodies) {
    const posed = one.posed(thing);
    if (posed !== null) return posed;
  }
  return null;
}

/** Where a thing is drawn, as `between` has it, into a place of its own. */
function placeOf(thing: Thing, alpha: number, out: Float32Array): void {
  if (thing.carried !== null) {
    out.set(thing.carried.at);
    return;
  }
  const now = thing.node.worldMatrix;
  for (let i = 0; i < 16; i += 1) {
    const was = thing.before[i] as number;
    out[i] = was + ((now[i] as number) - was) * alpha;
  }
}

/** The top three rows of a matrix, and where the next thing goes. */
function rows(m: Float32Array, out: Float32Array, at: number): number {
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 3; r += 1) out[at + c * 3 + r] = m[c * 4 + r] as number;
  return at + PLACE;
}

function unrows(from: Float32Array, at: number, m: Float32Array): void {
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 3; r += 1) m[c * 4 + r] = from[at + c * 3 + r] as number;
    m[c * 4 + 3] = c === 3 ? 1 : 0;
  }
}

function readWheels(thing: Thing, out: Float32Array, at: number): void {
  const car = thing.memory.get('car') as Car;
  for (let k = 0; k < 4; k += 1) {
    out[at + k] = car.roll[k] ?? 0;
    out[at + 4 + k] = car.vehicle.compression[k] ?? 0;
  }
  out[at + 8] = car.pedals.steer;
}

function writeWheels(thing: Thing, from: Float32Array, at: number): void {
  const car = thing.memory.get('car') as Car;
  for (let k = 0; k < 4; k += 1) {
    car.roll[k] = from[at + k] as number;
    car.vehicle.compression[k] = from[at + 4 + k] as number;
  }
  car.pedals.steer = from[at + 8] as number;
}

/**
 * The longest replay a game can ask for, in seconds, and 0 where nothing in it does: what is kept is kept for nothing in all
 * the others. A script or code that says the word may ask for any length.
 */
export function replayIn(project: ProjectData): number {
  let most = 0;
  const usual = doKind('replay')?.fields.find((one) => one.name === 'seconds')?.default;
  const look = (rules: readonly Rule[] | undefined): void => {
    for (const rule of rules ?? [])
      for (const step of rule.do ?? [])
        if (step.type === 'replay') most = Math.max(most, Number(step['seconds'] ?? usual));
  };
  const inside = (all: Readonly<Record<string, EntityData>>): void => {
    for (const one of Object.values(all)) look(one.rules);
  };
  for (const scene of Object.values(project.scenes)) {
    look(scene.rules);
    inside(scene.entities);
  }
  for (const prefab of Object.values(project.prefabs)) inside(prefab.entities);
  const said = [...Object.values(project.scripts), ...Object.values(project.code)];
  return said.some((source) => /\breplay\b/.test(source)) ? LONGEST : Math.min(LONGEST, most);
}
