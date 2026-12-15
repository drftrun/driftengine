/**
 * What a thing collides as: its outline from its shape, its model or its own say.
 *
 * Sizes are whole ones, as a person gives them, and the physics takes halves, so every halving is in this file.
 */
import {
  boxShape,
  capsuleShape,
  cylinderShape,
  heightfieldShape,
  hullShape,
  meshShape,
  sphereShape,
} from '@driftengine/physics';
import type { ConvexShape, Heightfield } from '@driftengine/physics';
import { roadOf } from '../road/roads.ts';
import { roadSolid } from '../road/surface.ts';
import { boatSize } from './boatShape.ts';
import { carBox, wheelOf } from './carShape.ts';
import type { Thing } from './thing.ts';

/** What the simulation has to know of a model: how large it is, and its triangles where they are solid. */
export interface ModelFacts {
  /** Least and most x, y, z, of the file as it was made. */
  readonly bounds: readonly [number, number, number, number, number, number];
  readonly positions?: Float32Array;
  readonly indices?: Uint32Array;
}

export interface Outline {
  readonly shape: ConvexShape;
  /** Cubic metres, to turn a mass into a density. */
  readonly volume: number;
  /** From the thing's own place to the middle of the outline. */
  readonly offset: readonly [number, number, number];
  /** Half of its extent on each axis, for whoever only needs to know how large it is. */
  readonly half: readonly [number, number, number];
  /** Its shape is already where it is in the world, so its body stands at the origin. */
  readonly placed?: boolean;
  /** Made of triangles, which have an inside only while they stand still. */
  readonly still?: boolean;
}

const CONE_SIDES = 12;
const least = (value: number): number => Math.max(0.005, Math.abs(value));

function conePoints(hx: number, hy: number, hz: number): number[] {
  const points = [0, hy, 0];
  /* Every twelfth of a turn, by its cosine in halves and root threes, so that no machine rounds one another way. */
  const C = [
    1,
    Math.sqrt(3) / 2,
    0.5,
    0,
    -0.5,
    -Math.sqrt(3) / 2,
    -1,
    -Math.sqrt(3) / 2,
    -0.5,
    0,
    0.5,
    Math.sqrt(3) / 2,
  ];
  for (let i = 0; i < CONE_SIDES; i += 1)
    points.push((C[i] as number) * hx, -hy, (C[(i + 9) % CONE_SIDES] as number) * hz);
  return points;
}

/** The vertices and triangles of a flight of steps rising toward +z, inside a box of these halves. */
export function stairMesh(
  hx: number,
  hy: number,
  hz: number,
  steps: number,
): { positions: Float32Array; indices: Uint32Array } {
  const positions: number[] = [];
  const indices: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]): void => {
    const at = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    indices.push(at, at + 1, at + 2, at, at + 2, at + 3);
  };
  for (let i = 0; i < steps; i += 1) {
    const z0 = -hz + (2 * hz * i) / steps;
    const z1 = -hz + (2 * hz * (i + 1)) / steps;
    const y0 = -hy + (2 * hy * i) / steps;
    const y1 = -hy + (2 * hy * (i + 1)) / steps;
    quad([-hx, y0, z0], [-hx, y1, z0], [hx, y1, z0], [hx, y0, z0]);
    quad([-hx, y1, z0], [-hx, y1, z1], [hx, y1, z1], [hx, y1, z0]);
    quad([-hx, -hy, z0], [-hx, -hy, z1], [-hx, y1, z1], [-hx, y1, z0]);
    quad([hx, -hy, z0], [hx, y1, z0], [hx, y1, z1], [hx, -hy, z1]);
  }
  quad([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]);
  quad([-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]);
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) };
}

export const stepsFor = (height: number): number => Math.max(2, Math.round(height / 0.22));

const box = (
  hx: number,
  hy: number,
  hz: number,
  offset: readonly [number, number, number] = [0, 0, 0],
): Outline => ({
  shape: boxShape(hx, hy, hz),
  volume: 8 * hx * hy * hz,
  offset,
  half: [hx, hy, hz],
});

function ball(radius: number): Outline {
  return {
    shape: sphereShape(radius),
    volume: (4 / 3) * Math.PI * radius ** 3,
    offset: [0, 0, 0],
    half: [radius, radius, radius],
  };
}

function capsule(radius: number, halfHeight: number): Outline {
  const straight = Math.max(0.001, halfHeight - radius);
  return {
    shape: capsuleShape(radius, straight),
    volume: Math.PI * radius * radius * (2 * straight + (4 / 3) * radius),
    offset: [0, 0, 0],
    half: [radius, straight + radius, radius],
  };
}

/** The largest scale a thing is drawn at on each axis, through everything it hangs from. */
export function worldScale(thing: Thing): [number, number, number] {
  const m = thing.node.worldMatrix;
  const length = (a: number): number =>
    Math.sqrt((m[a] as number) ** 2 + (m[a + 1] as number) ** 2 + (m[a + 2] as number) ** 2);
  return [length(0), length(4), length(8)];
}

/** How a model's own size becomes the size it is shown at, and where its middle is from the thing's place. */
export function modelFit(
  facts: ModelFacts,
  height: number,
): { scale: number; middle: [number, number, number]; half: [number, number, number] } {
  const [x0, y0, z0, x1, y1, z1] = facts.bounds;
  const tall = Math.max(1e-6, y1 - y0);
  const scale = height > 0 ? height / tall : 1;
  return {
    scale,
    /* A model stands on its place: its feet are at the thing's own height wherever its file put its origin. */
    middle: [0, ((y1 - y0) / 2) * scale, 0],
    half: [((x1 - x0) / 2) * scale, ((y1 - y0) / 2) * scale, ((z1 - z0) / 2) * scale],
  };
}

