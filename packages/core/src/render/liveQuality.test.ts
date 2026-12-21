import { describe, expect, it } from 'vitest';
import { clampForPart } from './gpuCapability.ts';
import { qualityChanges, qualityStep, WEBGL2_KEPT, WEBGPU_KEPT } from './liveQuality.ts';
import { resolveRenderQuality } from './renderQuality.ts';

describe('liveQuality', () => {
  it('NAMES THE FIELDS THAT MOVED, and an object that holds the same is not a move', () => {
    const before = resolveRenderQuality({ screenSpaceReflections: { reachM: 6 } });
    const after = resolveRenderQuality({
      screenSpaceReflections: { reachM: 6 },
      sceneSamples: 4,
      bloom: 0.3,
    });
    expect(qualityChanges(before, after).sort()).toEqual(['bloom', 'sceneSamples']);
    expect(qualityChanges(after, after)).toEqual([]);
  });

  it('TAKES WHAT A BACKEND CAN TAKE LIVE, keeps the rest as it was, and says why', () => {
    const current = resolveRenderQuality({ bloom: 0, sceneSamples: 1 });
    const asked = resolveRenderQuality({ bloom: 0.4, sceneSamples: 4 });
    const step = qualityStep(current, asked, { sceneSamples: 'fixed on this backend' });
    expect(step.changed).toEqual(['bloom']);
    expect(step.profile.bloom).toBe(0.4);
    expect(step.profile.sceneSamples).toBe(1);
    expect(step.kept).toEqual([{ field: 'sceneSamples', reason: 'fixed on this backend' }]);
  });

  it('CLAMPS A WEAK PART THE SAME WAY LIVE AS AT THE START, and leaves the rest alone', () => {
    const asked = resolveRenderQuality({
      maxDevicePixelRatio: 2,
      waterReflectionScale: 1,
      globalMediumSteps: 48,
      reliefSteps: 32,
    });
    const weak = clampForPart(asked, 'ANGLE (Qualcomm, Adreno (TM) 619, OpenGL ES 3.2)');
    expect(weak.clamped).toBe(true);
    expect(weak.quality.maxDevicePixelRatio).toBe(1);
    expect(weak.quality.waterReflectionScale).toBe(0.5);
    expect(weak.quality.globalMediumSteps).toBe(16);
    expect(weak.quality.reliefSteps).toBe(8);
    const strong = clampForPart(asked, 'ANGLE (AMD, Vulkan 1.4 (AMD Radeon RX 9070 XT), radv)');
    expect(strong).toEqual({ quality: asked, clamped: false });
    /* A player who chose the numbers themselves gets them, on any part. */
    expect(clampForPart({ ...asked, capabilityClamp: false }, 'Adreno (TM) 619').clamped).toBe(
      false,
    );
  });

  it('EVERY FIELD CHANGES WHILE A RENDERER RUNS, on both backends, but the canvas alpha WebGL2 cannot', () => {
    /* A field added later fails here until a backend says how it takes it, rather than being taken and half applied. */
    expect(Object.keys(WEBGPU_KEPT)).toEqual([]);
    expect(Object.keys(WEBGL2_KEPT)).toEqual(['transparentCanvas']);
  });
});
