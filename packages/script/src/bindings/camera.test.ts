import { CinematicCamera, ColliderSet, FrameKeeper, outsideFrame } from '@driftengine/core';
import { loadModule } from 'driftscript';
import { compileDriftScript, singleFileHost } from 'driftscript/compiler';
import { describe, expect, it } from 'vitest';

import { bindModule, engineRegistry, engineTarget } from '../host.ts';

const SHOT = `
import { keep, keeper, outside, reframe } from "drift/camera"

fn kept() -> Keeper {
    return camera.keeper(0.1, 0.1)
}

fn frame(of: Keeper, cam: Camera, x: f32, y: f32, z: f32, dt: f32) {
    camera.keep(of, cam, x, y, z, 0.15, 1.5, dt)
}

fn again(of: Keeper) {
    camera.reframe(of)
}

fn past(cam: Camera, x: f32, y: f32, z: f32) -> f32 {
    return camera.outside(cam, 0.1, x, y, z, 0.15)
}
`;

interface Shot {
  kept(): unknown;
  frame(of: unknown, cam: CinematicCamera, x: number, y: number, z: number, dt: number): void;
  again(of: unknown): void;
  past(cam: CinematicCamera, x: number, y: number, z: number): number;
}

const load = async (): Promise<Shot> => {
  const { code, diagnostics } = compileDriftScript(SHOT, {
    filename: 'shot.drs',
    registry: engineRegistry(),
    manifest: engineTarget(),
    host: singleFileHost(),
    mode: 'development',
  });
  expect(diagnostics.map((d) => `${d.code} ${d.message}`)).toEqual([]);
  const exports = (await import(
    /* @vite-ignore */ `data:text/javascript;base64,${btoa(code)}`
  )) as Record<string, unknown>;
  expect(bindModule(loadModule(exports), {})).toEqual({ bound: true });
  return exports as unknown as Shot;
};

/** A camera at the height of a head, ten metres from it, as a shot has placed it. */
const placed = (): CinematicCamera => {
  const rig = new CinematicCamera(new ColliderSet([]));
  Object.assign(rig.camera.position, [0, 1.6, 10]);
  rig.camera.yaw = rig.camera.pitch = 0;
  return rig;
};

describe('A SCRIPT KEEPS A HEAD IN THE PICTURE', () => {
  it('turns the camera for a head that is out of it, and says how far out one is', async () => {
    const shot = await load();
    const rig = placed();
    rig.camera.updateMatrices(1.5);
    expect(shot.past(rig, 14, 1.6, 0)).toBeGreaterThan(0.1);
    expect(shot.past(rig, 14, 1.6, 0)).toBeCloseTo(
      outsideFrame(rig.camera, 0.1, 14, 1.6, 0, 0.15),
      6,
    );

    const same = placed().camera;
    new FrameKeeper({ margin: 0.1, ease: 0.1 }).update(same, 1.5, 1 / 60, 14, 1.6, 0, 0.15);
    shot.frame(shot.kept(), rig, 14, 1.6, 0, 1 / 60);
    rig.camera.updateMatrices(1.5);
    expect(rig.camera.yaw).toBeCloseTo(same.yaw, 5);
    expect(shot.past(rig, 14, 1.6, 0)).toBeLessThan(1e-3);
  });

  it('leaves the shot alone for a head that is well inside', async () => {
    const shot = await load();
    const rig = placed();
    shot.frame(shot.kept(), rig, 0.2, 1.6, 0, 1 / 60);
    expect([rig.camera.yaw, rig.camera.pitch, ...rig.camera.position]).toEqual([
      0,
      0,
      0,
      Math.fround(1.6),
      10,
    ]);
  });

  it('frames at once after a cut, where without one it eases to a head that is suddenly elsewhere', async () => {
    const shot = await load();
    const after = (isCut: boolean): number => {
      const rig = placed();
      const keeper = shot.kept();
      shot.frame(keeper, rig, 0, 1.6, 0, 1 / 60);
      Object.assign(rig.camera, { yaw: 0, pitch: 0 });
      if (isCut) shot.again(keeper);
      shot.frame(keeper, rig, 14, 1.6, 0, 1 / 60);
      rig.camera.updateMatrices(1.5);
      return shot.past(rig, 14, 1.6, 0);
    };
    expect(after(true)).toBeLessThan(1e-3);
    expect(after(false)).toBeGreaterThan(0.05);
  });
});
