/**
 * Which surfaces of a frame lie in the same plane, facing the same way, over the same ground.
 *
 * **Two of them have one depth between them, so which is seen is decided pixel by pixel by rounding**:
 * the picture flickers as the camera moves, in stripes that look like a driver's fault. Nothing fails.
 * A kerb laid flush with a road, a box drawn twice in two colours, a floor built of tiles that overlap:
 * each draws, and each is found by somebody looking at the screen at the right angle. This finds them by
 * arithmetic, from the geometry a frame draws.
 *
 *     import { watchSurfaces } from '@driftengine/core/scripts/surfaces.mjs';
 *
 *     const { renderer } = await createRenderer(canvas, quality);
 *     if (import.meta.env.DEV) watchSurfaces(renderer);
 *
 * **Before any mesh is made**, since a mesh keeps none of its geometry once it is on the device and this
 * has to see it go by. `look` needs none of that: it puts this into the page itself.
 *
 * It wraps the renderer's own verbs, so it sees the draws a game asked for, one by one, whatever the
 * backend makes of them, and both backends answer alike. One frame is recorded, and then nothing is
 * until another is asked for with `look()`. **A production build carries none of it**: nothing in the
 * engine imports this file.
 *
 * What is left out, because it cannot tie: shadow passes; draws that write no depth, which is every
 * translucent one; draws on different depth layers, since a layer is how a tie is settled; a surface
 * facing away from the camera, which is culled; and a skinned, morphed or cloth-bound mesh, which is
 * not where its vertices say.
 *
 * What it gives up is knowing what is hidden. Two surfaces that tie behind a wall are reported, because
 * the wall is not asked; `allow` is how a pair is marked as meant. And **it settles nothing**: which of
 * two surfaces is on top is the game's to say, with a higher `depthLayer` or a gap between them.
 *
 * Plain JavaScript with no imports, because it is injected into pages as it stands.
 */

const DEFAULTS = {
  /** How far apart two planes may be and still tie, in world units. */
  tolerance: 0.001,
  /** The least overlap worth a word, in square world units. */
  minArea: 0.01,
  /** Triangles looked at before it stops and says so. */
  maxTriangles: 2_000_000,
};

/** Cosine of the most two normals may differ and still be one plane, two and a half degrees. */
const ONE_PLANE = 0.999;

/**
 * Watch `renderer` and report its coincident surfaces, once a pair: on the console unless `report` is
 * given. Looks at the first whole frame that draws something, and at another each time `look` is called.
 */
