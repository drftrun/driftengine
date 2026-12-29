/** A place that is kept in the picture, measured by the matrices the picture is drawn with. */
import { describe, expect, it } from 'vitest';
import { Camera } from '../render/camera.ts';
import { FrameKeeper } from './frameKeeper.ts';
import type { FrameKeeperOptions } from './frameKeeper.ts';
import { FrameMeasure, outsideFrame } from './frameMeasure.ts';

const DEG = Math.PI / 180;
const WIDE = 16 / 9;
type At = readonly [x: number, y: number, z: number];

/** A shot that dollies and pans as it goes, as any of them does. */
function shoot(camera: Camera, sec: number, roll = 0): void {
  camera.fovYDeg = 40;
  camera.position[0] = 0.3 * sec;
  camera.position[1] = 1.6;
  camera.position[2] = 4 - 0.2 * sec;
  camera.yaw = 0.05 * Math.sin(sec);
  camera.pitch = -0.04;
  camera.roll = roll;
}

interface Filmed {
  readonly measure: FrameMeasure;
  /** The camera's yaw, pitch and position, a picture. */
  readonly path: number[][];
}
function film(
  place: (sec: number) => At,
  {
    fps = 60,
    seconds = 6,
    roll = 0,
    radius = 0,
    ...options
  }: FrameKeeperOptions & {
    fps?: number;
    seconds?: number;
    roll?: number;
    radius?: number;
  } = {},
): Filmed {
  const camera = new Camera();
  const keeper = new FrameKeeper(options);
  const measure = new FrameMeasure(options.margin ?? 0.1, radius);
  const path: number[][] = [];
  for (let i = 0; i <= seconds * fps; i += 1) {
    const sec = i / fps;
    shoot(camera, sec, roll);
    keeper.update(camera, WIDE, 1 / fps, ...place(sec), radius);
    camera.updateMatrices(WIDE);
    measure.add(camera, 1 / fps, ...place(sec));
    path.push([camera.yaw, camera.pitch, ...camera.position]);
  }
  return { measure, path };
}

/** Somebody who walks out of the picture on the right, turns, and comes back through it and out on the left, their head going up and down as they do. */
const walks = (sec: number): At => [
  3.4 * Math.sin(sec * 1.05),
  1.75 + 0.03 * Math.sin(sec * 12) + 0.5 * Math.sin(sec * 0.8),
  0.3 * Math.sin(sec * 2),
];

