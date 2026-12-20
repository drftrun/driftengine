/**
 * Every computer plays the whole game, from the same inputs, in step.
 *
 * Nothing of the game is sent, only hands: what each of them pressed for each step, gathered by one and sent to all. A
 * step is played once everybody's hands for it are there. Two fighters a hair apart see the same hair, which is what this is
 * for. What it gives up is that the slowest line is everybody's, and that nobody can come once it has begun.
 *
 * **It does not wait to be sure.** A step whose hands have not come is played from a guess, that the others go on as they
 * were, and what this player does is seen two steps after it was pressed. When the hands come and were others than that,
 * the run is put back to that step and played again with the right ones, before anything is drawn. A run that cannot be
 * put back, such as one with code that keeps things to itself, is not guessed at: there it waits, and what is pressed is
 * for as many steps ahead as a message takes to go round.
 */
import { viewPitch, viewYaw } from '../runtime/aim.ts';
import { Memento } from '../runtime/memento.ts';
import type { Cue } from '../runtime/cues.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { InputFrame } from '../runtime/input.ts';
import type { Play } from '../runtime/play.ts';
import { seatFor } from '../runtime/seats.ts';
import type { Seat } from '../runtime/seats.ts';
import { Reader, Writer } from './bytes.ts';
import type { Line } from '@driftengine/network';
import {
  BUNDLE,
  INPUTS,
  handsOf,
  readHands,
  readPressed,
  writeHands,
  writePressed,
} from './talk.ts';
import type { Hands } from './talk.ts';
import { isFor } from './told.ts';

export interface Member {
  readonly id: number;
  readonly name: string;
  /** Which of the players they are, where a room says so. */
  readonly seat?: number;
}

/** What begins a game: everybody makes the same run of it. */
export interface Begin {
  readonly k: 'begin';
  readonly time: number;
  readonly scene: string;
  readonly seed: number;
  readonly who: readonly Member[];
}

/** Makes the run of a scene with everybody in it. */
export type MakeTogether = (scene: string, seed: number, seats: Seat[], me: number) => Play;

interface Hand {
  readonly input: InputFrame;
  readonly yaw: number;
  readonly pitch: number;
}

/** Everybody's hands for a step, and who went in it. */
interface Everybody {
  readonly hands: ReadonlyMap<number, Hand>;
  readonly gone: readonly number[];
}

/** In words that are the same for two that play the same. */
const saidOf = ({ hands, gone }: Everybody): string =>
  JSON.stringify([
    [...hands]
      .sort(([a], [b]) => a - b)
      .map(([id, { input, yaw, pitch }]) => [
        id,
        input.sticks,
        [...input.held],
        [...input.pressed],
        input.clicked,
        input.said,
        yaw,
        pitch,
      ]),
    gone,
  ]);

const EMPTY = new Uint8Array(0);
/** As far ahead as anybody may press: a quarter of a second. Past that it is played late instead. */
const FURTHEST = 15;
/** Steps whose inputs are kept for somebody who has not got them yet: ten seconds, after which a line is taken for lost. */
const KEPT = 600;
const CHECKED = 60;
/** Steps played from a guess before it waits after all: an eighth of a second, which hides a line of 250 ms there and back. */
const MOST_GUESSED = 8;
/** How much of a match is kept to play it again: eight minutes of two, or so. */
const LONGEST_LOG = 512 * 1024;
/** What is done once and cannot be taken back, so it waits until it is sure. */
const FOR_GOOD = new Set(['over', 'scene', 'save']);

const words = new TextEncoder();
const read = new TextDecoder();

function writeBytes(to: Writer, bytes: Uint8Array): void {
  to.whole(bytes.length);
  for (const one of bytes) to.u8(one);
}
function readBytes(from: Reader): Uint8Array {
  const many = Math.min(8192, from.whole());
  const out = new Uint8Array(many);
  for (let i = 0; i < many; i += 1) out[i] = from.u8();
  return out;
}