export function watchSurfaces(renderer, options = {}) {
  const { tolerance, minArea, maxTriangles } = { ...DEFAULTS, ...options };
  const report = options.report ?? ((finding) => console.warn(`[driftengine] ${finding.message}`));
  const allowed = [...(options.allow ?? [])];
  const meshes = new WeakMap();
  const batches = new WeakMap();
  const lists = new WeakMap();
  const said = new Set();
  let made = 0;
  let draws = [];
  let recording = false;
  let wanted = true;
  let waiting = [];
  /* The view the draws go into, and how many other people's passes are open around them. */
  let view = 0;
  let views = 0;
  let aside = 0;
  let eye = null;
  const eyes = new Map();
  let posed = { skin: false, morph: false, cloth: false };

  /** Do `around` whenever the game calls `name`, with the engine's own method to call. */
  const wrap = (name, around) => {
    const own = renderer[name];
    if (typeof own !== 'function') return;
    const call = own.bind(renderer);
    renderer[name] = (...args) => around(call, args);
  };
  const before = (name, act) =>
    wrap(name, (call, args) => {
      act(...args);
      return call(...args);
    });
  /** A pass whose draws are the frame's own drawn again, into a mirror, a probe or a shadow. */
  const within = (name) =>
    wrap(name, (call, args) => {
      aside += 1;
      try {
        return call(...args);
      } finally {
        aside -= 1;
      }
    });

  const learn = (handle, data, label) => {
    made += 1;
    meshes.set(handle, {
      number: made,
      label: label ?? null,
      from: callSite(),
      positions: data.positions,
      indices: data.indices,
      deforms:
        data.joints !== undefined ? 'skin' : data.morphTargets !== undefined ? 'morph' : null,
    });
    return handle;
  };
  wrap('createMesh', (call, [data, given]) => learn(call(data, given), data, given?.label));
  wrap('createMeshIncremental', (call, [data, given]) => {
    const upload = call(data, given);
    learn(upload.mesh, data, given?.label);
    return upload;
  });
  wrap('joinMeshes', (call, [members, data]) => {
    const joined = call(members, data);
    if (joined === null) return joined;
    const first = meshes.get(members[0]);
    const label = first?.label ?? null;
    return learn(
      joined,
      joinedData(data),
      label === null || members.length < 2 ? label : `${label} and ${members.length - 1} more`,
    );
  });
  before('updateMesh', (handle, positions) => {
    const mesh = meshes.get(handle);
    if (mesh !== undefined) mesh.positions = positions;
  });
  wrap('createInstanced', (call, [mesh, capacity, ...rest]) => {
    const batch = call(mesh, capacity, ...rest);
    batches.set(batch, { mesh, capacity });
    return batch;
  });

  const note = (handle, model, at, layer, instance) => {
    const mesh = meshes.get(handle);
    if (!recording || aside > 0 || mesh === undefined) return;
    if (mesh.deforms !== null && (posed[mesh.deforms] || posed.cloth)) return;
    const placed = new Float64Array(16);
    for (let i = 0; i < 16; i += 1) placed[i] = model[at + i];
    draws.push({ mesh, model: placed, layer, view, instance, order: draws.length });
  };
  const noteBatch = (batch, data) => {
    const held = batches.get(batch);
    if (!recording || held === undefined) return;
    const count = Math.min(data.count, held.capacity);
    for (let i = 0; i < count; i += 1) note(held.mesh, data.models, i * 16, 0, i);
  };
  before('drawMesh', (handle, model, layer = 0) => note(handle, model, 0, layer, null));
  before('drawInstanced', noteBatch);
  wrap('createStaticDraws', (call, [casters]) => {
    const list = call(casters);
    const kept = [];
    casters({
      mesh: (handle, model) => kept.push([handle, Float64Array.from(model)]),
      instanced: (batch, data) => kept.push([batch, { count: data.count, models: data.models }]),
      skinnedMesh: () => {},
      scatter: () => {},
    });
    lists.set(list, kept);
    return list;
  });
  wrap('drawStaticDraws', (call, [list]) => {
    for (const [handle, placed] of lists.get(list) ?? []) {
      if (batches.has(handle)) noteBatch(handle, placed);
      else note(handle, placed, 0, 0, null);
    }
    /* A backend's first time through a list draws it call by call, which is this list again. */
    aside += 1;
    try {
      return call(list);
    } finally {
      aside -= 1;
    }
  });

  before('setSkinPalette', (palette) => (posed = { ...posed, skin: palette !== null }));
  before('setMorphWeights', (weights) => (posed = { ...posed, morph: weights !== null }));
  before('setCloth', (cloth) => (posed = { ...posed, cloth: cloth !== null }));

  before('beginFrame', () => {
    if (!wanted && waiting.length === 0) return;
    recording = true;
    draws = [];
    view = views = 0;
    eye = null;
    eyes.clear();
  });
  before('bindMeshPass', (camera) => {
    if (!recording || aside > 0) return;
    const { position } = camera;
    eye = [position[0], position[1], position[2]];
    eyes.set(view, eye);
  });
  for (const [begins, ends] of [
    ['beginInset', 'endInset'],
    ['beginViewModel', 'endViewModel'],
  ]) {
    before(begins, () => {
      views += 1;
      view = views;
      eyes.set(view, eye);
    });
    before(ends, () => (view = 0));
  }
  before('beginPlanarReflection', () => (aside += 1));
  before('endPlanarReflection', () => (aside = Math.max(0, aside - 1)));
  for (const name of ['bakeReflectionProbe', 'bakeProbe', 'bakeProbeGrid', 'captureScene'])
    within(name);
  for (const name of ['drawShadowCasters', 'updatePointShadows', 'drawReflection']) within(name);

  wrap('endFrame', (call, args) => {
    const result = call(...args);
    if (!recording) return result;
    recording = false;
    /* A loading screen has nothing to look at, unless it is this frame that was asked about. */
    if (draws.length === 0 && waiting.length === 0) return result;
    wanted = false;
    const found = findCoincident(draws, eyes, { tolerance, minArea, maxTriangles });
    draws = [];
    found.findings = found.findings.filter((finding) => !isAllowed(finding));
    for (const finding of found.findings) {
      const key = `${finding.a.number}:${finding.b.number}`;
      if (said.has(key)) continue;
      said.add(key);
      report(finding);
    }
    const asked = waiting;
    waiting = [];
    for (const answer of asked) answer(found);
    return result;
  });

  const isAllowed = ({ a, b }) =>
    allowed.some(([one, other]) => {
      const is = (draw, want) =>
        want === '*' || want === draw.label || (typeof want === 'object' && want === draw.mesh);
      return (is(a, one) && is(b, other)) || (is(a, other) && is(b, one));
    });

  return {
    /** Look at the next frame, and answer with everything in it, whether it was said before or not. */
    look: () => new Promise((answer) => waiting.push(answer)),
    /** A pair that is meant: two labels, `'*'` for any mesh, or the handles themselves. */
    allow: (one, other) => {
      const meant = (it) => (typeof it === 'string' ? it : meshes.get(it));
      allowed.push([meant(one), meant(other)]);
    },
  };
}

