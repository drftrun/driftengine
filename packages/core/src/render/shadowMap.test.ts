import { expect, test } from 'vitest';

import { SHADOW_DEPTH_CLEAR } from './depthConvention.ts';
import { recordingGl } from './rendererHarness.ts';
import {
  SUN_DYNAMIC_LAYER,
  SUN_PEELED_LAYER,
  SUN_STATIC_LAYER,
  SunShadowArray,
} from './shadowMap.ts';

/**
 * **A layer no pass has drawn must read as the far plane, and only a clear can promise that.**
 *
 * WebGL zeroes a new texture, and a zero in a map compared with `LEQUAL` is an occluder at the
 * light itself. ANGLE on Vulkan hands the same texture back reading 1. So a scene that allocates a
 * layer and never opens it — a second depth layer it does not peel, the movers' layer in a world
 * with none — was sunlit under one ANGLE backend and had no sun at all under the other, which is
 * the one Chrome on Linux runs by default. Measured on one card: 0 and 255 for the same texel.
 */
test('A SHADOW MAP IS BORN AT THE FAR PLANE, every layer of it, whatever the driver made', () => {
  const { gl, calls } = recordingGl();
  /* A reversed frame's clear value, which is what the context holds when the maps are built. */
  gl.clearDepth(0);
  calls.length = 0;
  new SunShadowArray(gl, 64, true);

  const layersCleared = new Set<number>();
  let attached = -1;
  let clearValue: unknown = null;
  for (const call of calls) {
    if (call.name === 'framebufferTextureLayer') attached = call.args[4] as number;
    if (call.name === 'clearDepth') clearValue = call.args[0];
    if (call.name === 'clear' && ((call.args[0] as number) & gl.DEPTH_BUFFER_BIT) !== 0) {
      expect(clearValue, 'to the value a shadow pass clears to').toBe(SHADOW_DEPTH_CLEAR);
      layersCleared.add(attached);
    }
  }
  expect([...layersCleared].sort()).toEqual([
    SUN_STATIC_LAYER,
    SUN_DYNAMIC_LAYER,
    SUN_PEELED_LAYER,
  ]);
  expect(gl.getParameter(gl.DEPTH_CLEAR_VALUE), "and the frame's own value is put back").toBe(0);
});

test('THE THREE MAPS ARE ONE TEXTURE, with the peel only where it is asked for', () => {
  const { gl, calls } = recordingGl();
  const peeled = new SunShadowArray(gl, 64, true);
  const storage = calls.filter((call) => call.name === 'texStorage3D');
  expect(storage).toHaveLength(1);
  expect(storage[0]?.args.slice(2)).toEqual([gl.DEPTH_COMPONENT24, 64, 64, 3]);
  expect(peeled.layers).toBe(3);
  expect(new SunShadowArray(gl, 64, false).layers, 'static and moving only').toBe(2);
});

/*
 * **The peel reads the static layer while it is drawn, so it cannot be drawn into the array.**
 * WebGL2 calls a texture both sampled and attached a feedback loop whatever layer each names, so
 * the peel renders into a scratch of its own and is copied into its layer when the pass ends.
 */
test('THE PEEL IS DRAWN ASIDE AND COPIED INTO ITS LAYER', () => {
  const { gl, calls } = recordingGl();
  const sun = new SunShadowArray(gl, 64, true);
  calls.length = 0;
  sun.begin(gl, 'static-peel');
  expect(
    calls.some((call) => call.name === 'framebufferTextureLayer'),
    'nothing of the array is attached while the peel draws',
  ).toBe(false);
  calls.length = 0;
  sun.end(gl);
  const layer = calls.filter((call) => call.name === 'framebufferTextureLayer').at(-1);
  expect(layer?.args[4], 'the copy lands in the peeled layer').toBe(SUN_PEELED_LAYER);
  const blit = calls.find((call) => call.name === 'blitFramebuffer');
  expect(blit?.args[8]).toBe(gl.DEPTH_BUFFER_BIT);
});

/*
 * The weather's shelter is the array's last layer and the first glass adds two before it. What each was drawn into has to be in
 * it afterwards, or the first pane of a world lets the rain in everywhere until the map is next due.
 */
test('GLASS AND SHELTER EACH GROW THE ARRAY ONCE, IN EITHER ORDER, and nothing that was drawn is lost', () => {
  for (const glassFirst of [true, false]) {
    const { gl, calls } = recordingGl();
    const array = new SunShadowArray(gl, 64, false);
    expect(array.shelterLayer).toBe(-1);
    const grow = [
      () => expect(array.growForGlass(gl)).toBe(true),
      () => expect(array.growForShelter(gl)).toBe(true),
    ];
    if (!glassFirst) grow.reverse();
    grow[0]?.();
    if (!glassFirst) expect(array.shelterLayer, 'after the two maps').toBe(2);
    calls.length = 0;
    grow[1]?.();
    expect(array.layers).toBe(6);
    expect(array.shelterLayer, 'after the glass at its fixed places').toBe(5);
    expect(array.hasPeel, 'there is still no second static layer').toBe(false);
    /* From which layer to which, read off what each blit had attached. */
    const carried: [number, number][] = [];
    let from = -1;
    let to = -1;
    for (const { name, args } of calls) {
      if (name === 'framebufferTextureLayer') {
        if (args[0] === gl.READ_FRAMEBUFFER) from = args[4] as number;
        else to = args[4] as number;
      }
      if (name === 'blitFramebuffer') carried.push([from, to]);
    }
    expect(carried).toEqual(
      glassFirst
        ? [
            [0, 0],
            [1, 1],
            [2, 2],
            [3, 3],
            [4, 4],
          ]
        : [
            [0, 0],
            [1, 1],
            [2, 5],
          ],
    );
    expect(array.growForGlass(gl)).toBe(false);
    expect(array.growForShelter(gl)).toBe(false);
  }
});
