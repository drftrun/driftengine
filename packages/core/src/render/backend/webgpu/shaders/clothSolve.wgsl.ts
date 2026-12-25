/**
 * The skinned cloth's solver on the device, in WGSL, hand-authored under the compute exception
 * `AGENTS.md` records (2026-08-24): a compute shader has no WebGL2 twin to generate from, and
 * `npm run wgsl` neither writes nor polices this file.
 *
 * **Written to be read beside `@driftengine/physics`' `skinnedClothSolve.ts` and `clothLimits.ts`**:
 * each kernel there is an entry point here, one invocation a particle or a constraint, and the loop
 * over a batch is the dispatch. `clothPose.ts`' `skinParticles` is `pose`. The order of a step —
 * begin, then per substep the limbs, predict, the batches, a garment kept out of itself and from turning inside out, the limits, finish; then the blend — is
 * `gpuClothSet.ts`', taken from the same `ClothControl` the CPU solver is driven by.
 *
 * **Where it differs, it says so.** Single precision throughout, where the CPU rounds to single
 * only on a store. And the bending angle is `atan2(|n1 × n2|, n1 · n2)` rather than `acos(n1 · n2)`
 * with its sine from `sqrt(1 − d²)`: the same function, but a garment spends its life near flat,
 * where `d` is near −1 and `1 − d²` in single precision is rounding — a sine of a few ten-thousandths
 * out of nothing, and a fold pushed by it. The cross product's length is exact there.
 *
 * **How far the two solvers part, measured** (`demo/dev/skinnedCloth.html?parity=1`, RX 9070 XT):
 * a cape hanging in still air agrees to 0.016 mm after 150 frames. With tethers, backstops and a
 * gusting wind it parts by up to 11 mm — and the CPU solver against itself, nudged a tenth of a
 * micrometre a frame, parts by 9 mm at the same frame, and by as much as the device at every
 * checkpoint from the sixtieth on. Contact, buckling and gusts carry a rounding difference that
 * far; the device adds rounding and nothing else. Dropping one multiplier reset parts them by
 * 67 mm, which is the instrument seeing a real difference.
 *
 * **Every particle's state in a few buffers of sections**, because WebGPU grants eight storage
 * buffers to a stage: `state` is the positions, the substep's start, the velocities, the step's
 * start, where skinning had each particle as the step began and as it ended, how far one is to be pushed, what the body
 * is moved from over the substeps (`clothMotion.ts`), and past the particles where each limb is; `pose` the two skinned poses a step interpolates between and the latest skinned normals;
 * `statics` everything per particle that never changes. A section's offset is a multiple of the
 * particle count, which the constants carry — so no offset is a uniform to keep in step.
 *
 * **One dispatch serves every garment of a set** (`clothSetPack.ts`): the particles, constraints,
 * joints and colliders of all of them in those buffers, and each garment's numbers — its step's
 * fraction and blend, its damping, gravity and limits — a record of its own in `paces`, at the
 * round's place. A kernel finds its garment from the particle, and returns at once where that
 * garment has nothing to do this round: a garment that took fewer steps, or one settling alone after
 * a reset, sits the round out while the rest of the set runs it.
 */
export const CLOTH_WORKGROUP = 64;

