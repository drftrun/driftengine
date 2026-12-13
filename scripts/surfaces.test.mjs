/**
 * Coincident surfaces, found by arithmetic from what a frame draws. The renderer here is a list of verbs
 * that do nothing, which is all the probe needs of one: it reads the game's calls and not the device.
 * `scripts/surfaces-check.mjs` asks the same of both real backends, through `look`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { watchSurfaces } from '../packages/core/scripts/surfaces.mjs';

/** A box from its middle and its half sizes, wound outward. */
function box(half, middle = [0, 0, 0]) {
  const positions = [];
  const indices = [];
  for (let axis = 0; axis < 3; axis += 1) {
    for (const side of [-1, 1]) {
      const at = positions.length / 3;
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const corner = [0, 0, 0];
        corner[axis] = side;
        corner[u] = a;
        corner[v] = b;
        positions.push(...corner.map((value, i) => value * half[i] + middle[i]));
      }
      indices.push(...(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => i + at));
    }
  }
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) };
}
const at = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);

/** A frame of `draw`, seen from above, and what was said about it. */
function frame(draw, options = {}) {
  const verbs = [
    'beginFrame bindMeshPass drawMesh drawTranslucentMesh drawInstanced endFrame setSkinPalette',
    'beginInset endInset beginPlanarReflection endPlanarReflection drawShadowCasters updateMesh',
  ];
  const renderer = Object.fromEntries(
    verbs.flatMap((line) => line.split(' ')).map((name) => [name, () => {}]),
  );
  renderer.createMesh = () => ({});
  renderer.joinMeshes = () => ({});
  renderer.createInstanced = (mesh) => ({ mesh });
  renderer.createStaticDraws = () => ({});
  renderer.drawStaticDraws = () => {};
  const said = [];
  const surfaces = watchSurfaces(renderer, { report: (finding) => said.push(finding), ...options });
  const scene = draw(renderer, surfaces);
  const once = () => {
    renderer.beginFrame();
    renderer.bindMeshPass({ position: [3, 20, 5] });
    scene();
    renderer.endFrame();
  };
  once();
  return { said, once, surfaces };
}

test('TWO BOXES WITH THEIR TOPS IN ONE PLANE ARE REPORTED, both by name, with where and how much', () => {
  const { said } = frame((renderer) => {
    const road = renderer.createMesh(box([4, 0.5, 2]), { label: 'road' });
    const kerb = renderer.createMesh(box([1, 0.25, 1]), { label: 'kerb' });
    return () => {
      renderer.drawMesh(road, at(0, 0, 0));
      renderer.drawMesh(kerb, at(2, 0.25, 0));
    };
  });
  assert.equal(said.length, 1);
  const [{ a, b, area, position, message }] = said;
  assert.deepEqual([a.label, b.label], ['road', 'kerb']);
  assert.ok(Math.abs(area - 4) < 1e-6, `the kerb's whole top, ${area}`);
  assert.ok(
    Math.abs(position[1] - 0.5) < 1e-6 && position[0] > 1 && position[0] < 3,
    `${position}`,
  );
  assert.match(message, /"road" and "kerb"/);
  assert.match(message, /Give one a higher depthLayer, or separate them/);
});

test('A HIGHER LAYER SETTLES IT, and so does a gap, and so does facing away from the camera', () => {
  const drawn = (layer, lift) =>
    frame((renderer) => {
      const road = renderer.createMesh(box([4, 0.5, 2]));
      const kerb = renderer.createMesh(box([1, 0.5, 1]));
      return () => {
        renderer.drawMesh(road, at(0, 0, 0));
        renderer.drawMesh(kerb, at(2, lift, 0), layer);
      };
    }).said.length;
  assert.equal(
    drawn(0, 0),
    1,
    'the control: nothing settles these, and their bottoms are not asked',
  );
  assert.equal(drawn(1, 0), 0);
  assert.equal(drawn(0, 0.05), 0);
  assert.equal(drawn(0, 0.0005), 1, 'half a millimetre is not a gap');
});

test('A BOX DRAWN TWICE IN TWO COLOURS IS REPORTED, once, however often it is drawn so', () => {
  const { said, once, surfaces } = frame((renderer) => {
    const crate = renderer.createMesh(box([0.5, 0.5, 0.5]), { label: 'crate' });
    return () => {
      for (let i = 0; i < 6; i += 1) {
        renderer.drawMesh(crate, at(i * 3, 0, 0), 0, [1, 0, 0]);
        renderer.drawMesh(crate, at(i * 3, 0, 0), 0, [0, 0, 1]);
      }
    };
  });
  assert.equal(said.length, 1);
  assert.equal(said[0].times, 6);
  assert.match(said[0].message, /6 times in the frame/);
  surfaces.look();
  once();
  assert.equal(said.length, 1, 'and not again at the next look');
});

