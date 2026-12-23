/** Where every hair is, out of where its lock is: \`placeOfHair\` of \`grow.ts\` for each place along each hair, on the device. */
import { SHARED_WGSL } from './shared.ts';

export const GROW_WGSL = /* wgsl */ `${SHARED_WGSL}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> seeds: array<Seed>;
/* Two rows a place of a lock: where it is and how wide the lock is there at its root, which way is out and how wide it is at its tip. */
@group(0) @binding(2) var<storage, read> locks: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> places: array<vec4f>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let along = u32(frame.counts.y);
  let hair = id.x / along;
  if (hair >= u32(frame.counts.x)) { return; }
  let seed = seeds[hair];
  let steps = i32(frame.counts.z);
  let last = steps - 1;
  let first = i32(seed.place.x) * steps;
  let t = f32(id.x % along) / f32(along - 1u);
  let u = (seed.goes.z + t * (seed.place.w - seed.goes.z)) * f32(last);
  let i = min(last - 1, i32(floor(u)));
  let f = u - f32(i);
  let a = locks[(first + max(0, i - 1)) * 2].xyz;
  let b = locks[(first + i) * 2];
  let c = locks[(first + i + 1) * 2].xyz;
  let d = locks[(first + min(last, i + 2)) * 2].xyz;
  let p = b.xyz + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b.xyz + 4.0 * c - d + f * (3.0 * (b.xyz - c) + d - a)));
  let n0 = locks[(first + i) * 2 + 1];
  let face = normalize(mix(n0.xyz, locks[(first + i + 1) * 2 + 1].xyz, f));
  let side = normalize(cross(c - b.xyz, face));
  let r = (b.w * pow(max(0.0, 1.0 - t), 0.8) + n0.w * t) * 0.62;
  let t2 = t * t;
  let strays = seed.wave.w;
  let sideways = seed.place.y * r + seed.goes.x * t2 * (1.0 + strays * 2.0)
    + seed.wave.x * sin(t * seed.wave.y * 3.0 + seed.wave.z) * t;
  let up = (seed.place.z * 0.5 + 0.5) * r + seed.goes.y * t2 * (1.0 + strays * 2.5)
    + seed.wave.x * cos(t * seed.wave.y * 2.3 + seed.wave.z) * t;
  places[id.x] = vec4f(p + side * sideways + face * up, t);
}
`;