describe('a place kept in the picture', () => {
  it('DOES NOTHING AT ALL TO THE CAMERA WHILE THE PLACE IS INSIDE, to the last bit', () => {
    const [kept, plain] = [new Camera(), new Camera()];
    const keeper = new FrameKeeper();
    for (let i = 0; i < 300; i += 1) {
      const sec = i / 60;
      shoot(kept, sec, 0.1);
      shoot(plain, sec, 0.1);
      keeper.update(kept, WIDE, 1 / 60, 0.3 * sec + 0.4 * Math.sin(sec * 3), 1.5, 0, 0.1);
      expect([kept.yaw, kept.pitch, ...kept.position]).toEqual([
        plain.yaw,
        plain.pitch,
        ...plain.position,
      ]);
      expect(keeper.correction).toEqual([0, 0]);
    }
  });

  for (const by of ['turn', 'move'] as const)
    for (const [roll, radius] of [
      [0, 0],
      [0.3, 0.15],
    ] as const)
      it(`IS NEVER OUTSIDE ITS MARGIN WHILE IT WALKS, by ${by}, rolled by ${roll} and ${radius} m large`, () => {
        const unkept = film(walks, { by, roll, radius, margin: 0.499, ease: 0 }).measure;
        expect(unkept.seconds).toBeCloseTo(6, 9);
        const { measure } = film(walks, { by, roll, radius, margin: 0.12 });
        expect(measure.worst).toBeLessThan(1e-6);
        /* And it would have been, by far: the same shot with nobody keeping it. */
        const camera = new Camera();
        const alone = new FrameMeasure(0.12, radius);
        for (let i = 0; i <= 360; i += 1) {
          shoot(camera, i / 60, roll);
          camera.updateMatrices(WIDE);
          alone.add(camera, 1 / 60, ...walks(i / 60));
        }
        expect(alone.worst).toBeGreaterThan(0.15);
        expect(alone.outsideSec).toBeGreaterThan(1);
      });

  it('turns by the least that does it: sixty degrees aside is brought to the margin and no further', () => {
    const camera = new Camera();
    camera.fovYDeg = 60;
    const keeper = new FrameKeeper({ margin: 0.1, ease: 0 });
    keeper.update(camera, 1, 1 / 60, Math.sin(60 * DEG) * 5, 0, -Math.cos(60 * DEG) * 5);
    /* Eight tenths of the way to the edge of a view 60 degrees wide are atan(0.8 tan 30°) = 24.791°. */
    expect(camera.yaw / DEG).toBeCloseTo(60 - 24.791, 2);
    expect(camera.pitch).toBeCloseTo(0, 9);
    /* And by moving: at a depth of 2.5 m the margin is 2.5 × 0.8 tan 30° = 1.1547 m aside, and it stands 4.3301 m aside. */
    const slid = new Camera();
    slid.fovYDeg = 60;
    new FrameKeeper({ margin: 0.1, ease: 0, by: 'move' }).update(
      slid,
      1,
      1 / 60,
      Math.sin(60 * DEG) * 5,
      0,
      -2.5,
    );
    expect(slid.position[0]).toBeCloseTo(4.3301 - 1.1547, 3);
    expect([slid.position[1], slid.position[2], slid.yaw, slid.pitch]).toEqual([0, 0, 0, 0]);
  });

  it('brings what is out at a corner to the corner of the margin', () => {
    for (const by of ['turn', 'move'] as const) {
      const camera = new Camera();
      new FrameKeeper({ by, ease: 0 }).update(camera, WIDE, 1 / 60, 9, 7, -5);
      camera.updateMatrices(WIDE);
      const at: number[] = [];
      camera.project(at, 9, 7, -5, 1, 1);
      expect(at[0], by).toBeCloseTo(0.9, 5);
      expect(at[1], by).toBeCloseTo(0.1, 5);
    }
  });

  it('brings in what is behind the camera, by turning', () => {
    const camera = new Camera();
    new FrameKeeper().update(camera, WIDE, 1 / 60, 0.5, 1, 4);
    camera.updateMatrices(WIDE);
    expect(outsideFrame(camera, 0.1, 0.5, 1, 4)).toBeLessThan(1e-6);
  });

  it('NEVER JUMPS FROM ONE PICTURE TO THE NEXT, whatever the place does, and has it in the picture again within a second or so', () => {
    const jumps = (sec: number): At =>
      sec < 1 ? [0.2, 1.6, 0] : sec < 3 ? [6, 1.2, 0] : [-2.5, 3, 1];
    for (const by of ['turn', 'move'] as const) {
      const { path } = film(jumps, { by, seconds: 6 });
      const from = by === 'turn' ? 0 : 2;
      const steps = path
        .slice(1)
        .map((now, i) => (now[from] as number) - ((path[i] as number[])[from] as number));
      const most = Math.max(...steps.map(Math.abs));
      const size =
        Math.max(...path.map((one) => one[from] as number)) -
        Math.min(...path.map((one) => one[from] as number));
      /* A spring of 5 a second goes its way in no picture by more than 5/e of what is left, over sixty. */
      expect(most).toBeLessThan((size * 5) / Math.E / 60 + 0.006);
      /* And it gets under way and stops as gently: what a step differs from the one before by is a tenth of that and less. */
      const jerks = steps.slice(1).map((now, i) => Math.abs(now - (steps[i] as number)));
      expect(Math.max(...jerks)).toBeLessThan((size * 25) / 3600 + 0.002);
      const camera = new Camera();
      for (const sec of [2.9, 5.9]) {
        const at = path[Math.round(sec * 60)] as number[];
        shoot(camera, sec);
        [camera.yaw, camera.pitch] = at as [number, number];
        Object.assign(camera.position, at.slice(2));
        camera.updateMatrices(WIDE);
        expect(outsideFrame(camera, 0.1, ...jumps(sec))).toBeLessThan(1e-3);
      }
    }
  });

  it('IS THE SAME SHOT AT 24, 30, 60 AND 144 PICTURES A SECOND', () => {
    const goes = (sec: number): At => (sec < 4 ? walks(sec) : [-2, 1.2, 0.5]);
    for (const by of ['turn', 'move'] as const) {
      const at = (fps: number): number[][] => {
        const { path } = film(goes, { fps, by });
        return Array.from({ length: 13 }, (_, i) => path[(i * fps) / 2] as number[]);
      };
      const finest = at(1440);
      for (const fps of [24, 30, 60, 144])
        at(fps).forEach((now, i) =>
          now.forEach((v, k) =>
            /* A twentieth of a degree, or a millimetre. After the jump, what dies away of it in one picture, since that is how much sooner or later it is seen. */
            expect(
              Math.abs(v - ((finest[i] as number[])[k] as number)),
              `${by} ${fps} ${i} ${k}`,
            ).toBeLessThan(i < 8 ? 1e-3 : 2 / fps),
          ),
        );
    }
  });

  it('goes back to the shot as the place comes back, and is the shot again to the last bit', () => {
    const { path } = film((sec) => [
      0.3 * sec + (sec < 3 ? 3 * Math.sin((sec * Math.PI) / 3) : 0),
      1.6,
      0,
    ]);
    const plain = new Camera();
    shoot(plain, 5);
    expect(Math.abs((path[90] as number[])[0] as number)).toBeGreaterThan(0.05);
    expect(path[300]).toEqual([plain.yaw, plain.pitch, ...plain.position]);
  });

  it('takes a camera that nobody has touched since for the same shot, and gives it back as it was', () => {
    for (const by of ['turn', 'move'] as const) {
      const camera = new Camera();
      Object.assign(camera.position, [0.1, 1.6, 4]);
      camera.yaw = 0.02;
      const keeper = new FrameKeeper({ by });
      const yaws: number[] = [];
      for (let i = 0; i < 240; i += 1) {
        const x = 6 * Math.max(0, Math.sin((i / 120) * Math.PI));
        keeper.update(camera, WIDE, 1 / 60, x, 1.6, 0);
        camera.updateMatrices(WIDE);
        expect(outsideFrame(camera, 0.1, x, 1.6, 0)).toBeLessThan(1e-6);
        yaws.push(camera.yaw + (camera.position[0] ?? 0));
      }
      expect(Math.max(...yaws)).toBeGreaterThan(0.3);
      expect([camera.yaw, camera.pitch]).toEqual([0.02, 0]);
      expect([...camera.position]).toEqual([Math.fround(0.1), Math.fround(1.6), 4]);
    }
  });

  it('is framed at once after a cut, and is not where nobody says there was one', () => {
    for (const isCut of [true, false]) {
      const camera = new Camera();
      const keeper = new FrameKeeper();
      shoot(camera, 0);
      keeper.update(camera, WIDE, 1 / 60, 0, 1.6, 0);
      if (isCut) keeper.cut();
      shoot(camera, 0);
      keeper.update(camera, WIDE, 1 / 60, 4, 1.6, 0);
      camera.updateMatrices(WIDE);
      expect(outsideFrame(camera, 0.1, 4, 1.6, 0) < 1e-6).toBe(isCut);
    }
  });

  it('refuses a margin that leaves no picture', () => {
    expect(() => new FrameKeeper({ margin: 0.4, ease: 0.2 })).toThrow(/no picture/);
    expect(() => new FrameKeeper({ margin: -0.1 })).toThrow(RangeError);
    expect(() => new FrameKeeper({ margin: [0.1, 0.45] })).toThrow(/no picture/);
  });

  for (const by of ['turn', 'move'] as const)
    it(`HAS A MARGIN OF ITS OWN ABOVE AND BELOW, for a picture with bars over it, by ${by}`, () => {
      const barred = { margin: [0.02, 0.2], ease: [0.02, 0.1], by } as const;
      const climbs = (sec: number): At => [2 * Math.sin(sec), 1.6 + 1.6 * Math.sin(sec * 1.3), 0];
      expect(film(climbs, barred).measure.worst).toBeLessThan(1e-6);
      /* Three quarters of the way out to one side is well inside the one and far past the other, and nothing gives way for it. */
      const aside = film(() => [2.3, 1.44, 0], { ...barred, seconds: 1 });
      const level = film(() => [2.3, 1.44, 0], { margin: 0.2, ease: 0.1, by, seconds: 1 });
      const first = (one: Filmed) => one.path[0] as number[];
      const shot = new Camera();
      shoot(shot, 0);
      const by_ = by === 'turn' ? 0 : 2;
      const was = [shot.yaw, shot.pitch, ...shot.position][by_] as number;
      expect(first(aside)[by_]).toBeCloseTo(was, 6);
      expect(Math.abs((first(level)[by_] as number) - was)).toBeGreaterThan(0.05);
    });
});

