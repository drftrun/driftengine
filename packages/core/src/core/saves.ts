/**
 * Saves that outlive the version they were made in, that are known to be whole, and of which the later is told from the earlier when somebody plays on two devices.
 *
 * `KeyValueStore` says where a save goes and nothing of what is in it. Every game then finds the same three things out by losing somebody's progress: the first update that changes a shape reads an old save as a new one, a tab closed
 * in the middle of a write leaves half of one, and whoever played on the train and then at their desk has the older of the two by the clock that happened to be ahead.
 *
 * **The version is a number, and a step leads from each to the next.** So a save of the first version is brought up through all of them, a new version adds one function, and none that was written is touched again.
 *
 * **Which of two is later is not asked of a clock.** Each save carries how often each device has written it. One that has all the other has, and more, grew out of it. Where each has something the other lacks, both went on since they
 * were one, and there is no later one: the game is asked, or whoever plays.
 *
 * What it gives up: the check is against damage and not against somebody who wants more gold, who can work it out as well as this does. And a state is what `JSON` can say, so a `Map` or a typed array is the game's to turn into that.
 * What would make it wrong is a save of many megabytes, which wants to be written in parts.
 */
import type { KeyValueStore } from './storage.ts';

/** Which version a game writes now, and how to go on from each one before it. */
export interface SaveSchema<State> {
  /** The version the game writes now, from 1 up. */
  readonly version: number;
  /** Out of the state of each older version what the next one's is: `{ 1: (old) => …, 2: (old) => … }`. */
  readonly steps?: Readonly<Record<number, (state: unknown) => unknown>>;
  /** What is wrong with a state that has been brought up, in words, or null. */
  readonly check?: (state: unknown) => string | null;
  /** What a text is that this did not write: a save from before a game used it. Null where it is none. */
  readonly before?: (text: string) => { readonly version: number; readonly state: unknown } | null;
  /** Never read: it says what `State` is where nothing else does. */
  readonly is?: State;
}

/** How often each device has written it. */
export type SaveLines = Readonly<Record<string, number>>;

/** A save that was read, brought up to the version the game is now. */
export interface SaveFound<State> {
  readonly ok: true;
  readonly state: State;
  /** The version it was written in. */
  readonly version: number;
  /** When, by the clock of the device that wrote it, in milliseconds. To be shown, and not to be gone by. */
  readonly at: number;
  readonly lines: SaveLines;
}
/** Why a save was not read, for what a game says to whoever had it. */
export interface SaveRefused {
  readonly ok: false;
  /** `damaged`: it is not as it was written. `newer`: of a version to come. `unreadable`: no save, or one that this game cannot bring up. */
  readonly why: 'damaged' | 'newer' | 'unreadable';
  readonly says: string;
}
/** What came of reading a save: its state, or why there is none. */
export type SaveRead<State> = SaveFound<State> | SaveRefused;

/** What a save is written as. The first name is how it is known for one. */
interface Written {
  readonly driftsave: 1;
  readonly version: number;
  readonly at: number;
  readonly lines: SaveLines;
  readonly check: string;
  readonly state: unknown;
}

/** Who writes a save and what it grew out of, by which two devices tell whose is later. */
export interface SaveMark {
  /** Which device writes it: any text that is its own and stays. */
  readonly device: string;
  readonly at: number;
  /** The save it grew out of, as text. */
  readonly since?: string | null;
}

/** `state` as text, to be kept anywhere. */
export function writeSave<State>(
  state: State,
  { version }: Pick<SaveSchema<State>, 'version'>,
  { device, at, since = null }: SaveMark,
): string {
  const lines = { ...(since === null ? null : opened(since)?.lines) };
  lines[device] = (lines[device] ?? 0) + 1;
  return sealed(version, at, lines, state);
}

