/**
 * An echo worked out from what stands round the listener: how far the walls are, and how much of the sky is open.
 *
 * A few lines of sight at a time are sent out from the head, all round and over some moments, and what they meet is remembered. From
 * that come the two things a room is heard by: how long it rings, which grows with how far a sound goes between two walls, and how loud
 * that is, which falls with every way out. Whoever has walls says what a line meets; nothing here knows a world.
 */
/** How a place is heard: how long it rings, how loud, and how open it is. */
export interface Echo {
  /** Seconds until an echo has died away, by sixty decibels. */
  readonly seconds: number;
  /** How much of it is heard, 0 to 1. */
  readonly amount: number;
  /** How far a sound goes from wall to wall, in metres. */
  readonly far: number;
  /** How much is open, 0 to 1. */
  readonly open: number;
}

const COUNT = 32;

/** How much a place rings, worked out from the walls round the listener as they walk. */
export class RoomEcho {
  private readonly met = new Float32Array(COUNT).fill(-1);
  private next = 0;
  private known = 0;
  private readonly now = { seconds: 0.3, amount: 0, far: 0, open: 1 };

  constructor(
    /** How far something solid is that way, or null where nothing is within `reach`. */
    private readonly cast: (
      x: number,
      y: number,
      z: number,
      dx: number,
      dy: number,
      dz: number,
      reach: number,
    ) => number | null,
    private readonly options: {
      readonly reach?: number;
      /** How much of a sound a wall swallows: 0.05 for tiles, 0.15 for plaster, 0.5 for curtains. */
      readonly swallows?: number;
      readonly perUpdate?: number;
    } = {},
  ) {}

  get room(): Echo {
    return this.now;
  }

  /** Look about from here. Four lines a call, so that all of them are done in eight. */
  update(x: number, y: number, z: number, dtSec: number): Echo {
    const { reach = 60, swallows = 0.15, perUpdate = 4 } = this.options;
    for (let i = 0; i < perUpdate; i++) {
      const k = this.next;
      this.next = (this.next + 1) % COUNT;
      /* Evenly over a ball: a turn of the golden angle for each step down it. */
      const dy = 1 - (2 * (k + 0.5)) / COUNT;
      const flat = Math.sqrt(1 - dy * dy);
      const round = k * 2.399963229728653;
      this.met[k] =
        this.cast(x, y, z, Math.cos(round) * flat, dy, Math.sin(round) * flat, reach) ?? reach * 2;
      this.known = Math.min(COUNT, this.known + 1);
    }
    let [sum, walls] = [0, 0];
    for (let k = 0; k < COUNT; k++) {
      const far = this.met[k] as number;
      if (far < 0 || far > reach) continue;
      sum += far;
      walls += 1;
    }
    const open = this.known === 0 ? 1 : 1 - walls / this.known;
    const far = walls === 0 ? reach : (sum / walls) * 1.1;
    /* Every wall takes its share and every way out takes all: Eyring's, for a sound at 343 m/s. */
    const lost = Math.min(0.99, swallows + (1 - swallows) * open);
    const seconds = Math.min(8, Math.max(0.1, (0.0402 * far) / -Math.log(1 - lost)));
    const amount = (1 - open) ** 1.5 * Math.min(1, 0.35 + 3 / (far + 3));
    /* A door that is walked through is not a switch that is turned. */
    const share = 1 - Math.exp(-dtSec * 3);
    this.now.seconds += (seconds - this.now.seconds) * share;
    this.now.amount += (amount - this.now.amount) * share;
    this.now.far += (far - this.now.far) * share;
    this.now.open += (open - this.now.open) * share;
    return this.now;
  }
}