interface Peer {
  readonly id: number;
  readonly line: Line;
  /** Their hands by step, and the last step of theirs that is here with none before it missing. */
  readonly hands: Map<number, Uint8Array>;
  got: number;
  /** The last bundle they say they have. */
  knows: number;
  sums: Map<number, number>;
}

export class InStep {
  play: Play | null = null;
  /** Why it cannot go on, in words, or null. */
  trouble: string | null = null;
  /** Steps in a row that nobody's hands were there for. */
  waited = 0;
  private readonly peers = new Map<number, Peer>();
  private hands: Hands = { sticks: [], buttons: [] };
  private time = 0;
  /** The last step played here, and the last this player's hands are said for. */
  private played = 0;
  private sent = 0;
  /** How far ahead this player presses, in steps. */
  ahead = 4;
  private calm = 0;
  private sends = 0;
  /** Whether steps are played from a guess, and how often one was wrong. */
  guesses = false;
  corrected = 0;
  /** The run before each step that was guessed, the hands it was played with, and what was heard of it. */
  private readonly kept = new Map<number, Memento>();
  private readonly used = new Map<number, string>();
  private readonly told = new Map<number, string[]>();
  private late: { readonly tick: number; readonly cue: Cue }[] = [];
  private readonly mine = new Map<number, Uint8Array>();
  private readonly bundles = new Map<number, Uint8Array>();
  private bundled = 0;
  private gone: number[] = [];
  private pending: { pressed: Set<string>; clicked: string[]; said: string[] } = {
    pressed: new Set(),
    clicked: [],
    said: [],
  };
  private readonly sums = new Map<number, number>();
  /** The ones of steps that were no guess. */
  private readonly surely = new Map<number, number>();
  private readonly out = new Writer();
  /** Everybody's hands for every step there is, for whoever wants to play it again. */
  private log: Uint8Array[] = [];
  private logged = 0;

  /** `gathers` is whether this is the one who collects everybody's hands. The others have one line, to that one. */
  constructor(
    readonly me: Member,
    private readonly gathers: boolean,
    private readonly make: MakeTogether,
    /** Off to wait for everybody's hands always, as a game that cannot be put back does. */
    private readonly guessing = true,
  ) {}

  /** Somebody who plays too, and the line to them. */
  add(id: number, line: Line): void {
    this.peers.set(id, {
      id,
      line,
      hands: new Map(),
      got: 0,
      knows: 0,
      sums: new Map(),
    });
  }

  /** Begin a scene for everybody. Only the one who gathers does. */
  begin(scene: string, seed: number, who: readonly Member[]): void {
    const said: Begin = { k: 'begin', time: this.time + 1, scene, seed, who };
    for (const peer of this.peers.values()) peer.line.sure(said);
    this.start(said);
  }

  private start(said: Begin): void {
    this.time = said.time;
    this.play?.dispose();
    const seats = said.who.map((one) => seatFor(one.id, one.name));
    this.play = this.make(said.scene, said.seed, seats, this.me.id);
    this.hands = handsOf(this.play.inputs);
    this.played = this.sent = this.bundled = 0;
    this.waited = this.calm = this.corrected = 0;
    this.kept.clear();
    this.used.clear();
    this.told.clear();
    this.late = [];
    this.guesses = this.guessing && Memento.can(this.play);
    this.ahead = this.guesses ? 2 : 4;
    this.mine.clear();
    this.bundles.clear();
    this.sums.clear();
    this.surely.clear();
    /* What the run is made from comes first, so that the log alone is enough to play it again. */
    const { scene, seed, who } = said;
    /* Not what anybody is called: whoever plays it again has no use for that, and it may be kept for a while. */
    const nameless = who.map(({ id, seat }) => ({ id, name: '', seat }));
    this.log = [words.encode(JSON.stringify({ scene, seed, who: nameless }))];
    this.logged = this.ended = 0;
    this.gone = [];
    for (const peer of this.peers.values()) {
      peer.hands.clear();
      peer.sums.clear();
      peer.got = peer.knows = 0;
    }
  }

