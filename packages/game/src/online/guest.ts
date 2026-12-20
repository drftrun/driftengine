/**
 * Somebody who plays along in a game that another computer runs.
 *
 * Their own hands move their own player here and at once, and the rest of the world is shown as it is told. See `host.ts`
 * for the other end.
 */
import { shove } from '../runtime/character.ts';
import { headingFrom } from '../runtime/math.ts';
import type { Cue } from '../runtime/cues.ts';
import type { InputFrame } from '../runtime/input.ts';
import type { Shot } from '../runtime/makers.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { Reader, Writer } from './bytes.ts';
import { Follower } from './follow.ts';
import type { Line } from '@driftengine/network';
import { EVERY, HANDS, PLACES, handsOf, writeHands } from './talk.ts';
import type { FromGuest, FromHost, Hands } from './talk.ts';
import { Movers } from './tracks.ts';

/** Makes the run of a scene, with nobody in it yet, for the player with this number. */
export type MakeRun = (scene: string, seed: number, me: number) => Play;

export class Guesting {
  play: Play | null = null;
  private follower: Follower | null = null;
  private movers = new Movers();
  private hands: Hands = { sticks: [], buttons: [] };
  private time = 0;
  private put = 0;
  private heard: Cue[] = [];
  private readonly out = new Writer();
  private shots: { by: number; shot: Shot }[] = [];
  private hits: [string, number, number, number, number][] = [];

  constructor(
    private readonly line: Line,
    private readonly make: MakeRun,
  ) {}

  private open(said: Extract<FromHost, { k: 'open' }>): void {
    this.time = said.time;
    this.put = 0;
    this.movers = new Movers();
    this.heard = [];
    this.shots = [];
    this.hits = [];
    const play = this.make(said.scene, said.seed, said.you);
    this.play = play;
    this.hands = handsOf(play.inputs);
    this.follower = new Follower(play, said.whole, (cue) => this.heard.push(cue), EVERY);
    /* They were put where they start before they were here, and look the way they face. */
    const mine = play.me?.thing;
    if (mine !== null && mine !== undefined)
      play.camera.yaw = headingFrom(mine.node.rotation) + Math.PI;
    play.shots = (by, shot) => {
      this.follower?.threw(shot.name);
      this.shots.push({ by: this.numberOf(by), shot });
    };
    play.hits = (shot, other) => {
      const n = this.numberOf(other);
      if (n >= 0) this.hits.push([shot.id, n, shot.x, shot.y, shot.z]);
    };
  }

  private numberOf(thing: Thing): number {
    return this.follower?.numberOf(thing) ?? -1;
  }

  private hear(message: unknown): void {
    const said = message as FromHost | null;
    if (said === null || typeof said !== 'object') return;
    if (said.k === 'open') this.open(said);
    else if (said.k === 'news' && said.time === this.time) this.follower?.hear(said.news);
    else if (said.k === 'order' && said.time === this.time) this.obey(said);
  }

  /** The other computer put this player somewhere, or pushed them: done at once, and not when the rest of it is shown. */
  private obey(said: Extract<FromHost, { k: 'order' }>): void {
    const { play } = this;
    const thing = this.follower?.find(said.n);
    if (play === null || thing === undefined || thing.gone) return;
    const [x, y, z] = said.at;
    if (said.what === 'shove') {
      shove(play, thing, x, y, z);
      return;
    }
    if (said.what === 'face') {
      play.camera.yaw = x;
      return;
    }
    this.put = said.put;
    if (Math.hypot(x - thing.x, z - thing.z) > 6) play.camera.cut += 1;
    thing.node.rotation.set(said.turn);
    thing.node.markMoved();
    play.teleport(thing, x, y, z);
  }

  private place(bytes: Uint8Array): void {
    const from = new Reader(bytes);
    if (from.u8() !== PLACES || from.u8() !== this.time % 256) return;
    this.follower?.places(from.u32(), from);
  }

  /** A step. Answers what is to be heard and seen here. */
  step(input: InputFrame): Cue[] {
    this.line.drain(
      (said) => this.hear(said),
      (bytes) => this.place(bytes),
    );
    const { play, follower } = this;
    if (play === null || follower === null) return [];
    play.stepAlong(input, () => {
      follower.step();
      play.updateNodes();
    });
    const own = play.takeCues();
    this.say(play, input, own);
    return [...own, ...this.heard.splice(0)];
  }

  private say(play: Play, input: InputFrame, cues: readonly Cue[]): void {
    const clicked = input.clicked.flatMap((id) => {
      const thing = play.find(id);
      const n = thing === undefined ? -1 : this.numberOf(thing);
      return n < 0 ? [] : [n];
    });
    const aloud = cues.filter((one) => one.kind === 'sound' || one.kind === 'burst');
    const did: { -readonly [K in keyof FromGuest]: FromGuest[K] } = { k: 'did', time: this.time };
    if (input.pressed.size > 0) did.pressed = [...input.pressed];
    if (clicked.length > 0) did.clicked = clicked;
    if (input.said.length > 0) did.said = input.said;
    if (this.shots.length > 0) did.shots = this.shots.splice(0);
    if (this.hits.length > 0) did.hits = this.hits.splice(0);
    if (aloud.length > 0) did.cues = aloud;
    if (Object.keys(did).length > 2) this.line.sure(did);
    if (play.tick % (this.line.carried ? EVERY * 2 : EVERY) !== 0) return;
    const mine = play.things.filter(
      (one) => one.seat === play.me?.id && !one.memory.has('thrower') && this.numberOf(one) >= 0,
    );
    this.line.fast(
      this.movers.write(
        play,
        mine,
        (thing) => this.numberOf(thing),
        (out) => {
          out.u8(HANDS);
          out.u8(this.time % 256);
          out.u32(play.tick);
          out.u8(this.put);
          writeHands(out, this.hands, input, play.me?.yaw ?? 0, play.me?.pitch ?? 0);
        },
      ),
    );
  }

  close(): void {
    this.line.close();
  }
}