/** What a text holds, brought up to the version of now. It never throws: what is wrong with it is in the answer. */
export function readSave<State>(text: string, schema: SaveSchema<State>): SaveRead<State> {
  const { version: now, steps = {}, check, before } = schema;
  const written = opened(text);
  if (written !== null && written.check !== checkOf(written))
    return no('damaged', 'The save is not as it was written');
  const older = written === null ? (before?.(text) ?? null) : null;
  if (written === null && older === null)
    return text.startsWith('{"driftsave"')
      ? no('damaged', 'The save was cut off')
      : no('unreadable', 'This is not a save of this game');
  const { version, state: was } = written ?? (older as { version: number; state: unknown });
  if (version > now)
    return no('newer', `The save is of version ${version}, and this game reads up to ${now}`);
  let state = was;
  for (let at = version; at < now; at += 1) {
    const step = steps[at];
    if (step === undefined)
      return no('unreadable', `There is no step from version ${at} to ${at + 1}`);
    try {
      state = step(state);
    } catch (error) {
      return no(
        'unreadable',
        `The step from version ${at} to ${at + 1} stopped: ${(error as Error).message}`,
      );
    }
  }
  const wrong = check?.(state) ?? null;
  if (wrong !== null)
    return no('unreadable', `The save of version ${version} does not hold: ${wrong}`);
  return {
    ok: true,
    state: state as State,
    version,
    at: written?.at ?? 0,
    lines: written?.lines ?? {},
  };
}

/** Which of two texts of one save is the later: the one that grew out of the other. `both` where each went on by itself, and then somebody has to choose. */
export function meetSaves(
  first: string | null,
  second: string | null,
): 'same' | 'first' | 'second' | 'both' {
  const [a, b] = [first, second].map((text) => {
    const one = text === null ? null : opened(text);
    return one === null || one.check !== checkOf(one) ? null : one;
  });
  if (a == null || b == null) return a == null ? (b == null ? 'same' : 'second') : 'first';
  const has = (one: SaveLines, other: SaveLines): boolean =>
    Object.entries(one).some(([device, times]) => times > (other[device] ?? 0));
  const [ahead, behind] = [has(a.lines, b.lines), has(b.lines, a.lines)];
  return ahead
    ? behind
      ? 'both'
      : 'first'
    : behind
      ? 'second'
      : a.check === b.check
        ? 'same'
        : 'both';
}

/** A save in a list of them, without its state. */
export interface SaveSlot {
  readonly slot: string;
  readonly at: number;
  readonly version: number;
}
/** This device's name, its clock and where in the store its saves are. */
export interface SaveSlotOptions {
  /** This device's own name. One is made and kept in the store where it is left out. */
  readonly device?: string;
  readonly now?: () => number;
  /** What the store's keys begin with: `save` unless said. */
  readonly key?: string;
}

/** Saves by name in a store, each with the one before it. */
export class SaveSlots<State> {
  private readonly device: string;
  private readonly now: () => number;
  private readonly key: string;

  constructor(
    private readonly store: KeyValueStore,
    private readonly schema: SaveSchema<State>,
    // platform: browser default — a caller with another clock gives it as `now`
    { device, now = Date.now, key = 'save' }: SaveSlotOptions = {},
  ) {
    this.now = now;
    this.key = key;
    this.device = device ?? this.named();
  }

  /** What there is, in the order it was first written. */
  list(): readonly SaveSlot[] {
    return this.names().flatMap((slot) => {
      const one =
        opened(this.text(slot) ?? '') ?? opened(this.store.read(this.at(slot, 'before')) ?? '');
      return one === null ? [] : [{ slot, at: one.at, version: one.version }];
    });
  }

  /** What is in a slot, or null where nothing is. Where it is damaged, what was there before it, and `isBefore` says so. */
  read(slot: string): (SaveRead<State> & { readonly isBefore?: true }) | null {
    const text = this.text(slot);
    if (text === null) return null;
    const found = readSave(text, this.schema);
    if (found.ok || found.why === 'newer') return found;
    const before = this.store.read(this.at(slot, 'before'));
    const older = before === null ? null : readSave(before, this.schema);
    return older?.ok === true ? { ...older, isBefore: true } : found;
  }

  write(slot: string, state: State): void {
    this.put(
      slot,
      writeSave(state, this.schema, {
        device: this.device,
        at: this.now(),
        since: this.text(slot),
      }),
    );
  }

  /** As it is kept: for a file, or for another device. */
  text(slot: string): string | null {
    return this.store.read(this.at(slot));
  }