/** What a person is shown of a draw: its label, or which mesh it is and where that was made. */
function nameOf({ mesh, instance }) {
  const which = instance === null ? '' : ` (instance ${instance})`;
  if (mesh.label !== null) return `"${mesh.label}"${which}`;
  const from = mesh.from === '' ? '' : `, made at ${mesh.from}`;
  return `mesh ${mesh.number}${which} of ${mesh.indices.length / 3} triangles${from}`;
}

/** The first line of the stack that is the game's and not the engine's, as `file:line`. */
function callSite() {
  const lines = (new Error().stack ?? '').split('\n').slice(1);
  for (const line of lines) {
    if (/surfaces\.mjs|driftengine-surfaces|@driftengine|\/packages\/\w+\/src\//.test(line))
      continue;
    const found = /((?:https?|file):\/\/[^\s)]+?)(?:\?[^\s:)]*)?:(\d+):\d+\)?$/.exec(line.trim());
    if (found !== null) return `${found[1].replace(/^\w+:\/\/[^/]*\//, '')}:${found[2]}`;
  }
  return '';
}

function joinedData(data) {
  if (data.length === 1) return data[0];
  const positions = new Float32Array(data.reduce((sum, one) => sum + one.positions.length, 0));
  const indices = new Uint32Array(data.reduce((sum, one) => sum + one.indices.length, 0));
  let vertex = 0;
  let index = 0;
  for (const one of data) {
    positions.set(one.positions, vertex * 3);
    for (let i = 0; i < one.indices.length; i += 1) indices[index + i] = one.indices[i] + vertex;
    vertex += one.positions.length / 3;
    index += one.indices.length;
  }
  return { positions, indices };
}

/**
 * The coincident surfaces among `draws`, the largest overlap first, one finding for two meshes however
 * many times they meet.
 *
 * Every triangle facing the eye goes into a grid whose cells are its own size, one grid for each size
 * there is, and is tested against what faces its way in its cells there and in every coarser grid. So a floor
 * of two triangles and a statue of a million cost what they are, and each pair is met once.
 */
