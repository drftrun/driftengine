/**
 * Cloth a thing holds: a flag by its pole, a banner or a curtain by its top, a sheet by its two top corners, blown by the
 * one wind and falling over what is solid.
 *
 * In the picture and not in the run, because nothing a game decides waits on where a flag's corner is: it is stepped a
 * sixtieth at a time from the frame's clock, meets whatever is solid and whoever walks there, and pushes none of them back. What that gives up is a
 * cloth that moves what it lies on, which the engine can do and a game made here has not asked for.
 */
import { CLOTHS, ClothBody, makeClothGrid } from '@driftengine/physics';
import type { PhysicsWorld } from '@driftengine/physics';
import type { MeshData, MeshHandle, RendererApi, ShadowCasterSink } from '@driftengine/core';
import { hashToUnit } from '@driftengine/core';
import { isCloth } from '../people/drape.ts';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import { CHARACTER, SOLID } from '../runtime/solids.ts';
import type { Thing } from '../runtime/thing.ts';

const STEP = 1 / 60;
/** What air takes from cloth in kilos a square metre a second, and how much of the wind any cloth takes on in one. */
const AIR = 0.22;
const LIGHT = 1.4;
/** How much a stiffness of one newton a metre gives here. */
const BENDS = 0.0015;
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

interface Sheet {
  readonly key: string;
  /** How much of the wind it takes on in a second. */
  readonly light: number;
  readonly cloth: ClothBody;
  readonly columns: number;
  readonly rows: number;
  /** Each particle where it hangs, in the thing's own space, for the ones held to follow it. */
  readonly rest: Float32Array;
  readonly held: readonly number[];
  readonly data: MeshData;
  readonly mesh: MeshHandle;
  owed: number;
  used: number;
}

export class Cloths {
  private readonly sheets = new Map<string, Sheet>();
  private frame = 0;

  constructor(private readonly renderer: RendererApi) {}

  update(play: Play, dt: number, windX: number, windZ: number, seconds: number): void {
    this.frame += 1;
    const world: PhysicsWorld | null = play.solids.world;
    for (const thing of play.having('cloth')) {
      if (!thing.shown) continue;
      const sheet = this.sheetOf(thing);
      sheet.used = this.frame;
      this.hold(sheet, thing);
      /* A sixtieth at a time, and no more than four a frame: a frame that took a second is not a second of cloth. */
      sheet.owed = Math.min(sheet.owed + dt, STEP * 4);
      const catches = thing.number('cloth', 'catches');
      while (sheet.owed >= STEP) {
        sheet.owed -= STEP;
        this.blow(sheet, windX * catches, windZ * catches, seconds);
        sheet.cloth.step(world, STEP);
        this.hold(sheet, thing);
      }
      this.refresh(sheet);
    }
    for (const [id, sheet] of this.sheets)
      if (sheet.used !== this.frame) {
        this.renderer.disposeMesh(sheet.mesh);
        this.sheets.delete(id);
      }
  }

  draw(): void {
    for (const sheet of this.sheets.values()) this.renderer.drawMesh(sheet.mesh, IDENTITY);
  }

  cast(sink: ShadowCasterSink): void {
    for (const sheet of this.sheets.values()) sink.mesh(sheet.mesh, IDENTITY);
  }

  dispose(): void {
    for (const sheet of this.sheets.values()) this.renderer.disposeMesh(sheet.mesh);
    this.sheets.clear();
  }

  /** The sheet a thing holds, made again when its size, its kind or its colour changes. */
  private sheetOf(thing: Thing): Sheet {
    const kind = thing.text('cloth', 'kind');
    const width = Math.max(0.1, thing.number('cloth', 'width'));
    const height = Math.max(0.1, thing.number('cloth', 'height'));
    const color = thing.text('cloth', 'color');
    const made = thing.text('cloth', 'made');
    const of = isCloth(made) ? CLOTHS[made] : null;
    const key = `${kind}|${made}|${width}|${height}|${color}`;
    const known = this.sheets.get(thing.id);
    if (known !== undefined && known.key === key) return known;
    if (known !== undefined) this.renderer.disposeMesh(known.mesh);
    /* About sixteen cells along the longer side: enough to fold, few enough to step every frame. */
    const spacing = Math.max(width, height) / 16;
    const columns = Math.max(2, Math.round(width / spacing) + 1);
    const rows = Math.max(2, Math.round(height / spacing) + 1);
    const grid = makeClothGrid(columns, rows, spacing);
    const rest = new Float32Array(columns * rows * 3);
    for (let r = 0; r < rows; r += 1)
      for (let c = 0; c < columns; c += 1)
        rest.set(
          [(c / (columns - 1)) * width, -(r / (rows - 1)) * height, 0],
          (r * columns + c) * 3,
        );
    const m = thing.node.worldMatrix;
    for (let i = 0; i < columns * rows; i += 1) place(m, rest, i, grid.positions, i * 3);
    const cloth = new ClothBody(grid.positions, grid.links, grid.bendLinks, {
      damping: kind === 'curtain' ? 1.2 : 0.08,
      bendCompliance: of === null ? (kind === 'curtain' ? 0.002 : 0.0005) : BENDS / of.stiffness,
      /* A zone is a place and stops nothing. */
      filter: { mask: SOLID | CHARACTER },
    });
    const held: number[] = [];
    for (let r = 0; r < rows; r += 1)
      for (let c = 0; c < columns; c += 1) {
        const top = r === 0;
        const holds =
          kind === 'flag'
            ? c === 0
            : kind === 'sheet'
              ? top && (c === 0 || c === columns - 1)
              : top;
        if (holds) held.push(r * columns + c);
      }
    for (const i of held) cloth.pin(i);
    const tint: [number, number, number] = [1, 1, 1];
    linearColor(color, tint);
    const count = columns * rows;
    const indices: number[] = [];
    for (let r = 0; r + 1 < rows; r += 1)
      for (let c = 0; c + 1 < columns; c += 1) {
        const a = r * columns + c;
        /* Both faces, so it is seen from either side and lit on the side the light is. */
        indices.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
        indices.push(a, a + 1, a + columns, a + 1, a + columns + 1, a + columns);
      }
    const data: MeshData = {
      positions: new Float32Array(cloth.position),
      normals: new Float32Array(count * 3),
      colors: new Float32Array(count * 3).map((_, i) => tint[i % 3] as number),
      emissive: new Float32Array(count),
      indices: Uint32Array.from(indices),
    };
    const sheet: Sheet = {
      key,
      light: of === null ? LIGHT : AIR / of.weight,
      cloth,
      columns,
      rows,
      rest,
      held,
      data,
      mesh: this.renderer.createMesh(data, { dynamic: true }),
      owed: 0,
      used: this.frame,
    };
    this.sheets.set(thing.id, sheet);
    return sheet;
  }

