/**
 * Where a drawn surface was last frame, written into the reconstruction's motion target.
 *
 * **A pass of its own rather than a second output on every material.** The alternative is a second
 * colour attachment on every generated fragment stage, which `ARCHITECTURE.md` §1 prices at 196,910
 * gzipped bytes for one flag — and it would be paid by every consumer, including the ones who never
 * reconstruct anything. This draws only the meshes a caller said had moved, with one small shader
 * over the position buffer alone.
 *
 * **What a pixel carries**: the offset from where it is now to where its surface was, in the uv the
 * resolve measures in; the view depth it had then, which is what the disocclusion compares against
 * last frame's depth; and a flag. `recon/resolve.ts`'s `historyWeight` is the reader, and a texel
 * this pass did not write is a zero flag, which means *derive the camera's motion from the depth* —
 * so a scene that says nothing about its movers is exactly the scene this pass never ran for.
 *
 * **The rasterisation matrix is handed over whole, and that is deliberate.** The scene is drawn by
 * shaders `naga` generated, every one of which ends its vertex stage with `gl_Position.y = -y`, and
 * `CLIP_CORRECTION` carries a negation to cancel it — §3 rows 56 and 57. This shader is hand
 * written and has no such negation, so rather than reason about halves of that pair per draw, the
 * renderer multiplies the two together once a frame and passes the product. The vertex stage then
 * has one job: put the position exactly where the scene put it, so the depth test compares like
 * with like.
 *
 * **The motion itself is measured from the *unjittered* matrices**, which is the whole of §3 row
 * 121: the history stands for a picture of the scene as it would have been drawn with no jitter, so
 * a motion vector that carried the jitter difference would move every sample by a fraction of a
 * pixel in a pattern that repeats with the jitter period — shimmer, diagnosed as anything but its
 * cause.
 */

/** Floats in the per-frame block: three matrices. */
export const MOTION_FRAME_FLOATS = 48;

/**
 * Bytes a draw's own block takes.
 *
 * Two matrices is 128, and a dynamic uniform offset must be a multiple of 256 — the same alignment
 * §3 row 50's neighbours are about. So each draw takes a whole 256 and half of it is padding, which
 * is the cheaper half of the trade against a bind group per draw inside the frame loop.
 */
export const MOTION_DRAW_STRIDE = 256;

/** Floats a draw actually writes inside that stride. */
export const MOTION_DRAW_FLOATS = 32;

/** The motion target's format. Half float holds a uv to a hundredth of a pixel and a view depth. */
export const MOTION_TARGET_FORMAT: GPUTextureFormat = 'rgba16float';

