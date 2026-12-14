/** Particles: what each kind looks like, the ones that run by themselves, and bursts. */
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
      sizeStart: 0.055,
      sizeEnd: 0.01,
      colorStart: [4.5, 2.6, 0.9],
      colorEnd: [1.6, 0.35, 0.06],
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
  readonly batch: ParticleHandle;
}

const CAPACITY = 900;
const white: [number, number, number] = [1, 1, 1];

export class Sparks {
  private readonly pools = new Map<string, Pool>();
  private readonly owed = new WeakMap<Thing, number>();
  private seed = 1;

  constructor(private readonly renderer: RendererApi) {}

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
      batch: this.renderer.createParticles(CAPACITY, {
        material: look.material,
        blend: look.blend,
        ...(look.erosion === undefined ? {} : { erosion: look.erosion }),
        ...(look.material === 'spark' ? { stretchSec: 0.05, coreGain: 2 } : {}),
      }),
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
  ): void {
    const seed = (this.seed = (this.seed + 13) | 0);
    const a = hashToUnit(seed) * Math.PI * 2;
    const out = Math.sqrt(hashToUnit(seed + 1));
    const speed = one.look.out * force * (0.35 + hashToUnit(seed + 2) * 0.65);
    const up = one.look.up * force * (0.45 + hashToUnit(seed + 3) * 0.8);
    one.pool.emit(
      x + Math.cos(a) * out * spread,
      y,
      z + Math.sin(a) * out * spread,
      Math.cos(a) * speed,
      up,
      Math.sin(a) * speed,
      seed,
      size,
    );
  }

  burst(
    kind: string,
    at: readonly [number, number, number],
    amount: number,
    color = '#ffffff',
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
      this.emit(this.poolFor(kind, shade), at[0], at[1], at[2], 0.15, 1, 1);
    }
  }

  update(play: Play, dt: number, windX: number, windZ: number): void {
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

  draw(camera: Camera, env: Environment, seconds: number): void {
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