  /** What it is held by goes where the thing is. */
  private hold(sheet: Sheet, thing: Thing): void {
    const m = thing.drawn;
    const { position, velocity } = sheet.cloth;
    for (const i of sheet.held) {
      place(m, sheet.rest, i, position, i * 3);
      velocity.fill(0, i * 3, i * 3 + 3);
    }
  }

  /** The wind on every particle that is free, a little more or less on each and from moment to moment, which is a flutter. */
  private blow({ cloth, light }: Sheet, x: number, z: number, seconds: number): void {
    const beat = Math.floor(seconds * 7);
    for (let i = 0; i < cloth.count; i += 1) {
      if (cloth.invMass[i] === 0) continue;
      const gust = 0.6 + hashToUnit(i * 31 + beat) * 0.8;
      cloth.velocity[i * 3] = (cloth.velocity[i * 3] as number) + x * gust * STEP * light;
      cloth.velocity[i * 3 + 1] =
        (cloth.velocity[i * 3 + 1] as number) +
        (hashToUnit(i + beat * 13) - 0.5) * STEP * 2 * (light / LIGHT);
      cloth.velocity[i * 3 + 2] = (cloth.velocity[i * 3 + 2] as number) + z * gust * STEP * light;
    }
  }

  /** Its particles into its mesh, with a normal each from those either side of it. */
  private refresh(sheet: Sheet): void {
    const { columns, rows } = sheet;
    const { positions, normals } = sheet.data;
    positions.set(sheet.cloth.position);
    for (let r = 0; r < rows; r += 1)
      for (let c = 0; c < columns; c += 1) {
        const left = (r * columns + Math.max(0, c - 1)) * 3;
        const right = (r * columns + Math.min(columns - 1, c + 1)) * 3;
        const up = (Math.max(0, r - 1) * columns + c) * 3;
        const down = (Math.min(rows - 1, r + 1) * columns + c) * 3;
        const ux = (positions[right] as number) - (positions[left] as number);
        const uy = (positions[right + 1] as number) - (positions[left + 1] as number);
        const uz = (positions[right + 2] as number) - (positions[left + 2] as number);
        const vx = (positions[down] as number) - (positions[up] as number);
        const vy = (positions[down + 1] as number) - (positions[up + 1] as number);
        const vz = (positions[down + 2] as number) - (positions[up + 2] as number);
        const nx = vy * uz - vz * uy;
        const ny = vz * ux - vx * uz;
        const nz = vx * uy - vy * ux;
        const long = Math.hypot(nx, ny, nz) || 1;
        const at = (r * columns + c) * 3;
        normals[at] = nx / long;
        normals[at + 1] = ny / long;
        normals[at + 2] = nz / long;
      }
    this.renderer.updateMesh(sheet.mesh, positions, normals);
  }
}

/** A particle's resting place carried by the thing's matrix into the world, written where it is asked. */
function place(
  m: ArrayLike<number>,
  rest: Float32Array,
  i: number,
  out: Float32Array,
  at: number,
): void {
  const x = rest[i * 3] as number;
  const y = rest[i * 3 + 1] as number;
  const z = rest[i * 3 + 2] as number;
  out[at] = (m[0] as number) * x + (m[4] as number) * y + (m[8] as number) * z + (m[12] as number);
  out[at + 1] =
    (m[1] as number) * x + (m[5] as number) * y + (m[9] as number) * z + (m[13] as number);
  out[at + 2] =
    (m[2] as number) * x + (m[6] as number) * y + (m[10] as number) * z + (m[14] as number);
}
