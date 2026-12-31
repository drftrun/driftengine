/**
 * The light that arrives at a place, by following rays back along the way it came: a path tracer that keeps every part of it
 * apart, and that knows afterwards how it would have been for a surface turned a little another way.
 *
 * **In the engine's own numbers.** A surface of albedo `a` that faces a sun of colour `c` is drawn `a * c`, so what is gathered
 * for that sun is `c`: irradiance over pi. A lamp falls off by the frame's own curve, which is given as a table, and a rectangle
 * by the integral the lit stage has for it.
 *
 * **Small bright things are aimed at.** Lamps and rectangles are asked for directly from every surface a path meets. An opening
 * the sky comes through and a patch of floor the sun lies on are the same trouble the other way round: hardly any ray finds
 * them and those that do carry all of it, which is blotches. So a share of the rays is sent at them, and each ray is weighed
 * by how likely it was either way, which leaves the answer what it was.
 *
 * Nothing is allocated once it is made, and the numbers of a place are its own, so that it does not matter how many threads
 * share the work or in what order.
 */
import { PATCHES, createGuide, patchOf } from './guide.ts';
import { LuckyRays, type Ray } from './lucky.ts';
import {
  BOUNCE,
  FALLOFF_STEPS,
  GATHERED,
  L,
  LAMP,
  M,
  MATERIAL,
  PLACE,
  PROFILE_STEPS,
  R,
  RECT,
  RING,
  SKY,
  SLOPE,
  SUN,
  TILT,
  TURNED,
  UNSURE,
  type TraceScene,
} from './traceData.ts';
import { createRays } from './wide.ts';

/** What a screen's byte is as light. */
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const s = i / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
});
const INV_PI = 1 / Math.PI;
/** How many of the ways a ray takes are picked by aiming, by what the guide learnt, and the rest by how the surface faces. */
const AIMED = 0.3;
const GUIDED = 0.4;
/** Lamps asked for from a surface a path comes by later, out of all that reach it. */
const LAMPS_LATER = 2;

export interface Tracer {
  /** How much light comes to `looks` places from each patch of all that is round them, together, into `out` from `at` on. */
  learn(
    places: Float32Array,
    looks: Uint32Array,
    from: number,
    count: number,
    rays: number,
    out: Float32Array,
    at: number,
  ): void;
  /**
   * Gather at `count` places of `places` from `from` on, `rays` to each, into `out` (`parts * GATHERED` numbers a place) and
   * `buried`: how much of what the place looks at is the back of something, which is a place inside of a wall.
   */
  gather(
    places: Float32Array,
    from: number,
    count: number,
    rays: number,
    out: Float32Array,
    buried: Float32Array,
    first: number,
  ): void;
  /** What arrives in the air at `count` places from every side, a part after the other: 27 numbers of `setAmbientSH` each. */
  air(
    places: Float32Array,
    from: number,
    count: number,
    rays: number,
    out: Float32Array,
    buried: Float32Array,
    first: number,
  ): void;
}