export function findCoincident(draws, eyes, { tolerance, minArea, maxTriangles }) {
  const triangles = trianglesOf(draws, eyes, maxTriangles);
  const { count, corners, planes, owner } = triangles;
  const pairs = new Map();
  const grid = gridOf(count, corners, planes, tolerance);
  const clip = { polygon: new Float64Array(32), spare: new Float64Array(32) };

  grid.eachPair((one, other) => {
    const a = draws[owner[one]];
    const b = draws[owner[other]];
    if (a.view !== b.view || a.layer !== b.layer) return;
    const p = one * 4;
    const q = other * 4;
    const facing =
      planes[p] * planes[q] + planes[p + 1] * planes[q + 1] + planes[p + 2] * planes[q + 2];
    if (facing < ONE_PLANE) return;
    if (!near(corners, planes, one, other, tolerance)) return;
    const overlap = overlapOf(corners, planes, one, other, tolerance, clip);
    if (overlap === null) return;
    const [first, second] = a.order <= b.order ? [a, b] : [b, a];
    const key = first.order * draws.length + second.order;
    const pair = pairs.get(key);
    if (pair === undefined) {
      pairs.set(key, { first, second, area: overlap.area, largest: overlap.area, at: overlap.at });
    } else {
      pair.area += overlap.area;
      if (overlap.area > pair.largest) {
        pair.largest = overlap.area;
        pair.at = overlap.at;
      }
    }
  });

  /* A fence of forty rails on forty posts is one mistake, told once. */
  const kinds = new Map();
  for (const pair of pairs.values()) {
    if (pair.area < minArea) continue;
    const [low, high] = [pair.first.mesh.number, pair.second.mesh.number].sort((x, y) => x - y);
    const kind = kinds.get(`${low}:${high}`);
    if (kind === undefined) kinds.set(`${low}:${high}`, { ...pair, times: 1 });
    else {
      const times = kind.times + 1;
      Object.assign(kind, pair.area > kind.area ? pair : {}, { times });
    }
  }
  const findings = [...kinds.values()]
    .sort((x, y) => y.area - x.area)
    .map(({ first, second, area, at, times }) => {
      const within = first === second;
      const where = at.map((value) => Number(value.toFixed(3)));
      const who = within
        ? `${nameOf(first)} has surfaces of its own that lie`
        : `${nameOf(first)} and ${nameOf(second)} have surfaces that lie`;
      const more = times === 1 ? '' : ` The same two meet like this ${times} times in the frame.`;
      const fix = within
        ? 'Separate them, or leave one of them out of the mesh.'
        : 'Give one a higher depthLayer, or separate them.';
      return {
        a: {
          label: first.mesh.label,
          number: first.mesh.number,
          mesh: first.mesh,
          name: nameOf(first),
        },
        b: {
          label: second.mesh.label,
          number: second.mesh.number,
          mesh: second.mesh,
          name: nameOf(second),
        },
        position: where,
        area,
        depthLayer: first.layer,
        times,
        message:
          `${who} in one plane, facing the same way, over ${area.toFixed(area < 1 ? 3 : 1)} square ` +
          `units near (${where.join(', ')}), so which is seen is decided by rounding and flickers.${more} ${fix}`,
      };
    });
  return { findings, triangles: count, unseen: triangles.unseen };
}