export interface OutlineSources {
  model(path: string): ModelFacts | undefined;
  ground(thing: Thing): Heightfield | undefined;
}

/** The outline of a thing, or null where it has nothing to be one of. `still` allows an exact mesh. */
export function outlineOf(thing: Thing, sources: OutlineSources, still: boolean): Outline | null {
  const [sx, sy, sz] = worldScale(thing);
  const asked = thing.text('body', 'shape');
  if (asked === 'box' || asked === 'ball' || asked === 'capsule') {
    const [w, h, d] = thing.triple('body', 'size');
    const [hx, hy, hz] = [least((w * sx) / 2), least((h * sy) / 2), least((d * sz) / 2)];
    if (asked === 'box') return box(hx, hy, hz);
    if (asked === 'ball') return ball(Math.max(hx, hy, hz));
    return capsule(Math.max(hx, hz), Math.max(hy, Math.max(hx, hz) + 0.001));
  }

  if (thing.components.has('terrain')) {
    const field = sources.ground(thing);
    if (field !== undefined)
      return {
        shape: heightfieldShape(field),
        volume: 1,
        offset: [0, 0, 0],
        half: [1, 1, 1],
        placed: true,
        still: true,
      };
  }

  if (thing.components.has('road')) {
    const { positions, indices } = roadSolid(roadOf(thing), thing.data('road'));
    return {
      shape: meshShape(positions, indices),
      volume: 1,
      offset: [0, 0, 0],
      half: [1, 1, 1],
      placed: true,
      still: true,
    };
  }

  if (thing.components.has('boat')) {
    const [length, beam, depth] = boatSize(thing);
    return box((beam / 2) * 0.95, depth / 2, (length / 2) * 0.97, [0, depth / 2, 0]);
  }

  if (thing.components.has('car')) {
    const [w, h, d] = carBox(thing);
    return box(w / 2, h / 2, d / 2, [0, h / 2 + wheelOf(thing).radius * 0.62, 0]);
  }

  if (thing.components.has('shape')) {
    const [w, h, d] = thing.triple('shape', 'size');
    const [hx, hy, hz] = [least((w * sx) / 2), least((h * sy) / 2), least((d * sz) / 2)];
    const round = Math.max(hx, hz);
    switch (thing.text('shape', 'kind')) {
      case 'sphere':
        return ball(Math.max(hx, hy, hz));
      case 'capsule':
        return capsule(round, Math.max(hy, round + 0.001));
      case 'cylinder':
        return {
          shape: cylinderShape(round, hy),
          volume: Math.PI * round * round * 2 * hy,
          offset: [0, 0, 0],
          half: [round, hy, round],
        };
      case 'cone':
        return {
          shape: hullShape(conePoints(hx, hy, hz)),
          volume: (Math.PI * hx * hz * 2 * hy) / 3,
          offset: [0, 0, 0],
          half: [hx, hy, hz],
        };
      case 'ramp':
        return {
          shape: hullShape([
            -hx,
            -hy,
            -hz,
            hx,
            -hy,
            -hz,
            -hx,
            -hy,
            hz,
            hx,
            -hy,
            hz,
            -hx,
            hy,
            hz,
            hx,
            hy,
            hz,
          ]),
          volume: 4 * hx * hy * hz,
          offset: [0, 0, 0],
          half: [hx, hy, hz],
        };
      case 'stairs': {
        if (!still) return box(hx, hy, hz);
        const { positions, indices } = stairMesh(hx, hy, hz, stepsFor(2 * hy));
        return {
          shape: meshShape(positions, indices),
          volume: 4 * hx * hy * hz,
          offset: [0, 0, 0],
          half: [hx, hy, hz],
          still: true,
        };
      }
      case 'plane':
        return box(hx, 0.01, hz, [0, -0.01, 0]);
      default:
        return box(hx, hy, hz);
    }
  }

  if (thing.components.has('model')) {
    const facts = sources.model(thing.text('model', 'file'));
    if (facts === undefined) return null;
    const fit = modelFit(facts, thing.number('model', 'height'));
    const half: [number, number, number] = [
      least(fit.half[0] * sx),
      least(fit.half[1] * sy),
      least(fit.half[2] * sz),
    ];
    const exact = asked === 'mesh' || (still && asked === 'auto');
    if (exact && still && facts.positions !== undefined && facts.indices !== undefined) {
      const [x0, y0, z0, x1, , z1] = facts.bounds;
      const moved = new Float32Array(facts.positions.length);
      for (let i = 0; i < moved.length; i += 3) {
        moved[i] = ((facts.positions[i] as number) - (x0 + x1) / 2) * fit.scale * sx;
        moved[i + 1] = ((facts.positions[i + 1] as number) - y0) * fit.scale * sy;
        moved[i + 2] = ((facts.positions[i + 2] as number) - (z0 + z1) / 2) * fit.scale * sz;
      }
      return {
        shape: meshShape(moved, facts.indices),
        volume: 8 * half[0] * half[1] * half[2],
        offset: [0, 0, 0],
        half,
        still: true,
      };
    }
    return box(half[0], half[1], half[2], [0, half[1], 0]);
  }

  if (thing.components.has('person')) {
    const tall = least((thing.number('person', 'height') * sy) / 2);
    const wide = Math.min(tall - 0.001, tall * 0.27);
    return { ...capsule(wide, tall), offset: [0, tall, 0] };
  }

  if (thing.components.has('picture')) {
    const tall = least((thing.number('picture', 'height') * sy) / 2);
    return box(tall, tall, 0.05, [0, tall, 0]);
  }
  return null;
}
