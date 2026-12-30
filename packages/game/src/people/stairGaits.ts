/**
 * Gaits for stairs and steep ground: up and down, walked and run.
 *
 * A flat run put on steps is wrong in every way it can be. It flies between two steps and comes down on whatever height is there, its heel goes up behind it to the hip and through the stone, and its strides are as long as three treads. Nobody goes down a stair like that: they take **short quick steps, keep their hips on one line and
 * their feet low**, go down on the ball of the foot with a knee that gives, and up with the knee ahead and the weight over it.
 *
 * So these are not made of leg angles, as the walk and the run are. They are made of what is seen: how high the hips are, a foot that goes back under them as evenly as the ground does while it stands, and how low it comes forward again. The angles are worked out from that, for the ordinary body, once.
 *
 * **They are made on a floor at nought like all the rest**: `UnevenGround` puts each foot on its own step and takes the hips down for the lower one. What they give up is a foot for each tread, which a game that wants it has by `goes`. What would make them wrong is level ground, where somebody who walks so is afraid of it.
 */
import type { Posture } from './posture.ts';

/** What a gait is seen to do. Metres and seconds, on the ordinary body. */
export interface FeetGait {
  /** For both feet, once. */
  readonly seconds: number;
  /** How far one step goes. */
  readonly step: number;
  /** How much of its round a foot is down: under a half there is a moment with none. */
  readonly down: number;
  /** How much of what a foot goes while it is down lies before the hips. */
  readonly ahead: number;
  /** How high the hips' joints are, where a leg that stands straight has them at 0.93. */
  readonly high: number;
  /** How high the ball of a foot comes on its way forward, and how much of that way it has gone where it is highest. */
  readonly lifts: number;
  readonly highest: number;
  /** How the sole is turned as it comes down, as it leaves and on its way, in degrees: toes up is more than nought. */
  readonly lands: number;
  readonly leaves: number;
  readonly hangs: number;
  /** From how much of the time it is down on its heel comes up: the sooner, the less its ankle has to bend. */
  readonly rises: number;
  /** How far the whole body leans, which the legs are not to lean with. */
  readonly lean: number;
}

/** From the hips' joint to the knee and to the ankle, how high that is over a sole, and the ball of the foot before it. */
const [THIGH, SHIN, ANKLE, BALL] = [0.434, 0.424, 0.0735, 0.1365];
/** Where the hips' joints are as the body was built, and how tall it is, which a posture's places are told in. */
const [BUILT, TALL] = [0.928, 1.75];
const DEG = Math.PI / 180;
/** So many postures to a round: a foot that comes down is three of them long. */
const KEYS = 16;

const smooth = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

/** Where the ball of a foot is at a moment of its round, ahead of the hips and over the floor, how its sole is turned, and how much of it is off the ground on purpose. */
function footAt(
  phase: number,
  { seconds, step, down, ahead, lifts, highest, lands, leaves, hangs, rises }: FeetGait,
) {
  const p = phase - Math.floor(phase);
  const goes = step * 2 * down;
  const [front, back] = [goes * ahead, -goes * (1 - ahead)];
  if (p < down) {
    const t = p / down;
    /* Down on the ball, then on all of it, and off by the ball again. */
    const pitch = lands * (1 - smooth(t / 0.22)) + leaves * smooth((t - rises) / (1 - rises));
    return { z: front + (back - front) * t, y: 0, pitch, up: 0 };
  }
  const t = (p - down) / (1 - down);
  /* It leaves and comes as fast as the ground goes, or it would be dragged on at both ends. */
  const speed = -((step * 2) / seconds) * seconds * (1 - down);
  const [t2, t3] = [t * t, t * t * t];
  const z =
    back * (2 * t3 - 3 * t2 + 1) +
    front * (3 * t2 - 2 * t3) +
    speed * (t3 - 2 * t2 + t) +
    speed * (t3 - t2);
  /* Highest where it is told to be, and flat at both ends. */
  const bump = t < highest ? smooth(t / highest) : 1 - smooth((t - highest) / (1 - highest));
  const pitch =
    t < 0.35
      ? leaves + (hangs - leaves) * smooth(t / 0.35)
      : hangs + (lands - hangs) * smooth((t - 0.35) / 0.65);
  return { z, y: lifts * bump, pitch, up: smooth(Math.min(t, 1 - t) / 0.12) };
}

