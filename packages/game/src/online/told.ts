/**
 * What one computer tells the others of a game it runs: everything, to somebody who has just come, and then what changed.
 *
 * The others have the same files, so they build the same scene by themselves and are told only what is no longer as it
 * was made. A thing is called by the order it was made in, which is the same everywhere for what is in the file and is
 * said for what was made since.
 */
import { componentKind } from '../project/componentTable.ts';
import { filled } from '../project/fields.ts';
import type { ComponentData, EntityData, FieldValue, VariableValue } from '../project/types.ts';
import { WORLD } from '../project/worldTable.ts';
import type { Cue } from '../runtime/cues.ts';
import { quaternionFrom } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Seat } from '../runtime/seats.ts';
import type { Thing } from '../runtime/thing.ts';

/** Something made: its number, its id, what it was made of, and whose it is. */
export interface Birth {
  readonly n: number;
  readonly id: string;
  readonly of: EntityData;
  readonly seat: number;
}

export interface Sitting {
  readonly id: number;
  readonly name: string;
  /** The number of their copy of the player, or -1. */
  readonly n: number;
}

/** What happened in the steps up to `t`. What did not change is left out. */
export interface News {
  readonly t: number;
  readonly born?: readonly Birth[];
  readonly gone?: readonly number[];
  /** Components as they are now: the thing, the component, its settings. */
  readonly set?: readonly (readonly [number, string, ComponentData])[];
  readonly hid?: readonly (readonly [number, boolean])[];
  readonly tags?: readonly (readonly [number, readonly string[]])[];
  readonly size?: readonly (readonly [number, number, number, number])[];
  readonly vars?: Readonly<Record<string, VariableValue>>;
  readonly own?: readonly (readonly [number, Readonly<Record<string, VariableValue>>])[];
  readonly world?: Readonly<Record<string, FieldValue>>;
  readonly seats?: readonly Sitting[];
  readonly hints?: readonly (readonly [number, string])[];
  /** What is to be heard and seen. `by` is the player at whose computer it was heard already. */
  readonly cues?: readonly (Cue & { readonly by?: number })[];
  readonly pace?: number;
}

/** Everything that is not as the file has it. */
export interface Whole extends News {
  /** Where things stand that were moved: number, place, turn. */
  readonly at: readonly (readonly number[])[];
  /** How far along things are that move by themselves, and where each of them began. */
  readonly going: readonly (readonly [
    number,
    Readonly<Record<string, number | boolean | readonly number[]>>,
  ])[];
  readonly camera: string | null;
}

interface Known {
  hidden: boolean;
  look: number;
  tags: string;
  size: readonly [number, number, number];
  readonly set: Map<string, ComponentData>;
}

const tagsOf = (tags: Iterable<string>): string => [...tags].sort().join(' ');
const sizeOf = (thing: Thing): [number, number, number] => {
  const { scale } = thing.node;
  return [scale[0] as number, scale[1] as number, scale[2] as number];
};
const same = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  a.length === b.length && a.every((one, i) => Object.is(one, b[i]));
const short = (value: number): number => Math.round(value * 1e4) / 1e4;

/** Whether two settings are the same: numbers, words, and lists of them. */
function alike(a: FieldValue | undefined, b: FieldValue | undefined): boolean {
  if (Object.is(a, b)) return true;
  return Array.isArray(a) && Array.isArray(b) && JSON.stringify(a) === JSON.stringify(b);
}

function sameData(a: ComponentData, b: ComponentData): boolean {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => alike(a[key] as FieldValue, b[key] as FieldValue))
  );
}

/** A thing as its file makes it. */
function made(thing: Thing): Known {
  const { source } = thing;
  const set = new Map<string, ComponentData>();
  for (const [type, data] of Object.entries(source.components ?? {})) {
    const kind = componentKind(type);
    set.set(type, kind === undefined ? { ...data } : filled(kind, data));
  }
  const [x, y, z] = source.scale ?? [1, 1, 1];
  return {
    hidden: source.hidden === true,
    look: 0,
    tags: tagsOf(source.tags ?? []),
    size: [Math.fround(x), Math.fround(y), Math.fround(z)],
    set,
  };
}

const turn = new Float32Array(4);

