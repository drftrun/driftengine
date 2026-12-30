import { describe, expect, it } from 'vitest';

import { LivePointShadowSet } from './livePointShadowSet.ts';
import { PointShadowSystem } from './pointShadowSystem.ts';
import { createResolvedPointShadows } from './pointShadowImage.ts';
import type { PointShadowSource } from './pointShadowImage.ts';

/** How long a freshly baked image takes to reach full strength. Mirrors `ARRIVAL_SECONDS`. */
const ARRIVAL_SECONDS = 0.25;

/**
 * The smallest thing that satisfies `PointShadowSource`, with the arrival ramp the real map has.
 *
 * Hand-written rather than reused from a backend, because the whole point of `PointShadowSource`
 * is that neither pool knows which device it is pooling — a stub is the honest consumer of that.
 */
function stubMap(layer: number): PointShadowSource & { bake(): void } {
  let arrival = 0;
  let baked = false;
  return {
    layer,
    far: 20,
    near: 0.25,
    sourceRadius: 0.18,
    /* Distinct per layer, so a published origin cannot be confused with another map's. */
    originX: 100 + layer,
    originY: 200 + layer,
    originZ: 300 + layer,
    get hasBaked() {
      return baked;
    },
    get presence() {
      return arrival;
    },
    advance(dt: number) {
      if (!baked) {
        arrival = 0;
        return;
      }
      arrival = Math.min(1, arrival + dt / ARRIVAL_SECONDS);
    },
    forget() {
      baked = false;
      arrival = 0;
    },
    outdate() {},
    bake() {
      baked = true;
    },
  };
}

describe('a camera that cuts', () => {
  const lamps = [
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 0, z: 0 },
  ];
  const both = new Int32Array([0, 1]);
  const setOf = () => {
    const maps: (PointShadowSource & { bake(): void })[] = [];
    const set = new LivePointShadowSet(
      (layer) => {
        const map = stubMap(layer);
        maps.push(map);
        return map;
      },
      () => {},
    );
    const weights = (): number[] => {
      const out = createResolvedPointShadows(8);
      set.resolve(both, both, 2, out);
      return [out.liveWeights[0] ?? 0, out.liveWeights[1] ?? 0];
    };
    /* A frame: who is chosen, how far each fade is, and then both maps drawn. */
    const frame = (x: number, dt: number): void => {
      set.update(lamps, both, 2, x, 0, 0, dt);
      set.advance(dt);
      for (const map of maps) map.bake();
    };
    return { set, maps, weights, frame };
  };

  /*
   * After a cut whoever moves stood there for a quarter of a second without the shadow of the lamp beside them, which then came in: the hand-over between two lamps
   * and the arrival of a new image are both for a camera that moves, and nobody had seen what they fade from.
   */
  it('HAS THE SHADOW OF THE LAMP IT CUTS TO IN ITS FIRST PICTURE, and none of the one it left', () => {
    const { set, weights, frame } = setOf();
    for (let k = 0; k < 60; k += 1) frame(1, 1 / 60);
    expect(weights()).toEqual([1, 0]);
    set.cut();
    frame(9, 1 / 60);
    set.advance(Infinity);
    expect(weights()).toEqual([0, 1]);
  });

  it('and what it moves to without a cut is still handed over', () => {
    const { weights, frame } = setOf();
    for (let k = 0; k < 60; k += 1) frame(1, 1 / 60);
    frame(9, 1 / 60);
    frame(9, 1 / 60);
    const [left, come] = weights() as [number, number];
    expect(left).toBeGreaterThan(0.8);
    expect(come).toBeLessThan(0.2);
  });

  it('in the middle of such a hand-over as well, and throws away what another lamp left in the map', () => {
    const { set, maps, weights, frame } = setOf();
    for (let k = 0; k < 60; k += 1) frame(1, 1 / 60);
    frame(9, 1 / 60);
    frame(9, 1 / 60);
    set.cut();
    set.update(lamps, both, 2, 1, 0, 0, 1 / 60);
    expect(
      maps.map((map) => map.hasBaked).filter(Boolean),
      "one was the other lamp's",
    ).toHaveLength(1);
    for (const map of maps) map.bake();
    set.advance(Infinity);
    expect(weights()).toEqual([1, 0]);
  });
});

