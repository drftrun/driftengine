import { describe, expect, it } from 'vitest';
import { mat4, vec3, vec4 } from 'gl-matrix';
import { Camera } from './camera.ts';
import {
  MIRROR_FLOATS,
  mirrorAcross,
  mirrorClip,
  mirrorLevels,
  mirrorResolution,
  mirrorSize,
  orientMirror,
  packSurfaceMirror,
} from './surfaceMirror.ts';
import type { MirrorPlane } from './surfaceMirror.ts';

const cameraAt = (
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  roll = 0,
): Camera => {
  const camera = new Camera();
  vec3.set(camera.position, x, y, z);
  [camera.yaw, camera.pitch, camera.roll] = [yaw, pitch, roll];
  camera.updateMatrices(16 / 9);
  return camera;
};
const onScreen = (
  camera: Camera,
  p: readonly [number, number, number],
): [number, number, number] => {
  const out = vec4.transformMat4(vec4.create(), [...p, 1], camera.viewProjection);
  return [out[0] / out[3], out[1] / out[3], out[3]];
};

/* A floor, a wall, and a plane that is neither, each looked at from a camera that also leans. */
const CASES: readonly {
  name: string;
  plane: MirrorPlane;
  eye: Camera;
  on: [number, number, number];
  off: [number, number, number];
  image: [number, number, number];
}[] = [
  {
    name: 'a floor a metre up',
    plane: { point: [5, 1, -3], normal: [0, 1, 0] },
    eye: cameraAt(0, 3, 6, 0.2, -0.3),
    on: [1, 1, -2],
    off: [1, 2.5, -2],
    image: [1, -0.5, -2],
  },
  {
    name: 'a wall, seen by a camera that leans',
    plane: { point: [0, 0, -4], normal: [0, 0, 1] },
    eye: cameraAt(1, 1.6, 2, -0.1, 0.05, 0.3),
    on: [0.5, 2, -4],
    off: [0.5, 2, -1],
    image: [0.5, 2, -7],
  },
  {
    name: 'a floor named from beneath',
    plane: { point: [0, 0, 0], normal: [0, -3, 0] },
    eye: cameraAt(0, 2, 5, 0, -0.4),
    on: [0.3, 0, 0],
    off: [0.3, 1, 0],
    image: [0.3, -1, 0],
  },
];

describe('mirrorAcross', () => {
  for (const { name, plane, eye, on, off, image } of CASES) {
    it(`SHOWS A POINT WHERE THE FRAME WOULD SHOW ITS IMAGE, left and right changed over: ${name}`, () => {
      const oriented = new Float32Array(4);
      expect(orientMirror(plane, eye.position, oriented)).toBe(true);
      const behind = new Camera();
      mirrorAcross(eye, oriented, behind);
      const same = onScreen(eye, on);
      const there = onScreen(behind, on);
      expect(there[0]).toBeCloseTo(-same[0], 4);
      expect(there[1]).toBeCloseTo(same[1], 4);
      expect(there[2]).toBeCloseTo(same[2], 4);
      /* A thing in front of the mirror is drawn where the frame sees its image behind it. */
      const seen = onScreen(eye, image);
      const drawn = onScreen(behind, off);
      expect(drawn[0]).toBeCloseTo(-seen[0], 4);
      expect(drawn[1]).toBeCloseTo(seen[1], 4);
      /* Right-handed still, so nothing is drawn inside out. */
      expect(mat4.determinant(behind.view)).toBeCloseTo(1, 4);
    });

    it(`is the same view when its angles are used instead: ${name}`, () => {
      const oriented = new Float32Array(4);
      orientMirror(plane, eye.position, oriented);
      const behind = new Camera();
      mirrorAcross(eye, oriented, behind);
      const kept = [...behind.viewProjection];
      behind.updateMatrices(16 / 9);
      kept.forEach((value, i) => expect(behind.viewProjection[i]).toBeCloseTo(value, 3));
    });
  }

  it('changes an off-axis lens over with the picture', () => {
    const eye = cameraAt(0, 2, 5, 0, -0.4);
    const lens = mat4.frustum(mat4.create(), -0.1, 0.3, -0.2, 0.2, 0.4, 100);
    eye.adoptView(mat4.clone(eye.view), lens);
    const oriented = new Float32Array(4);
    orientMirror({ point: [0, 0, 0], normal: [0, 1, 0] }, eye.position, oriented);
    const behind = new Camera();
    mirrorAcross(eye, oriented, behind);
    const same = onScreen(eye, [0.4, 0, 0]);
    const there = onScreen(behind, [0.4, 0, 0]);
    expect(there[0]).toBeCloseTo(-same[0], 4);
    expect(there[1]).toBeCloseTo(same[1], 4);
  });
});