/** Whether a thing stands where its file puts it. */
function atHome(thing: Thing): boolean {
  const { position: p, rotation: q } = thing.node;
  const [x, y, z] = thing.source.position ?? [0, 0, 0];
  quaternionFrom(thing.source.rotation ?? [0, 0, 0], turn);
  return (
    Math.abs((p[0] as number) - x) +
      Math.abs((p[1] as number) - y) +
      Math.abs((p[2] as number) - z) <
      1e-4 && [0, 1, 2, 3].every((i) => Math.abs((q[i] as number) - (turn[i] as number)) < 1e-4)
  );
}

/** Keeps what the others know of a run, and says what they do not. */
export class Teller {
  private readonly known = new Map<Thing, Known>();
  private readonly lost: number[] = [];
  private readonly vars = new Map<string, VariableValue>();
  private readonly own = new Map<number, Map<string, VariableValue>>();
  private world: ComponentData;
  private seats = '';
  private readonly hints = new Map<number, string>();
  private pace = 1;
  private turnOf = 0;

  constructor(private readonly play: Play) {
    for (const thing of play.things) this.known.set(thing, made(thing));
    this.world = filled(WORLD, play.scene.world);
    this.news([]);
  }

  private sitting(): Sitting[] {
    return this.play.seats.map((seat) => ({
      id: seat.id,
      name: seat.name,
      n: seat.thing === null || this.play.mould === null ? -1 : seat.thing.serial,
    }));
  }

  /** What came to be, changed and went since this was last asked. */
  news(cues: readonly (Cue & { readonly by?: number })[]): News {
    const { play } = this;
    const out: {
      -readonly [K in keyof News]: News[K];
    } = { t: play.tick };
    const born: Birth[] = [];
    const gone: number[] = [];
    const set: [number, string, ComponentData][] = [];
    const hid: [number, boolean][] = [];
    const tags: [number, string[]][] = [];
    const size: [number, number, number, number][] = [];

    for (const thing of this.known.keys()) {
      if (!thing.gone) continue;
      this.known.delete(thing);
      /* What went with the thing it hung from goes with it everywhere. */
      if (thing.parent?.gone === true) continue;
      gone.push(thing.serial);
      if (thing.seat < 0 || play.seatOf(thing) !== null) this.lost.push(thing.serial);
    }
    /* A thing whose setting was written says so. Code of the game's own may not, so a part of them is gone over each time. */
    this.turnOf = (this.turnOf + 1) % 12;
    play.things.forEach((thing, i) => {
      let known = this.known.get(thing);
      const fresh = known === undefined;
      if (known === undefined) {
        const of = play.births.get(thing);
        if (of !== undefined) born.push({ n: thing.serial, id: thing.id, of, seat: thing.seat });
        known = made(thing);
        this.known.set(thing, known);
      }
      if (known.hidden !== thing.hidden) {
        known.hidden = thing.hidden;
        hid.push([thing.serial, thing.hidden]);
      }
      if (!fresh && known.look === thing.look && i % 12 !== this.turnOf) return;
      known.look = thing.look;
      for (const [type, data] of thing.components) {
        const was = known.set.get(type);
        if (was !== undefined && sameData(was, data)) continue;
        known.set.set(type, { ...data });
        set.push([thing.serial, type, { ...data }]);
      }
      const now = tagsOf(thing.tags);
      if (now !== known.tags) {
        known.tags = now;
        tags.push([thing.serial, [...thing.tags]]);
      }
      const large = sizeOf(thing);
      if (!same(large, known.size)) {
        known.size = large;
        size.push([thing.serial, ...large]);
      }
    });
    if (born.length > 0) out.born = born;
    if (gone.length > 0) out.gone = gone;
    if (set.length > 0) out.set = set;
    if (hid.length > 0) out.hid = hid;
    if (tags.length > 0) out.tags = tags;
    if (size.length > 0) out.size = size;

    const vars = changed(this.vars, play.variables);
    if (vars !== null) out.vars = vars;
    const own = play.seats.flatMap((seat) => {
      let held = this.own.get(seat.id);
      if (held === undefined) this.own.set(seat.id, (held = new Map()));
      const now = changed(held, seat.own);
      return now === null ? [] : [[seat.id, now] as const];
    });
    if (own.length > 0) out.own = own;

    const world = Object.entries(play.world).filter(
      ([name, value]) => name !== 'hour' && !alike(value, this.world[name] as FieldValue),
    );
    /* The hour goes by at every computer by itself, and is put right now and then. */
    if (play.tick % 120 < 3 && play.world['hour'] !== this.world['hour'])
      world.push(['hour', play.world['hour'] as FieldValue]);
    if (world.length > 0) {
      out.world = Object.fromEntries(world);
      this.world = { ...this.world, ...out.world };
    }

    const sitting = this.sitting();
    const seats = JSON.stringify(sitting);
    if (seats !== this.seats) {
      this.seats = seats;
      out.seats = sitting;
    }
    const hints = play.seats.filter((seat) => (this.hints.get(seat.id) ?? '') !== seat.hint);
    if (hints.length > 0) out.hints = hints.map((seat) => [seat.id, seat.hint] as const);
    for (const seat of hints) this.hints.set(seat.id, seat.hint);
    if (cues.length > 0) out.cues = cues;
    if (play.pace !== this.pace) out.pace = this.pace = play.pace;
    return out;
  }