describe("THE LIVE SHADOW IS THE LAMP'S THAT LIGHTS THE CASTER MOST", () => {
  /* A candle beside somebody, and a floodlight behind it: the shadow anybody sees is the floodlight's. */
  const candle = { x: 1, y: 0, z: 0, r: 0.2, g: 0.15, b: 0.1, radius: 6 };
  const flood = { x: 5, y: 0, z: 0, r: 6, g: 6, b: 6, radius: 30 };
  const setOf = (lamps: number) => {
    const maps: (PointShadowSource & { bake(): void })[] = [];
    const set = new LivePointShadowSet(
      (layer) => {
        const map = stubMap(layer);
        maps.push(map);
        return map;
      },
      () => {},
    );
    set.lamps = lamps;
    set.inverseSquare = true;
    return { set, maps };
  };

  it("and not the nearest one's", () => {
    const { set } = setOf(1);
    const both = new Int32Array([0, 1]);
    set.update([candle, flood], both, 2, 0, 0, 0, 1 / 60);
    expect(set.owner(0, both, 2)).toBe(1);
  });

  it('ASKED FOR TWO, HAS BOTH, and a third comes in when the weaker one has gone', () => {
    const { set, maps } = setOf(2);
    const all = new Int32Array([0, 1, 2]);
    const lights = [
      { ...flood, x: -5 },
      { ...flood, x: 6 },
      { ...flood, x: 20 },
    ];
    const weights = (): number[] => {
      const out = createResolvedPointShadows(8);
      set.resolve(all, all, 3, out);
      return [0, 1, 2].map((k) => out.liveWeights[k] ?? 0);
    };
    const go = (x: number, frames: number): void => {
      for (let k = 0; k < frames; k += 1) {
        set.update(lights, all, 3, x, 0, 0, 1 / 60);
        set.advance(1 / 60);
        for (const map of maps) map.bake();
      }
    };
    go(0, 60);
    expect(weights()).toEqual([1, 1, 0]);
    go(14, 5);
    const [left, stays, come] = weights() as [number, number, number];
    expect(left, 'the one left behind fades').toBeGreaterThan(0.3);
    expect(left).toBeLessThan(0.8);
    expect([stays, come]).toEqual([1, 0]);
    go(14, 60);
    expect(weights()).toEqual([0, 1, 1]);
  });

  it('but none for a lamp that hardly reaches', () => {
    const { set } = setOf(2);
    const both = new Int32Array([0, 1]);
    for (let k = 0; k < 60; k += 1) set.update([candle, flood], both, 2, 4, 0, 0, 1 / 60);
    expect([0, 1].map((slot) => set.owner(slot, both, 2)).sort()).toEqual([-1, 1]);
  });

  it('and a cut has both there and then', () => {
    const { set, maps } = setOf(2);
    const both = new Int32Array([0, 1]);
    const lights = [{ ...flood, x: -5 }, flood];
    set.cut();
    set.update(lights, both, 2, 0, 0, 0, 1 / 60);
    for (const map of maps) map.bake();
    set.advance(Infinity);
    const out = createResolvedPointShadows(8);
    set.resolve(both, both, 2, out);
    expect([out.liveWeights[0], out.liveWeights[1]]).toEqual([1, 1]);
  });
});