  leave(id: number): void {
    const peer = this.peers.get(id);
    if (peer === undefined) return;
    peer.line.close();
    this.peers.delete(id);
    if (this.gathers) this.gone.push(id);
    else this.trouble = 'The player who kept everybody together has left.';
  }

  // ---------------------------------------------------------------- what is said

  private pack(input: InputFrame, play: Play): Uint8Array {
    const out = this.out.start();
    writeHands(out, this.hands, input, viewYaw(play), viewPitch(play));
    writePressed(out, this.hands, this.pending.pressed);
    const { clicked, said } = this.pending;
    writeBytes(
      out,
      clicked.length + said.length === 0 ? EMPTY : words.encode(JSON.stringify([clicked, said])),
    );
    this.pending.pressed.clear();
    this.pending.clicked = [];
    this.pending.said = [];
    return out.done();
  }

  private unpack(bytes: Uint8Array): Hand {
    const from = new Reader(bytes);
    const { input, yaw, pitch } = readHands(from, this.hands);
    const pressed = readPressed(from, this.hands);
    const more = readBytes(from);
    let clicked: string[] = [];
    let said: string[] = [];
    if (more.length > 0)
      try {
        const [a, b] = JSON.parse(read.decode(more)) as [unknown[], unknown[]];
        clicked = a.map(String).slice(0, 16);
        said = b.map((one) => String(one).slice(0, 200)).slice(0, 16);
      } catch {
        /* Nothing that can be read was said. */
      }
    return { input: { ...input, pressed, clicked, said }, yaw, pitch };
  }

  private hear(peer: Peer, message: unknown): void {
    const said = message as { k?: unknown; time?: unknown } | null;
    if (said === null || typeof said !== 'object') return;
    if (said.k === 'begin' && !this.gathers) this.start(said as Begin);
    if (said.k === 'sum' && said.time === this.time && this.gathers) {
      const { tick, sum } = said as unknown as { tick: number; sum: number };
      peer.sums.set(Number(tick), Number(sum));
    }
    if (said.k === 'apart') this.trouble = APART;
  }

  private take(peer: Peer, bytes: Uint8Array): void {
    const from = new Reader(bytes);
    const kind = from.u8();
    if (from.u8() !== this.time % 256 || this.play === null) return;
    const knows = from.u32();
    const first = from.u32();
    const many = from.u8();
    if (from.over) return;
    peer.knows = Math.max(peer.knows, knows);
    for (let i = 0; i < many; i += 1) {
      const said = readBytes(from);
      if (from.over) return;
      const tick = first + i;
      if (kind === INPUTS && this.gathers) {
        if (tick > peer.got && tick < this.played + KEPT && !peer.hands.has(tick))
          peer.hands.set(tick, said);
      } else if (kind === BUNDLE && !this.gathers) {
        if (tick > this.bundled && tick < this.played + KEPT && !this.bundles.has(tick))
          this.bundles.set(tick, said);
      }
    }
    if (this.gathers) while (peer.hands.has(peer.got + 1)) peer.got += 1;
    else
      while (this.bundles.has(this.bundled + 1)) {
        this.bundled += 1;
        this.keep(this.bundles.get(this.bundled) as Uint8Array);
      }
  }

