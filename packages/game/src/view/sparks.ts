/** Particles: what each kind looks like, the ones that run by themselves, and bursts. */
import { burningOf } from '../runtime/burning.ts';
import { ParticlePool, hashToUnit } from '@driftengine/core';
import type {
  Camera,
  Environment,
  ParticleHandle,
  ParticlePoolOptions,
  RendererApi,
} from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';

interface Look {
  readonly pool: Omit<ParticlePoolOptions, 'capacity'>;
  readonly material: 'smoke' | 'spark' | 'mote';
  readonly blend: 'additive' | 'alpha';
  readonly erosion?: number;
  /** A second, from a thing that runs. */
  readonly rate: number;
  /** In one burst. */
  readonly burst: number;
  /** How fast they leave: up, and outward. */
  readonly up: number;
  readonly out: number;
  /** A colour each instead of one for all. */
  readonly many?: boolean;
  /** How fast they go the way of whatever sent them, in metres a second. */
  readonly ahead?: number;
  /** How far from the one place they begin. */
  readonly wide?: number;
}

const LOOKS: Readonly<Record<string, Look>> = {
  fire: {
    pool: {
      lifeSec: 0.9,
      sizeStart: 0.34,
      sizeEnd: 0.08,
      colorStart: [3.6, 1.5, 0.35],
      colorEnd: [1.1, 0.16, 0.03],
      gravity: 0,
      drag: 0.8,
      rise: 1.6,
      alphaStart: 0.9,
      alphaEnd: 0,
      airFollow: 0.3,
    },
    material: 'smoke',
    blend: 'additive',
    erosion: 0.5,
    rate: 34,
    burst: 40,
    up: 1.1,
    out: 0.35,
  },
  smoke: {
    pool: {
      lifeSec: 3.2,
      sizeStart: 0.35,
      sizeEnd: 1.7,
      colorStart: [0.22, 0.21, 0.21],
      colorEnd: [0.4, 0.4, 0.42],
      gravity: 0,
      drag: 0.7,
      rise: 0.8,
      alphaStart: 0.42,
      alphaEnd: 0,
      airFollow: 0.6,
    },
    material: 'smoke',
    blend: 'alpha',
    erosion: 0.6,
    rate: 10,
    burst: 16,
    up: 0.9,
    out: 0.7,
  },
  sparks: {
    pool: {
      lifeSec: 0.7,
      sizeStart: 0.042,
      sizeEnd: 0.008,
      colorStart: [2.4, 1.4, 0.5],
      colorEnd: [1.2, 0.28, 0.05],
      gravity: 7,
      drag: 0.5,
      rise: 0,
    },
    material: 'spark',
    blend: 'additive',
    rate: 40,
    burst: 36,
    up: 3.4,
    out: 2.6,
  },
  /* Seen for a twentieth of a second at the end of a barrel, and small: it says where a shot came from. */
  flash: {
    pool: {
      lifeSec: 0.06,
      sizeStart: 0.03,
      sizeEnd: 0.008,
      /* Several begin at one point and add up, so each is little: a bright one would put a haze over whoever fires. */
      colorStart: [1.5, 0.92, 0.36],
      colorEnd: [0.7, 0.22, 0.04],
      gravity: 0,
      drag: 4,
      rise: 0,
    },
    material: 'spark',
    blend: 'additive',
    rate: 60,
    burst: 20,
    up: 0.1,
    out: 0.8,
    ahead: 8,
    wide: 0.012,
  },
  dust: {
    pool: {
      lifeSec: 1.4,
      sizeStart: 0.16,
      sizeEnd: 0.8,
      colorStart: [0.42, 0.37, 0.3],
      colorEnd: [0.5, 0.45, 0.38],
      gravity: 0,
      drag: 1.8,
      rise: 0.25,
      alphaStart: 0.4,
      alphaEnd: 0,
      airFollow: 0.5,
    },
    material: 'smoke',
    blend: 'alpha',
    erosion: 0.5,
    rate: 12,
    burst: 14,
    up: 0.5,
    out: 1.6,
  },
  magic: {
    pool: {
      lifeSec: 1.5,
      sizeStart: 0.09,
      sizeEnd: 0.015,
      colorStart: [1.2, 1.8, 4.2],
      colorEnd: [2.6, 0.7, 3.6],
      gravity: -0.6,
      drag: 1.1,
      rise: 0.4,
    },
    material: 'mote',
    blend: 'additive',
    rate: 30,
    burst: 44,
    up: 1.2,
    out: 1.4,
  },
  bubbles: {
    pool: {
      lifeSec: 2.4,
      sizeStart: 0.05,
      sizeEnd: 0.13,
      colorStart: [0.5, 0.85, 1],
      colorEnd: [0.75, 0.95, 1],
      gravity: 0,
      drag: 1.2,
      rise: 1,
      alphaStart: 0.55,
      alphaEnd: 0.1,
    },
    material: 'mote',
    blend: 'alpha',
    rate: 14,
    burst: 24,
    up: 0.6,
    out: 0.4,
  },
  flakes: {
    pool: {
      lifeSec: 6,
      sizeStart: 0.035,
      sizeEnd: 0.03,
      colorStart: [0.92, 0.94, 0.98],
      colorEnd: [0.85, 0.88, 0.94],
      gravity: 0.22,
      drag: 1.4,
      rise: 0,
      alphaStart: 0.95,
      alphaEnd: 0.5,
      airFollow: 1,
    },
    material: 'mote',
    blend: 'alpha',
    rate: 30,
    burst: 40,
    up: 0.1,
    out: 0.4,
  },
  leaves: {
    pool: {
      lifeSec: 5,
      sizeStart: 0.1,
      sizeEnd: 0.09,
      colorStart: [0.5, 0.26, 0.05],
      colorEnd: [0.32, 0.12, 0.03],
      gravity: 0.35,
      drag: 1.6,
      rise: 0,
      alphaStart: 1,
      alphaEnd: 0.6,
      airFollow: 1,
    },
    material: 'mote',
    blend: 'alpha',
    rate: 6,
    burst: 18,
    up: 0.3,
    out: 0.9,
    many: true,
  },
  confetti: {
    pool: {
      lifeSec: 2.6,
      sizeStart: 0.075,
      sizeEnd: 0.07,
      colorStart: [1, 1, 1],
      colorEnd: [1, 1, 1],
      gravity: 2.4,
      drag: 1.5,
      rise: 0,
      alphaStart: 1,
      alphaEnd: 0.4,
    },
    material: 'mote',
    blend: 'alpha',
    rate: 24,
    burst: 90,
    up: 6,
    out: 3.2,
    many: true,
  },
  splash: {
    pool: {
      lifeSec: 0.8,
      sizeStart: 0.08,
      sizeEnd: 0.03,
      colorStart: [0.62, 0.8, 0.92],
      colorEnd: [0.8, 0.9, 1],
      gravity: 9,
      drag: 0.4,
      rise: 0,
      alphaStart: 0.85,
      alphaEnd: 0.1,
    },
    material: 'mote',
    blend: 'alpha',
    rate: 30,
    burst: 40,
    up: 4,
    out: 1.8,
  },
  stars: {
    pool: {
      lifeSec: 0.9,
      sizeStart: 0.11,
      sizeEnd: 0.01,
      colorStart: [4, 3.1, 1.1],
      colorEnd: [2.4, 1.1, 0.3],
      gravity: 1.2,
      drag: 1.6,
      rise: 0,
    },
    material: 'mote',
    blend: 'additive',
    rate: 16,
    burst: 18,
    up: 2,
    out: 1.7,
  },
};

