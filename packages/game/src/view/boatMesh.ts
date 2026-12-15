/**
 * Boats made from numbers: a hull of overlapping planks on ribs, closed by a transom astern and a stem at the bow, with its
 * gunwale, floorboards and seats, and a wheelhouse and a mast where they are asked for.
 *
 * The hull is a row of sections from stern to bow. A section is a quarter ellipse each side, from the keel's middle round
 * the bilge to the gunwale, as wide and as high as that place along it asks: full amidships, narrowing to nothing at the bow
 * and to three quarters at a square stern, its keel rising forward and its gunwale rising at both ends. Each plank is a band
 * of that, flat between two sections as a plank is, and the lower edge of each stands a finger proud of the one below, which
 * is all clinker building is to the eye. The inside is the same surface a plank's thickness in, which is what keeps the sea
 * out of the picture of a boat: the floorboards are above its water.
 *
 * What it gives up is everything a boatbuilder would know: no frames sawn to shape, no knees, no fastenings. What it gives
 * is a boat of any size and colour that costs a game nothing to download and casts the shadow a boat casts.
 */
import { MeshBuilder, hullBreadth } from '@driftengine/core';
import type { MeshData, Vec3 } from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';

export interface BoatLook {
  readonly length: number;
  readonly beam: number;
  readonly depth: number;
  readonly color: string;
  readonly trim: string;
  readonly inside: string;
  readonly seats: number;
  readonly rowlocks: boolean;
  readonly cabin: boolean;
  readonly mast: string;
}

/** Sections from stern to bow, and planks a side. */
const SECTIONS = 28;
const PLANKS = 7;
/** How far each plank's lower edge stands out from the one under it, and how thick a plank is. */
const LAP = 0.012;
const THICK = 0.035;

/** Where along it the seats are, as a part of its length from the middle: spread over its middle seven tenths. */
export function seatPlaces(seats: number): number[] {
  return Array.from({ length: seats }, (_, i) => -0.35 + (0.7 * (i + 0.5)) / seats);
}

/** How high its floorboards and its seats are over the keel, as parts of its depth. */
export const FLOOR = 0.24;
/** How high the splinters of a broken mast stand over the break, metres, round it. */
const SPLINTERS = [0.32, 0.12, 0.22, 0.08, 0.27, 0.15] as const;
export const SEAT = 0.58;
/** How far forward of the middle seat the rowlocks are, in metres. */
export const ROWLOCK = 0.3;

/** Half its breadth at a place along it, as the water that keeps it dry inside has it (`hullBreadth`). */
const breadth = hullBreadth;

/** How high its keel is there, rising to half its depth at the bow, and a little at the stern. */
const keelAt = (s: number, depth: number): number =>
  depth * (0.5 * Math.max(0, (s - 0.5) / 0.5) ** 2 + 0.06 * Math.max(0, (-s - 0.75) / 0.25));

/** How high its gunwale is there: its depth amidships, rising at both ends and most at the bow. */
const gunwaleAt = (s: number, depth: number): number =>
  depth * (1 + 0.16 * s * s + 0.1 * Math.max(0, s) ** 2);

/** A shade of a colour that differs a little from plank to plank, the same for the same plank every time. */
function shade(color: Vec3, a: number, b: number): Vec3 {
  const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  const f = 0.9 + 0.12 * (h - Math.floor(h));
  return [color[0] * f, color[1] * f, color[2] * f];
}