  /** Everybody's hands for the steps that are whole, as one message for each step. */
  private gather(): void {
    for (;;) {
      const tick = this.bundled + 1;
      const own = this.mine.get(tick);
      if (own === undefined) return;
      const all = [...this.peers.values()];
      if (all.some((peer) => peer.got < tick)) return;
      const out = this.out.start();
      out.u8(all.length + 1);
      out.u8(this.me.id);
      writeBytes(out, own);
      for (const peer of all) {
        out.u8(peer.id);
        writeBytes(out, peer.hands.get(tick) ?? EMPTY);
        peer.hands.delete(tick - 1);
      }
      const gone = this.gone.splice(0);
      out.u8(gone.length);
      for (const id of gone) out.u8(id);
      const whole = out.done();
      this.bundles.set(tick, whole);
      this.bundled = tick;
      this.keep(whole);
    }
  }

  private keep(bundle: Uint8Array): void {
    this.logged += bundle.length + 2;
    if (this.logged <= LONGEST_LOG) this.log.push(bundle);
  }

  /**
   * What was played, to show somebody who was not there: the hands of every step until the end, the same bytes on every
   * computer, and the world they ended in. A game that went on for longer than is kept has the second alone.
   */
  record(): { readonly log: Uint8Array; readonly digest: string } {
    const { play } = this;
    const digest = (play === null ? 0 : sumOf(play)).toString(16).padStart(16, '0');
    if (this.logged > LONGEST_LOG) return { log: EMPTY, digest };
    const steps = this.ended === 0 ? this.log : this.log.slice(0, this.ended + 1);
    const log = new Uint8Array(steps.reduce((sum, one) => sum + one.length + 2, 0));
    let at = 0;
    for (const one of steps) {
      log[at] = one.length >> 8;
      log[at + 1] = one.length & 255;
      log.set(one, at + 2);
      at += one.length + 2;
    }
    return { log, digest };
  }
  /** The step it was over at, once that is sure. */
  private ended = 0;

  /**
   * Play a match again from what `record` made of it, and answer who won: their seat, or null where nobody did. Throws where
   * it cannot be played, or where it does not end. `rest` is waited for every few seconds of the match, so that whoever
   * does this while they wait for a game of their own does not stand still.
   */
  static async again(
    log: Uint8Array,
    make: MakeTogether,
    rest: () => Promise<void> = () => Promise.resolve(),
  ): Promise<number | null> {
    const parts: Uint8Array[] = [];
    for (let at = 0; at + 2 <= log.length;) {
      const length = ((log[at] as number) << 8) | (log[at + 1] as number);
      parts.push(log.subarray(at + 2, at + 2 + length));
      at += 2 + length;
    }
    const [first, ...steps] = parts;
    const { scene, seed, who } = JSON.parse(read.decode(first)) as Omit<Begin, 'k' | 'time'>;
    const run = new InStep(who[0] as Member, false, make, false);
    run.start({ k: 'begin', time: 1, scene, seed, who });
    const play = run.play as Play;
    try {
      for (const [i, step] of steps.entries()) {
        run.put(play, run.open(step), NO_INPUT);
        for (const cue of play.takeCues()) {
          if (cue.kind !== 'over') continue;
          if (cue.whose === undefined) return null;
          const won = who.find((one) => (one.id === cue.whose) === cue.won);
          return won?.seat ?? null;
        }
        if (i % 120 === 119) await rest();
      }
    } finally {
      play.dispose();
    }
    throw new Error('this match does not end');
  }

  private send(peer: Peer): void {
    const [kind, knows, kept, last] = this.gathers
      ? ([BUNDLE, peer.got, this.bundles, this.bundled] as const)
      : ([INPUTS, this.bundled, this.mine, this.sent] as const);
    /* All that they do not say they have, so that nothing lost is ever asked for. */
    const first = peer.knows + 1;
    const many = Math.max(0, Math.min(120, last - peer.knows));
    const out = new Writer().start();
    out.u8(kind);
    out.u8(this.time % 256);
    out.u32(knows);
    out.u32(first);
    out.u8(many);
    for (let i = 0; i < many; i += 1) writeBytes(out, kept.get(first + i) ?? EMPTY);
    peer.line.fast(out.done());
  }

  // ---------------------------------------------------------------- a step