const CONFETTI = ['#f5a524', '#e5484d', '#30a46c', '#3e63dd', '#d6409f', '#ffe629'].map((one) =>
  linearColor(one),
);

interface Pool {
  readonly look: Look;
  readonly pool: ParticlePool;
  batch: ParticleHandle;
}

const CAPACITY = 900;
/** Wider than half of any puff, which is as far as one fades: see `ParticleBatchOptions.softDepth`. */
const SOFT = 8;
const STILL = [0, 0, 0] as const;
const white: [number, number, number] = [1, 1, 1];

/** What burns gives off, and how much of each against the usual for the look. */
const BURNING: readonly (readonly [string, number])[] = [
  ['fire', 1.6],
  ['smoke', 0.6],
];

/** What a scene's wind can carry, as the look it is made with and its colour. */
const CARRIED: Readonly<Record<string, { readonly kind: string; readonly color: string }>> = {
  dust: { kind: 'dust', color: '#ffffff' },
  sand: { kind: 'dust', color: '#ffe0a8' },
  ash: { kind: 'dust', color: '#77736f' },
  leaves: { kind: 'leaves', color: '#ffffff' },
  snow: { kind: 'flakes', color: '#ffffff' },
};

export class Sparks {
  private readonly pools = new Map<string, Pool>();
  private readonly owed = new WeakMap<Thing, number>();
  private seed = 1;
  /** Whether the frame keeps the depth a soft edge reads. */
  private soft: boolean;