/** Every triangle of `draws` that faces its view's eye, in the world. */
function trianglesOf(draws, eyes, most) {
  let total = 0;
  for (const { mesh } of draws) total += mesh.indices.length / 3;
  const room = Math.min(total, most);
  const corners = new Float64Array(room * 9);
  const planes = new Float64Array(room * 4);
  const owner = new Uint32Array(room);
  let count = 0;
  let seen = 0;
  let world = new Float64Array(0);
  for (let d = 0; d < draws.length && count < room; d += 1) {
    const { mesh, model, view } = draws[d];
    const { positions, indices } = mesh;
    const eye = eyes.get(view) ?? null;
    if (world.length < positions.length) world = new Float64Array(positions.length);
    for (let v = 0; v + 2 < positions.length; v += 3) {
      const x = positions[v];
      const y = positions[v + 1];
      const z = positions[v + 2];
      world[v] = model[0] * x + model[4] * y + model[8] * z + model[12];
      world[v + 1] = model[1] * x + model[5] * y + model[9] * z + model[13];
      world[v + 2] = model[2] * x + model[6] * y + model[10] * z + model[14];
    }
    for (let i = 0; i + 2 < indices.length && count < room; i += 3) {
      seen += 1;
      const at = count * 9;
      for (let c = 0; c < 3; c += 1) {
        const v = indices[i + c] * 3;
        corners[at + c * 3] = world[v];
        corners[at + c * 3 + 1] = world[v + 1];
        corners[at + c * 3 + 2] = world[v + 2];
      }
      const ux = corners[at + 3] - corners[at];
      const uy = corners[at + 4] - corners[at + 1];
      const uz = corners[at + 5] - corners[at + 2];
      const vx = corners[at + 6] - corners[at];
      const vy = corners[at + 7] - corners[at + 1];
      const vz = corners[at + 8] - corners[at + 2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const length = Math.hypot(nx, ny, nz);
      if (!(length > 1e-12)) continue;
      const offset = (nx * corners[at] + ny * corners[at + 1] + nz * corners[at + 2]) / length;
      if (eye !== null && (nx * eye[0] + ny * eye[1] + nz * eye[2]) / length <= offset) continue;
      const p = count * 4;
      planes[p] = nx / length;
      planes[p + 1] = ny / length;
      planes[p + 2] = nz / length;
      planes[p + 3] = offset;
      owner[count] = d;
      count += 1;
    }
  }
  return { count, corners, planes, owner, unseen: total - seen };
}

/** Whether any part of `other` is within `tolerance` of `one`'s plane. */
function near(corners, planes, one, other, tolerance) {
  const p = one * 4;
  let least = Infinity;
  let most = -Infinity;
  for (let c = 0; c < 3; c += 1) {
    const at = other * 9 + c * 3;
    const away =
      planes[p] * corners[at] +
      planes[p + 1] * corners[at + 1] +
      planes[p + 2] * corners[at + 2] -
      planes[p + 3];
    least = Math.min(least, away);
    most = Math.max(most, away);
  }
  return least <= tolerance && most >= -tolerance;
}

/**
 * The area two triangles share, seen along the axis their plane faces most, and its middle; null where
 * they share none, or where the planes have drawn apart by more than `tolerance` over it.
 */
function overlapOf(corners, planes, one, other, tolerance, clip) {
  const p = one * 4;
  const size = [Math.abs(planes[p]), Math.abs(planes[p + 1]), Math.abs(planes[p + 2])];
  const drop = size[0] > size[1] && size[0] > size[2] ? 0 : size[1] > size[2] ? 1 : 2;
  const u = (drop + 1) % 3;
  const v = (drop + 2) % 3;
  let { polygon, spare } = clip;
  let sides = 3;
  for (let c = 0; c < 3; c += 1) {
    polygon[c * 2] = corners[one * 9 + c * 3 + u];
    polygon[c * 2 + 1] = corners[one * 9 + c * 3 + v];
  }
  const corner = (c, axis) => corners[other * 9 + (c % 3) * 3 + axis];
  const turn =
    (corner(1, u) - corner(0, u)) * (corner(2, v) - corner(0, v)) -
    (corner(1, v) - corner(0, v)) * (corner(2, u) - corner(0, u));
  for (let c = 0; c < 3 && sides > 0; c += 1) {
    const ax = corner(c, u);
    const ay = corner(c, v);
    const bx = corner(c + 1, u);
    const by = corner(c + 1, v);
    const inside = (k) =>
      ((bx - ax) * (polygon[k * 2 + 1] - ay) - (by - ay) * (polygon[k * 2] - ax)) * Math.sign(turn);
    let kept = 0;
    for (let k = 0; k < sides; k += 1) {
      const next = (k + 1) % sides;
      const here = inside(k);
      const there = inside(next);
      if (here >= 0) {
        spare[kept * 2] = polygon[k * 2];
        spare[kept * 2 + 1] = polygon[k * 2 + 1];
        kept += 1;
      }
      if (here > 0 !== there > 0 && here !== there) {
        const t = here / (here - there);
        spare[kept * 2] = polygon[k * 2] + (polygon[next * 2] - polygon[k * 2]) * t;
        spare[kept * 2 + 1] = polygon[k * 2 + 1] + (polygon[next * 2 + 1] - polygon[k * 2 + 1]) * t;
        kept += 1;
      }
    }
    [polygon, spare] = [spare, polygon];
    sides = kept;
  }
  if (sides < 3) return null;

  /* The height of each plane over a corner of what they share, along the axis left out. */
  const heightOn = (which, x, y) => {
    const q = which * 4;
    return (planes[q + 3] - planes[q + u] * x - planes[q + v] * y) / planes[q + drop];
  };
  let twice = 0;
  let mx = 0;
  let my = 0;
  for (let k = 0; k < sides; k += 1) {
    const x = polygon[k * 2];
    const y = polygon[k * 2 + 1];
    const next = (k + 1) % sides;
    const cross = x * polygon[next * 2 + 1] - polygon[next * 2] * y;
    twice += cross;
    mx += x;
    my += y;
    /* Along the axis, and then square to the plane. */
    if (Math.abs(heightOn(one, x, y) - heightOn(other, x, y)) * size[drop] > tolerance) return null;
  }
  const area = Math.abs(twice) / 2 / size[drop];
  if (!(area > 1e-9)) return null;
  mx /= sides;
  my /= sides;
  const at = [0, 0, 0];
  at[u] = mx;
  at[v] = my;
  at[drop] = heightOn(one, mx, my);
  return { area, at };
}

/** Steps a side the directions a surface may face are sorted into, and the kinds of cell that makes. */
const FACINGS = 8;
const KINDS = (FACINGS + 1) ** 3;
/** The most one part of a normal differs between two that `ONE_PLANE` takes for one, and a little over. */
const TURN = 0.0448;
/** The smallest and the largest cell there can be, as powers of two. */
const LEVELS = [-40, 40];

/**
 * The triangles in cells their own size, and a walk over every two that share one and face alike.
 *
 * A cell is a place, a size and a direction: a car's bodywork has thousands of triangles in every hand's
 * breadth of it, nearly all facing some other way, and meeting them all was most of the work.
 */
function gridOf(count, corners, planes, tolerance) {
  const low = new Float64Array(count * 3);
  const high = new Float64Array(count * 3);
  const level = new Int8Array(count);
  const present = new Uint8Array((LEVELS[1] - LEVELS[0] + 1) * KINDS);
  const levels = new Set();
  /*
   * A hair each way, so two planes a tolerance apart across a cell's wall still meet. **And no cell so
   * small that the hair is wide of it**: a bolt's threads are a hundredth of a millimetre a side, and one
   * such triangle was looked for in a cube of a thousand cells each way.
   */
  const pad = tolerance * 1.01;
  const smallest = Math.max(LEVELS[0], Math.ceil(Math.log2(pad * 8)));
  for (let t = 0; t < count; t += 1) {
    let extent = 0;
    for (let axis = 0; axis < 3; axis += 1) {
      const a = corners[t * 9 + axis];
      const b = corners[t * 9 + 3 + axis];
      const c = corners[t * 9 + 6 + axis];
      low[t * 3 + axis] = Math.min(a, b, c);
      high[t * 3 + axis] = Math.max(a, b, c);
      extent = Math.max(extent, high[t * 3 + axis] - low[t * 3 + axis]);
    }
    level[t] = Math.max(smallest, Math.min(LEVELS[1], Math.ceil(Math.log2(extent))));
    levels.add(level[t]);
  }
  const bits = Math.max(10, Math.min(22, Math.ceil(Math.log2(count + 1)) + 1));
  const heads = new Int32Array(1 << bits).fill(-1);
  const hash = (kind, x, y, z) =>
    (Math.imul(x, 73856093) ^
      Math.imul(y, 19349663) ^
      Math.imul(z, 83492791) ^
      Math.imul(kind, 2654435761)) >>>
    (32 - bits);
  /* The step a part of a normal is in, and what cells of one size and one direction are called. */
  const step = (part) => Math.floor((Math.max(-1, Math.min(1, part)) + 1) * 0.5 * FACINGS);
  const kindOf = (k, x, y, z) =>
    ((k - LEVELS[0]) * KINDS + x * (FACINGS + 1) ** 2 + y * (FACINGS + 1) + z) | 0;

  /* A triangle's cell is no smaller than it is, so it is in two a side at most: eight in all. */
  let room = count * 2;
  let held = {
    what: new Int32Array(room),
    next: new Int32Array(room),
    cell: new Int32Array(room * 4),
  };
  let entries = 0;
  const eachCell = (t, k, act) => {
    const size = 2 ** k;
    const at = t * 3;
    const lastX = Math.floor((high[at] + pad) / size);
    const lastY = Math.floor((high[at + 1] + pad) / size);
    const lastZ = Math.floor((high[at + 2] + pad) / size);
    for (let x = Math.floor((low[at] - pad) / size); x <= lastX; x += 1) {
      for (let y = Math.floor((low[at + 1] - pad) / size); y <= lastY; y += 1) {
        for (let z = Math.floor((low[at + 2] - pad) / size); z <= lastZ; z += 1) act(x, y, z);
      }
    }
  };
  const grow = () => {
    room *= 2;
    const grown = {
      what: new Int32Array(room),
      next: new Int32Array(room),
      cell: new Int32Array(room * 4),
    };
    for (const key of ['what', 'next', 'cell']) grown[key].set(held[key]);
    held = grown;
  };
  for (let t = 0; t < count; t += 1) {
    const p = t * 4;
    const kind = kindOf(level[t], step(planes[p]), step(planes[p + 1]), step(planes[p + 2]));
    present[kind] = 1;
    eachCell(t, level[t], (x, y, z) => {
      if (entries === room) grow();
      const slot = hash(kind, x, y, z);
      held.what[entries] = t;
      held.next[entries] = heads[slot];
      const c = entries * 4;
      held.cell[c] = x;
      held.cell[c + 1] = y;
      held.cell[c + 2] = z;
      held.cell[c + 3] = kind;
      heads[slot] = entries;
      entries += 1;
    });
  }
  const sizes = [...levels].sort((a, b) => a - b);
  /* The last one each triangle was tried against, so two that share several cells are met once. */
  const met = new Int32Array(count).fill(-1);
  const { what, next, cell } = held;

  /** Every triangle in the cells `t` is in, of one size and one direction. */
  const meet = (t, k, kind, act) => {
    const own = k === level[t];
    eachCell(t, k, (x, y, z) => {
      for (let e = heads[hash(kind, x, y, z)]; e !== -1; e = next[e]) {
        const other = what[e];
        if ((own && other >= t) || met[other] === t) continue;
        const c = e * 4;
        if (cell[c + 3] !== kind || cell[c] !== x || cell[c + 1] !== y || cell[c + 2] !== z) {
          continue;
        }
        met[other] = t;
        act(t, other);
      }
    });
  };
  return {
    eachPair(act) {
      for (let t = 0; t < count; t += 1) {
        const p = t * 4;
        const [x0, x1] = [step(planes[p] - TURN), step(planes[p] + TURN)];
        const [y0, y1] = [step(planes[p + 1] - TURN), step(planes[p + 1] + TURN)];
        const [z0, z1] = [step(planes[p + 2] - TURN), step(planes[p + 2] + TURN)];
        for (const k of sizes) {
          if (k < level[t]) continue;
          for (let x = x0; x <= x1; x += 1) {
            for (let y = y0; y <= y1; y += 1) {
              for (let z = z0; z <= z1; z += 1) {
                const kind = kindOf(k, x, y, z);
                if (present[kind] === 1) meet(t, k, kind, act);
              }
            }
          }
        }
      }
    },
  };
}
