import {
  BodyTouch,
  Skeleton,
  SteadyFeet,
  bakeSolid,
  createPose,
  personHands,
  pinchOn,
} from '@driftengine/animation';
import type { AnimationClip, GroundAt, PersonBody, PersonNow, Pose } from '@driftengine/animation';
import { BODY_STATIC, MeshBuilder, PhysicsWorld, SceneNode, boxShape } from '@driftengine/core';
import { Terrain } from '@driftengine/terrain';
import { loadModule } from 'driftscript';
import { compileDriftScript, singleFileHost } from 'driftscript/compiler';
import { describe, expect, it, vi } from 'vitest';

import { bindModule, engineRegistry, engineTarget } from '../host.ts';
import { animationImplementation } from './animation.ts';
import { peopleMakers } from './peopleMakers.ts';

type V = [number, number, number];
type Call = (...given: unknown[]) => unknown;

/* Somebody of a metre and seventy as they were built, looking along +z, with a thumb and two fingers a hand. */
const BUILT: (readonly [name: string, up: string | null, at: V])[] = [
  ['hips', null, [0, 0.9, 0]],
  ['spine', 'hips', [0, 1.05, 0]],
  ['chest', 'spine', [0, 1.2, 0]],
  ['neck', 'chest', [0, 1.4, 0]],
  ['head', 'neck', [0, 1.5, 0.01]],
];
for (const [side, s] of [
  ['left', 1],
  ['right', -1],
] as const) {
  BUILT.push(
    [`${side}Collar`, 'chest', [0.04 * s, 1.36, 0]],
    [`${side}UpperArm`, `${side}Collar`, [0.18 * s, 1.35, 0]],
    [`${side}Forearm`, `${side}UpperArm`, [0.26 * s, 1.12, 0]],
    [`${side}Hand`, `${side}Forearm`, [0.3 * s, 0.88, 0.05]],
    [`${side}Thigh`, 'hips', [0.1 * s, 0.86, 0]],
    [`${side}Shin`, `${side}Thigh`, [0.11 * s, 0.47, 0.05]],
    [`${side}Foot`, `${side}Shin`, [0.11 * s, 0.08, 0]],
    [`${side}Toe`, `${side}Foot`, [0.11 * s, 0.025, 0.13]],
  );
  const row = (name: string, steps: readonly V[]): void => {
    let [x, y, z] = [0.3 * s, 0.88, 0.05];
    steps.forEach(([dx, dy, dz], k) => {
      [x, y, z] = [x + dx, y + dy, z + dz];
      BUILT.push([
        `${side}${name}${k + 1}`,
        k === 0 ? `${side}Hand` : `${side}${name}${k}`,
        [x, y, z],
      ]);
    });
  };
  row('Index', [
    [0, -0.1, 0.03],
    [0, -0.042, 0],
    [0, -0.026, 0],
  ]);
  row('Middle', [
    [0, -0.1, 0.01],
    [0, -0.042, 0],
    [0, -0.026, 0],
  ]);
  row('Thumb', [
    [-0.003 * s, -0.034, 0.018],
    [-0.018 * s, -0.036, 0.035],
    [-0.006 * s, -0.028, 0.019],
  ]);
}
const NAMES = BUILT.map(([name]) => name);
const of = (name: string): number => NAMES.indexOf(name);
const JOINTS = BUILT.map(([name, up]) => ({ name, parent: up === null ? -1 : of(up) }));
const arm = (side: string) => ({
  upperArm: `${side}UpperArm`,
  forearm: `${side}Forearm`,
  hand: `${side}Hand`,
  thigh: `${side}Thigh`,
  shin: `${side}Shin`,
  foot: `${side}Foot`,
  toe: `${side}Toe`,
});
const PARTS = { neck: 'neck', head: 'head', left: arm('left'), right: arm('right') };
const REST = createPose(JOINTS.length);
BUILT.forEach(([, up, at], j) => {
  const from = up === null ? [0, 0, 0] : (BUILT[of(up)] as (typeof BUILT)[number])[2];
  REST.translation.set(
    at.map((x, c) => x - (from[c] as number)),
    j * 3,
  );
});
const INVERSE = new Float32Array(
  BUILT.flatMap(([, , [x, y, z]]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]),
);
const skeletonOf = (): Skeleton => new Skeleton(JOINTS, INVERSE);
/* What they are drawn with: a small box about every joint, its corners held by that joint alone. */
const corners = BUILT.flatMap(([, , [x, y, z]], j) =>
  [-1, 1].flatMap((a) =>
    [-1, 1].flatMap((b) =>
      [-1, 1].map((c) => ({ at: [x + a * 0.02, y + b * 0.02, z + c * 0.02], j })),
    ),
  ),
);
const SKIN = {
  meshes: [
    {
      positions: corners.flatMap(({ at }) => at),
      joints: corners.flatMap(({ j }) => [j, 0, 0, 0]),
      weights: corners.flatMap(() => [1, 0, 0, 0]),
    },
  ],
  inverseBind: INVERSE,
};
/** Where a joint is in the world, of somebody who stands at a place and faces +z, or is turned by `yaw`. */
const seen = (skeleton: Skeleton, name: string, [x, y, z]: V, yaw = 0): V => {
  const [px, py, pz] = [12, 13, 14].map((k) => skeleton.world[of(name) * 16 + k] as number) as V;
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [x + c * px + s * pz, y + py, z - s * px + c * pz];
};
const far = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const FRAME = 1 / 60;
const LEFT = { tag: 'Left' };
const RIGHT = { tag: 'Right' };
const calls = animationImplementation(peopleMakers) as Record<string, Call>;
const make = (): PersonBody => calls['person']?.(skeletonOf(), PARTS, REST, SKIN, 3) as PersonBody;
const limits = calls['limitsOf']?.(skeletonOf(), PARTS, REST);
/** They stand as they were built for so many pictures. */
const stands = (who: PersonBody, frames: number, ground: GroundAt, each?: () => void): void => {
  for (let k = 0; k < frames; k += 1) {
    calls['copyPose']?.(REST, calls['personPose']?.(who));
    each?.();
    calls['personShow']?.(who, 0, 0, 0, 0, FRAME, true, ground);
  }
};