  constructor(private readonly renderer: RendererApi) {
    this.soft = renderer.quality.screenEffects;
  }

  private batchOf(look: Look): ParticleHandle {
    return this.renderer.createParticles(CAPACITY, {
      material: look.material,
      blend: look.blend,
      ...(look.erosion === undefined ? {} : { erosion: look.erosion }),
      ...(look.material === 'spark' ? { stretchSec: 0.05, coreGain: 2 } : {}),
      ...(look.material === 'smoke' && this.soft ? { softDepth: SOFT } : {}),
    });
  }

  /** One pool for each kind and colour, shared by everything that wants it. */
  private poolFor(kind: string, color: string): Pool {
    const key = `${kind}|${color}`;
    const known = this.pools.get(key);
    if (known !== undefined) return known;
    const look = LOOKS[kind] ?? (LOOKS['sparks'] as Look);
    linearColor(color, white);
    const dyed = (c: readonly number[]): [number, number, number] => [
      (c[0] as number) * white[0],
      (c[1] as number) * white[1],
      (c[2] as number) * white[2],
    ];
    const made: Pool = {
      look,
      pool: new ParticlePool({
        ...look.pool,
        colorStart: dyed(look.pool.colorStart),
        colorEnd: dyed(look.pool.colorEnd),
        capacity: CAPACITY,
      }),
      batch: this.batchOf(look),
    };
    this.pools.set(key, made);
    return made;
  }

  private emit(
    one: Pool,
    x: number,
    y: number,
    z: number,
    spread: number,
    force: number,
    size: number,
    way: readonly [number, number, number] = STILL,
  ): void {
    const seed = (this.seed = (this.seed + 13) | 0);
    const a = hashToUnit(seed) * Math.PI * 2;
    const out = Math.sqrt(hashToUnit(seed + 1));
    const speed = one.look.out * force * (0.35 + hashToUnit(seed + 2) * 0.65);
    const up = one.look.up * force * (0.45 + hashToUnit(seed + 3) * 0.8);
    const ahead = (one.look.ahead ?? 0) * force * (0.25 + hashToUnit(seed + 4) * 0.9);
    one.pool.emit(
      x + Math.cos(a) * out * spread,
      y,
      z + Math.sin(a) * out * spread,
      Math.cos(a) * speed + way[0] * ahead,
      up + way[1] * ahead,
      Math.sin(a) * speed + way[2] * ahead,
      seed,
      size,
    );
  }

  burst(
    kind: string,
    at: readonly [number, number, number],
    amount: number,
    color = '#ffffff',
    way: readonly [number, number, number] = STILL,
  ): void {
    const shades = LOOKS[kind]?.many === true ? CONFETTI.length : 1;
    const look = LOOKS[kind] ?? (LOOKS['sparks'] as Look);
    const count = Math.min(400, Math.round(look.burst * amount));
    for (let i = 0; i < count; i += 1) {
      const shade =
        shades === 1
          ? color
          : (['#f5a524', '#e5484d', '#30a46c', '#3e63dd', '#d6409f', '#ffe629'][
              i % shades
            ] as string);
      this.emit(this.poolFor(kind, shade), at[0], at[1], at[2], look.wide ?? 0.15, 1, 1, way);
    }
  }

  /** What the scene's wind carries round whoever looks, still owed from the last frame. */
  private carriedOwed = 0;

