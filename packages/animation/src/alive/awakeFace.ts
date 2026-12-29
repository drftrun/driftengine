/**
 * A face that is awake: what somebody feels and does, as weights for the shapes of a face.
 *
 * A face that only blinks is what people name first, however well the rest of somebody moves. Yet what makes one look alive is little and always the same: they screw up their eyes as something goes off beside them, bare
 * their teeth as they are hurt, breathe through their mouth after a run, press their lips together as they aim, and never hold anything on it quite still.
 *
 * It is told what is so (`mood`) and what happens (`hurts`, `starts`), and answers with eight numbers from 0 to 1. **Which shape of a mesh each of those is, is for whoever has the mesh**: `into` writes them in the order of its
 * shapes by name, and a face that has fewer shows what it has. It reads no clock and draws no dice but its own, so the same person does the same again.
 *
 * What it gives up is speech, whose mouth is another's, and what a face means: joy is told and not worked out. What would make it wrong is a mesh whose shapes were made to be shown alone, two of which at once tear a lip.
 */
import { EyeLife } from './eyeLife.ts';
import { wander } from './quietWaves.ts';
import { within } from './standing.ts';

/** What a face shows, by name: eyes shut, eyes narrowed with the brows drawn together, brows up, brows up in the middle, teeth bared, corners up, lips pressed, mouth open. */
export const FACE = ['blink', 'glare', 'brows', 'sorrow', 'bare', 'smile', 'press', 'jaw'] as const;
/** One of those. */
export type FaceShape = (typeof FACE)[number];

/** How it is with somebody on a frame, each from 0 to 1 and nought unless said. One object may be kept and written to again. */
export interface Mood {
  readonly joy?: number;
  readonly grief?: number;
  readonly anger?: number;
  readonly fear?: number;
  /** How hard it is on them: a run, a climb, something heavy. They breathe for it, and go on after it. */
  readonly effort?: number;
  /** They look at something closely, or aim: eyes narrow and stay open, lips together. */
  readonly keen?: number;
}

/** How soon each is there and how soon it is gone, a second. */
const [COMES, GOES] = [9, 3];
/** How long a start and a pain last, in seconds. */
const [START, PAIN] = [0.32, 1.1];
/** How many breaths a second at rest and out of breath, and how long somebody goes on breathing hard after what it was for. */
const [CALM, SPENT] = [0.24, 0.85];
const [TIRES, RESTS] = [0.35, 0.09];
/** How much of each shape comes and goes by itself. */
const STIRS = 0.035;

/** A face that is awake: `hurts` and `starts` say what happens, `step` how it is with them, and `weights` are what it shows. */
export class AwakeFace {
  /** The weights, in the order of `FACE`. */
  readonly weights = new Float32Array(FACE.length);
  /** How far through a breath they are, 0 to 1, for a chest and for a sound, and how out of breath. */
  breath = 0;
  spent = 0;
  private readonly eyes: EyeLife;
  private readonly slow = new Float32Array(FACE.length);
  private readonly wants = new Float32Array(FACE.length);
  private clock: number;
  private hurt = 0;
  private started = 0;

  /** No two people have the same `seed`, or a room of them blinks as one. */
  constructor(seed = 1) {
    this.eyes = new EyeLife(seed);
    this.clock = seed * 17.3;
  }

  /** Something hurt them, as much as that, 0 to 1. */
  hurts(much: number): void {
    this.hurt = Math.max(this.hurt, within(much, 0, 1));
  }
  /** Something made them start: a shot, a bang, somebody behind a door. */
  starts(much = 1): void {
    this.started = Math.max(this.started, within(much, 0, 1));
  }

  /** On by `dtSec`. Answers with `weights`. */
  step(
    dtSec: number,
    { joy = 0, grief = 0, anger = 0, fear = 0, effort = 0, keen = 0 }: Mood = CALMLY,
  ): Float32Array {
    const { weights, slow, wants, eyes } = this;
    this.clock += dtSec;
    eyes.step(dtSec, keen > 0.5);
    this.hurt = Math.max(0, this.hurt - dtSec / PAIN);
    this.started = Math.max(0, this.started - dtSec / START);
    this.spent +=
      (effort - this.spent) * (1 - Math.exp(-dtSec * (effort > this.spent ? TIRES : RESTS)));
    const breathes = Math.max(this.spent, fear * 0.6);
    this.breath = (this.breath + dtSec * (CALM + (SPENT - CALM) * breathes)) % 1;
    const air = 0.5 - 0.5 * Math.cos(2 * Math.PI * this.breath);

    const open = Math.max(breathes * (0.18 + 0.5 * air), fear * 0.35, joy * 0.12);
    wants[0] = 0;
    wants[1] = Math.max(anger * 0.9, keen * 0.45, effort * 0.35) * (1 - fear);
    wants[2] = Math.max(fear, joy * 0.2) * (1 - anger);
    wants[3] = Math.max(grief, fear * 0.7) * (1 - anger * 0.8);
    wants[4] = Math.max(anger * 0.3, effort * effort * 0.45) * (1 - joy);
    wants[5] = joy * (1 - grief * 0.7);
    wants[6] = Math.max(keen * 0.4, anger * 0.35, grief * 0.3) * (1 - open);
    wants[7] = open;
    for (let i = 0; i < FACE.length; i += 1) {
      const to = wants[i] as number;
      const is = slow[i] as number;
      /* A breath is a movement and not a mood: it comes as it is. */
      const rate = i === 7 ? 14 : to > is ? COMES : GOES;
      slow[i] = is + (to - is) * (1 - Math.exp(-dtSec * rate));
      const stirs = i === 0 ? 0 : wander(70 + i, this.clock, STIRS);
      weights[i] = within((slow[i] as number) + stirs, 0, 1);
    }

    /* What happens comes at once over that, and is gone soon. */
    const pain = this.hurt * this.hurt * (3 - 2 * this.hurt);
    const start =
      Math.sin(Math.PI * Math.min(1, this.started * 1.6) * 0.5) * (this.started > 0 ? 1 : 0);
    this.over(1, Math.max(pain, start * 0.7));
    this.over(4, pain * 0.9);
    this.over(7, pain * 0.35);
    this.over(3, pain * 0.4);
    weights[5] = (weights[5] as number) * (1 - pain);
    weights[6] = (weights[6] as number) * (1 - pain);
    weights[0] = Math.max(eyes.blink, start * 0.9, pain * 0.55);
    return weights;
  }

  /** The weights of a mesh's shapes, whose names are told in its own order: null for one that is none of these. */
  into(names: readonly (FaceShape | null)[], out: { [i: number]: number }): void {
    for (let i = 0; i < names.length; i += 1) {
      const name = names[i] ?? null;
      if (name !== null) out[i] = this.weights[FACE.indexOf(name)] as number;
    }
  }

  private over(i: number, much: number): void {
    this.weights[i] = Math.max(this.weights[i] as number, much);
  }
}
const CALMLY: Mood = {};