  /**
   * A save of the same slot from somewhere else. The later one stays. Where there is none, `joins` makes one of the two, and without it nothing is changed and `both` is the answer: ask whoever plays, and `write` what they chose or
   * give it here as `joins`.
   */
  bring(
    slot: string,
    text: string,
    joins?: (mine: State, theirs: State) => State,
  ): 'same' | 'kept' | 'taken' | 'joined' | 'both' {
    const mine = this.text(slot);
    const theirs = readSave(text, this.schema);
    if (!theirs.ok) return 'kept';
    const met = meetSaves(mine, text);
    if (met === 'same') return 'same';
    if (met === 'first') return 'kept';
    if (met === 'second') {
      this.put(slot, text);
      return 'taken';
    }
    const own = mine === null ? null : readSave(mine, this.schema);
    if (joins === undefined || own?.ok !== true) return 'both';
    const lines: Record<string, number> = { ...own.lines };
    for (const [device, times] of Object.entries(theirs.lines))
      lines[device] = Math.max(times, lines[device] ?? 0);
    lines[this.device] = (lines[this.device] ?? 0) + 1;
    this.put(slot, sealed(this.schema.version, this.now(), lines, joins(own.state, theirs.state)));
    return 'joined';
  }

  remove(slot: string): void {
    this.store.remove(this.at(slot));
    this.store.remove(this.at(slot, 'before'));
    this.store.write(
      `${this.key}:slots`,
      JSON.stringify(this.names().filter((one) => one !== slot)),
    );
  }

  private put(slot: string, text: string): void {
    const was = this.text(slot);
    const held = was === null ? null : opened(was);
    /* Only what is whole is worth keeping as the one before. */
    if (was !== null && held !== null && held.check === checkOf(held))
      this.store.write(this.at(slot, 'before'), was);
    this.store.write(this.at(slot), text);
    const names = this.names();
    if (!names.includes(slot))
      this.store.write(`${this.key}:slots`, JSON.stringify([...names, slot]));
  }
  private at(slot: string, which?: 'before'): string {
    return `${this.key}${which === undefined ? '' : `:${which}`}.${slot}`;
  }
  private names(): string[] {
    try {
      const told = JSON.parse(this.store.read(`${this.key}:slots`) ?? '[]') as unknown;
      return Array.isArray(told) ? told.filter((one) => typeof one === 'string') : [];
    } catch {
      return [];
    }
  }
  private named(): string {
    const held = this.store.read(`${this.key}:device`);
    if (held !== null && held !== '') return held;
    // platform: browser default — a caller with a name for its device gives it as `device`
    const made = [...globalThis.crypto.getRandomValues(new Uint8Array(6))]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
    this.store.write(`${this.key}:device`, made);
    return made;
  }
}

const no = (why: SaveRefused['why'], says: string): SaveRefused => ({ ok: false, why, says });

function sealed(version: number, at: number, lines: SaveLines, state: unknown): string {
  const check = checkOf({ version, at, lines, state });
  return JSON.stringify({ driftsave: 1, version, at, lines, check, state } satisfies Written);
}

/** A text as what this writes, or null where it is something else. */
function opened(text: string): Written | null {
  try {
    const one = JSON.parse(text) as Partial<Written> | null;
    return one !== null &&
      typeof one === 'object' &&
      one.driftsave === 1 &&
      typeof one.version === 'number' &&
      typeof one.lines === 'object' &&
      one.lines !== null
      ? (one as Written)
      : null;
  } catch {
    return null;
  }
}

/** A number for everything in it, as text: two runs of FNV-1a that begin apart. */
function checkOf({
  version,
  at,
  lines,
  state,
}: Pick<Written, 'version' | 'at' | 'lines' | 'state'>): string {
  const text = JSON.stringify([version, at, lines, state]);
  let [a, b] = [0x811c9dc5, 0x1234567];
  for (let i = 0; i < text.length; i += 1) {
    const letter = text.charCodeAt(i);
    a = Math.imul(a ^ letter, 0x01000193);
    b = Math.imul(b ^ letter ^ (b >>> 15), 0x01000193);
  }
  return [a, b].map((half) => (half >>> 0).toString(16).padStart(8, '0')).join('');
}
