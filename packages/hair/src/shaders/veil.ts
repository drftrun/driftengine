/**
 * What of the hair is behind the rest of it, seen from the eye: a small picture of the head, and in each of its places how much hair lies at each depth.
 *
 * **Sixty thousand hairs are twenty deep on a head, and the first five are seen.** Drawn all, four fifths of what a frame spends on them is spent on
 * what nobody sees, and the device cannot tell: they come in no order. So before the frame each piece of each hair is counted into the
 * picture by how far behind the nearest one it is, and one with enough before it is given no width (`draw.ts`).
 *
 * **Every second hair is counted, and twice**, which is half the work and the same picture: there are some hundreds in each place of it.
 *
 * By the volume (`thickness.ts`) it was tried first and did next to nothing: hair is two of its cells deep, so none of it is inside.
 */
import { SHARED_WGSL } from './shared.ts';

/** How many places the picture has each way, and how many depths, each so far behind the one before it in metres. */
export const VEIL_SIDE = 160;
export const VEIL_DEPTHS = 8;
const DEEP = 0.004;
/**
 * As many layers of hair as let nothing through that anybody sees. A twentieth of what is behind three is seen between them, in the dark: against all of it
 * drawn, one pixel in four thousand of a face that fills the picture is another, and at five and at seven it was not less by enough to pay for.
 */
const ENOUGH = 3.0;
/** What one step of a count is worth, in layers. */
const GRAIN = 1 / 256;

/** Where a place is in the picture, and how far from the eye. Both steps below and the shading ask it so. */
const WHERE_WGSL = /* wgsl */ `
struct Seen { at: vec2f, far: f32 }
fn seenAt(p: vec3f) -> Seen {
  let clip = frame.clip * frame.model * vec4f(p, 1.0);
  let ndc = clip.xy / max(clip.w, 1e-4);
  return Seen(((ndc - frame.veil.xy) / frame.veil.zw * 0.5 + 0.5) * ${VEIL_SIDE}.0, clip.w);
}
fn veilCell(at: vec2f) -> i32 {
  let cell = vec2i(floor(at));
  if (any(cell < vec2i(0)) || any(cell >= vec2i(${VEIL_SIDE}))) { return -1; }
  return cell.x + cell.y * ${VEIL_SIDE};
}
`;

export const VEIL_WGSL = /* wgsl */ `${SHARED_WGSL}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> places: array<vec4f>;
/* For each place of the picture the nearest hair, in hundredths of a millimetre, and then how much there is at each depth behind it. */
@group(0) @binding(2) var<storage, read_write> veil: array<atomic<u32>>;
${WHERE_WGSL}
const NEAREST = ${VEIL_SIDE * VEIL_SIDE};

@compute @workgroup_size(64)
fn clear(@builtin(global_invocation_id) id: vec3u) {
  if (id.x < arrayLength(&veil)) { atomicStore(&veil[id.x], select(0u, 0xffffffffu, id.x < u32(NEAREST))); }
}

@compute @workgroup_size(64)
fn nearest(@builtin(global_invocation_id) id: vec3u) {
  if (id.x / u32(frame.counts.y) >= u32(frame.counts.x)) { return; }
  if (((id.x / u32(frame.counts.y)) & 1u) == 1u) { return; }
  let here = seenAt(places[id.x].xyz);
  let cell = veilCell(here.at);
  if (cell >= 0 && here.far > 0.0) { atomicMin(&veil[cell], u32(here.far * 1e5)); }
}

@compute @workgroup_size(64)
fn count(@builtin(global_invocation_id) id: vec3u) {
  let along = u32(frame.counts.y);
  if (id.x / along >= u32(frame.counts.x) || id.x % along == along - 1u) { return; }
  if (((id.x / along) & 1u) == 1u) { return; }
  let a = seenAt(places[id.x].xyz);
  let b = seenAt(places[id.x + 1u].xyz);
  if (a.far <= 0.0 || b.far <= 0.0) { return; }
  /* How long this piece is in the picture times how wide, in places of it: how much of one it covers. */
  let wide = frame.color.w / frame.more.x * frame.more.y / a.far;
  let layers = length(b.at - a.at) * wide;
  for (var k = 0; k < 2; k++) {
    let t = 0.25 + 0.5 * f32(k);
    let cell = veilCell(mix(a.at, b.at, t));
    if (cell < 0) { continue; }
    let behind = mix(a.far, b.far, t) - f32(atomicLoad(&veil[cell])) * 1e-5;
    let depth = clamp(i32(behind / ${DEEP}), 0, ${VEIL_DEPTHS - 1});
    atomicAdd(&veil[NEAREST + cell * ${VEIL_DEPTHS} + depth], u32(layers / ${GRAIN}));
  }
}
`;

/** For the shading: whether a place is off the picture, or has enough hair before it on every side. Wants \`veil\` bound, to be read. */
export const VEILED_WGSL = /* wgsl */ `${WHERE_WGSL}
fn layersBefore(at: vec2f, far: f32) -> f32 {
  let cell = veilCell(at);
  if (cell < 0) { return 0.0; }
  let depth = i32((far - f32(veil[cell]) * 1e-5) / ${DEEP});
  var sum = 0u;
  /* What is as deep as it is may be before it or behind it, and does not count. */
  for (var k = 0; k < min(depth, ${VEIL_DEPTHS}); k++) { sum += veil[${VEIL_SIDE * VEIL_SIDE} + cell * ${VEIL_DEPTHS} + k]; }
  return f32(sum) * ${GRAIN};
}
fn isVeiled(p: vec3f) -> bool {
  let clip = frame.clip * frame.model * vec4f(p, 1.0);
  if (clip.w <= 0.0 || any(abs(clip.xy) > vec2f(clip.w * 1.04))) { return true; }
  let here = seenAt(p);
  /* The least of four about it: at the edge of a lock there is less, and what is seen past the edge has to be there. */
  let least = min(
    min(layersBefore(here.at + vec2f(-0.7, -0.7), here.far), layersBefore(here.at + vec2f(0.7, -0.7), here.far)),
    min(layersBefore(here.at + vec2f(-0.7, 0.7), here.far), layersBefore(here.at + vec2f(0.7, 0.7), here.far)),
  );
  return least > ${ENOUGH};
}
`;
