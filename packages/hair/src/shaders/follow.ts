/** Where every lock is that goes after guides, out of how far those have gone: `Followers.follow` of `follow.ts`, on the device. */
export const FOLLOW_WGSL = /* wgsl */ `
struct Tie { lock: u32, a: u32, b: u32, c: u32, say: vec3f }
/* Two rows a place of a guide: how far it is from where it was modelled, and which way is out less which way was. */
@group(0) @binding(0) var<storage, read> gone: array<vec4f>;
/* The locks as they were modelled, laid out as they are grown from. */
@group(0) @binding(1) var<storage, read> modelled: array<vec4f>;
@group(0) @binding(2) var<storage, read> ties: array<Tie>;
@group(0) @binding(3) var<storage, read_write> locks: array<vec4f>;
override STEPS: u32;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let k = id.x / STEPS;
  if (k >= arrayLength(&ties)) { return; }
  let tie = ties[k];
  let s = id.x % STEPS;
  for (var row = 0u; row < 2u; row += 1u) {
    let to = (tie.lock * STEPS + s) * 2u + row;
    let by = tie.say.x * gone[(tie.a * STEPS + s) * 2u + row].xyz
      + tie.say.y * gone[(tie.b * STEPS + s) * 2u + row].xyz
      + tie.say.z * gone[(tie.c * STEPS + s) * 2u + row].xyz;
    locks[to] = vec4f(modelled[to].xyz + by, modelled[to].w);
  }
}`;