  /** A step, if everybody's hands for it are here. Answers what is to be heard and seen. */
  step(input: InputFrame): Cue[] {
    for (const peer of this.peers.values())
      peer.line.drain(
        (said) => this.hear(peer, said),
        (bytes) => this.take(peer, bytes),
      );
    const { play } = this;
    if (play === null || this.trouble !== null) return [];
    for (const one of input.pressed) this.pending.pressed.add(one);
    this.pending.clicked.push(...input.clicked);
    this.pending.said.push(...input.said);
    if (this.sent < this.played + this.ahead) {
      this.sent += 1;
      this.mine.set(this.sent, this.pack(input, play));
    }
    if (this.gathers) this.gather();
    this.sends += 1;
    for (const peer of this.peers.values())
      if (!peer.line.carried || this.sends % 2 === 0) this.send(peer);

    const heard = this.correct(play);
    if (this.played + 1 > this.bundled + (this.guesses ? MOST_GUESSED : 0)) {
      this.waited += 1;
      this.calm = 0;
      if (this.waited % 6 === 3) this.ahead = Math.min(FURTHEST, this.ahead + 1);
    } else {
      this.waited = 0;
      /* Nobody waited for a while, so it may be closer to the hand again. */
      this.calm += 1;
      if (this.calm > 600 && this.ahead > 2) {
        this.ahead -= 1;
        this.calm = 0;
      }
      heard.push(...this.one(play, this.played + 1, input));
      for (const all of [this.mine, this.bundles]) all.delete(this.played - KEPT);
    }
    return [...heard, ...this.sure()].filter((one) => isFor(one, play.me));
  }

  /** Play a step, with everybody's hands or a guess at them. Answers what was not heard of it before. */
  private one(play: Play, tick: number, looked: InputFrame): Cue[] {
    const bundle = this.bundles.get(tick);
    if (bundle === undefined) this.kept.set(tick, Memento.of(play));
    else this.kept.delete(tick);
    const hands = bundle === undefined ? this.guess(tick) : this.open(bundle);
    this.used.set(tick, saidOf(hands));
    this.played = tick;
    this.put(play, hands, looked);
    if (tick % CHECKED === 0) this.sums.set(tick, sumOf(play));
    const before = this.told.get(tick) ?? [];
    const now: string[] = [];
    const fresh: Cue[] = [];
    for (const cue of play.takeCues()) {
      const words = JSON.stringify(cue);
      now.push(words);
      if (FOR_GOOD.has(cue.kind)) {
        this.late.push({ tick, cue });
        continue;
      }
      /* Played again, most of it is what was heard already. */
      const at = before.indexOf(words);
      if (at >= 0) before.splice(at, 1);
      else fresh.push(cue);
    }
    this.told.set(tick, now);
    if (bundle !== undefined) this.check(tick);
    return fresh;
  }

  /** Hands have come for steps that were guessed: where they were others, go back to the first of those and play on. */
  private correct(play: Play): Cue[] {
    let wrong = -1;
    for (const tick of [...this.kept.keys()].sort((a, b) => a - b)) {
      const bundle = this.bundles.get(tick);
      if (bundle === undefined) break;
      if (saidOf(this.open(bundle)) !== this.used.get(tick)) {
        wrong = tick;
        break;
      }
      this.kept.delete(tick);
      this.check(tick);
    }
    for (const tick of this.told.keys())
      if (tick < this.played - MOST_GUESSED * 2) {
        this.told.delete(tick);
        this.used.delete(tick);
      }
    const kept = this.kept.get(wrong);
    if (kept === undefined) return [];
    this.corrected += 1;
    const until = this.played;
    /* The view of whoever looks is theirs, and is not turned back with the rest. */
    const { yaw, pitch } = play.camera;
    kept.restore();
    this.late = this.late.filter((one) => one.tick < wrong);
    const heard: Cue[] = [];
    for (let tick = wrong; tick <= until; tick += 1) heard.push(...this.one(play, tick, NO_INPUT));
    play.camera.yaw = yaw;
    play.camera.pitch = pitch;
    return heard;
  }