export const CLOTH_SOLVE_WGSL = /* wgsl */ `
/* The set's: every garment's particles, records, skin matrices and colliders, and the step length
   they all share. */
struct Constants {
  count: u32,
  distances: u32,
  bendings: u32,
  joints: u32,
  colliders: u32,
  /* Particles that are kept out of another piece of their garment, and where in constraints those records and the
     triangles they are kept out of begin, in words. */
  asks: u32,
  asksAt: u32,
  cornersAt: u32,
  h: f32,
  invH: f32,
  invH2: f32,
  /* Where in constraints each particle's neighbours begin that say how much it is squeezed, in words, or 0 for none. */
  strainAt: u32,
  /* Where each particle's first triangle that does not turn inside out is told, one more than there are particles, and then those. */
  uprightAt: u32,
  garments: u32,
  pad0: u32,
  pad1: u32,
}

/* Where this dispatch's round of records starts in paces, at a dynamic offset. */
struct Round {
  at: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
}

/* One garment's numbers for one round: its step's, and its own that never change. */
struct Pace {
  fraction: f32,
  blend: f32,
  alpha: f32,
  carry: u32,
  /* Where the pose a step starts from and the one it moves toward sit in pose, in floats. */
  fromAt: u32,
  toAt: u32,
  /* 0 where the garment sits this round out. Not active, which WGSL reserves. */
  live: u32,
  /* 1 a max distance, 2 a backstop, 4 a frontstop, 8 is kept out of itself, 16 does not turn inside out: which limits the garment has at all. */
  limits: u32,
  /* The character's turn since the last step, by columns; origin.w is the share carried, and the columns' last that share as a quaternion's first three. */
  turn0: vec4<f32>,
  turn1: vec4<f32>,
  turn2: vec4<f32>,
  origin: vec4<f32>,
  /* shift.w: how much of the way from the last pose falls in this step, 0 where no pose came. */
  shift: vec4<f32>,
  /* The frame's wind: one wind, sampled once a frame, so a step's rather than the set-up's. */
  wind: vec4<f32>,
  colliderBase: u32,
  colliders: u32,
  width: u32,
  /* The garment's pull as a substep's stiffness, pull · h²: a particle weighted w keeps
     1 / (1 + w · pullStep) of its offset from its skinned position. */
  pullStep: f32,
  keep: f32,
  dragKeep: f32,
  maxDistanceScale: f32,
  margin: f32,
  gravity: vec4<f32>,
}

/* One colour of one kind of constraint across the set, at a dynamic offset; first resets the
   multipliers. Publishing reads one garment's particles as begin to end, and first is the garment. What goes by where
   the body is reads which substep it is as begin, from 1, and of how many as end. */
struct Batch {
  begin: u32,
  end: u32,
  first: u32,
  pad: u32,
}

@group(0) @binding(0) var<uniform> c: Constants;
@group(0) @binding(1) var<uniform> round: Round;
@group(0) @binding(2) var<uniform> batch: Batch;
@group(0) @binding(3) var<storage, read_write> state: array<f32>;
@group(0) @binding(4) var<storage, read_write> pose: array<f32>;
@group(0) @binding(5) var<storage, read> statics: array<f32>;
@group(0) @binding(6) var<storage, read> constraints: array<u32>;
@group(0) @binding(7) var<storage, read_write> lambda: array<f32>;
@group(0) @binding(8) var<storage, read> frame: array<f32>;
@group(0) @binding(9) var<storage, read> paces: array<Pace>;

/* The record of particle i's garment this round: which garment a particle is, in statics. */
fn paceAt(i: u32) -> u32 {
  return round.at + u32(statics[30u * c.count + i]);
}

fn stateAt(section: u32, i: u32) -> u32 {
  return section * 3u * c.count + i * 3u;
}

fn load(at: u32) -> vec3<f32> {
  return vec3<f32>(state[at], state[at + 1u], state[at + 2u]);
}

fn store(at: u32, v: vec3<f32>) {
  state[at] = v.x;
  state[at + 1u] = v.y;
  state[at + 2u] = v.z;
}

fn poseOf(at: u32) -> vec3<f32> {
  return vec3<f32>(pose[at], pose[at + 1u], pose[at + 2u]);
}

/* Sections of state. */
const POSITION = 0u;
const PREVIOUS = 1u;
const VELOCITY = 2u;
const START = 3u;
const SKIN_START = 4u;
const SKIN_END = 5u;
/* How far a particle is to be moved out of the rest of its garment, by clothApart, until clothLimit moves it. */
const PUSH = 6u;
/* Where skinning had a particle as the step began and which way it faced, carried as the cloth is; and that as the step ends. */
const SKIN_FROM = 7u;
const NORMAL_FROM = 8u;
const NORMAL_END = 9u;
/* How far a particle is to be moved for its triangles not to turn inside out, by clothUpright. */
const TURN = 10u;
const SECTIONS = 11u;

/* A limb past the particles: two ends in this substep, the same as the step began, and how a box is turned at each. */
fn limbAt(k: u32) -> u32 {
  return SECTIONS * 3u * c.count + k * 20u;
}

/* How far through the step this substep is, to 1. */
fn along() -> f32 {
  return f32(batch.begin) / f32(batch.end);
}

fn inverseMass(i: u32) -> f32 {
  return statics[i];
}

/* Where skinning puts particle i, fraction of the way from the last pose to the latest. */
fn skinnedAt(i: u32, g: u32) -> vec3<f32> {
  let a = poseOf(paces[g].fromAt + i * 3u);
  let b = poseOf(paces[g].toAt + i * 3u);
  return a + (b - a) * paces[g].fraction;
}

/* ClothMotion.at: where skinning has particle i in this substep, and which way it faces there. */
fn skinNow(i: u32) -> vec3<f32> {
  return mix(load(stateAt(SKIN_FROM, i)), load(stateAt(SKIN_END, i)), along());
}

fn normalNow(i: u32) -> vec3<f32> {
  let n = mix(load(stateAt(NORMAL_FROM, i)), load(stateAt(NORMAL_END, i)), along());
  let long = length(n);
  return select(n, n / long, long >= 1e-6);
}

/* carryPlace and carryWay: a place and a direction as the cloth is carried. */
fn carriedWay(v: vec3<f32>, g: u32) -> vec3<f32> {
  let turn = mat3x3<f32>(paces[g].turn0.xyz, paces[g].turn1.xyz, paces[g].turn2.xyz);
  return v + (turn * v - v) * paces[g].origin.w;
}

fn carriedPlace(p: vec3<f32>, g: u32) -> vec3<f32> {
  let x = p - paces[g].origin.xyz;
  return p + carriedWay(x, g) - x + paces[g].shift.xyz;
}

fn skinMatrix(j: u32) -> mat4x4<f32> {
  let at = j * 16u;
  return mat4x4<f32>(
    vec4<f32>(frame[at], frame[at + 1u], frame[at + 2u], frame[at + 3u]),
    vec4<f32>(frame[at + 4u], frame[at + 5u], frame[at + 6u], frame[at + 7u]),
    vec4<f32>(frame[at + 8u], frame[at + 9u], frame[at + 10u], frame[at + 11u]),
    vec4<f32>(frame[at + 12u], frame[at + 13u], frame[at + 14u], frame[at + 15u]));
}

/* skinParticles: each particle's skinned position and normal by up to eight influences. */
@compute @workgroup_size(64)
fn clothPose(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= c.count) {
    return;
  }
  let g = paceAt(i);
  if (paces[g].live == 0u) {
    return;
  }
  let n = c.count;
  let restAt = 7u * n + i * 3u;
  let normalAt = 10u * n + i * 3u;
  let x = vec4<f32>(statics[restAt], statics[restAt + 1u], statics[restAt + 2u], 1.0);
  let q0 = vec3<f32>(statics[normalAt], statics[normalAt + 1u], statics[normalAt + 2u]);
  var p = vec3<f32>(0.0);
  var q = vec3<f32>(0.0);
  for (var half = 0u; half < 2u; half++) {
    for (var k = 0u; k < 4u; k++) {
      let at = 13u * n + i * 16u + half * 8u;
      let w = statics[at + 4u + k];
      if (w == 0.0) {
        continue;
      }
      let m = skinMatrix(u32(statics[at + k]));
      p += w * (m * x).xyz;
      q += w * (mat3x3<f32>(m[0].xyz, m[1].xyz, m[2].xyz) * q0);
    }
  }
  let to = paces[g].toAt + i * 3u;
  pose[to] = p.x;
  pose[to + 1u] = p.y;
  pose[to + 2u] = p.z;
  let len = sqrt(dot(q, q));
  let inv = select(0.0, 1.0 / len, len > 1e-12);
  let normal = 6u * n + i * 3u;
  pose[normal] = q.x * inv;
  pose[normal + 1u] = q.y * inv;
  pose[normal + 2u] = q.z * inv;
}

/* SkinnedCloth.rest: every particle at the latest skinned position, at rest. */
@compute @workgroup_size(64)
fn clothRest(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= c.count) {
    return;
  }
  let g = paceAt(i);
  if (paces[g].live == 0u) {
    return;
  }
  let p = poseOf(paces[g].toAt + i * 3u);
  store(stateAt(POSITION, i), p);
  store(stateAt(START, i), p);
  store(stateAt(SKIN_START, i), p);
  store(stateAt(SKIN_END, i), p);
  store(stateAt(NORMAL_END, i), poseOf(6u * c.count + i * 3u));
  store(stateAt(VELOCITY, i), vec3<f32>(0.0));
}

/* The step's start: the step start kept, where the body goes from and to in it, and a free particle carried. */
@compute @workgroup_size(64)
fn clothBegin(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= c.count) {
    return;
  }
  let g = paceAt(i);
  if (paces[g].live == 0u) {
    return;
  }
  let at = stateAt(POSITION, i);
  let p = load(at);
  store(stateAt(START, i), p);
  let was = load(stateAt(SKIN_END, i));
  let faced = load(stateAt(NORMAL_END, i));
  store(stateAt(SKIN_START, i), was);
  store(stateAt(SKIN_END, i), skinnedAt(i, g));
  store(stateAt(NORMAL_END, i), poseOf(6u * c.count + i * 3u));
  if (paces[g].carry == 0u) {
    store(stateAt(SKIN_FROM, i), was);
    store(stateAt(NORMAL_FROM, i), faced);
    return;
  }
  /* The share of the character's turn about its old origin, and of its move. */
  store(stateAt(SKIN_FROM, i), carriedPlace(was, g));
  store(stateAt(NORMAL_FROM, i), carriedWay(faced, g));
  if (inverseMass(i) == 0.0) {
    return;
  }
  store(at, carriedPlace(p, g));
  let vAt = stateAt(VELOCITY, i);
  store(vAt, carriedWay(load(vAt), g));
}

/* ClothMotion for the limbs: where each collider is in this substep and was as the step began, from where the last steps left it. */
@compute @workgroup_size(64)
fn clothLimbs(@builtin(global_invocation_id) id: vec3<u32>) {
  let k = id.x;
  if (k >= c.colliders) {
    return;
  }
  var g = round.at;
  for (var j = 0u; j < c.garments; j++) {
    let first = paces[round.at + j].colliderBase;
    if (k >= first && k < first + paces[round.at + j].colliders) {
      g = round.at + j;
    }
  }
  if (paces[g].live == 0u) {
    return;
  }
  let ends = c.joints * 16u;
  let r0 = frame[ends + c.colliders * 6u + k * 2u];
  let past = ends + c.colliders * 8u;
  let share = paces[g].shift.w;
  let ended = select(1.0, paces[g].fraction, share > 0.0);
  let began = select(1.0, max(0.0, paces[g].fraction - share), share > 0.0);
  let carries = paces[g].carry != 0u;
  let at = limbAt(k);
  for (var e = 0u; e < 2u; e++) {
    let a = past + k * 6u + e * 3u;
    let b = ends + k * 6u + e * 3u;
    let last = vec3<f32>(frame[a], frame[a + 1u], frame[a + 2u]);
    let latest = vec3<f32>(frame[b], frame[b + 1u], frame[b + 2u]);
    var start = mix(last, latest, began);
    if (carries) {
      /* A ball and a limb have a second end, a plane faces some way, and a box is as wide as it was. */
      if (e == 0u || r0 >= 0.0) {
        start = carriedPlace(start, g);
      } else if (r0 == -1.0) {
        start = carriedWay(start, g);
      }
    }
    store(at + e * 3u, mix(start, mix(last, latest, ended), along()));
    store(at + 6u + e * 3u, start);
  }
  if (r0 != -2.0) {
    return;
  }
  let turn = past + c.colliders * 7u + k * 4u;
  let was = turn + c.colliders * 4u;
  let latest = vec4<f32>(frame[turn], frame[turn + 1u], frame[turn + 2u], frame[turn + 3u]);
  let last = vec4<f32>(frame[was], frame[was + 1u], frame[was + 2u], frame[was + 3u]);
  var start = mixTurns(last, latest, began);
  if (carries) {
    let q = vec3<f32>(paces[g].turn0.w, paces[g].turn1.w, paces[g].turn2.w);
    let w = sqrt(max(0.0, 1.0 - dot(q, q)));
    start = vec4<f32>(w * start.xyz + start.w * q + cross(q, start.xyz), w * start.w - dot(q, start.xyz));
  }
  let now = mixTurns(start, mixTurns(last, latest, ended), along());
  for (var i = 0u; i < 4u; i++) {
    state[at + 12u + i] = now[i];
    state[at + 16u + i] = start[i];
  }
}

/* From one turn to another, the short way round. */
fn mixTurns(a: vec4<f32>, b: vec4<f32>, t: f32) -> vec4<f32> {
  return normalize(a * (1.0 - t) + b * select(t, -t, dot(a, b) < 0.0));
}

/* predictParticles, and a kinematic one placed where skinning has it in this substep. */
@compute @workgroup_size(64)
fn clothPredict(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= c.count) {
    return;
  }
  let g = paceAt(i);
  if (paces[g].live == 0u) {
    return;
  }
  let at = stateAt(POSITION, i);
  let p = load(at);
  store(stateAt(PREVIOUS, i), p);
  if (inverseMass(i) == 0.0) {
    store(at, skinNow(i));
    return;
  }
  let vAt = stateAt(VELOCITY, i);
  let air = paces[g].wind.xyz;
  let v = air + (load(vAt) * paces[g].keep - air) * paces[g].dragKeep + paces[g].gravity.xyz * c.h;
  store(vAt, v);
  store(at, p + v * c.h);
}

/* solveDistanceBatch: one invocation a constraint of the batch, constraints sorted by batch. */
@compute @workgroup_size(64)
fn clothDistance(@builtin(global_invocation_id) id: vec3<u32>) {
  let k = batch.begin + id.x;
  if (k >= batch.end) {
    return;
  }
  let a = constraints[k * 4u];
  let b = constraints[k * 4u + 1u];
  /* A garment sitting the round out solves nothing, and its next step's first pass resets. */
  if (paces[paceAt(a)].live == 0u) {
    return;
  }
  /* The first pass of a substep starts the multiplier at nothing, as the CPU's fill(0) does —
     written before any early return, so a skipped constraint does not carry the last one. */
  if (batch.first == 1u) {
    lambda[k] = 0.0;
  }
  let wa = inverseMass(a);
  let wb = inverseMass(b);
  let w = wa + wb;
  if (w == 0.0) {
    return;
  }
  let aAt = stateAt(POSITION, a);
  let bAt = stateAt(POSITION, b);
  let d = load(bAt) - load(aAt);
  let len = sqrt(dot(d, d));
  if (len < 1e-9) {
    return;
  }
  let alpha = bitcast<f32>(constraints[k * 4u + 3u]) * c.invH2;
  let old = lambda[k];
  let delta = (-(len - bitcast<f32>(constraints[k * 4u + 2u])) - alpha * old) / (w + alpha);
  lambda[k] = old + delta;
  let s = delta / len;
  /* A pinned particle is shared across a batch, so it is never written, even with itself. */
  if (wa > 0.0) {
    store(aAt, load(aAt) - d * s * wa);
  }
  if (wb > 0.0) {
    store(bAt, load(bAt) + d * s * wb);
  }
}

/* solveBendingBatch, with the angle from atan2 (see the header). */
@compute @workgroup_size(64)
fn clothBending(@builtin(global_invocation_id) id: vec3<u32>) {
  let k = batch.begin + id.x;
  if (k >= batch.end) {
    return;
  }
  let at = c.distances * 4u + k * 6u;
  let slot = c.distances + k;
  if (paces[paceAt(constraints[at])].live == 0u) {
    return;
  }
  if (batch.first == 1u) {
    lambda[slot] = 0.0;
  }
  let ids = vec4<u32>(constraints[at], constraints[at + 1u], constraints[at + 2u], constraints[at + 3u]);
  let w = vec4<f32>(inverseMass(ids.x), inverseMass(ids.y), inverseMass(ids.z), inverseMass(ids.w));
  if (w.x + w.y + w.z + w.w == 0.0) {
    return;
  }
  let origin = load(stateAt(POSITION, ids.x));
  let e = load(stateAt(POSITION, ids.y)) - origin;
  let p3 = load(stateAt(POSITION, ids.z)) - origin;
  let p4 = load(stateAt(POSITION, ids.w)) - origin;
  var n1 = cross(e, p3);
  var n2 = cross(e, p4);
  let l1 = sqrt(dot(n1, n1));
  let l2 = sqrt(dot(n2, n2));
  if (l1 < 1e-12 || l2 < 1e-12) {
    return;
  }
  n1 = n1 / l1;
  n2 = n2 / l2;
  let d = clamp(dot(n1, n2), -1.0, 1.0);
  let sine = sqrt(dot(cross(n1, n2), cross(n1, n2)));
  if (sine < 1e-6) {
    return;
  }
  /* The q vectors: the negative of the derivative of n1 · n2. See solveBendingBatch. */
  let q3 = (cross(e, n2) + cross(n1, e) * d) / l1;
  let q4 = (cross(e, n1) + cross(n2, e) * d) / l2;
  let q2 = -((cross(p3, n2) + cross(n1, p3) * d) / l1 + (cross(p4, n1) + cross(n2, p4) * d) / l2);
  let q1 = -(q2 + q3 + q4);
  var sum = w.x * dot(q1, q1) + w.y * dot(q2, q2) + w.z * dot(q3, q3) + w.w * dot(q4, q4);
  sum = sum / (sine * sine);
  if (sum < 1e-12) {
    return;
  }
  let alpha = bitcast<f32>(constraints[at + 5u]) * c.invH2;
  let old = lambda[slot];
  let angle = atan2(sine, d);
  let delta = (-(angle - bitcast<f32>(constraints[at + 4u])) - alpha * old) / (sum + alpha);
  lambda[slot] = old + delta;
  let scale = delta / sine;
  if (w.x > 0.0) {
    let p = stateAt(POSITION, ids.x);
    store(p, load(p) + w.x * scale * q1);
  }
  if (w.y > 0.0) {
    let p = stateAt(POSITION, ids.y);
    store(p, load(p) + w.y * scale * q2);
  }
  if (w.z > 0.0) {
    let p = stateAt(POSITION, ids.z);
    store(p, load(p) + w.z * scale * q3);
  }
  if (w.w > 0.0) {
    let p = stateAt(POSITION, ids.w);
    store(p, load(p) + w.w * scale * q4);
  }
}

/* solveTethers, one invocation a tether of the batch: a batch holds a particle once. */
@compute @workgroup_size(64)
fn clothTether(@builtin(global_invocation_id) id: vec3<u32>) {
  let k = batch.begin + id.x;
  if (k >= batch.end) {
    return;
  }
  let at = c.distances * 4u + c.bendings * 6u + k * 3u;
  if (paces[paceAt(constraints[at])].live == 0u) {
    return;
  }
  let pAt = stateAt(POSITION, constraints[at]);
  let anchor = load(stateAt(POSITION, constraints[at + 1u]));
  let d = load(pAt) - anchor;
  let dist = sqrt(dot(d, d));
  let reach = bitcast<f32>(constraints[at + 2u]);
  if (dist <= reach || dist < 1e-9) {
    return;
  }
  store(pAt, anchor + d * (reach / dist));
}

/* pushApart, one invocation a particle that is asked: out of the nearest triangle of the other piece, by the side that faces. */
@compute @workgroup_size(64)
fn clothApart(@builtin(global_invocation_id) id: vec3<u32>) {
  let k = id.x;
  if (k >= c.asks) {
    return;
  }
  let ask = c.asksAt + k * 7u;
  let i = constraints[ask];
  if (paces[paceAt(i)].live == 0u) {
    return;
  }
  let own = bitcast<f32>(constraints[ask + 1u]);
  let gap = bitcast<f32>(constraints[ask + 4u]);
  let depth = bitcast<f32>(constraints[ask + 5u]);
  let near = bitcast<f32>(constraints[ask + 6u]);
  let p = load(stateAt(POSITION, i));
  var best = depth + gap;
  var side = 0.0;
  var push = vec3<f32>(0.0);
  for (var t = constraints[ask + 2u]; t < constraints[ask + 3u]; t++) {
    let at = c.cornersAt + t * 5u;
    if (own + bitcast<f32>(constraints[at + 3u]) < near) {
      continue;
    }
    let ids = vec3<u32>(constraints[at], constraints[at + 1u], constraints[at + 2u]);
    let a = load(stateAt(POSITION, ids.x));
    let q = p - a;
    let reach = best + bitcast<f32>(constraints[at + 4u]);
    if (dot(q, q) > reach * reach) {
      continue;
    }
    let ab = load(stateAt(POSITION, ids.y)) - a;
    let ac = load(stateAt(POSITION, ids.z)) - a;
    let o = cross(ab, ac);
    let size = sqrt(dot(o, o));
    if (size < 1e-12) {
      continue;
    }
    let n = o / size;
    let d1 = dot(ab, q);
    let d2 = dot(ac, q);
    let qb = q - ab;
    let d3 = dot(ab, qb);
    let d4 = dot(ac, qb);
    let qc = q - ac;
    let d5 = dot(ab, qc);
    let d6 = dot(ac, qc);
    let vc = d1 * d4 - d3 * d2;
    let vb = d5 * d2 - d1 * d6;
    let va = d3 * d6 - d5 * d4;
    var v = 0.0;
    var w = 0.0;
    if (d1 <= 0.0 && d2 <= 0.0) {
      v = 0.0;
    } else if (d3 >= 0.0 && d4 <= d3) {
      v = 1.0;
    } else if (d6 >= 0.0 && d5 <= d6) {
      w = 1.0;
    } else if (vc <= 0.0 && d1 >= 0.0 && d3 <= 0.0) {
      v = d1 / (d1 - d3);
    } else if (vb <= 0.0 && d2 >= 0.0 && d6 <= 0.0) {
      w = d2 / (d2 - d6);
    } else if (va <= 0.0 && d4 - d3 >= 0.0 && d5 - d6 >= 0.0) {
      w = (d4 - d3) / (d4 - d3 + (d5 - d6));
      v = 1.0 - w;
    } else {
      let whole = 1.0 / (va + vb + vc);
      v = vb * whole;
      w = vc * whole;
    }
    let r = q - ab * v - ac * w;
    let away = sqrt(dot(r, r));
    let over = dot(r, n);
    if (away > best + 1e-6 || (away > best - 1e-6 && abs(over) <= abs(side))) {
      continue;
    }
    best = min(best, away);
    side = over;
    push = vec3<f32>(0.0);
    let isIn = over < 0.0;
    if (isIn) {
      if (-over < away * 0.5 || away > depth) {
        continue;
      }
    } else if (away >= gap) {
      continue;
    }
    let mine = inverseMass(i);
    let its = inverseMass(ids.x) * (1.0 - v - w) + inverseMass(ids.y) * v + inverseMass(ids.z) * w;
    let share = mine / (mine + its);
    if (isIn) {
      push = n * ((away + gap) * share);
    } else if (away < 1e-7) {
      push = n * ((gap - away) * share);
    } else {
      push = r * ((gap - away) / away * share);
    }
  }
  store(stateAt(PUSH, i), push);
}

/* pushUpright, one invocation a particle: by twice the mean of what the triangles it is in ask, of those that would show their inside. */
@compute @workgroup_size(64)
fn clothUpright(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= c.count) {
    return;
  }
  let g = paceAt(i);
  if (paces[g].live == 0u || (paces[g].limits & 16u) == 0u) {
    return;
  }
  let own = inverseMass(i);
  if (own == 0.0) {
    return;
  }
  let p = load(stateAt(POSITION, i));
  let faces = normalNow(i);
  let records = c.uprightAt + c.count + 1u;
  var push = vec3<f32>(0.0);
  var asked = 0.0;
  for (var r = constraints[c.uprightAt + i]; r < constraints[c.uprightAt + i + 1u]; r++) {
    let at = records + r * 3u;
    let j = constraints[at];
    let l = constraints[at + 1u];
    let wants = bitcast<f32>(constraints[at + 2u]);
    var n = faces + normalNow(j) + normalNow(l);
    let long = length(n);
    if (long < 1e-6) {
      continue;
    }
    n = n / long;
    let u = load(stateAt(POSITION, j)) - p;
    let v = load(stateAt(POSITION, l)) - p;
    let short = wants - dot(n, cross(u, v));
    if (short <= 0.0) {
      continue;
    }
    let b = cross(v, n);
    let d = cross(n, u);
    let mine = b + d;
    let all = own * dot(mine, mine) + inverseMass(j) * dot(b, b) + inverseMass(l) * dot(d, d);
    if (all < 1e-12) {
      continue;
    }
    let by = short / all * own;
    let far = by * length(mine);
    /* LEAST a tenth, FARTHEST four of them. */
    let most = 0.4 * sqrt(wants * 10.0);
    push -= mine * select(by, by * most / far, far > most);
    asked += 1.0;
  }
  store(stateAt(TURN, i), push * (2.0 / max(2.0, asked)));
}

/* pushOut: the point onto the sphere's surface if it is inside. A point at the centre stays. */
fn pushOut(p: vec3<f32>, centre: vec3<f32>, radius: f32) -> vec3<f32> {
  let d = p - centre;
  let d2 = dot(d, d);
  if (d2 >= radius * radius || d2 < 1e-18) {
    return p;
  }
  return centre + d * (radius / sqrt(d2));
}

/* turned: v by a quaternion; its xyz the other way is back by it. */
fn turned(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

/* How box k is turned in this substep (was 0), and was as the step began (was 1). */
fn turnOf(k: u32, was: u32) -> vec4<f32> {
  let at = limbAt(k) + 12u + 4u * was;
  return vec4<f32>(state[at], state[at + 1u], state[at + 2u], state[at + 3u]);
}

/* boxOut: out of a box grown larger every way and round at its edges for it, by its nearest side. */
fn boxOut(p: vec3<f32>, middle: vec3<f32>, halves: vec3<f32>, turn: vec4<f32>, grown: f32) -> vec3<f32> {
  let local = turned(vec4<f32>(-turn.xyz, turn.w), p - middle);
  let past = abs(local) - halves;
  let most = max(past.x, max(past.y, past.z));
  if (most >= grown) {
    return p;
  }
  var n = vec3<f32>(0.0);
  var depth = grown - most;
  if (most <= 0.0) {
    if (past.x == most) {
      n.x = 1.0;
    } else if (past.y == most) {
      n.y = 1.0;
    } else {
      n.z = 1.0;
    }
  } else {
    n = max(vec3<f32>(0.0), past);
    let far = length(n);
    if (far >= grown) {
      return p;
    }
    n = n / far;
    depth = grown - far;
  }
  return p + turned(turn, select(n, -n, local < vec3<f32>(0.0))) * depth;
}

/* hold: friction on a particle pressed from p to q out of collider k, t of the way along it. */
fn hold(i: u32, g: u32, k: u32, t: f32, p: vec3<f32>, q: vec3<f32>) -> vec3<f32> {
  let ends = c.joints * 16u;
  let past = ends + c.colliders * 8u;
  let press = q - p;
  let depth = length(press);
  /* Pressed by twice its weight at the most: see MOST_PRESSED in clothLimits.ts. */
  let most = frame[past + c.colliders * 6u + k] * min(depth, 20.0 * c.h * c.h);
  if (!(most > 0.0)) {
    return q;
  }
  let n = press / depth;
  let limb = limbAt(k);
  let first = load(limb) - load(limb + 6u);
  let second = load(limb + 3u) - load(limb + 9u);
  var moved = mix(first, second, t);
  /* A box: what of it is here now, and where that was. */
  if (frame[ends + c.colliders * 6u + k * 2u] == -2.0) {
    let turn = turnOf(k, 0u);
    let local = turned(vec4<f32>(-turn.xyz, turn.w), q - load(limb));
    moved = q - turned(turnOf(k, 1u), local) - load(limb + 6u);
  }
  /* Where it is now less where it was as the step began is what it did in this many substeps. */
  var s = q - load(stateAt(PREVIOUS, i)) - moved / f32(batch.begin);
  s -= n * dot(s, n);
  let slid = length(s);
  if (slid == 0.0) {
    return q;
  }
  let r = q - s * min(1.0, most / slid);
  /* Not past its max distance, or a thigh would keep what its own seam pulls away. */
  let maxDistance = statics[c.count + i];
  if (maxDistance >= 0.0 && distance(r, skinNow(i)) > maxDistance * paces[g].maxDistanceScale) {
    return q;
  }
  return r;
}

/* movePushed, moveUpright, applyPull, applyMaxDistance, applyStops (back, then front) and applyColliders, in that order. */
@compute @workgroup_size(64)
fn clothLimit(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= c.count || inverseMass(i) == 0.0) {
    return;
  }
  let g = paceAt(i);
  if (paces[g].live == 0u) {
    return;
  }
  let limits = paces[g].limits;
  let n = c.count;
  let at = stateAt(POSITION, i);
  var p = load(at);
  if ((limits & 8u) != 0u) {
    p += load(stateAt(PUSH, i));
  }
  if ((limits & 16u) != 0u) {
    p += load(stateAt(TURN, i));
  }
  let t = skinNow(i);
  /* Only where there is a pull, as on the CPU: t + (p - t) is not p in floats. */
  let pull = statics[29u * n + i] * paces[g].pullStep;
  if (pull > 0.0) {
    p = t + (p - t) * (1.0 / (1.0 + pull));
  }
  /* A max distance below zero is none: the CPU's Infinity, which a device may not be handed. */
  let maxDistance = statics[n + i];
  if ((limits & 1u) != 0u && maxDistance >= 0.0) {
    let limit = maxDistance * paces[g].maxDistanceScale;
    let d = p - t;
    let d2 = dot(d, d);
    if (d2 > limit * limit) {
      p = t + d * (limit / sqrt(d2));
    }
  }
  let normal = normalNow(i);
  if ((limits & 2u) != 0u) {
    let radius = statics[2u * n + i * 2u + 1u];
    if (radius > 0.0) {
      p = pushOut(p, t - normal * (statics[2u * n + i * 2u] + radius), radius);
    }
  }
  if ((limits & 4u) != 0u) {
    let radius = statics[4u * n + i * 2u + 1u];
    if (radius > 0.0) {
      p = pushOut(p, t + normal * (statics[4u * n + i * 2u] + radius), radius);
    }
  }
  let pad = statics[6u * n + i] + paces[g].margin;
  let ends = c.joints * 16u;
  let radii = ends + c.colliders * 6u;
  let first = paces[g].colliderBase;
  for (var k = first; k < first + paces[g].colliders; k++) {
    let a = load(limbAt(k));
    let b = load(limbAt(k) + 3u);
    let r0 = frame[radii + k * 2u];
    /* A place for an obstacle with nothing in it, and a box: NO_RADIUS and BOX_RADIUS. */
    if (r0 == -3.0) {
      continue;
    }
    if (r0 == -2.0) {
      let q = boxOut(p, a, b, turnOf(k, 0u), frame[radii + k * 2u + 1u] + pad);
      p = hold(i, g, k, 0.0, p, q);
      continue;
    }
    /* A plane: a point on it, and which way it faces. */
    if (r0 < 0.0) {
      let q = p - b * min(0.0, dot(p - a, b) - pad);
      p = hold(i, g, k, 0.0, p, q);
      continue;
    }
    let e = b - a;
    let e2 = dot(e, e);
    var s = 0.0;
    if (e2 > 1e-18) {
      s = clamp(dot(p - a, e) / e2, 0.0, 1.0);
    }
    let r1 = frame[radii + k * 2u + 1u];
    let centre = a + e * s;
    let radius = r0 + (r1 - r0) * s + pad;
    /* One that only pushes to a side: in the level, as far as its surface is at that height. */
    if (frame[radii + c.colliders * 8u + k] < 0.0) {
      let d = p - centre;
      let wide2 = radius * radius - d.y * d.y;
      let d2 = d.x * d.x + d.z * d.z;
      if (wide2 > 0.0 && d2 < wide2 && d2 >= 1e-12) {
        let out = sqrt(wide2 / d2);
        p = vec3<f32>(centre.x + d.x * out, p.y, centre.z + d.z * out);
      }
      continue;
    }
    let q = pushOut(p, centre, radius);
    p = hold(i, g, k, s, p, q);
  }
  store(at, p);
}

/* finishParticles. */
@compute @workgroup_size(64)
fn clothFinish(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= c.count) {
    return;
  }
  if (paces[paceAt(i)].live == 0u) {
    return;
  }
  let vAt = stateAt(VELOCITY, i);
  if (inverseMass(i) == 0.0) {
    store(vAt, vec3<f32>(0.0));
    return;
  }
  store(vAt, (load(stateAt(POSITION, i)) - load(stateAt(PREVIOUS, i))) * c.invH);
}

/* SkinnedCloth.blend: after a reset, the simulation's share grows over the blend's steps. */
@compute @workgroup_size(64)
fn clothBlend(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= c.count) {
    return;
  }
  /* A blend of 0 is none, not a last step of one: see ClothDevice.step. */
  let g = paceAt(i);
  let blend = paces[g].blend;
  if (paces[g].live == 0u || blend <= 0.0) {
    return;
  }
  let t = skinnedAt(i, g);
  let at = stateAt(POSITION, i);
  store(at, t + (load(at) - t) * blend);
  let vAt = stateAt(VELOCITY, i);
  store(vAt, load(vAt) * blend);
}

@group(1) @binding(0) var output: texture_storage_2d<rgba32float, write>;

/* strainAt and foldsOf: how much particle i is squeezed, above 0 along u and below 0 along v. */
fn foldsAt(i: u32) -> f32 {
  if (c.strainAt == 0u) {
    return 0.0;
  }
  let p = load(stateAt(POSITION, i));
  var u = vec3<f32>(0.0);
  var v = vec3<f32>(0.0);
  for (var k = 0u; k < 8u; k++) {
    let at = c.strainAt + i * 24u + k * 3u;
    let d = load(stateAt(POSITION, constraints[at])) - p;
    u += d * bitcast<f32>(constraints[at + 1u]);
    v += d * bitcast<f32>(constraints[at + 2u]);
  }
  let long = vec2<f32>(length(u), length(v));
  let squeezed = select(vec2<f32>(0.0), max(vec2<f32>(0.0), 1.0 - long), long > vec2<f32>(0.0));
  return squeezed.x - squeezed.y;
}

/* SkinnedCloth.interpolate after advance, into the particle texture the vertex stage reads: one garment's, whose
   particles are batch.begin to batch.end and whose record is batch.first's. */
@compute @workgroup_size(64)
fn clothPublish(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = batch.begin + id.x;
  if (i >= batch.end) {
    return;
  }
  let g = round.at + batch.first;
  /* drawCarried: between the last step's ends, and on with its skin to the newest pose. */
  let a = load(stateAt(START, i));
  let moved = load(stateAt(POSITION, i)) - a;
  let skin = load(stateAt(SKIN_START, i));
  let went = load(stateAt(SKIN_END, i)) - skin;
  let now = poseOf(paces[g].toAt + i * 3u);
  var along = 1.0;
  if (inverseMass(i) != 0.0) {
    along = clamp(2.0 * dot(moved, went) / (dot(went, went) + 1e-8), 0.0, 1.0);
  }
  let alpha = paces[g].alpha;
  var off = a + moved * alpha + (now - skin - went * alpha) * along - now;
  /* No farther from its skin than its max distance, where the step ended so. Below zero is none: see clothLimit. */
  let maxDistance = statics[c.count + i];
  if ((paces[g].limits & 1u) != 0u && maxDistance >= 0.0) {
    let limit = maxDistance * paces[g].maxDistanceScale;
    let far2 = dot(off, off);
    let ended = moved + a - went - skin;
    if (far2 > limit * limit && dot(ended, ended) <= limit * limit * 1.001 + 1e-8) {
      off = off * (limit / sqrt(far2));
    }
  }
  let p = now + off;
  let local = id.x;
  let width = paces[g].width;
  textureStore(output, vec2<u32>(local % width, local / width), vec4<f32>(p, foldsAt(i)));
}
`;