/** One leg's posture for a foot that is there. */
function legFor(
  foot: ReturnType<typeof footAt>,
  high: number,
  lean: number,
): Readonly<Record<string, number>> {
  const [cos, sin] = [Math.cos(foot.pitch * DEG), Math.sin(foot.pitch * DEG)];
  /* The ankle from the ball, by how the sole is turned. */
  const z = foot.z - (BALL * cos + ANKLE * sin);
  const y = foot.y - (BALL * sin - ANKLE * cos);
  const below = high - y;
  const far = Math.max(
    Math.abs(THIGH - SHIN) + 0.05,
    Math.min((THIGH + SHIN) * 0.9985, Math.hypot(z, below)),
  );
  const fold = Math.acos(
    Math.max(-1, Math.min(1, (THIGH * THIGH + SHIN * SHIN - far * far) / (2 * THIGH * SHIN))),
  );
  const before = Math.acos(
    Math.max(-1, Math.min(1, (THIGH * THIGH + far * far - SHIN * SHIN) / (2 * THIGH * far))),
  );
  const thigh = (Math.atan2(z, below) + before) / DEG;
  const knee = 180 - fold / DEG;
  return {
    Leg: thigh + lean,
    Knee: knee,
    Ankle: foot.pitch - thigh + knee,
    /* The toes lie on the floor for as long as the ball does. */
    Toe: Math.max(0, -foot.pitch) * (1 - foot.up),
    Up: foot.up,
  };
}

/** A whole round of a gait as postures, one after another: the right leg does what the left does half a round later. `body` says the rest of them, by how much of the round is over. */
export function posturesOfGait(
  gait: FeetGait,
  body: (phase: number) => Posture,
): readonly Posture[] {
  return Array.from({ length: KEYS }, (_, i) => {
    const phase = i / KEYS;
    const [left, right] = [footAt(phase, gait), footAt(phase + 0.5, gait)];
    const posture: Record<string, number> = { ...body(phase), lean: gait.lean };
    for (const [side, foot] of [
      ['l', left],
      ['r', right],
    ] as const)
      for (const [name, value] of Object.entries(legFor(foot, gait.high, gait.lean)))
        posture[`${side}${name}`] = value;
    /* In the air with both feet the hips go on along their line, and are not let down onto the lower one. */
    posture.air = left.up * right.up;
    posture.y = (gait.high - BUILT) / TALL;
    return posture as Posture;
  });
}
/** How fast somebody goes with a gait whose feet do not slide, in metres a second, for an ordinary body. */
export const paceOfGait = ({ seconds, step }: FeetGait): number => (step * 2) / seconds;

/** Down, walked: nearly a tread and a half at a time, down with a leg that is all but straight, its toes first, while the foot behind is still on its own step. */
export const DOWN_WALK: FeetGait = {
  seconds: 0.68,
  step: 0.48,
  down: 0.6,
  ahead: 0.58,
  high: 0.91,
  lifts: 0.06,
  highest: 0.3,
  lands: -22,
  leaves: -36,
  hangs: -26,
  rises: 0.3,
  lean: 0,
};
/** Down, run: close over the edges, on the balls of the feet. */
export const DOWN_RUN: FeetGait = {
  seconds: 0.42,
  step: 0.92,
  down: 0.4,
  ahead: 0.45,
  high: 0.84,
  lifts: 0.12,
  highest: 0.45,
  lands: -16,
  leaves: -30,
  hangs: -22,
  rises: 0.3,
  lean: 0,
};
/** Up, walked: the knee goes ahead and the body over it. */
export const UP_WALK: FeetGait = {
  seconds: 0.86,
  step: 0.5,
  down: 0.62,
  ahead: 0.56,
  high: 0.885,
  lifts: 0.13,
  highest: 0.55,
  lands: 2,
  leaves: -34,
  hangs: -4,
  rises: 0.6,
  lean: 4,
};
export const UP_RUN: FeetGait = {
  seconds: 0.46,
  step: 0.84,
  down: 0.42,
  ahead: 0.54,
  high: 0.87,
  lifts: 0.18,
  highest: 0.55,
  lands: -6,
  leaves: -36,
  hangs: -8,
  rises: 0.6,
  lean: 7,
};