  /** What waited until it was sure. */
  private sure(): Cue[] {
    const out = this.late.filter((one) => one.tick <= this.bundled);
    for (const { tick, cue } of out) if (cue.kind === 'over') this.ended = tick;
    this.late = this.late.filter((one) => one.tick > this.bundled);
    return out.map((one) => one.cue);
  }

  /** Everybody's hands for a step that is not whole yet: this player's own, what has come, and the rest as they were. */
  private guess(tick: number): Everybody {
    const last = this.bundles.get(this.bundled);
    const known = last === undefined ? null : this.open(last);
    const hands = new Map<number, Hand>();
    for (const seat of this.play?.seats ?? []) {
      const own = seat.id === this.me.id ? this.mine.get(tick) : undefined;
      const came = own ?? this.peers.get(seat.id)?.hands.get(tick);
      if (came !== undefined) {
        hands.set(seat.id, this.unpack(came));
        continue;
      }
      const before = known?.hands.get(seat.id);
      if (before !== undefined)
        hands.set(seat.id, {
          ...before,
          input: { ...before.input, pressed: new Set(), clicked: [], said: [] },
        });
    }
    return { hands, gone: [] };
  }

  private open(bundle: Uint8Array): Everybody {
    const from = new Reader(bundle);
    const hands = new Map<number, Hand>();
    for (let left = from.u8(); left > 0; left -= 1) {
      const id = from.u8();
      hands.set(id, this.unpack(readBytes(from)));
    }
    return { hands, gone: Array.from({ length: from.u8() }, () => from.u8()) };
  }

  private put(play: Play, { hands, gone }: Everybody, looked: InputFrame): void {
    for (const id of gone) play.quit(id);
    for (const seat of play.seats) {
      const hand = hands.get(seat.id);
      seat.input = hand?.input ?? NO_INPUT;
      seat.yaw = hand?.yaw ?? seat.yaw;
      seat.pitch = hand?.pitch ?? seat.pitch;
    }
    play.step(play.me?.input ?? NO_INPUT, looked);
  }

  /** Once a second each says in a number how the game is, and two numbers that differ are two games. */
  private check(step: number): void {
    if (step % CHECKED !== 0) return;
    const sum = this.sums.get(step) ?? 0;
    this.sums.delete(step);
    if (!this.gathers) {
      for (const peer of this.peers.values())
        peer.line.sure({ k: 'sum', time: this.time, tick: step, sum });
      return;
    }
    this.surely.set(step, sum);
    this.surely.delete(step - CHECKED * 10);
    for (const peer of this.peers.values())
      for (const [tick, theirs] of peer.sums) {
        const ours = this.surely.get(tick);
        if (ours === undefined) continue;
        peer.sums.delete(tick);
        if (ours === theirs) continue;
        this.trouble = APART;
        for (const other of this.peers.values()) other.line.sure({ k: 'apart' });
      }
  }

  close(): void {
    for (const peer of this.peers.values()) peer.line.close();
    this.peers.clear();
  }
}

export const APART =
  'The computers no longer have the same game, so it was stopped. Code of a game that is played in step may use no clock and no chance of its own.';

const bits = new DataView(new ArrayBuffer(4));

/** Where everything stands and what is counted, as one number. */
export function sumOf(play: Play): number {
  let sum = 2166136261;
  const add = (value: number): void => {
    bits.setFloat32(0, value);
    sum = Math.imul(sum ^ bits.getInt32(0), 16777619);
  };
  for (const thing of play.things) {
    add(thing.serial);
    add(thing.x);
    add(thing.y);
    add(thing.z);
  }
  for (const value of play.variables.values()) add(typeof value === 'number' ? value : 0);
  return sum >>> 0;
}