const sources: Record<string, string> = import.meta.glob(
  '../../../../examples/snippets/people.drs',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);
/** The script the manual quotes, compiled against this engine and given somebody. */
async function script(people?: typeof peopleMakers): Promise<Record<string, Call>> {
  const [source = ''] = Object.values(sources);
  const compiled = compileDriftScript(source, {
    filename: 'people.drs',
    mode: 'development',
    manifest: engineTarget(),
    host: singleFileHost(),
    registry: engineRegistry(),
  });
  expect(compiled.diagnostics.map((d) => `${d.code} ${d.message}`)).toEqual([]);
  const exports = (await import(
    /* @vite-ignore */ `data:text/javascript;base64,${btoa(unescape(encodeURIComponent(compiled.code)))}`
  )) as Record<string, unknown>;
  const bound = bindModule(loadModule(exports), people === undefined ? {} : { people });
  expect(bound).toEqual({ bound: true });
  return exports as Record<string, Call>;
}

describe('a person from a script', () => {
  it('MAKES SOMEBODY AND HAS THEM STAND ON STAIRS WITH A HAND ON THE RAIL, each foot on its own step', async () => {
    const run = await script(peopleMakers);
    const skeleton = skeletonOf();
    const who = run['somebody']?.(skeleton, PARTS, REST, SKIN) as PersonBody;
    /* A clip that turns nothing: what is seen is what was done for the ground and the rail. */
    const still: AnimationClip = { name: 'still', durationSec: 1, tracks: [] };
    /* To their left it is a stair higher. */
    const stairs: GroundAt = (x) => (x > 0 ? 0.17 : 0);
    const rail: V = [0.42, 1, 0.25];
    let has = false;
    for (let k = 0; k < 90; k += 1)
      has = run['climbs']?.(who, REST, still, stairs, k / 60, FRAME, 0, 0, 0, ...rail) as boolean;
    expect(has).toBe(true);
    expect(seen(skeleton, 'leftToe', [0, 0, 0])[1]).toBeCloseTo(0.17 + 0.025, 2);
    expect(seen(skeleton, 'rightToe', [0, 0, 0])[1]).toBeCloseTo(0.025, 2);
    /* Its knuckles are over the rail, by about how thick that and a hand are, and nowhere else. */
    const knuckles = seen(skeleton, 'leftIndex1', [0, 0, 0]);
    expect(far(knuckles, rail)).toBeLessThan(0.09);
    expect(knuckles[1]).toBeGreaterThan(rail[1]);
  });

  it('is refused in words where the host makes nobody, and says what to pass', async () => {
    const run = await script();
    expect(() => run['somebody']?.(skeletonOf(), PARTS, REST, SKIN)).toThrow(
      /people: peopleMakers/,
    );
  });

  it('HANGS SOMEBODY FROM AN EDGE AND HAS THEM GET UP ON TO IT, both hands on it and then both feet', async () => {
    const run = await script(peopleMakers);
    const skeleton = skeletonOf();
    const edge = calls['atEdge']?.(skeleton, PARTS, REST, limits);
    const it = { along: 0, hung: 0, done: 0 };
    const pose = createPose(JOINTS.length);
    const [height, wall] = [2.4, -0.5];
    const step = (): void => {
      calls['copyPose']?.(REST, pose);
      run['getsUp']?.(it, edge, pose, height, wall, FRAME);
    };
    for (let k = 0; k < 100; k += 1) step();
    const under: V = [
      0,
      height - (calls['edgeHangs']?.(edge) as number),
      wall + (calls['edgeClear']?.(edge) as number),
    ];
    for (const side of ['left', 'right']) {
      const hand = seen(skeleton, `${side}Hand`, under, Math.PI);
      expect(Math.abs(hand[1] - height), side).toBeLessThan(0.13);
      expect(Math.abs(hand[2] - wall), side).toBeLessThan(0.1);
    }
    for (let k = 0; k < 170; k += 1) step();
    expect(it.done).toBe(1);
    const upon: V = [0, height, wall - (calls['edgeStands']?.(edge) as number)];
    for (const side of ['left', 'right'])
      expect(seen(skeleton, `${side}Toe`, upon, Math.PI)[1], side).toBeCloseTo(height + 0.025, 1);
  });

  it('takes any way out of the wall for its direction alone, however long it is told', () => {
    const [near, long] = [1, 5].map((out) => {
      const skeleton = skeletonOf();
      const edge = calls['atEdge']?.(skeleton, PARTS, REST, limits);
      const pose = createPose(JOINTS.length);
      calls['edgeAt']?.(edge, 0, 2.4, 0, 0, out);
      calls['edgeLead']?.(edge, LEFT);
      for (let k = 0; k < 20; k += 1) {
        calls['copyPose']?.(REST, pose);
        calls['edgeHang']?.(edge, pose, 0, 0.5, 0.3, Math.PI, FRAME, 1, true);
      }
      return seen(skeleton, 'leftHand', [0, 0.5, 0.3], Math.PI);
    }) as [V, V];
    expect(far(near, long)).toBeLessThan(1e-9);
    expect(near[1]).toBeGreaterThan(2.2);
  });

  it('refuses to hang from an edge nobody told, or whose wall has no way out of it', () => {
    const edge = calls['atEdge']?.(skeletonOf(), PARTS, REST, limits);
    expect(() => calls['edgeHang']?.(edge, REST, 0, 0, 0, 0, FRAME, 1, true)).toThrow(/edgeAt/);
    expect(() => calls['edgeAt']?.(edge, 0, 2, 0, 0, 0)).toThrow(/out of the wall/);
  });

  it('SAYS WHAT IS SO OF SOMEBODY FOR ONE PICTURE ALONE, so that no arm stays stiff because a script returned early', () => {
    const who = make();
    const told: PersonNow[] = [];
    const show = who.show.bind(who);
    vi.spyOn(who, 'show').mockImplementation((model, dt, now) => {
      const { looksAt, wind } = now;
      told.push({
        ...now,
        looksAt: looksAt ? Array.from(looksAt) : null,
        wind: Array.from(wind ?? []),
      });
      show(model, dt, now);
    });
    const floor = calls['flatGround']?.(0) as GroundAt;
    calls['personLooksAt']?.(who, 1, 2, 3, 0.5);
    calls['personNow']?.(who, 0.25, 0.75, 0.5, 0.125, 3);
    calls['personWind']?.(who, 4, 5, 6);
    calls['personShow']?.(who, 0, 0, 0, 0, FRAME, false, floor);
    calls['personShow']?.(who, 0, 0, 0, 0, FRAME, true, floor);
    expect(told).toEqual([
      {
        stands: false,
        ground: floor,
        looksAt: [1, 2, 3],
        minds: 0.5,
        idles: 0.25,
        breathes: 0.75,
        worn: 0.5,
        loose: 0.125,
        firm: 3,
        wind: [4, 5, 6],
      },
      {
        stands: true,
        ground: floor,
        looksAt: null,
        minds: 0,
        idles: 0,
        breathes: 1,
        worn: 0,
        loose: 0,
        firm: 0,
        wind: [0, 0, 0],
      },
    ]);
  });

  it('sends a hand and a foot to a place, says how far short a hand is, and is struck and lands', () => {
    const who = make();
    const floor = calls['flatGround']?.(0) as GroundAt;
    const [hand, foot]: [V, V] = [
      [-0.2, 1.3, 0.4],
      [-0.12, 0.35, 0.25],
    ];
    stands(who, 40, floor, () => {
      calls['personReach']?.(who, { tag: 'RightHand' }, ...hand, 1);
      calls['personReach']?.(who, { tag: 'RightFoot' }, ...foot, 1);
    });
    expect(far(seen(who.skeleton, 'rightHand', [0, 0, 0]), hand)).toBeLessThan(0.02);
    expect(far(seen(who.skeleton, 'rightFoot', [0, 0, 0]), foot)).toBeLessThan(0.02);
    expect(calls['personShortOf']?.(who, RIGHT)).toBe(0);
    stands(who, 1, floor, () => calls['personReach']?.(who, { tag: 'RightHand' }, -3, 1.3, 0.4, 1));
    expect(calls['personShortOf']?.(who, RIGHT)).toBeGreaterThan(1);
    expect(() => calls['personReach']?.(who, { tag: 'Tail' }, 0, 0, 0, 1)).toThrow(/no limb/);

    const [struck, calm] = [make(), make()];
    for (const one of [struck, calm]) stands(one, 20, floor);
    calls['personHit']?.(struck, 0, 1.4, 0.1, 0, 0, -1);
    for (const one of [struck, calm]) stands(one, 6, floor);
    const head = (one: PersonBody): V => seen(one.skeleton, 'head', [0, 0, 0]);
    expect(head(struck)[2]).toBeLessThan(head(calm)[2] - 0.01);
    for (const one of [struck, calm]) stands(one, 120, floor);
    calls['personLand']?.(struck, 6);
    for (const one of [struck, calm]) stands(one, 6, floor);
    expect(head(struck)[1]).toBeLessThan(head(calm)[1] - 0.01);
  });

  it('has an arm hang that a movement holds up, of the hand that was named and not of the other', () => {
    const who = make();
    const floor = calls['flatGround']?.(0) as GroundAt;
    const raised = (): void => {
      for (const [side, s] of [
        ['left', 1],
        ['right', -1],
      ] as const)
        who.pose.rotation.set([0, 0, s * Math.SQRT1_2, Math.SQRT1_2], of(`${side}UpperArm`) * 4);
      calls['personFrees']?.(who, RIGHT, false, 1);
    };
    stands(who, 90, floor, raised);
    expect(seen(who.skeleton, 'leftHand', [0, 0, 0])[1]).toBeGreaterThan(1.25);
    expect(seen(who.skeleton, 'rightHand', [0, 0, 0])[1]).toBeLessThan(1);
  });

  it('HAS SOMEBODY READ A CARD WITH BOTH HANDS AND PUTS A NODE WHERE THE CARD IS, turned as it is', () => {
    const who = make();
    const floor = calls['flatGround']?.(0) as GroundAt;
    const pinches = [LEFT, RIGHT].map((side) =>
      calls['pinch']?.(skeletonOf(), PARTS, REST, side, 0.0007, 0.008),
    );
    const at: V = [-0.05, 1.02, 0.4];
    stands(who, 60, floor, () =>
      calls['personReadsWithBoth']?.(who, RIGHT, pinches[1], ...at, pinches[0], -0.1, 0, 1),
    );
    const node = new SceneNode();
    calls['personThing']?.(who, RIGHT, node);
    expect(far(Array.from(node.position) as V, at)).toBeLessThan(0.02);
    const card = new Float32Array(16);
    who.thing('right', card);
    /* Each of its three ways by the node's turn, against the matrix. */
    const [x, y, z, w] = Array.from(node.rotation) as [number, number, number, number];
    const ways = [
      [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)],
      [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)],
      [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)],
    ];
    ways.forEach((way, k) =>
      way.forEach((value, c) => expect(value).toBeCloseTo(card[k * 4 + c] as number, 4)),
    );
    /* Their other hand is at its left edge, as they see it. */
    const corner = [0, 1, 2].map((c) => (card[12 + c] as number) - 0.1 * (card[c] as number)) as V;
    calls['personThing']?.(who, LEFT, node);
    expect(far(Array.from(node.position) as V, corner)).toBeLessThan(0.01);
  });

  it('turns a node as the matrix is turned whichever way round that is', () => {
    const node = new SceneNode();
    const half = Math.SQRT1_2;
    /* Hand-made: nothing, a half turn about each way, a quarter about y, and a third about the way between all three. */
    const all: readonly (readonly [matrix: number[], turn: number[]])[] = [
      [
        [1, 0, 0, 0, 1, 0, 0, 0, 1],
        [0, 0, 0, 1],
      ],
      [
        [1, 0, 0, 0, -1, 0, 0, 0, -1],
        [1, 0, 0, 0],
      ],
      [
        [-1, 0, 0, 0, 1, 0, 0, 0, -1],
        [0, 1, 0, 0],
      ],
      [
        [-1, 0, 0, 0, -1, 0, 0, 0, 1],
        [0, 0, 1, 0],
      ],
      [
        [0, 0, -1, 0, 1, 0, 1, 0, 0],
        [0, half, 0, half],
      ],
      [
        [0, 1, 0, 0, 0, 1, 1, 0, 0],
        [0.5, 0.5, 0.5, 0.5],
      ],
    ];
    for (const [m, turn] of all) {
      const thing = (_: string, out: Float32Array): void =>
        out.set([m.slice(0, 3), 0, m.slice(3, 6), 0, m.slice(6, 9), 0, 7, 8, 9, 1].flat());
      calls['personThing']?.({ thing }, RIGHT, node);
      const [first] = turn.filter((x) => x !== 0) as [number];
      const seenFirst = node.rotation[turn.indexOf(first)] as number;
      const sign = Math.sign(seenFirst * first);
      turn.forEach((x, k) => expect((node.rotation[k] as number) * sign).toBeCloseTo(x, 5));
      expect(Array.from(node.position)).toEqual([7, 8, 9]);
    }
  });

  it('shows a card to somebody else with the side of the fingers to them, and holds one where the movement has the hand', () => {
    const floor = calls['flatGround']?.(0) as GroundAt;
    const pinch = calls['pinch']?.(skeletonOf(), PARTS, REST, RIGHT, 0.0007, 0.008);
    const card = new Float32Array(16);
    const shows = make();
    const [at, to]: [V, V] = [
      [-0.15, 1.2, 0.4],
      [0, 1.6, 2],
    ];
    stands(shows, 60, floor, () => calls['personShowsTo']?.(shows, RIGHT, pinch, ...at, ...to, 1));
    shows.thing('right', card);
    const away = to.map((x, c) => x - (card[12 + c] as number));
    const faces =
      away.reduce((sum, x, c) => sum + x * (card[8 + c] as number), 0) / Math.hypot(...away);
    /* Its front is where the thumb is, and that is to whoever holds it. */
    expect(faces).toBeLessThan(-0.7);
    const holds = make();
    stands(holds, 30, floor, () => calls['personHolds']?.(holds, RIGHT, pinch, 1));
    const hand = seen(holds.skeleton, 'rightHand', [0, 0, 0]);
    expect(far(hand, [-0.3, 0.88, 0.05])).toBeLessThan(0.05);
    holds.thing('right', card);
    expect(far([card[12], card[13], card[14]] as V, hand)).toBeLessThan(0.2);
  });
});