test('OVERLAPS INSIDE ONE MESH AND BETWEEN TWO INSTANCES ARE BOTH SEEN', () => {
  const inside = frame((renderer) => {
    const floor = box([2, 0.1, 2]);
    const rug = box([1, 0.1, 1]);
    const merged = renderer.createMesh(
      {
        positions: new Float32Array([...floor.positions, ...rug.positions]),
        indices: new Uint32Array([
          ...floor.indices,
          ...rug.indices.map((i) => i + floor.positions.length / 3),
        ]),
      },
      { label: 'room' },
    );
    return () => renderer.drawMesh(merged, at(0, 0, 0));
  });
  assert.equal(inside.said.length, 1);
  assert.match(inside.said[0].message, /"room" has surfaces of its own/);

  const tiles = frame((renderer) => {
    const tile = renderer.createMesh(box([1, 0.1, 1]), { label: 'tile' });
    const batch = renderer.createInstanced(tile, 3);
    const models = new Float32Array([...at(0, 0, 0), ...at(1.5, 0, 0), ...at(9, 0, 0)]);
    return () => renderer.drawInstanced(batch, { count: 3, models });
  });
  assert.equal(tiles.said.length, 1);
  assert.ok(
    Math.abs(tiles.said[0].area - 1.1) < 1e-6,
    'half a metre of the first two, and of their front edges',
  );
  assert.match(tiles.said[0].message, /\(instance 0\).*\(instance 1\)/);
});

test('NEIGHBOURS ARE NOT OVERLAPS: tiles edge to edge, a wall on a floor, the faces of one ball', () => {
  const { said } = frame((renderer) => {
    const tile = renderer.createMesh(box([0.5, 0.1, 0.5]));
    const wall = renderer.createMesh(box([5, 2, 0.1]));
    const ball = { positions: [], indices: [] };
    for (let i = 0; i <= 24; i += 1) {
      for (let j = 0; j <= 48; j += 1) {
        const [up, around] = [(i / 24) * Math.PI, (j / 48) * Math.PI * 2];
        ball.positions.push(
          Math.sin(up) * Math.cos(around),
          Math.cos(up),
          Math.sin(up) * Math.sin(around),
        );
        if (i === 24 || j === 48) continue;
        const a = i * 49 + j;
        ball.indices.push(a, a + 1, a + 49, a + 1, a + 50, a + 49);
      }
    }
    const round = renderer.createMesh({
      positions: new Float32Array(ball.positions),
      indices: new Uint32Array(ball.indices),
    });
    return () => {
      for (let i = 0; i < 100; i += 1) renderer.drawMesh(tile, at(i % 10, 0, Math.floor(i / 10)));
      renderer.drawMesh(wall, at(4.5, 2.1, 3));
      renderer.drawMesh(round, at(3, 4, 5));
    };
  });
  assert.deepEqual(
    said.map(({ message }) => message),
    [],
  );
});

test('EVERY OVERLAP THERE IS, AND AS MUCH AS IT IS: plates of a hand and of a field, leaning alike', () => {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /* One plane through the world, and plates anywhere on it: by hand, two share a rectangle or nothing. */
  /* Thirty degrees, where a part of the normal is a half: on the edge between two of the steps
     directions are sorted by, so rounding puts some of these in one and some in the other. */
  const lean = Math.PI / 6;
  const onPlane = (u, v) => [u, v * Math.sin(lean), v * Math.cos(lean)];
  const plates = Array.from({ length: 150 }, () => {
    const [w, h] = [0.1 * 300 ** random(), 0.1 * 300 ** random()];
    const [u, v] = [random() * 60 - 30, random() * 60 - 30];
    return { u0: u, u1: u + w, v0: v, v1: v + h };
  });
  const expected = new Map();
  plates.forEach((a, i) =>
    plates.slice(i + 1).forEach((b, j) => {
      const w = Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0);
      const h = Math.min(a.v1, b.v1) - Math.max(a.v0, b.v0);
      if (w > 0 && h > 0 && w * h > 0.01) expected.set(`${i + 1}:${i + j + 2}`, w * h);
    }),
  );
  const { said } = frame((renderer) => {
    const meshes = plates.map(({ u0, u1, v0, v1 }) =>
      renderer.createMesh({
        positions: new Float32Array(
          [onPlane(u0, v0), onPlane(u1, v0), onPlane(u1, v1), onPlane(u0, v1)].flat(),
        ),
        indices: new Uint32Array([0, 2, 1, 0, 3, 2]),
      }),
    );
    return () => meshes.forEach((mesh) => renderer.drawMesh(mesh, at(0, 0, 0)));
  });
  const found = new Map(said.map(({ a, b, area }) => [`${a.number}:${b.number}`, area]));
  assert.ok(expected.size > 300, `${expected.size} pairs to find`);
  assert.deepEqual([...found.keys()].sort(), [...expected.keys()].sort());
  for (const [pair, area] of expected) {
    assert.ok(
      Math.abs(found.get(pair) - area) < area * 1e-3 + 1e-4,
      `${pair}: ${found.get(pair)}, ${area}`,
    );
  }
});

