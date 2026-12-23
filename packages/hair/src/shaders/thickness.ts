/**
 * How thick the hair lies in each part of what it is within: every piece of every hair counted into the cell it is in, and then the
 * cells evened with their neighbours, since a hair is in one cell and shades the one beside it as well.
 */
import { CELLS, SHARED_WGSL } from './shared.ts';

/** What one step of a cell's count is worth, in metres. */
const GRAIN = 1e-5;

export const COUNT_WGSL = /* wgsl */ `${SHARED_WGSL}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> places: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> cells: array<atomic<u32>>;

@compute @workgroup_size(64)
fn clear(@builtin(global_invocation_id) id: vec3u) {
  if (id.x < arrayLength(&cells)) { atomicStore(&cells[id.x], 0u); }
}

@compute @workgroup_size(64)
fn count(@builtin(global_invocation_id) id: vec3u) {
  let along = u32(frame.counts.y);
  if (id.x / along >= u32(frame.counts.x) || id.x % along == along - 1u) { return; }
  let a = places[id.x].xyz;
  let b = places[id.x + 1u].xyz;
  let at = vec3i(floor(((a + b) * 0.5 - frame.low.xyz) / frame.low.w));
  if (any(at < vec3i(0)) || any(at >= vec3i(${CELLS}))) { return; }
  atomicAdd(&cells[at.x + ${CELLS} * (at.y + ${CELLS} * at.z)], u32(length(b - a) / ${GRAIN}));
}
`;

export const EVEN_WGSL = /* wgsl */ `${SHARED_WGSL}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> cells: array<u32>;
@group(0) @binding(2) var thick: texture_storage_3d<rgba16float, write>;

@compute @workgroup_size(4, 4, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let here = vec3i(id);
  var sum = 0.0;
  for (var k = 0; k < 27; k++) {
    let off = vec3i(k % 3, (k / 3) % 3, k / 9) - 1;
    let at = here + off;
    if (any(at < vec3i(0)) || any(at >= vec3i(${CELLS}))) { continue; }
    /* A half in the middle and a quarter to each side, each way. */
    let share = 1.0 / f32(8 << u32(dot(abs(off), vec3i(1))));
    sum += f32(cells[at.x + ${CELLS} * (at.y + ${CELLS} * at.z)]) * share;
  }
  /* Metres in a cubic metre, in thousands: a head of hair is some millions, and a half goes to 65,504. Fewer hairs drawn are each as many more. */
  let cell = frame.low.w;
  let more = frame.color.w / frame.dims.w;
  let worth = ${GRAIN} * more / (cell * cell * cell) * 1e-3;
  textureStore(thick, id, vec4f(sum * worth, 0.0, 0.0, 1.0));
}
`;