describe('the live shadow pair', () => {
  /*
   * **A live map that is never advanced is a live map that never contributes anything.**
   *
   * `resolve` publishes `crossfade weight * presence`, and presence is the arrival ramp. The ramp
   * only moves when something calls `advance` on the map — and `PointShadowSystem.advance` walks
   * its own pool, which does not contain these two. So the weight stayed at zero for every frame
   * of the engine's life, the shader multiplied the live occlusion by it, and **a moving caster was
   * never shadowed by a point light at all**.
   *
   * Reported from a game as a flickering source no longer casting a moving character's shadow, and
   * reproduced on `demo/dev/pointshadow.html`: the octahedral layer holds the caster, the layer
   * index and far plane are published correctly, `hasBaked` is true, the crossfade weight is 1 —
   * and `presence` reads 0 after eighty frames of a stationary caster.
   *
   * Asserted here rather than in the renderer because none of it is about a device.
   */
  it('lets a baked map become present, so it can contribute', () => {
    const maps: (PointShadowSource & { bake(): void })[] = [];
    const set = new LivePointShadowSet(
      (layer) => {
        const map = stubMap(layer);
        maps.push(map);
        return map;
      },
      () => undefined,
    );

    const lights = [{ x: 0, y: 2.4, z: 0 }];
    const sampled = new Int32Array([0]);
    set.update(lights, sampled, 1, 0, 0, 1.4, 1 / 60);
    /* The bake the renderer would have run: six faces landing makes the image real. */
    for (const map of maps) map.bake();

    /* A quarter second of frames, which is exactly the ramp's own length. */
    for (let frame = 0; frame < 15; frame++) set.advance(1 / 60);

    const out = createResolvedPointShadows(4);
    set.resolve(sampled, new Int32Array([0]), 1, out);

    expect(out.liveLayers[0]).toBe(0);
    expect(out.liveWeights[0]).toBeGreaterThan(0);
  });

  /*
   * And an image that has not arrived yet contributes nothing, which is the property the ramp
   * exists for: a whole mover's shadow switching on in one frame under a lamp that never moved is
   * the pop `advance` was written to remove. A fix that made the weight 1 unconditionally would
   * pass the test above and undo this.
   */
  it('keeps a map that has not been advanced at no presence', () => {
    const maps: (PointShadowSource & { bake(): void })[] = [];
    const set = new LivePointShadowSet(
      (layer) => {
        const map = stubMap(layer);
        maps.push(map);
        return map;
      },
      () => undefined,
    );
    const sampled = new Int32Array([0]);
    set.update([{ x: 0, y: 2.4, z: 0 }], sampled, 1, 0, 0, 1.4, 1 / 60);
    for (const map of maps) map.bake();

    const out = createResolvedPointShadows(4);
    set.resolve(sampled, new Int32Array([0]), 1, out);
    expect(out.liveWeights[0]).toBe(0);
  });
});

describe('the system that advances both halves', () => {
  /*
   * **The wiring, which is where the defect actually was.** `LivePointShadowSet.advance` existing
   * is necessary and not sufficient: `PointShadowSystem.advance` walked only its own pool, so the
   * live pair was never reached. A test that calls the set directly passes with the call site
   * still missing — which it did, and the perturbation that proved it is why this second test
   * exists at all.
   */
  it('advances the live pair, not only the pool', () => {
    const made: (PointShadowSource & { bake(): void })[] = [];
    const system = new PointShadowSystem<PointShadowSource & { bake(): void }>(
      (layer) => {
        const map = stubMap(layer);
        made.push(map);
        return map;
      },
      () => undefined,
    );
    const lights = [{ x: 0, y: 2.4, z: 0, radius: 20, shadowNear: 0.25, sourceRadius: 0.18 }];
    system.prepareStaticMaps(lights.length);
    system.sync(new Int32Array([0]), 1);
    system.updateLiveSelection(lights, 0, 0, 1.4, 1 / 60);

    /* Every map the system built, live pair included, now holds an image. */
    for (const map of made) map.bake();
    for (let frame = 0; frame < 15; frame++) system.advance(1 / 60);

    const out = createResolvedPointShadows(4);
    system.resolve(out);
    expect(out.liveLayers[0]).toBeGreaterThanOrEqual(0);
    expect(out.liveWeights[0]).toBeGreaterThan(0);
  });
});