test('WHAT CANNOT TIE IS NOT ASKED: shadows, mirrors, glass, another view, a posed skin', () => {
  const { said } = frame((renderer) => {
    const crate = renderer.createMesh(box([0.5, 0.5, 0.5]));
    const figure = renderer.createMesh({ ...box([0.5, 0.5, 0.5]), joints: new Float32Array(96) });
    renderer.drawShadowCasters = renderer.drawShadowCasters.bind(null);
    return () => {
      renderer.drawMesh(crate, at(0, 0, 0));
      renderer.drawTranslucentMesh(crate, at(0, 0, 0));
      renderer.beginPlanarReflection();
      renderer.drawMesh(crate, at(0, 0, 0));
      renderer.endPlanarReflection();
      renderer.beginInset();
      renderer.drawMesh(crate, at(0, 0, 0));
      renderer.endInset();
      renderer.setSkinPalette(new Float32Array(16));
      renderer.drawMesh(figure, at(0, 0, 0));
      renderer.setSkinPalette(null);
    };
  });
  assert.equal(said.length, 0);
});

test('A LIST OF STATIC DRAWS IS SEEN AS ITS DRAWS, and a mesh rewritten is where it was rewritten to', () => {
  const still = frame((renderer) => {
    const crate = renderer.createMesh(box([0.5, 0.5, 0.5]));
    const list = renderer.createStaticDraws((sink) => sink.mesh(crate, at(0, 0, 0)));
    return () => {
      renderer.drawStaticDraws(list);
      renderer.drawMesh(crate, at(0.25, 0, 0));
    };
  });
  assert.equal(still.said.length, 1);

  const moved = frame((renderer) => {
    const crate = renderer.createMesh(box([0.5, 0.5, 0.5]));
    const cloth = renderer.createMesh(box([0.5, 0.5, 0.5]), { dynamic: true });
    return () => {
      renderer.updateMesh(cloth, box([0.5, 0.5, 0.5], [0, 3, 0]).positions);
      renderer.drawMesh(crate, at(0, 0, 0));
      renderer.drawMesh(cloth, at(0, 0, 0));
    };
  });
  assert.equal(moved.said.length, 0);
});

test('A PAIR THAT IS MEANT IS MARKED SO, by label, by anything, or by handle', () => {
  const said = (mark) =>
    frame(
      (renderer, surfaces) => {
        const road = renderer.createMesh(box([4, 0.5, 2]), { label: 'road' });
        const paint = renderer.createMesh(box([1, 0.5, 1]), { label: 'paint' });
        mark.handles?.(surfaces, road, paint);
        return () => {
          renderer.drawMesh(road, at(0, 0, 0));
          renderer.drawMesh(paint, at(0, 0, 0));
        };
      },
      mark.allow === undefined ? {} : { allow: mark.allow },
    ).said.length;
  assert.equal(said({}), 1);
  assert.equal(said({ allow: [['paint', 'road']] }), 0);
  assert.equal(said({ allow: [['paint', '*']] }), 0);
  assert.equal(said({ allow: [['paint', 'kerb']] }), 1);
  assert.equal(said({ handles: (surfaces, road, paint) => surfaces.allow(road, paint) }), 0);
});

test('A FRAME TOO LARGE TO READ WHOLE SAYS SO, and a hall of a quarter of a million is not too large', async () => {
  const build = (most) =>
    frame(
      (renderer) => {
        const side = 360;
        const positions = new Float32Array((side + 1) ** 2 * 3);
        const indices = new Uint32Array(side * side * 6);
        for (let i = 0; i < (side + 1) ** 2; i += 1) {
          const [x, z] = [i % (side + 1), Math.floor(i / (side + 1))];
          positions.set([x * 0.1, Math.sin(x * 0.3) * Math.cos(z * 0.2) * 0.5, z * 0.1], i * 3);
        }
        for (let i = 0; i < side * side; i += 1) {
          const a = Math.floor(i / side) * (side + 1) + (i % side);
          indices.set([a, a + side + 1, a + 1, a + 1, a + side + 1, a + side + 2], i * 6);
        }
        const ground = renderer.createMesh({ positions, indices }, { label: 'ground' });
        const plate = renderer.createMesh(box([1, 0.1, 1]), { label: 'plate' });
        return () => {
          renderer.drawMesh(ground, at(0, 0, 0));
          renderer.drawMesh(plate, at(50, 0, 0));
          renderer.drawMesh(plate, at(50.5, 0, 0));
        };
      },
      { maxTriangles: most },
    );
  const started = performance.now();
  const { said, once, surfaces } = build(2_000_000);
  const took = performance.now() - started;
  assert.deepEqual(
    said.map(({ a, b }) => [a.label, b.label]),
    [['plate', 'plate']],
  );
  assert.ok(took < 8000, `${took.toFixed(0)} ms`);
  const next = surfaces.look();
  once();
  assert.equal((await next).unseen, 0);

  const short = build(1000);
  const cut = short.surfaces.look();
  short.once();
  assert.ok((await cut).unseen > 250_000, 'and how much it did not read');
});