describe('the ground from a script', () => {
  it('IS THE FIRST BODY UNDER A PLACE, and none in a wall, past the end of a terrain or on a layer that is not asked for', () => {
    const world = new PhysicsWorld();
    world.addBody({ type: BODY_STATIC, shape: boxShape(1, 0.5, 1), y: 0.5, layer: 1 });
    world.addBody({ type: BODY_STATIC, shape: boxShape(1, 1, 1), x: 5, y: 1, layer: 2 });
    world.step(FRAME);
    const ground = calls['worldGround']?.(world, 1) as GroundAt;
    expect(ground(0, 0, 1.5)).toBeCloseTo(1, 4);
    expect(ground(0, 0, 0.5)).toBeNaN();
    expect(ground(5, 0, 3)).toBeNaN();
    const both = calls['worldGround']?.(world, 3) as GroundAt;
    expect(both(5, 0, 3)).toBeCloseTo(2, 4);
    expect(ground(3, 0, 3)).toBeNaN();

    const terrain = new Terrain({
      width: 3,
      depth: 3,
      spacingM: 1,
      heights: Float32Array.of(0, 1, 2, 0, 1, 2, 0, 1, 2),
      origin: [10, 0, 0],
    });
    const hill = calls['terrainGround']?.(terrain) as GroundAt;
    expect(hill(11.5, 1, 9)).toBeCloseTo(1.5, 5);
    expect(hill(9.9, 1, 9)).toBeNaN();
    const flat = calls['flatGround']?.(2.5) as GroundAt;
    expect(flat(7, 8, 9)).toBe(2.5);
  });

  it('lays a pose that is no person’s on it, one foot higher than the other', () => {
    const uneven = calls['uneven']?.(skeletonOf(), PARTS, REST);
    const pose = createPose(JOINTS.length);
    const skeleton = skeletonOf();
    const stairs: GroundAt = (x) => (x > 0 ? 0.15 : 0);
    let changed = false;
    for (let k = 0; k < 60; k += 1) {
      calls['copyPose']?.(REST, pose);
      changed = calls['layOnGround']?.(
        uneven,
        pose,
        0,
        0,
        0,
        0,
        FRAME,
        true,
        stairs,
        limits,
      ) as boolean;
    }
    skeleton.applyPose(pose);
    expect(changed).toBe(true);
    expect(seen(skeleton, 'leftToe', [0, 0, 0])[1]).toBeCloseTo(0.175, 2);
    expect(seen(skeleton, 'rightToe', [0, 0, 0])[1]).toBeCloseTo(0.025, 2);
    calls['unevenPlaced']?.(uneven);
  });

  it('keeps a foot where a belt took it, and does not have it back in the next picture', () => {
    const skeleton = skeletonOf();
    const feet = new SteadyFeet(JOINTS, PARTS, REST);
    const pose = createPose(JOINTS.length);
    const step = (): number => {
      calls['copyPose']?.(REST, pose);
      calls['steadyFeet']?.(feet, pose, 0, 0, 0, 0, FRAME, true, pose, 0);
      skeleton.applyPose(pose);
      return seen(skeleton, 'leftToe', [0, 0, 0])[2];
    };
    for (let k = 0; k < 20; k += 1) step();
    const was = step();
    calls['feetMove']?.(feet, LEFT, 0, 0.05);
    expect(step() - was).toBeCloseTo(0.05, 3);
    expect(step() - was).toBeCloseTo(0.05, 3);
    expect(() => calls['feetMove']?.(feet, { tag: 'Middle' }, 0, 0)).toThrow(/no side/);
  });
});