export const RECON_MOTION_WGSL = /* wgsl */ `
struct MotionFrame {
  /* The scene's own clip transform, with the generated shaders' y negation already folded in. */
  raster: mat4x4<f32>,
  /* This frame's and last frame's view-projections, unjittered, in the matrices' own convention. */
  viewProj: mat4x4<f32>,
  previousViewProj: mat4x4<f32>,
}

struct MotionDraw {
  model: mat4x4<f32>,
  previousModel: mat4x4<f32>,
}

@group(0) @binding(0) var<uniform> frame: MotionFrame;
@group(0) @binding(1) var<uniform> draw: MotionDraw;

struct Varyings {
  @builtin(position) clip: vec4<f32>,
  /* Clip positions rather than uv: an interpolator divides by w for us, so dividing these by their
     own interpolated w in the fragment stage is the perspective-correct answer at every pixel. */
  @location(0) now: vec4<f32>,
  @location(1) was: vec4<f32>,
}

@vertex
fn motionVert(@location(0) position: vec3<f32>) -> Varyings {
  let world = draw.model * vec4<f32>(position, 1.0);
  let wasWorld = draw.previousModel * vec4<f32>(position, 1.0);
  var out: Varyings;
  out.clip = frame.raster * world;
  out.now = frame.viewProj * world;
  out.was = frame.previousViewProj * wasWorld;
  return out;
}

/* Normalised device coordinates to the uv the resolve measures in: v increases upward, as the
   references' images do, and the accessor that reads this target is what flips the texture's rows. */
fn motionUv(clip: vec4<f32>) -> vec2<f32> {
  return clip.xy / clip.w * 0.5 + vec2<f32>(0.5);
}

/*
 * The skinned stage: the joints this frame and last frame, read from two palette textures of the
 * frame's ring. The same four weighted products in the same order as the scene's own skinning, so
 * the depth this stage produces is the depth the scene wrote.
 */
@group(1) @binding(0) var palette: texture_2d<f32>;
@group(1) @binding(1) var previousPalette: texture_2d<f32>;

fn jointOf(source: texture_2d<f32>, index: i32) -> mat4x4<f32> {
  let x = index * 4;
  return mat4x4<f32>(
    textureLoad(source, vec2<i32>(x, 0), 0),
    textureLoad(source, vec2<i32>(x + 1, 0), 0),
    textureLoad(source, vec2<i32>(x + 2, 0), 0),
    textureLoad(source, vec2<i32>(x + 3, 0), 0));
}

fn quatMul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
}

/* A joint's rotation from its matrix, as skinning.ts reads it: the largest of the four ways in. */
fn jointRotation(m: mat4x4<f32>) -> vec4<f32> {
  let x = normalize(m[0].xyz);
  let y = normalize(m[1].xyz);
  let z = normalize(m[2].xyz);
  let trace = x.x + y.y + z.z;
  if (trace > 0.0) {
    let s = sqrt(trace + 1.0) * 2.0;
    return vec4<f32>((y.z - z.y) / s, (z.x - x.z) / s, (x.y - y.x) / s, 0.25 * s);
  }
  if (x.x > y.y && x.x > z.z) {
    let s = sqrt(1.0 + x.x - y.y - z.z) * 2.0;
    return vec4<f32>(0.25 * s, (y.x + x.y) / s, (z.x + x.z) / s, (y.z - z.y) / s);
  }
  if (y.y > z.z) {
    let s = sqrt(1.0 + y.y - x.x - z.z) * 2.0;
    return vec4<f32>((y.x + x.y) / s, 0.25 * s, (z.y + y.z) / s, (z.x - x.z) / s);
  }
  let s = sqrt(1.0 + z.z - x.x - y.y) * 2.0;
  return vec4<f32>((z.x + x.z) / s, (z.y + y.z) / s, 0.25 * s, (x.y - y.x) / s);
}

/* The four influences blended as rigid motions, as skinning.ts blends them where a palette asks for dual quaternions. */
fn skinDualOf(source: texture_2d<f32>, joints: vec4<f32>, weights: vec4<f32>) -> mat4x4<f32> {
  let pivot = jointRotation(jointOf(source, i32(joints.x)));
  var real = vec4<f32>(0.0);
  var dual = vec4<f32>(0.0);
  var size = 0.0;
  for (var i = 0; i < 4; i++) {
    let m = jointOf(source, i32(joints[i]));
    var q = jointRotation(m);
    if (dot(q, pivot) < 0.0) {
      q = -q;
    }
    let w = weights[i];
    real += q * w;
    dual += quatMul(vec4<f32>(m[3].xyz, 0.0), q) * (0.5 * w);
    size += length(m[0].xyz) * w;
  }
  let len = max(length(real), 1e-8);
  let q = real / len;
  let d = dual / len;
  let t = 2.0 * quatMul(d, vec4<f32>(-q.xyz, q.w)).xyz;
  let xx = q.x * q.x;
  let yy = q.y * q.y;
  let zz = q.z * q.z;
  let xy = q.x * q.y;
  let xz = q.x * q.z;
  let yz = q.y * q.z;
  let wx = q.w * q.x;
  let wy = q.w * q.y;
  let wz = q.w * q.z;
  return mat4x4<f32>(
    vec4<f32>(1.0 - 2.0 * (yy + zz), 2.0 * (xy + wz), 2.0 * (xz - wy), 0.0) * size,
    vec4<f32>(2.0 * (xy - wz), 1.0 - 2.0 * (xx + zz), 2.0 * (yz + wx), 0.0) * size,
    vec4<f32>(2.0 * (xz + wy), 2.0 * (yz - wx), 1.0 - 2.0 * (xx + yy), 0.0) * size,
    vec4<f32>(t, 1.0));
}

fn skinOf(source: texture_2d<f32>, joints: vec4<f32>, weights: vec4<f32>) -> mat4x4<f32> {
  /* The palette's second row says how its joints are blended: see SkinBlend. */
  if (textureLoad(source, vec2<i32>(0, 1), 0).x > 0.5) {
    return skinDualOf(source, joints, weights);
  }
  return jointOf(source, i32(joints.x)) * weights.x
       + jointOf(source, i32(joints.y)) * weights.y
       + jointOf(source, i32(joints.z)) * weights.z
       + jointOf(source, i32(joints.w)) * weights.w;
}

@vertex
fn motionSkinnedVert(
  @location(0) position: vec3<f32>,
  @location(11) joints: vec4<f32>,
  @location(12) weights: vec4<f32>,
) -> Varyings {
  let world = draw.model * (skinOf(palette, joints, weights) * vec4<f32>(position, 1.0));
  let wasWorld =
    draw.previousModel * (skinOf(previousPalette, joints, weights) * vec4<f32>(position, 1.0));
  var out: Varyings;
  out.clip = frame.raster * world;
  out.now = frame.viewProj * world;
  out.was = frame.previousViewProj * wasWorld;
  return out;
}

/*
 * The same for a rig with eight influences a vertex, the second four at the scene's own locations
 * 14 and 15 and summed after the first, as \`skinMatrix()\` sums them with \`SKIN_EIGHT\` on — or the
 * motion of a face or a shoulder would be the four heaviest joints' alone.
 */
@vertex
fn motionSkinnedEightVert(
  @location(0) position: vec3<f32>,
  @location(11) joints: vec4<f32>,
  @location(12) weights: vec4<f32>,
  @location(14) joints2: vec4<f32>,
  @location(15) weights2: vec4<f32>,
) -> Varyings {
  let skin = skinOf(palette, joints, weights) + skinOf(palette, joints2, weights2);
  let wasSkin =
    skinOf(previousPalette, joints, weights) + skinOf(previousPalette, joints2, weights2);
  let world = draw.model * (skin * vec4<f32>(position, 1.0));
  let wasWorld = draw.previousModel * (wasSkin * vec4<f32>(position, 1.0));
  var out: Varyings;
  out.clip = frame.raster * world;
  out.now = frame.viewProj * world;
  out.was = frame.previousViewProj * wasWorld;
  return out;
}

/*
 * The cloth-bound stage: a skinned vertex moved toward its place on the simulation's net by its
 * painted weight, as shaders/clothBinding.ts moves it in the scene, once with this frame's particles
 * and once with last frame's. **The same arithmetic in the same order**, or the depth this stage
 * writes is not the scene's and the equal test admits none of the garment. The turn is worked out
 * for what the vertex is off the net, and goes no further: a motion is where a point went, not
 * which way it faces.
 */
@group(2) @binding(0) var clothBinding: texture_2d<f32>;
@group(2) @binding(1) var clothParticles: texture_2d<f32>;
@group(2) @binding(2) var previousClothParticles: texture_2d<f32>;
@group(2) @binding(3) var clothRest: texture_2d<f32>;

fn clothTexel(i: i32, width: i32) -> vec2<i32> {
  return vec2<i32>(i % width, i / width);
}

fn clothParticle(particles: texture_2d<f32>, i: i32) -> vec3<f32> {
  return textureLoad(particles, clothTexel(i, i32(textureDimensions(particles, 0).x)), 0).xyz;
}

fn clothLean(
  particles: texture_2d<f32>,
  i: i32,
  at: vec3<f32>,
  p: vec3<f32>,
  share: f32,
  turn: ptr<function, mat3x3<f32>>,
  drawn: ptr<function, vec3<f32>>,
) -> f32 {
  let width = i32(textureDimensions(clothRest, 0).x);
  let four = textureLoad(clothRest, clothTexel(i * 3, width), 0);
  let past = textureLoad(clothRest, clothTexel(i * 3 + 1, width), 0);
  let faced = textureLoad(clothRest, clothTexel(i * 3 + 2, width), 0).xyz;
  let edge = clothParticle(particles, i32(four.z)) - clothParticle(particles, i32(four.x));
  var n = cross(edge, clothParticle(particles, i32(four.w)) - clothParticle(particles, i32(four.y)));
  let size = length(n);
  let say = share * min(1.0, size * past.w);
  n = n / max(size, 1e-12);
  let t = edge / max(length(edge), 1e-12);
  *turn = *turn + (mat3x3<f32>(t, cross(n, t), n)
    * transpose(mat3x3<f32>(past.xyz, cross(faced, past.xyz), faced))) * say;
  *drawn = *drawn + n * (dot(at - p, n) * say);
  return say;
}

fn clothPoint(particles: texture_2d<f32>, indices: vec4<f32>, at: vec2<f32>, off: vec3<f32>) -> vec3<f32> {
  let a = i32(indices.x);
  let b = i32(indices.y);
  let c = i32(indices.z);
  let pa = clothParticle(particles, a);
  if (a == b && b == c) {
    return pa;
  }
  let pb = clothParticle(particles, b);
  let pc = clothParticle(particles, c);
  let by = vec3<f32>(1.0 - at.x - at.y, at.x, at.y);
  let p = pa * by.x + pb * by.y + pc * by.z;
  var share = max(by, vec3<f32>(0.0));
  share = share / (share.x + share.y + share.z);
  var leaned = mat3x3<f32>();
  var drawn = vec3<f32>(0.0);
  var say = clothLean(particles, a, pa, p, share.x, &leaned, &drawn);
  say = say + clothLean(particles, b, pb, p, share.y, &leaned, &drawn);
  say = say + clothLean(particles, c, pc, p, share.z, &leaned, &drawn);
  let whole = 1.0 / max(say, 1e-6);
  let turn = leaned * whole;
  return p + drawn * (whole * 0.5) + turn * off;
}

/* A skinned point now and last frame, carried to the cloth by the vertex's own weight. */
fn clothVaryings(vertex: u32, world: vec4<f32>, wasWorld: vec4<f32>) -> Varyings {
  let width = i32(textureDimensions(clothBinding, 0).x);
  let indices = textureLoad(clothBinding, clothTexel(i32(vertex) * 3, width), 0);
  let at = textureLoad(clothBinding, clothTexel(i32(vertex) * 3 + 1, width), 0).xy;
  let off = textureLoad(clothBinding, clothTexel(i32(vertex) * 3 + 2, width), 0).xyz;
  let follow = indices.w;
  let placed =
    vec4<f32>(mix(world.xyz, clothPoint(clothParticles, indices, at, off), follow), world.w);
  let wasPlaced = vec4<f32>(
    mix(wasWorld.xyz, clothPoint(previousClothParticles, indices, at, off), follow),
    wasWorld.w);
  var out: Varyings;
  out.clip = frame.raster * placed;
  out.now = frame.viewProj * placed;
  out.was = frame.previousViewProj * wasPlaced;
  return out;
}

@vertex
fn motionClothVert(
  @builtin(vertex_index) vertex: u32,
  @location(0) position: vec3<f32>,
  @location(11) joints: vec4<f32>,
  @location(12) weights: vec4<f32>,
) -> Varyings {
  let world = draw.model * (skinOf(palette, joints, weights) * vec4<f32>(position, 1.0));
  let wasWorld =
    draw.previousModel * (skinOf(previousPalette, joints, weights) * vec4<f32>(position, 1.0));
  return clothVaryings(vertex, world, wasWorld);
}

@vertex
fn motionClothEightVert(
  @builtin(vertex_index) vertex: u32,
  @location(0) position: vec3<f32>,
  @location(11) joints: vec4<f32>,
  @location(12) weights: vec4<f32>,
  @location(14) joints2: vec4<f32>,
  @location(15) weights2: vec4<f32>,
) -> Varyings {
  let skin = skinOf(palette, joints, weights) + skinOf(palette, joints2, weights2);
  let wasSkin =
    skinOf(previousPalette, joints, weights) + skinOf(previousPalette, joints2, weights2);
  let world = draw.model * (skin * vec4<f32>(position, 1.0));
  let wasWorld = draw.previousModel * (wasSkin * vec4<f32>(position, 1.0));
  return clothVaryings(vertex, world, wasWorld);
}

/*
 * The rewritten stage: a mesh whose vertices were rewritten this frame reads last frame's rows from
 * a second buffer of the same stride, so each vertex carries both of its positions.
 */
@vertex
fn motionDynamicVert(
  @location(0) position: vec3<f32>,
  @location(1) previousPosition: vec3<f32>,
) -> Varyings {
  let world = draw.model * vec4<f32>(position, 1.0);
  let wasWorld = draw.previousModel * vec4<f32>(previousPosition, 1.0);
  var out: Varyings;
  out.clip = frame.raster * world;
  out.now = frame.viewProj * world;
  out.was = frame.previousViewProj * wasWorld;
  return out;
}

/* An instance's placement, from the three rows its record holds: \`INSTANCE_FLOATS\`. */
fn placementOf(r0: vec4<f32>, r1: vec4<f32>, r2: vec4<f32>) -> mat4x4<f32> {
  return transpose(mat4x4<f32>(r0, r1, r2, vec4<f32>(0.0, 0.0, 0.0, 1.0)));
}

/*
 * The instanced stage: each instance's matrix this frame and last frame, read from the batch's
 * placement and the copy of last frame's it kept. Slot for slot, so an instance is paired with
 * itself; the per-draw matrices are not read.
 */
@vertex
fn motionInstancedVert(
  @location(0) position: vec3<f32>,
  @location(2) m0: vec4<f32>,
  @location(3) m1: vec4<f32>,
  @location(4) m2: vec4<f32>,
  @location(6) p0: vec4<f32>,
  @location(7) p1: vec4<f32>,
  @location(8) p2: vec4<f32>,
) -> Varyings {
  let world = placementOf(m0, m1, m2) * vec4<f32>(position, 1.0);
  let wasWorld = placementOf(p0, p1, p2) * vec4<f32>(position, 1.0);
  var out: Varyings;
  out.clip = frame.raster * world;
  out.now = frame.viewProj * world;
  out.was = frame.previousViewProj * wasWorld;
  return out;
}

@fragment
fn motionFrag(in: Varyings) -> @location(0) vec4<f32> {
  /*
   * A surface behind last frame's eye has a w that is not positive, and there is no uv for it. The
   * flag stays set: the disocclusion refuses a depth that is not positive, so the resolve drops the
   * history rather than reading it from wherever a divide by a negative w would have pointed.
   */
  let offset = select(vec2<f32>(0.0), motionUv(in.was) - motionUv(in.now), in.was.w > 0.0);
  return vec4<f32>(offset, in.was.w, 1.0);
}
`;