describe('how far outside a margin a place was', () => {
  const camera = new Camera();
  camera.fovYDeg = 90;
  camera.updateMatrices(2);
  it('IS A SHARE OF THE PICTURE, the further of its two ways out, and is nothing inside', () => {
    /* At a depth of 10 m a view 90 degrees high is 20 m high, and 40 m wide at twice as wide as high. */
    expect(outsideFrame(camera, 0, 19, 9, -10)).toBe(0);
    expect(outsideFrame(camera, 0, 24, 0, -10)).toBeCloseTo(0.1, 6);
    expect(outsideFrame(camera, 0, 24, -14, -10)).toBeCloseTo(0.2, 6);
    expect(outsideFrame(camera, 0.1, 0, 9, -10)).toBeCloseTo(0.05, 6);
    expect(outsideFrame(camera, 0, 0, 0, 1)).toBe(Infinity);
    /* A margin for the sides and one for above and below. */
    expect(outsideFrame(camera, [0, 0.1], 19, 0, -10)).toBe(0);
    expect(outsideFrame(camera, [0, 0.1], 0, 9, -10)).toBeCloseTo(0.05, 6);
    expect(outsideFrame(camera, [0.1, 0], 0, 9, -10)).toBe(0);
  });

  it('counts how large the place is: a ball that touches the edge is at it', () => {
    /* A ball of 1 m touches a plane at 45 degrees from √2 m inside it. */
    expect(outsideFrame(camera, 0, 0, 10 - Math.SQRT2 - 1e-6, -10, 1)).toBe(0);
    expect(outsideFrame(camera, 0, 0, 10, -10, 1)).toBeCloseTo(Math.SQRT2 / 20, 6);
    /* Aside the edge of this view is at atan 2, and a ball of 1 m touches it from √5 m inside it, of 40. */
    expect(outsideFrame(camera, 0, 20, 0, -10, 1)).toBeCloseTo(Math.sqrt(5) / 40, 6);
  });

  it('is kept over a shot: the worst of it, when, for how long, and the most the camera turned between two pictures', () => {
    const measure = new FrameMeasure(0);
    for (let i = 0; i <= 40; i += 1) {
      camera.yaw = i < 30 ? 0 : 0.2;
      camera.updateMatrices(2);
      measure.add(camera, 0.1, i === 20 ? 28 : i > 10 && i <= 20 ? 24 : 0, 0, -10);
    }
    expect(measure.seconds).toBeCloseTo(4, 9);
    expect(measure.worst).toBeCloseTo(0.2, 6);
    expect(measure.worstAtSec).toBeCloseTo(2, 9);
    expect(measure.outsideSec).toBeCloseTo(1, 9);
    expect(measure.turned).toBeCloseTo(0.2, 6);
    expect(measure.moved).toBe(0);
  });
});