  /** Everything there is to know, for somebody who has only the files. Asked between `news` and the next step. */
  whole(): Whole {
    const { play } = this;
    const set: [number, string, ComponentData][] = [];
    const hid: [number, boolean][] = [];
    const tags: [number, string[]][] = [];
    const size: [number, number, number, number][] = [];
    const at: number[][] = [];
    const going: [number, Record<string, number | boolean | readonly number[]>][] = [];
    for (const thing of play.things) {
      if (thing.gone) continue;
      const first = made(thing);
      for (const [type, data] of thing.components) {
        const was = first.set.get(type);
        if (was === undefined || !sameData(was, data)) set.push([thing.serial, type, { ...data }]);
      }
      if (thing.hidden !== first.hidden) hid.push([thing.serial, thing.hidden]);
      if (tagsOf(thing.tags) !== first.tags) tags.push([thing.serial, [...thing.tags]]);
      const large = sizeOf(thing);
      if (!same(large, first.size)) size.push([thing.serial, ...large]);
      const travel = thing.memory.get('travel') as Readonly<Record<string, unknown>> | undefined;
      if (travel !== undefined)
        going.push([
          thing.serial,
          Object.fromEntries(
            Object.entries(travel).map(([name, value]) => [
              name,
              value instanceof Float32Array ? [...value] : (value as number | boolean),
            ]),
          ),
        ]);
      if (!atHome(thing))
        at.push([thing.serial, ...[...thing.node.position, ...thing.node.rotation].map(short)]);
    }
    const world = Object.entries(play.world).filter(
      ([name, value]) => !alike(value, filled(WORLD, play.scene.world)[name] as FieldValue),
    );
    return {
      t: play.tick,
      born: [...play.births]
        .filter(([thing]) => !thing.gone)
        .map(([thing, of]) => ({ n: thing.serial, id: thing.id, of, seat: thing.seat })),
      gone: [...this.lost],
      set,
      hid,
      tags,
      size,
      at,
      going,
      vars: Object.fromEntries(play.variables),
      own: play.seats.map((seat) => [seat.id, Object.fromEntries(seat.own)] as const),
      world: Object.fromEntries(world),
      seats: this.sitting(),
      hints: play.seats.map((seat) => [seat.id, seat.hint] as const),
      pace: play.pace,
      camera: play.camera.chosen?.id ?? null,
    };
  }
}

function changed(
  was: Map<string, VariableValue>,
  now: ReadonlyMap<string, VariableValue>,
): Record<string, VariableValue> | null {
  let out: Record<string, VariableValue> | null = null;
  for (const [name, value] of now) {
    if (was.has(name) && Object.is(was.get(name), value)) continue;
    was.set(name, value);
    (out ??= {})[name] = value;
  }
  return out;
}

/** Whom a cue is for: everybody, where it says nobody. */
export const isFor = (cue: Cue & { readonly by?: number }, seat: Seat | null): boolean =>
  (!('to' in cue) || cue.to === undefined || cue.to === seat?.id) &&
  (cue.by === undefined || cue.by !== seat?.id);