describe('somebody watched from a script', () => {
  const floor = calls['flatGround']?.(0) as GroundAt;
  const watchOf = (): unknown => calls['figureWatch']?.(skeletonOf(), PARTS, REST, floor, limits);
  const looking = (by: number): Pose => {
    const pose = createPose(JOINTS.length);
    calls['copyPose']?.(REST, pose);
    pose.rotation.set([0, Math.sin(by / 2), 0, Math.cos(by / 2)], of('head') * 4);
    return pose;
  };

  it('FINDS WHAT NOBODY DOES AND SAYS IT IN A SENTENCE, and a turn they were given is not theirs to answer for', () => {
    const see = (watch: unknown, told: boolean): number => {
      for (let k = 0; k < 30; k += 1) {
        const pose = looking(k < 15 ? 0 : 0.7);
        if (told) calls['watchTold']?.(watch, pose);
        calls['watchSee']?.(watch, pose, 0, 0, 0, 0, FRAME, true, false);
      }
      return calls['watchFound']?.(watch) as number;
    };
    const watch = watchOf();
    expect(see(watch, false)).toBe(1);
    expect(calls['watchSays']?.(watch, 0)).toMatch(/^"head" jerks: 40\.1 degrees/);
    expect(() => calls['watchSays']?.(watch, 1)).toThrow(/outside the 1/);
    calls['watchClear']?.(watch);
    expect(calls['watchFound']?.(watch)).toBe(0);
    expect(see(watch, true)).toBe(0);
    /* What it was told is for one picture: the same pose turned after that is asked about again. */
    const pose = looking(0.7);
    calls['watchTold']?.(watch, pose);
    calls['watchSee']?.(watch, pose, 0, 0, 0, 0, FRAME, true, false);
    pose.rotation.set(looking(0).rotation);
    calls['watchSee']?.(watch, pose, 0, 0, 0, 0, FRAME, true, false);
    expect(calls['watchFound']?.(watch)).toBe(1);
  });

  it('looks a clip over by itself, on their feet or in the air', () => {
    const watch = watchOf();
    const up: AnimationClip = {
      name: 'up',
      durationSec: 1,
      tracks: [
        {
          joint: 0,
          path: 'translation',
          times: Float32Array.of(0, 1),
          values: Float32Array.of(0, 1.1, 0, 0, 1.1, 0),
        },
      ],
    };
    expect(calls['watchClip']?.(watch, up, REST, true)).toBe(1);
    expect(calls['watchSays']?.(watch, 0)).toContain('floats');
    expect(calls['watchClip']?.(watch, up, REST, false)).toBe(0);
  });
});

