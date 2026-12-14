/** Timelines: keys over time, driving things, the world, sounds and messages. */
import type {
  Ease,
  FieldValue,
  TimelineData,
  TimelineKey,
  TimelineTrack,
} from '../project/types.ts';
import { quaternionFrom } from './math.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

const EVENTS = new Set(['sound', 'message', 'say']);

export function eased(t: number, ease: Ease | undefined): number {
  switch (ease) {
    case 'in':
      return t * t;
    case 'out':
      return 1 - (1 - t) * (1 - t);
    case 'both':
      return t * t * (3 - 2 * t);
    case 'hold':
      return 0;
    default:
      return t;
  }
}

const COLOR = /^#[0-9a-f]{6}$/i;

function between(a: FieldValue, b: FieldValue, t: number): FieldValue {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b))
    return a.map((one, i) => Number(one) + (Number(b[i]) - Number(one)) * t);
  if (typeof a === 'string' && typeof b === 'string' && COLOR.test(a) && COLOR.test(b)) {
    const mix = (at: number): string =>
      Math.round(
        Number.parseInt(a.slice(at, at + 2), 16) * (1 - t) +
          Number.parseInt(b.slice(at, at + 2), 16) * t,
      )
        .toString(16)
        .padStart(2, '0');
    return `#${mix(1)}${mix(3)}${mix(5)}`;
  }
  return a;
}

/** A track's value at a time, or undefined where it has no keys. Keys are in order of time. */
export function valueAt(keys: readonly TimelineKey[], at: number): FieldValue | undefined {
  const first = keys[0];
  if (first === undefined) return undefined;
  if (at <= first.at) return first.value;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const a = keys[i] as TimelineKey;
    const b = keys[i + 1] as TimelineKey;
    if (at < b.at)
      return between(a.value, b.value, eased((at - a.at) / Math.max(1e-9, b.at - a.at), a.ease));
  }
  return keys.at(-1)?.value;
}

interface Running {
  readonly id: string;
  readonly data: TimelineData;
  /** Whose prefab its targets are looked for in first. */
  readonly near: Thing | null;
  time: number;
  direction: 1 | -1;
  readonly tracks: readonly {
    readonly track: TimelineTrack;
    readonly keys: readonly TimelineKey[];
  }[];
}

export class Timelines {
  private readonly running: Running[] = [];

  constructor(private readonly play: Play) {}

  start(id: string, how: string, near: Thing | null): void {
    const at = this.running.findIndex(
      (one) => one.id === id && (one.near?.scope ?? null) === (near?.scope ?? null),
    );
    const old = this.running[at];
    if (how === 'stop') {
      if (at >= 0) this.running.splice(at, 1);
      return;
    }
    const data = this.play.project.timelines[id];
    if (data === undefined) {
      this.play.log('warning', `There is no timeline called ${id === '' ? 'nothing' : id}.`, near);
      return;
    }
    const direction = how === 'back' ? -1 : 1;
    /* One that is under way turns round where it is, so a door half open closes from half. */
    if (old !== undefined && old.direction !== direction) {
      old.direction = direction;
      return;
    }
    if (at >= 0) this.running.splice(at, 1);
    const tracks = data.tracks.map((track) => ({
      track,
      keys: [...track.keys].sort((a, b) => a.at - b.at),
    }));
    this.running.push({
      id,
      data,
      near,
      time: direction === 1 ? 0 : data.length,
      direction,
      tracks,
    });
  }

  /** Whether a timeline is under way, and where. */
  timeOf(id: string): number | null {
    return this.running.find((one) => one.id === id)?.time ?? null;
  }

  step(dt: number): void {
    for (const player of this.play.having('timeline')) {
      const on = player.shown && player.on('timeline', 'playing');
      const state = player.remember('timeline', () => ({ was: false }));
      if (on && !state.was) this.start(player.text('timeline', 'timeline'), 'play', player);
      if (!on && state.was) this.start(player.text('timeline', 'timeline'), 'stop', player);
      state.was = on;
    }
    for (const one of [...this.running]) {
      const before = one.time;
      one.time += dt * one.direction;
      this.draw(one, before, before === 0 && one.direction === 1);
      const over = one.direction === 1 ? one.time >= one.data.length : one.time <= 0;
      if (!over) continue;
      if (one.data.loop === true && one.direction === 1) {
        one.time -= one.data.length;
        continue;
      }
      this.running.splice(this.running.indexOf(one), 1);
      this.play.rules.emit({ type: 'ended', timeline: one.id });
    }
  }

  private draw(one: Running, before: number, first: boolean): void {
    const at = Math.max(0, Math.min(one.data.length, one.time));
    for (const { track, keys } of one.tracks) {
      if (EVENTS.has(track.property)) {
        for (const key of keys) {
          const passed =
            one.direction === 1
              ? key.at <= at && (key.at > before || (first && key.at === 0))
              : key.at >= at && key.at < before;
          if (passed) this.say(one, track, key);
        }
        continue;
      }
      const value = valueAt(keys, at);
      if (value === undefined) continue;
      if (track.target === '') {
        this.play.setWorld(track.property, value);
        continue;
      }
      const thing = this.play.find(track.target, one.near);
      if (thing === undefined || thing.gone) continue;
      applyTo(this.play, thing, track.property, value);
    }
  }

  private say(one: Running, track: TimelineTrack, key: TimelineKey): void {
    const { play } = this;
    const thing = track.target === '' ? undefined : play.find(track.target, one.near);
    const word = String(key.value ?? '');
    if (track.property === 'message')
      play.rules.emit({ type: 'message', message: word, who: thing });
    else if (track.property === 'say') play.cue({ kind: 'say', text: word, who: '', seconds: 3 });
    else
      play.cue({
        kind: 'sound',
        file: word.startsWith('assets/') ? word : null,
        built: word,
        volume: 0.7,
        at: thing === undefined ? null : play.place(thing),
      });
  }
}

/** Put a track's value on a thing. The editor calls this as well, to show a moment of a timeline it is not playing. */
export function applyTo(
  play: Pick<Play, 'write' | 'setHidden'>,
  thing: Thing,
  property: string,
  value: FieldValue,
): void {
  if (property === 'position' && Array.isArray(value)) {
    thing.node.setPosition(Number(value[0]), Number(value[1]), Number(value[2]));
    (thing.memory.get('moveTo') as ((x: number, y: number, z: number) => void) | undefined)?.(
      Number(value[0]),
      Number(value[1]),
      Number(value[2]),
    );
  } else if (property === 'rotation' && Array.isArray(value)) {
    quaternionFrom(value as readonly number[], thing.node.rotation);
    thing.node.markMoved();
  } else if (property === 'scale' && Array.isArray(value))
    thing.node.setScale(Number(value[0]), Number(value[1]), Number(value[2]));
  else if (property === 'hidden') play.setHidden(thing, value === true);
  else play.write(thing, property, value);
}