export function createTracer(scene: TraceScene, thread = 0): Tracer {
  const {
    triMaterial,
    triColor,
    triUv,
    triNormal,
    materials,
    pictures,
    texels,
    lamps,
    falloffs,
    profiles,
    rects,
    aims,
    skin,
    far,
    parts,
  } = scene;
  const rays = createRays(scene.bvh, thread);
  const lampCount = lamps.length / LAMP;
  const rectCount = rects.length / RECT;
  const aimCount = aims.length / RECT;
  const { sun, sky, skyPicture, isOpaque, glowPart, bounces } = scene;
  const guide = scene.guide === null ? null : createGuide(scene.guide);

  let state = 1;
  /** The next number from 0 to 1 of the place's own. */
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const seed = (place: number): void => {
    state = Math.imul(place + 1, 0x9e3779b1) ^ Math.imul(scene.seed + 1, 0x85ebca6b);
    next();
  };

  /** What the last look at a surface saw: its colour, how solid it is there, and its glow. */
  let ar = 0;
  let ag = 0;
  let ab = 0;
  let alpha = 1;
  const look = (tri: number, u: number, v: number): void => {
    const m = (triMaterial[tri] as number) * MATERIAL;
    const w = 1 - u - v;
    const c = tri * 9;
    ar =
      (triColor[c] as number) * w +
      (triColor[c + 3] as number) * u +
      (triColor[c + 6] as number) * v;
    ag =
      (triColor[c + 1] as number) * w +
      (triColor[c + 4] as number) * u +
      (triColor[c + 7] as number) * v;
    ab =
      (triColor[c + 2] as number) * w +
      (triColor[c + 5] as number) * u +
      (triColor[c + 8] as number) * v;
    alpha = 1;
    const picture = materials[m + M.picture] as number;
    if (picture < 0) return;
    const wide = pictures[picture * 3] as number;
    const high = pictures[picture * 3 + 1] as number;
    const t = tri * 6;
    let x = (triUv[t] as number) * w + (triUv[t + 2] as number) * u + (triUv[t + 4] as number) * v;
    let y =
      (triUv[t + 1] as number) * w + (triUv[t + 3] as number) * u + (triUv[t + 5] as number) * v;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const at =
      (pictures[picture * 3 + 2] as number) +
      (Math.min(high - 1, Math.floor(y * high)) * wide + Math.min(wide - 1, Math.floor(x * wide))) *
        4;
    ar *= LINEAR[texels[at] as number] as number;
    ag *= LINEAR[texels[at + 1] as number] as number;
    ab *= LINEAR[texels[at + 2] as number] as number;
    alpha = (texels[at + 3] as number) / 255;
  };

  /** How much of a light gets past everything between a place and it, a colour at a time, since glass keeps some. */
  let pr = 0;
  let pg = 0;
  let pb = 0;
  const passes = (
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    reach: number,
  ): boolean => {
    pr = 1;
    pg = 1;
    pb = 1;
    if (isOpaque) return !rays.any(ox, oy, oz, dx, dy, dz, reach);
    let gone = 0;
    for (let i = 0; i < 24; i++) {
      const tri = rays.closest(
        ox + dx * gone,
        oy + dy * gone,
        oz + dz * gone,
        dx,
        dy,
        dz,
        reach - gone,
      );
      if (tri < 0) return true;
      const m = (triMaterial[tri] as number) * MATERIAL;
      const through = materials[m + M.through] as number;
      const cutout = materials[m + M.cutout] as number;
      const t = rays.t;
      if (cutout > 0) {
        look(tri, rays.u, rays.v);
        if (alpha >= cutout) return false;
      } else if (through > 0) {
        pr *= through * (materials[m + M.tint] as number);
        pg *= through * (materials[m + M.tint + 1] as number);
        pb *= through * (materials[m + M.tint + 2] as number);
      } else return false;
      gone += t + skin;
      if (gone >= reach) return true;
    }
    return false;
  };

  /* Six ways round the surface's own, and what each would have been given: written by `add`. */
  const ring = new Float64Array(RING * 3);
  const cosTilt = Math.cos(TILT);
  const sinTilt = Math.sin(TILT);
  let nx = 0;
  let ny = 1;
  let nz = 0;
  const unsure = new Float64Array(parts);
  const before = new Float64Array(parts);
  /* A part's own three colours, then how bright each of the six ways round is. */
  const SUMMED = 3 + RING;
  const sums = new Float64Array(parts * SUMMED);
  /* How bright each part is by the ray or the asking that is under way, and the squares of that. */
  const now = new Float64Array(parts);
  const squares = new Float64Array(parts);
  /** How bright a part is so far, facing as the surface does. */
  const summed = (part: number): number => {
    const at = part * SUMMED;
    return (
      0.2126 * (sums[at] as number) +
      0.7152 * (sums[at + 1] as number) +
      0.0722 * (sums[at + 2] as number)
    );
  };
  /** Light of a part from one way: `share` is what it is worth over how much it faced the surface. */
  const add = (
    part: number,
    r: number,
    g: number,
    b: number,
    dx: number,
    dy: number,
    dz: number,
    facing: number,
    share: number,
  ): void => {
    const at = part * SUMMED;
    const own = share * facing;
    sums[at] = (sums[at] as number) + r * own;
    sums[at + 1] = (sums[at + 1] as number) + g * own;
    sums[at + 2] = (sums[at + 2] as number) + b * own;
    const bright = (0.2126 * r + 0.7152 * g + 0.0722 * b) * share;
    if (bright === 0) return;
    now[part] = (now[part] as number) + bright * facing;
    for (let k = 0; k < RING; k++) {
      const turned =
        dx * (ring[k * 3] as number) +
        dy * (ring[k * 3 + 1] as number) +
        dz * (ring[k * 3 + 2] as number);
      if (turned > 0) sums[at + 3 + k] = (sums[at + 3 + k] as number) + bright * turned;
    }
  };

  /* Light asked for directly from a place that faces `fx, fy, fz`, told part by part to `sink`. */
  type Sink = (
    part: number,
    r: number,
    g: number,
    b: number,
    dx: number,
    dy: number,
    dz: number,
    facing: number,
    share: number,
    whole: number,
  ) => void;
  /** What one lamp gives a place that faces `fx, fy, fz`. */
  const lampFrom = (
    i: number,
    ox: number,
    oy: number,
    oz: number,
    fx: number,
    fy: number,
    fz: number,
    sink: Sink,
    share: number,
    isFirst: boolean,
  ): void => {
    const l = i * LAMP;
    if (isFirst && lamps[l + L.whole] === 0) return;
    let dx = (lamps[l + L.x] as number) - ox;
    let dy = (lamps[l + L.y] as number) - oy;
    let dz = (lamps[l + L.z] as number) - oz;
    const radius = lamps[l + L.radius] as number;
    const middle = dx * dx + dy * dy + dz * dz;
    if (middle >= radius * radius) return;
    const away = Math.sqrt(middle);
    /* How bright it is goes by its middle, as the frame has it; what shades it goes by a point on it. */
    const step = Math.min(FALLOFF_STEPS - 1.001, Math.sqrt(away / radius) * (FALLOFF_STEPS - 1));
    const row = (lamps[l + L.falloff] as number) * FALLOFF_STEPS + Math.floor(step);
    const f = step - Math.floor(step);
    let bright = (falloffs[row] as number) * (1 - f) + (falloffs[row + 1] as number) * f;
    if (bright <= 0) return;
    const size = lamps[l + L.size] as number;
    if (size > 0) {
      /* A point of the ball it is, turned any way. */
      const h = next() * 2 - 1;
      const spin = next() * 2 * Math.PI;
      const flat = Math.sqrt(1 - h * h) * size;
      dx += Math.cos(spin) * flat;
      dy += h * size;
      dz += Math.sin(spin) * flat;
    }
    const long = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (long < 1e-6) return;
    dx /= long;
    dy /= long;
    dz /= long;
    const facing = dx * fx + dy * fy + dz * fz;
    if (facing <= 0) return;
    const outer = lamps[l + L.outer] as number;
    const profile = lamps[l + L.profile] as number;
    if (outer > -1 || profile >= 0) {
      const along = -(
        dx * (lamps[l + L.aimX] as number) +
        dy * (lamps[l + L.aimY] as number) +
        dz * (lamps[l + L.aimZ] as number)
      );
      if (outer > -1) {
        const inner = lamps[l + L.inner] as number;
        const s = Math.max(0, Math.min(1, (along - outer) / Math.max(1e-6, inner - outer)));
        bright *= s * s * (3 - 2 * s);
      }
      if (profile >= 0) {
        const angle = (Math.acos(Math.max(-1, Math.min(1, along))) * 180) / Math.PI;
        const p = profile * PROFILE_STEPS + Math.min(PROFILE_STEPS - 2, Math.floor(angle));
        const g = angle - Math.floor(angle);
        bright *= (profiles[p] as number) * (1 - g) + (profiles[p + 1] as number) * g;
      }
      if (bright <= 0) return;
    }
    if (!passes(ox, oy, oz, dx, dy, dz, Math.max(0, long - size))) return;
    sink(
      lamps[l + L.part] as number,
      (lamps[l + L.r] as number) * bright * pr,
      (lamps[l + L.g] as number) * bright * pg,
      (lamps[l + L.b] as number) * bright * pb,
      dx,
      dy,
      dz,
      facing,
      share,
      1,
    );
  };
  /** Two lamps of all that reach a place, each picked as often as it would light it if nothing stood between, and worth as much more. */
  const lampSums = new Float64Array(lampCount);
  const fewLamps = (
    ox: number,
    oy: number,
    oz: number,
    fx: number,
    fy: number,
    fz: number,
    sink: Sink,
    share: number,
  ): void => {
    let total = 0;
    for (let i = 0; i < lampCount; i++) {
      const l = i * LAMP;
      const dx = (lamps[l + L.x] as number) - ox;
      const dy = (lamps[l + L.y] as number) - oy;
      const dz = (lamps[l + L.z] as number) - oz;
      const radius = lamps[l + L.radius] as number;
      const away = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (away < radius) {
        const row =
          (lamps[l + L.falloff] as number) * FALLOFF_STEPS +
          Math.floor(Math.sqrt(away / radius) * (FALLOFF_STEPS - 1));
        /* One that lies behind may still have an edge in sight. */
        const facing = Math.max(0.05, (dx * fx + dy * fy + dz * fz) / Math.max(away, 1e-6));
        const size = lamps[l + L.size] as number;
        if (facing > 0.05 || away < size * 2 || dx * fx + dy * fy + dz * fz > -size)
          total +=
            (0.2126 * (lamps[l + L.r] as number) +
              0.7152 * (lamps[l + L.g] as number) +
              0.0722 * (lamps[l + L.b] as number)) *
            (falloffs[row] as number) *
            facing;
      }
      lampSums[i] = total;
    }
    if (total <= 0) return;
    for (let k = 0; k < LAMPS_LATER; k++) {
      const at = next() * total;
      let low = 0;
      let high = lampCount - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if ((lampSums[middle] as number) > at) high = middle;
        else low = middle + 1;
      }
      const chance =
        ((lampSums[low] as number) - (low === 0 ? 0 : (lampSums[low - 1] as number))) / total;
      if (chance > 0)
        lampFrom(low, ox, oy, oz, fx, fy, fz, sink, share / (chance * LAMPS_LATER), false);
    }
  };
  const asked = (
    ox: number,
    oy: number,
    oz: number,
    fx: number,
    fy: number,
    fz: number,
    sink: Sink,
    share: number,
    isFirst: boolean,
  ): void => {
    if (sun !== null && (isFirst ? sun.whole : sun.bounce)) {
      let [dx, dy, dz] = sun.toward;
      if (sun.wide > 0) {
        const spin = next() * 2 * Math.PI;
        const out = Math.sqrt(next()) * sun.wide;
        aside(dx, dy, dz);
        dx += (sideX * Math.cos(spin) + upX * Math.sin(spin)) * out;
        dy += (sideY * Math.cos(spin) + upY * Math.sin(spin)) * out;
        dz += (sideZ * Math.cos(spin) + upZ * Math.sin(spin)) * out;
        const long = Math.hypot(dx, dy, dz);
        dx /= long;
        dy /= long;
        dz /= long;
      }
      const facing = dx * fx + dy * fy + dz * fz;
      if (facing > 0 && passes(ox, oy, oz, dx, dy, dz, far))
        sink(
          isFirst ? SUN : BOUNCE,
          sun.color[0] * pr,
          sun.color[1] * pg,
          sun.color[2] * pb,
          dx,
          dy,
          dz,
          facing,
          share,
          1,
        );
    }
    if (!isFirst && lampCount > LAMPS_LATER) {
      fewLamps(ox, oy, oz, fx, fy, fz, sink, share);
    } else
      for (let i = 0; i < lampCount; i++) lampFrom(i, ox, oy, oz, fx, fy, fz, sink, share, isFirst);
    for (let i = 0; i < rectCount; i++) {
      const e = i * RECT;
      if (isFirst && rects[e + R.whole] === 0) continue;
      if (!onRect(rects, e, ox, oy, oz)) continue;
      const facing = toX * fx + toY * fy + toZ * fz;
      if (facing <= 0 || (toFacing <= 0 && rects[e + R.twoSided] === 0)) continue;
      const worth = (Math.abs(toFacing) * toArea) / (toLong * toLong * Math.PI);
      if (!passes(ox, oy, oz, toX, toY, toZ, toLong - skin)) continue;
      sink(
        rects[e + R.part] as number,
        (rects[e + R.r] as number) * pr,
        (rects[e + R.r + 1] as number) * pg,
        (rects[e + R.r + 2] as number) * pb,
        toX,
        toY,
        toZ,
        facing,
        share * worth,
        1,
      );
    }
  };

  /** A point picked on a rectangle, as the way to it from a place; false for a place that lies in it. */
  let toX = 0;
  let toY = 0;
  let toZ = 0;
  let toLong = 0;
  let toFacing = 0;
  let toArea = 0;
  const onRect = (list: Float32Array, e: number, ox: number, oy: number, oz: number): boolean => {
    const s = next() * 2 - 1;
    const t = next() * 2 - 1;
    const ux = list[e + 3] as number;
    const uy = list[e + 4] as number;
    const uz = list[e + 5] as number;
    const vx = list[e + 6] as number;
    const vy = list[e + 7] as number;
    const vz = list[e + 8] as number;
    toX = (list[e] as number) + ux * s + vx * t - ox;
    toY = (list[e + 1] as number) + uy * s + vy * t - oy;
    toZ = (list[e + 2] as number) + uz * s + vz * t - oz;
    toLong = Math.sqrt(toX * toX + toY * toY + toZ * toZ);
    if (toLong < 1e-6) return false;
    toX /= toLong;
    toY /= toLong;
    toZ /= toLong;
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    const quarter = Math.sqrt(cx * cx + cy * cy + cz * cz);
    toArea = quarter * 4;
    toFacing = -(toX * cx + toY * cy + toZ * cz) / quarter;
    return true;
  };

  /** Two ways at right angles to one, any two. */
  let sideX = 0;
  let sideY = 0;
  let sideZ = 0;
  let upX = 0;
  let upY = 0;
  let upZ = 0;
  const aside = (x: number, y: number, z: number): void => {
    const sign = z >= 0 ? 1 : -1;
    const a = -1 / (sign + z);
    const b = x * y * a;
    sideX = 1 + sign * x * x * a;
    sideY = sign * b;
    sideZ = -sign * x;
    upX = b;
    upY = sign + y * y * a;
    upZ = -y;
  };

  /** The light of the sky from one way, into `sr, sg, sb`. */
  let sr = 0;
  let sg = 0;
  let sb = 0;
  const skyFrom = (dx: number, dy: number, dz: number): void => {
    sr = 0;
    sg = 0;
    sb = 0;
    if (skyPicture !== null) {
      const { width, height, light } = skyPicture;
      const x = Math.min(
        width - 1,
        Math.floor((Math.atan2(dx, -dz) / (2 * Math.PI) + 0.5) * width),
      );
      const y = Math.min(
        height - 1,
        Math.floor((Math.acos(Math.max(-1, Math.min(1, dy))) / Math.PI) * height),
      );
      const at = (y * width + x) * 3;
      sr = light[at] as number;
      sg = light[at + 1] as number;
      sb = light[at + 2] as number;
    } else if (sky !== null) {
      /* What gives the engine's own mix for every way a surface can face: see `prepare.ts`. */
      const up = dy > 0 ? 1 : 0;
      sr = up === 1 ? sky.above[0] : sky.below[0];
      sg = up === 1 ? sky.above[1] : sky.below[1];
      sb = up === 1 ? sky.above[2] : sky.below[2];
    }
  };

  /* The light one ray brings by way of a surface, part by part, and what shines that it looks at straight. */
  const brought = new Float64Array(parts * 3);
  const straight = new Float64Array(parts * 3);
  const lucky = new LuckyRays(parts);
  let tr = 0;
  let tg = 0;
  let tb = 0;
  const bring: Sink = (part, r, g, b, _dx, _dy, _dz, facing, share) => {
    const at = part * 3;
    const own = facing * share;
    brought[at] = (brought[at] as number) + r * tr * own;
    brought[at + 1] = (brought[at + 1] as number) + g * tg * own;
    brought[at + 2] = (brought[at + 2] as number) + b * tb * own;
  };
  /** Follow a ray from a place; answers 1 where the first thing it meets shows its back. */
  const follow = (
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
  ): number => {
    brought.fill(0);
    straight.fill(0);
    tr = 1;
    tg = 1;
    tb = 1;
    let back = 0;
    let through = 0;
    for (let bounce = 0; bounce <= bounces;) {
      const tri = rays.closest(ox, oy, oz, dx, dy, dz, far);
      if (tri < 0) {
        skyFrom(dx, dy, dz);
        const at = SKY * 3;
        const into = bounce === 0 ? straight : brought;
        into[at] = (into[at] as number) + sr * tr;
        into[at + 1] = (into[at + 1] as number) + sg * tg;
        into[at + 2] = (into[at + 2] as number) + sb * tb;
        return back;
      }
      const m = (triMaterial[tri] as number) * MATERIAL;
      let fx = triNormal[tri * 3] as number;
      let fy = triNormal[tri * 3 + 1] as number;
      let fz = triNormal[tri * 3 + 2] as number;
      const isBack = dx * fx + dy * fy + dz * fz > 0;
      const t = rays.t;
      look(tri, rays.u, rays.v);
      const cutout = materials[m + M.cutout] as number;
      const glass = materials[m + M.through] as number;
      if (cutout > 0 ? alpha < cutout : glass > 0 && next() < glass) {
        if (cutout <= 0) {
          tr *= materials[m + M.tint] as number;
          tg *= materials[m + M.tint + 1] as number;
          tb *= materials[m + M.tint + 2] as number;
        }
        ox += dx * (t + skin);
        oy += dy * (t + skin);
        oz += dz * (t + skin);
        through += 1;
        if (through > 32) return back;
        continue;
      }
      const isTwoSided = (materials[m + M.twoSided] as number) > 0;
      if (isBack) {
        if (!isTwoSided) {
          if (bounce === 0) back = 1;
          return back;
        }
        fx = -fx;
        fy = -fy;
        fz = -fz;
      }
      const gr = materials[m + M.glow] as number;
      const gg = materials[m + M.glow + 1] as number;
      const gb = materials[m + M.glow + 2] as number;
      if (gr + gg + gb > 0) {
        const at = glowPart * 3;
        const into = bounce === 0 ? straight : brought;
        into[at] = (into[at] as number) + gr * tr;
        into[at + 1] = (into[at + 1] as number) + gg * tg;
        into[at + 2] = (into[at + 2] as number) + gb * tb;
      }
      if (bounce === bounces) return back;
      tr *= ar;
      tg *= ag;
      tb *= ab;
      ox += dx * t + fx * skin;
      oy += dy * t + fy * skin;
      oz += dz * t + fz * skin;
      const most = Math.max(tr, tg, tb);
      if (most < 1e-4) return back;
      asked(ox, oy, oz, fx, fy, fz, bring, 1, false);
      /* From the third on a path goes on by how much it still carries, and carries more for it. */
      if (bounce >= 2) {
        /* By the root of it: going by all of it ends nearly every path here, and the few that are left then count for eight. */
        const stays = Math.min(0.95, Math.sqrt(most));
        if (next() >= stays) return back;
        tr /= stays;
        tg /= stays;
        tb /= stays;
      }
      const facing = goOn(ox, oy, oz, fx, fy, fz, next(), next());
      if (facing <= 0) return back;
      dx = goX;
      dy = goY;
      dz = goZ;
      const weight = (facing * INV_PI) / goChance;
      tr *= weight;
      tg *= weight;
      tb *= weight;
      bounce += 1;
    }
    return back;
  };

  /**
   * The next way from a place that faces `fx, fy, fz`, into `goX, goY, goZ`, and how likely it was to be picked whichever way it was,
   * into `goChance`. Answers how much it faces the surface, nothing or less where it goes into it. `a` and `b` are for the plain
   * way, so that whoever asks many times can spread them.
   */
  let goX = 0;
  let goY = 0;
  let goZ = 0;
  let goChance = 0;
  const goOn = (
    ox: number,
    oy: number,
    oz: number,
    fx: number,
    fy: number,
    fz: number,
    a: number,
    b: number,
  ): number => {
    const guided = guide !== null && guide.at(ox, oy, oz, fx, fy, fz) ? GUIDED : 0;
    const aimed = aimCount > 0 ? AIMED : 0;
    const by = guided + aimed > 0 ? next() : 1;
    if (by < aimed) {
      const e = Math.min(aimCount - 1, Math.floor(next() * aimCount)) * RECT;
      if (!onRect(aims, e, ox, oy, oz)) return 0;
      goX = toX;
      goY = toY;
      goZ = toZ;
    } else if (by < aimed + guided && guide !== null) {
      guide.pick(next(), next(), next());
      goX = guide.dx;
      goY = guide.dy;
      goZ = guide.dz;
    } else {
      const spin = a * 2 * Math.PI;
      const flat = Math.sqrt(b);
      const cx = Math.cos(spin) * flat;
      const cy = Math.sin(spin) * flat;
      const cz = Math.sqrt(Math.max(1e-9, 1 - b));
      aside(fx, fy, fz);
      goX = sideX * cx + upX * cy + fx * cz;
      goY = sideY * cx + upY * cy + fy * cz;
      goZ = sideZ * cx + upZ * cy + fz * cz;
    }
    const facing = goX * fx + goY * fy + goZ * fz;
    if (facing <= 1e-6) return 0;
    goChance = (1 - aimed - guided) * facing * INV_PI;
    if (aimed > 0) goChance += aimed * likely(ox, oy, oz, goX, goY, goZ);
    if (guided > 0 && guide !== null) goChance += guided * guide.likely(goX, goY, goZ);
    return facing;
  };

  /** How likely a way was picked by aiming, over all that is aimed at. */
  const likely = (
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
  ): number => {
    let sum = 0;
    for (let i = 0; i < aimCount; i++) {
      const e = i * RECT;
      const ux = aims[e + 3] as number;
      const uy = aims[e + 4] as number;
      const uz = aims[e + 5] as number;
      const vx = aims[e + 6] as number;
      const vy = aims[e + 7] as number;
      const vz = aims[e + 8] as number;
      const cx = uy * vz - uz * vy;
      const cy = uz * vx - ux * vz;
      const cz = ux * vy - uy * vx;
      const quarter = Math.sqrt(cx * cx + cy * cy + cz * cz);
      const slant = (dx * cx + dy * cy + dz * cz) / quarter;
      if (Math.abs(slant) < 1e-6) continue;
      const mx = (aims[e] as number) - ox;
      const my = (aims[e + 1] as number) - oy;
      const mz = (aims[e + 2] as number) - oz;
      const t = (mx * cx + my * cy + mz * cz) / quarter / slant;
      if (t <= 0) continue;
      const hx = dx * t - mx;
      const hy = dy * t - my;
      const hz = dz * t - mz;
      if (Math.abs(hx * ux + hy * uy + hz * uz) > ux * ux + uy * uy + uz * uz) continue;
      if (Math.abs(hx * vx + hy * vy + hz * vz) > vx * vx + vy * vy + vz * vz) continue;
      sum += (t * t) / (Math.abs(slant) * quarter * 4);
    }
    return sum / aimCount;
  };

  const take: Sink = (part, r, g, b, dx, dy, dz, facing, share) =>
    add(part, r, g, b, dx, dy, dz, facing, share);

  /** What a ray found, added, and how much it is by itself: the more those differ the less sure the sum is. */
  const found: Ray = (part, r, g, b, dx, dy, dz, facing, share, beside) => {
    now[part] = 0;
    add(part, r, g, b, dx, dy, dz, facing, share);
    /* With what it looked at straight, whose own square is there already. */
    const mine = now[part] as number;
    squares[part] = (squares[part] as number) + mine * (mine + 2 * beside);
  };

  const learnt = new Float64Array(parts * PATCHES);
  /* Where nothing that shines has a size, one look at each says it all. */
  let isPlain = rectCount === 0 && (sun === null || !sun.whole || sun.wide === 0);
  for (let i = 0; i < lampCount && isPlain; i++) isPlain = lamps[i * LAMP + L.size] === 0;
  return {
    learn(places, looks, from, count, wanted, out, at) {
      learnt.fill(0);
      seed(from + 0x20000000);
      for (let k = from; k < from + count; k++) {
        const p = (looks[k] as number) * PLACE;
        const gx = places[p + 6] as number;
        const gy = places[p + 7] as number;
        const gz = places[p + 8] as number;
        const ox = (places[p] as number) + gx * skin;
        const oy = (places[p + 1] as number) + gy * skin;
        const oz = (places[p + 2] as number) + gz * skin;
        for (let i = 0; i < wanted; i++) {
          /* Evenly over all it sees, and worth as much as it faces it. */
          const y = 1 - 2 * next();
          const spin = 2 * Math.PI * next();
          const flat = Math.sqrt(1 - y * y);
          let dx = Math.cos(spin) * flat;
          let dy = y;
          let dz = Math.sin(spin) * flat;
          let facing = dx * gx + dy * gy + dz * gz;
          if (facing < 0) {
            facing = -facing;
            dx = -dx;
            dy = -dy;
            dz = -dz;
          }
          follow(ox, oy, oz, dx, dy, dz);
          const patch = patchOf(dx, dy, dz);
          for (let part = 0; part < parts; part++) {
            const b = part * 3;
            const bright =
              0.2126 * ((brought[b] as number) + (straight[b] as number)) +
              0.7152 * ((brought[b + 1] as number) + (straight[b + 1] as number)) +
              0.0722 * ((brought[b + 2] as number) + (straight[b + 2] as number));
            learnt[part * PATCHES + patch] =
              (learnt[part * PATCHES + patch] as number) + bright * facing;
          }
        }
      }
      /* Every part has the same say, or a faint sky would never be looked for beside a bright lamp. */
      for (let part = 0; part < parts; part++) {
        let total = 0;
        for (let k = 0; k < PATCHES; k++) total += learnt[part * PATCHES + k] as number;
        if (total > 0)
          for (let k = 0; k < PATCHES; k++)
            out[at + k] = (out[at + k] as number) + (learnt[part * PATCHES + k] as number) / total;
      }
    },
    gather(places, from, count, wanted, out, buried, first) {
      for (let p = 0; p < count; p++) {
        const at = (from + p) * PLACE;
        const gx = places[at + 6] as number;
        const gy = places[at + 7] as number;
        const gz = places[at + 8] as number;
        const ox = (places[at] as number) + gx * skin;
        const oy = (places[at + 1] as number) + gy * skin;
        const oz = (places[at + 2] as number) + gz * skin;
        nx = places[at + 3] as number;
        ny = places[at + 4] as number;
        nz = places[at + 5] as number;
        aside(nx, ny, nz);
        const [ax, ay, az, bx, by, bz] = [sideX, sideY, sideZ, upX, upY, upZ];
        for (let k = 0; k < RING; k++) {
          const c = Math.cos((k / RING) * 2 * Math.PI) * sinTilt;
          const s = Math.sin((k / RING) * 2 * Math.PI) * sinTilt;
          ring[k * 3] = nx * cosTilt + ax * c + bx * s;
          ring[k * 3 + 1] = ny * cosTilt + ay * c + by * s;
          ring[k * 3 + 2] = nz * cosTilt + az * c + bz * s;
        }
        seed(from + p);
        sums.fill(0);
        let backs = 0;
        squares.fill(0);
        const shiftX = next();
        const shiftY = next();
        const directs = isPlain ? 1 : Math.max(1, Math.min(16, Math.round(wanted / 4)));
        /* What light asked for directly and what rays bring are two sums, each as unsure as its own members differ. */
        for (let i = 0; i < directs; i++) {
          now.fill(0);
          asked(ox, oy, oz, nx, ny, nz, take, 1 / directs, true);
          for (let k = 0; k < parts; k++)
            squares[k] = (squares[k] as number) + (now[k] as number) ** 2;
        }
        for (let k = 0; k < parts; k++) {
          const mean = summed(k);
          unsure[k] = Math.max(
            0,
            ((squares[k] as number) - (mean * mean) / directs) *
              (directs > 1 ? directs / (directs - 1) : 1),
          );
          before[k] = mean;
        }
        squares.fill(0);
        lucky.begin();
        for (let i = 0; i < wanted; i++) {
          /* The plain ones are spread evenly over the half of everything the surface sees, and shifted for each place. */
          const e1 = (shiftX + (i + 0.5) * 0.7548776662466927) % 1;
          const e2 = (shiftY + (i + 0.5) * 0.5698402909980532) % 1;
          const facing = goOn(ox, oy, oz, nx, ny, nz, e1, e2);
          const dx = goX;
          const dy = goY;
          const dz = goZ;
          const chance = goChance;
          /* Under its own triangle, which a bent surface's facing points at near its edge. */
          if (facing <= 0 || dx * gx + dy * gy + dz * gz <= 1e-6) continue;
          backs += follow(ox, oy, oz, dx, dy, dz);
          const share = INV_PI / chance / wanted;
          for (let part = 0; part < parts; part++) {
            const b = part * 3;
            const r = brought[b] as number;
            const g = brought[b + 1] as number;
            const l = brought[b + 2] as number;
            now[part] = 0;
            add(
              part,
              straight[b] as number,
              straight[b + 1] as number,
              straight[b + 2] as number,
              dx,
              dy,
              dz,
              facing,
              share,
            );
            const beside = now[part] as number;
            if (r + g + l > 0 && lucky.put(part, r, g, l, dx, dy, dz, facing, share, beside, found))
              add(part, r, g, l, dx, dy, dz, facing, share);
            squares[part] = (squares[part] as number) + (now[part] as number) ** 2;
          }
        }
        lucky.end(wanted, found);
        buried[first + p] = backs / wanted;
        for (let k = 0; k < parts; k++) {
          const from = k * SUMMED;
          const to = ((first + p) * parts + k) * GATHERED;
          for (let c = 0; c < 3; c++) out[to + c] = sums[from + c] as number;
          let turned = 0;
          let along = 0;
          let across = 0;
          for (let w = 0; w < RING; w++) {
            const bright = sums[from + 3 + w] as number;
            turned += bright;
            along += bright * Math.cos((w / RING) * 2 * Math.PI);
            across += bright * Math.sin((w / RING) * 2 * Math.PI);
          }
          out[to + TURNED] = turned / RING;
          along *= 2 / RING / sinTilt;
          across *= 2 / RING / sinTilt;
          out[to + SLOPE] = ax * along + bx * across;
          out[to + SLOPE + 1] = ay * along + by * across;
          out[to + SLOPE + 2] = az * along + bz * across;
          const mean = summed(k) - (before[k] as number);
          const rest =
            wanted > 1
              ? ((squares[k] as number) - (mean * mean) / wanted) * (wanted / (wanted - 1))
              : 0;
          out[to + UNSURE] = (unsure[k] as number) + Math.max(0, rest);
        }
      }
    },
    air(places, from, count, wanted, out, buried, first) {
      const basis = new Float64Array(9);
      for (let p = 0; p < count; p++) {
        const at = (from + p) * 3;
        const ox = places[at] as number;
        const oy = places[at + 1] as number;
        const oz = places[at + 2] as number;
        const to = (first + p) * parts * 27;
        out.fill(0, to, to + parts * 27);
        seed(from + p + 0x40000000);
        let backs = 0;
        const put = (
          part: number,
          r: number,
          g: number,
          b: number,
          dx: number,
          dy: number,
          dz: number,
          share: number,
        ): void => {
          basis[0] = 0.282095;
          basis[1] = 0.488603 * dy;
          basis[2] = 0.488603 * dz;
          basis[3] = 0.488603 * dx;
          basis[4] = 1.092548 * dx * dy;
          basis[5] = 1.092548 * dy * dz;
          basis[6] = 0.315392 * (3 * dz * dz - 1);
          basis[7] = 1.092548 * dx * dz;
          basis[8] = 0.546274 * (dx * dx - dy * dy);
          const o = to + part * 27;
          for (let k = 0; k < 9; k++) {
            const w = (basis[k] as number) * share;
            out[o + k * 3] = (out[o + k * 3] as number) + r * w;
            out[o + k * 3 + 1] = (out[o + k * 3 + 1] as number) + g * w;
            out[o + k * 3 + 2] = (out[o + k * 3 + 2] as number) + b * w;
          }
        };
        /* A light asked for directly comes from one way: as much as it gives a surface that faces it, over pi, is what it is there. */
        const directs = Math.max(1, Math.min(wanted, 16));
        for (let i = 0; i < directs; i++)
          for (const side of [1, -1])
            asked(
              ox,
              oy,
              oz,
              0,
              side,
              0,
              (part, r, g, b, dx, dy, dz, _facing, share) =>
                put(part, r, g, b, dx, dy, dz, share * Math.PI),
              1 / directs,
              true,
            );
        const shiftX = next();
        const shiftY = next();
        const taken: Ray = (part, r, g, b, dx, dy, dz, _facing, share) =>
          put(part, r, g, b, dx, dy, dz, share);
        lucky.begin();
        for (let i = 0; i < wanted; i++) {
          const h = 1 - 2 * ((shiftY + (i + 0.5) * 0.5698402909980532) % 1);
          const spin = ((shiftX + (i + 0.5) * 0.7548776662466927) % 1) * 2 * Math.PI;
          const flat = Math.sqrt(1 - h * h);
          const dx = Math.cos(spin) * flat;
          const dz = Math.sin(spin) * flat;
          backs += follow(ox, oy, oz, dx, h, dz);
          for (let part = 0; part < parts; part++) {
            const b = part * 3;
            const share = (4 * Math.PI) / wanted;
            const r = brought[b] as number;
            const g = brought[b + 1] as number;
            const l = brought[b + 2] as number;
            if (r + g + l > 0 && lucky.put(part, r, g, l, dx, h, dz, 1, share, 0, taken))
              put(part, r, g, l, dx, h, dz, share);
            put(
              part,
              straight[b] as number,
              straight[b + 1] as number,
              straight[b + 2] as number,
              dx,
              h,
              dz,
              share,
            );
          }
        }
        lucky.end(wanted, taken);
        buried[first + p] = backs / wanted;
      }
    },
  };
}