export function boatMesh(look: BoatLook): MeshData {
  const { length: L, beam: B, depth: D } = look;
  const hull = linearColor(look.color) as Vec3;
  const trim = linearColor(look.trim) as Vec3;
  const wood = linearColor(look.inside) as Vec3;
  const dark: Vec3 = [0.03, 0.032, 0.036];
  const out = new MeshBuilder();

  /**
   * A quad wound so that it lights from `towards`. At the bow a plank narrows to nothing, so two of its corners may be one:
   * it is turned until its first corner is not one of them, and one with no area at all is left out.
   */
  const cross = (a: Vec3, b: Vec3, d: Vec3): Vec3 => {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  const face = (
    a: Vec3,
    b: Vec3,
    c: Vec3,
    d: Vec3,
    towards: Vec3,
    color: Vec3,
    specular = 0,
  ): void => {
    const corners = [a, b, c, d];
    for (let turn = 0; turn < 4; turn += 1) {
      const [p, q, r, t] = [0, 1, 2, 3].map((k) => corners[(k + turn) % 4] as Vec3) as [
        Vec3,
        Vec3,
        Vec3,
        Vec3,
      ];
      const n = cross(p, q, t);
      if (Math.hypot(n[0], n[1], n[2]) < 1e-9) continue;
      if (n[0] * towards[0] + n[1] * towards[1] + n[2] * towards[2] >= 0)
        out.addQuad(p, q, r, t, color, 0, specular);
      else out.addQuad(p, t, r, q, color, 0, specular);
      return;
    }
  };

  /* A point of a section, its outward normal, and the same a plank's thickness in. `side` is +1 for its left, +x. */
  const point = (s: number, u: number, side: number, inset: number, proud: number): Vec3 => {
    const w = Math.max(0, (B / 2) * breadth(s) - inset);
    const k = keelAt(s, D) + inset;
    const g = gunwaleAt(s, D);
    const t = (u * Math.PI) / 2;
    const nx = (g - k) * Math.sin(t);
    const ny = -w * Math.cos(t);
    const n = Math.hypot(nx, ny) || 1;
    return [
      side * (w * Math.sin(t) + (proud * nx) / n),
      k + (g - k) * (1 - Math.cos(t)) + (proud * ny) / n,
      (s * L) / 2,
    ];
  };
  const along = (i: number): number => -1 + (2 * i) / SECTIONS;

  for (const side of [1, -1]) {
    for (let j = 0; j < PLANKS; j += 1) {
      const u0 = j / PLANKS;
      const u1 = (j + 1) / PLANKS;
      /* The top plank is the sheer strake, in the gunwale's colour; the rest in the hull's, plank by plank. */
      const color = j === PLANKS - 1 ? trim : hull;
      for (let i = 0; i < SECTIONS; i += 1) {
        const [s0, s1] = [along(i), along(i + 1)];
        const plank = shade(color, Math.floor(i / 5) + j * 7, side);
        const outward: Vec3 = [
          side * Math.sin(((u0 + u1) * Math.PI) / 4),
          -Math.cos(((u0 + u1) * Math.PI) / 4),
          0,
        ];
        face(
          point(s0, u0, side, 0, LAP),
          point(s1, u0, side, 0, LAP),
          point(s1, u1, side, 0, 0),
          point(s0, u1, side, 0, 0),
          outward,
          plank,
          0.15,
        );
        const inward: Vec3 = [-outward[0], -outward[1], 0];
        face(
          point(s0, u0, side, THICK, 0),
          point(s1, u0, side, THICK, 0),
          point(s1, u1, side, THICK, 0),
          point(s0, u1, side, THICK, 0),
          inward,
          shade(wood, i + j * 3, side * 2),
        );
      }
    }
    /* The gunwale's top, from the outside of the planks to the inside, and the rubbing strake below it. */
    for (let i = 0; i < SECTIONS; i += 1) {
      const [s0, s1] = [along(i), along(i + 1)];
      face(
        point(s0, 1, side, 0, 0.03),
        point(s1, 1, side, 0, 0.03),
        point(s1, 1, side, THICK, 0),
        point(s0, 1, side, THICK, 0),
        [0, 1, 0],
        trim,
        0.2,
      );
      const top0 = point(s0, 1, side, 0, 0.03);
      const top1 = point(s1, 1, side, 0, 0.03);
      face(
        top0,
        top1,
        [top1[0], top1[1] - 0.07, top1[2]],
        [top0[0], top0[1] - 0.07, top0[2]],
        [side, 0, 0],
        trim,
        0.2,
      );
    }
  }

  /* The transom, outside and in, plank by plank across the stern. */
  for (let j = 0; j < PLANKS; j += 1) {
    const [u0, u1] = [j / PLANKS, (j + 1) / PLANKS];
    face(
      point(-1, u0, 1, 0, 0),
      point(-1, u1, 1, 0, 0),
      point(-1, u1, -1, 0, 0),
      point(-1, u0, -1, 0, 0),
      [0, 0, -1],
      shade(hull, j, 9),
    );
    const lift = (p: Vec3): Vec3 => [p[0], p[1], p[2] + THICK];
    face(
      lift(point(-1, u0, 1, THICK, 0)),
      lift(point(-1, u1, 1, THICK, 0)),
      lift(point(-1, u1, -1, THICK, 0)),
      lift(point(-1, u0, -1, THICK, 0)),
      [0, 0, 1],
      shade(wood, j, 11),
    );
  }
  const sternTop = gunwaleAt(-1, D);
  const sternHalf = (B / 2) * breadth(-1);
  out.addBox([0, sternTop + 0.01, -L / 2 + THICK / 2], [sternHalf + 0.03, 0.03, THICK], trim);

  /* The stem up the bow, and the keel under all of it. */
  const bowLow = keelAt(1, D);
  const bowHigh = gunwaleAt(1, D);
  out.addBox(
    [0, (bowLow + bowHigh) / 2, L / 2],
    [0.035, (bowHigh - bowLow) / 2 + 0.03, 0.04],
    trim,
  );
  out.addBox([0, keelAt(0, D) - 0.03, 0], [0.04, 0.035, L * 0.42], dark);

  /* The floorboards: planks along it at the height of its floor, as wide as the hull is at that height. */
  const floor = FLOOR * D;
  const inner = (s: number, y: number): number => {
    const w = Math.max(0, (B / 2) * breadth(s) - THICK);
    const k = keelAt(s, D) + THICK;
    const g = gunwaleAt(s, D);
    if (y <= k) return 0;
    const c = 1 - (y - k) / (g - k);
    return w * Math.sqrt(Math.max(0, 1 - c * c));
  };
  const boards = 5;
  for (let i = 0; i < SECTIONS; i += 1) {
    const [s0, s1] = [along(i), along(i + 1)];
    const [w0, w1] = [inner(s0, floor), inner(s1, floor)];
    if (w0 <= 0.02 || w1 <= 0.02) continue;
    for (let b = 0; b < boards; b += 1) {
      const [a0, a1] = [-1 + (2 * b) / boards + 0.012, -1 + (2 * (b + 1)) / boards - 0.012];
      face(
        [w0 * a0, floor, (s0 * L) / 2],
        [w1 * a0, floor, (s1 * L) / 2],
        [w1 * a1, floor, (s1 * L) / 2],
        [w0 * a1, floor, (s0 * L) / 2],
        [0, 1, 0],
        shade(wood, b * 5 + Math.floor(i / 6), 3),
      );
    }
  }

  /* Ribs inside, from the floor up to the gunwale, every forty-five centimetres. */
  const ribs = Math.max(2, Math.floor(L / 0.45));
  for (let r = 1; r < ribs; r += 1) {
    const s = -1 + (2 * r) / ribs;
    const z = (s * L) / 2;
    for (const side of [1, -1]) {
      for (let j = 0; j < PLANKS; j += 1) {
        const [u0, u1] = [j / PLANKS, (j + 1) / PLANKS];
        const p0 = point(s, u0, side, THICK + 0.018, 0);
        const p1 = point(s, u1, side, THICK + 0.018, 0);
        if (p1[1] < floor) continue;
        const inward: Vec3 = [
          -side * Math.sin(((u0 + u1) * Math.PI) / 4),
          Math.cos(((u0 + u1) * Math.PI) / 4),
          0,
        ];
        face(
          [p0[0], Math.max(p0[1], floor), z - 0.025],
          [p0[0], Math.max(p0[1], floor), z + 0.025],
          [p1[0], p1[1], z + 0.025],
          [p1[0], p1[1], z - 0.025],
          inward,
          shade(wood, r, 21 + side),
        );
      }
    }
  }

  /* Seats across it, and rowlocks on the gunwale by the middle one. */
  const seatY = SEAT * D;
  const places = seatPlaces(look.seats);
  for (const place of places) {
    const s = place * 2;
    const w = inner(s, seatY);
    if (w > 0.05) out.addBox([0, seatY, place * L], [w, 0.022, 0.13], shade(wood, place * 40, 5));
  }
  if (look.rowlocks && places.length > 0) {
    const middle = places.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
    const s = middle * 2;
    for (const side of [1, -1]) {
      /* A hand's breadth forward of the seat, where an oar's loom crosses the gunwale. */
      const at = point(s + (2 * ROWLOCK) / L, 1, side, THICK / 2, 0);
      out.addBox([at[0], at[1] + 0.05, at[2]], [0.025, 0.05, 0.035], dark, 0, 0.6);
    }
  }

  /* A wheelhouse over the stern half, its windows dark glass; a mast a third of the way back from the bow. */
  if (look.cabin) {
    const [aft, fore] = [-0.4 * L, -0.02 * L];
    const width = Math.min(inner(-0.8, floor), inner(-0.04, floor)) * 0.85;
    const height = Math.max(1, D * 1.5);
    const mid = (aft + fore) / 2;
    const half = (fore - aft) / 2;
    out.addBox([0, floor + height / 2, mid], [width, height / 2, half], trim, 0, 0.1);
    out.addBox(
      [0, floor + height + 0.05, mid],
      [width + 0.08, 0.05, half + 0.08],
      [0.08, 0.085, 0.095],
      0,
      0.2,
    );
    const glass: Vec3 = [0.02, 0.03, 0.04];
    const sill = floor + height * 0.55;
    const head = floor + height * 0.88;
    face(
      [-width * 0.85, sill, fore + 0.006],
      [width * 0.85, sill, fore + 0.006],
      [width * 0.85, head, fore + 0.006],
      [-width * 0.85, head, fore + 0.006],
      [0, 0, 1],
      glass,
      0.9,
    );
    for (const side of [1, -1])
      face(
        [side * (width + 0.006), sill, aft + half * 0.3],
        [side * (width + 0.006), sill, fore - half * 0.3],
        [side * (width + 0.006), head, fore - half * 0.3],
        [side * (width + 0.006), head, aft + half * 0.3],
        [side, 0, 0],
        glass,
        0.9,
      );
  }
  if (look.mast !== 'none') {
    const z = (0.5 - 1 / 3) * L;
    const whole = Math.min(0.9 * L, 9);
    const tall = look.mast === 'broken' ? whole * 0.38 : whole;
    const radius = Math.max(0.05, L * 0.009);
    out.addCylinder(
      [0, floor + tall / 2, z],
      radius,
      tall / 2,
      'y',
      [0.16, 0.15, 0.14],
      0,
      10,
      0.1,
    );
    /*
     * Snapped: the bare wood of the break, and splinters of it standing up from the stump, each of its own height and all of
     * them within the mast, so that what is left of it reads as torn and not as something stuck to its top.
     */
    if (look.mast === 'broken') {
      const wood: Vec3 = [0.78, 0.7, 0.56];
      out.addCylinder([0, floor + tall + 0.004, z], radius * 0.98, 0.005, 'y', wood, 0, 10);
      SPLINTERS.forEach((high, i) => {
        const turn = (i / SPLINTERS.length) * Math.PI * 2 + 0.4;
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        out.addOrientedBox(
          [c * radius * 0.55, floor + tall + high / 2, z + s * radius * 0.55],
          [radius * 0.2, high / 2, radius * 0.18],
          [c, 0, s],
          wood,
        );
      });
    }
  }
  return out.build();
}