  update(
    play: Play,
    dt: number,
    windX: number,
    windZ: number,
    eye: ArrayLike<number> | null = null,
  ): void {
    this.carried(play, dt, windX, windZ, eye);
    this.fires(play, dt);
    for (const thing of play.having('particles')) {
      if (!thing.shown || !thing.on('particles', 'running')) continue;
      const kind = thing.text('particles', 'kind');
      const one = this.poolFor(kind, thing.text('particles', 'color'));
      let owed =
        (this.owed.get(thing) ?? 0) + one.look.rate * thing.number('particles', 'amount') * dt;
      while (owed >= 1) {
        owed -= 1;
        const size = thing.number('particles', 'size');
        this.emit(
          one,
          thing.drawn[12] as number,
          thing.drawn[13] as number,
          thing.drawn[14] as number,
          thing.number('particles', 'spread'),
          Math.sqrt(size),
          size,
        );
      }
      this.owed.set(thing, owed);
    }
    for (const { pool } of this.pools.values())
      pool.update(dt, (_x, _y, _z, out) => {
        out[0] = windX;
        out[1] = 0;
        out[2] = windZ;
      });
  }

  /**
   * What a scene's wind carries: dust, sand, leaves, ash or snow let go upwind of whoever looks and blown past them, more
   * of it the harder it blows. Round the eye and not over the whole world, because nobody sees the rest of it.
   */
  private carried(
    play: Play,
    dt: number,
    windX: number,
    windZ: number,
    eye: ArrayLike<number> | null,
  ): void {
    const what = CARRIED[String(play.world['carried'])];
    const speed = Math.hypot(windX, windZ);
    if (what === undefined || eye === null || speed < 0.2) return;
    const one = this.poolFor(what.kind, what.color);
    this.carriedOwed += one.look.rate * 4 * Math.min(3, speed / 4) * dt;
    const [ux, uz] = [windX / speed, windZ / speed];
    while (this.carriedOwed >= 1) {
      this.carriedOwed -= 1;
      const seed = (this.seed = (this.seed + 7) | 0);
      /* Upwind by up to twelve metres and across by as much either side, so what is let go blows past. */
      const back = 2 + hashToUnit(seed) * 12;
      const side = (hashToUnit(seed + 1) - 0.5) * 24;
      const x = (eye[0] as number) - ux * back - uz * side;
      const z = (eye[2] as number) - uz * back + ux * side;
      const y = (eye[1] as number) - 1.4 + hashToUnit(seed + 2) * 3;
      this.emit(one, x, y, z, 0.5, 0.6, 1);
    }
  }

  /** What each burning thing still owes of fire and of smoke since the last frame. */
  private readonly burningOwed = BURNING.map(() => new WeakMap<Thing, number>());

  /** Fire and smoke on whatever is alight, and smoke on what smoulders, as much as it is large. */
  private fires(play: Play, dt: number): void {
    for (const thing of play.having('matter')) {
      const state = burningOf(thing);
      if (state === undefined || !thing.shown || !(state.alight || state.smouldering)) continue;
      const size = Math.max(0.1, thing.number('matter', 'size'));
      for (const [k, [kind, much]] of BURNING.entries()) {
        /* Glowing without flames gives smoke and no fire. */
        if (!state.alight && kind === 'fire') continue;
        const one = this.poolFor(kind, '#ffffff');
        const owing = this.burningOwed[k] as WeakMap<Thing, number>;
        let owed = (owing.get(thing) ?? 0) + one.look.rate * much * size * dt;
        while (owed >= 1) {
          owed -= 1;
          this.emit(one, thing.x, thing.y + size * 0.3, thing.z, size * 0.4, Math.sqrt(size), size);
        }
        owing.set(thing, owed);
      }
    }
  }

  /** Puffs meet the ground softly while the frame keeps its depth, which whoever plays can switch off and on. */
  private follow(): void {
    const soft = this.renderer.quality.screenEffects;
    if (soft === this.soft) return;
    this.soft = soft;
    for (const one of this.pools.values()) {
      if (one.look.material !== 'smoke') continue;
      this.renderer.disposeParticles(one.batch);
      one.batch = this.batchOf(one.look);
    }
  }

  draw(camera: Camera, env: Environment, seconds: number): void {
    this.follow();
    for (const blend of ['alpha', 'additive'] as const)
      for (const one of this.pools.values())
        if (one.look.blend === blend && one.pool.particles.count > 0)
          this.renderer.drawParticles(one.batch, one.pool.particles, camera, env, seconds);
  }

  dispose(): void {
    for (const one of this.pools.values()) this.renderer.disposeParticles(one.batch);
    this.pools.clear();
  }
}