it('PUTS A CLIP ON A BODY IT WAS NOT MADE ON, once, and hands back the clip itself where nothing was wrong', () => {
  const build = new MeshBuilder();
  const holds: number[] = [];
  for (const [name, up] of BUILT) {
    if (/Index|Middle[23]|Thumb/.test(name) || up === null) continue;
    const [a, b] = [up, name].map((one) => (BUILT[of(one)] as (typeof BUILT)[number])[2]) as [V, V];
    const wide = name === 'spine' ? 0.17 : /Hand|Foot|Toe|Forearm|Middle/.test(name) ? 0.035 : 0.06;
    for (let k = 0; k < 8; k += 1) {
      const t = (k + 0.5) / 8;
      const middle = a.map((x, c) => x + ((b[c] as number) - x) * t) as V;
      const before = build.build().positions.length / 3;
      build.addBox(middle, [wide, 0.03, name === 'spine' ? 0.11 : wide], [1, 1, 1]);
      const more = build.build().positions.length / 3 - before;
      for (let i = 0; i < more; i += 1) holds.push(of(up), 0, 0, 0);
    }
  }
  const mesh = {
    ...build.build(),
    joints: Float32Array.from(holds),
    weights: Float32Array.from(holds, (_, i) => (i % 4 === 0 ? 1 : 0)),
  };
  const touch = new BodyTouch(
    skeletonOf(),
    bakeSolid([mesh], { cell: 0.02 }),
    personHands(JOINTS, REST, PARTS),
  );
  const clip = (turn: number): AnimationClip => ({
    name: 'arm',
    durationSec: 0.5,
    tracks: [
      {
        joint: of('leftUpperArm'),
        path: 'rotation',
        times: Float32Array.of(0, 0.5),
        values: Float32Array.of(
          ...[0, 1].flatMap(() => [0, 0, Math.sin(turn / 2), Math.cos(turn / 2)]),
        ),
      },
    ],
  });
  const [out, into] = [clip(0.5), clip(-0.5)];
  expect(calls['fit']?.(out, touch, PARTS, REST, limits)).toBe(out);
  const fitted = calls['fit']?.(into, touch, PARTS, REST, limits) as AnimationClip;
  expect(fitted).not.toBe(into);
  expect(fitted.durationSec).toBe(0.5);
});