describe('orientMirror and mirrorClip', () => {
  it('faces the plane toward the eye, and refuses a plane that is none or is seen edge on', () => {
    const out = new Float32Array(4);
    expect(orientMirror({ point: [0, 2, 0], normal: [0, 4, 0] }, [0, 1, 0], out)).toBe(true);
    /* Seen from a metre beneath: the normal points down, and the eye is a metre in front of it. */
    expect([...out]).toEqual([-0, -1, -0, 2]);
    expect(orientMirror({ point: [0, 2, 0], normal: [0, 0, 0] }, [0, 1, 0], out)).toBe(false);
    expect(orientMirror({ point: [0, 2, 0], normal: [0, 1, 0] }, [7, 2, 7], out)).toBe(false);
  });

  it('LEAVES THE MIRROR ITSELF OUT OF ITS OWN PICTURE, and keeps what stands on it', () => {
    const plane = new Float32Array([0, 1, 0, 0]);
    const clip = new Float32Array(4);
    mirrorClip(plane, clip);
    const kept = (y: number): boolean => (clip[1] as number) * y + (clip[3] as number) >= 0;
    expect(kept(0)).toBe(false);
    expect(kept(0.01)).toBe(true);
    expect(kept(-0.01)).toBe(false);
  });
});

describe('packSurfaceMirror', () => {
  const plane = new Float32Array([0, 1, 0, -1]);
  const pack = (
    mirror: { strength?: number; reach?: number } | null,
    rowsDown = true,
  ): number[] => {
    const out = new Float32Array(MIRROR_FLOATS).fill(9);
    const asks = packSurfaceMirror(
      mirror === null ? null : { of: {}, ...mirror },
      plane,
      1280,
      800,
      rowsDown,
      out,
    );
    expect(asks).toBe(out[6] !== 0);
    return [...out];
  };

  it('is zeros for a surface with none, or with a strength of nothing', () => {
    expect(pack(null)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(pack({ strength: 0 })).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('says by a sign which way the picture runs: always over left and right, and up by the backend', () => {
    const [, , , , across, down, strength, reach] = pack({});
    expect(across).toBeCloseTo(-1 / 1280, 8);
    expect(down).toBeCloseTo(1 / 800, 8);
    expect(pack({}, false)[5]).toBeCloseTo(-1 / 800, 8);
    expect(strength).toBe(1);
    expect(reach).toBeCloseTo(0.05, 6);
  });
});

describe("a mirror's size", () => {
  it('HALVES EXACTLY FIVE TIMES OVER, whatever the frame is, and never past what a texture may be', () => {
    const size = { width: 0, height: 0 };
    expect(mirrorSize(1280, 720, 0.5, 8192, size)).toEqual({ width: 640, height: 384 });
    expect(mirrorSize(1171, 533, 0.5, 8192, size)).toEqual({ width: 608, height: 288 });
    expect(mirrorSize(1, 1, 0.1, 8192, size)).toEqual({ width: 32, height: 32 });
    expect(mirrorSize(8000, 4000, 1, 4100, size)).toEqual({ width: 4096, height: 2080 });
  });

  it('holds a resolution to its range and has a chain down to one texel', () => {
    expect(mirrorResolution(undefined)).toBe(0.5);
    expect(mirrorResolution(Number.NaN)).toBe(0.5);
    expect(mirrorResolution(4)).toBe(1);
    expect(mirrorResolution(0)).toBe(0.1);
    expect(mirrorLevels({ width: 640, height: 384 })).toBe(10);
    expect(mirrorLevels({ width: 1, height: 1 })).toBe(1);
  });
});