it('keeps a joint of a fitted movement where it was for as long as is said, and brings a collar bone along, each number in its place', () => {
  const asked: unknown[][] = [];
  const kept = {} as AnimationClip;
  const people = {
    ...peopleMakers,
    fitKeeping: (...all: unknown[]) => (asked.push(all), kept),
    carryCollars: (...all: unknown[]) => (asked.push(all), kept),
  } as typeof peopleMakers;
  const own = animationImplementation(people) as Record<string, Call>;
  const [clip, touch, limits, skeleton] = [{}, {}, {}, skeletonOf()];
  expect(own['fitKeeping']?.(clip, touch, PARTS, REST, limits, 7, 0.4, 0.75, 0.12)).toBe(kept);
  expect(own['carryCollars']?.(clip, skeleton, PARTS, REST, 0.33)).toBe(kept);
  expect(asked[0]?.slice(5)).toEqual([{ joint: 7, from: 0.4, to: 0.75 }, 0.12]);
  expect(asked[1]).toEqual([clip, skeleton, PARTS, REST, 0.33]);
});

it('makes a pinch of the fingers that hang from that hand, for a thing so thick and flesh so deep, in that order', () => {
  const { tip, palm = [], fingers = [] } = personHands(JOINTS, REST, PARTS).right;
  expect(fingers).toHaveLength(3);
  const own = pinchOn(JOINTS, REST, { hand: tip, palm, fingers }, { thick: 0.002, flesh: 0.01 });
  const made = calls['pinch']?.(skeletonOf(), PARTS, REST, RIGHT, 0.002, 0.01) as typeof own;
  expect(Array.from(made.at)).toEqual(Array.from(own.at));
  const other = calls['pinch']?.(skeletonOf(), PARTS, REST, RIGHT, 0.01, 0.002) as typeof own;
  expect(far(Array.from(other.at) as V, Array.from(own.at) as V)).toBeGreaterThan(1e-4);
});
