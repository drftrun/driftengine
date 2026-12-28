/** Streets, drawn: the buildings of each as one mesh, and the lamps along each road as another. */
import { MeshBuilder } from '@driftengine/core';
import type {
  MeshData,
  MeshHandle,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
  Vec3,
} from '@driftengine/core';
import { buildingsOf } from '../road/buildings.ts';
import type { Building } from '../road/buildings.ts';
import { LAMP_ARM, LAMP_HEIGHT, streetLamps } from '../road/lamps.ts';
import type { StreetLamp } from '../road/lamps.ts';
import { roadOf } from '../road/roads.ts';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Images } from './images.ts';
import { wear } from './dressed.ts';
import { worldly } from './placing.ts';

/** Walls as a street has them: brick, plaster, concrete, painted metal. */
const WALLS: readonly Vec3[] = [
  [0.36, 0.33, 0.29],
  [0.28, 0.17, 0.12],
  [0.42, 0.41, 0.38],
  [0.2, 0.23, 0.27],
  [0.45, 0.38, 0.28],
  [0.24, 0.25, 0.24],
  [0.52, 0.5, 0.46],
  [0.16, 0.18, 0.22],
];

/** Boxes turned about y, with their walls measured in metres so that a floor of windows is a floor high. */
function streetMesh(all: readonly Building[]): MeshData {
  const faces = all.reduce((sum, one) => sum + (one.tall > 26 ? 15 : 10), 0);
  const positions = new Float32Array(faces * 12);
  const normals = new Float32Array(faces * 12);
  const colors = new Float32Array(faces * 12);
  const uvs = new Float32Array(faces * 8);
  const emissive = new Float32Array(faces * 4);
  const indices = new Uint32Array(faces * 6);
  let n = 0;
  const box = (
    one: Building,
    deep: number,
    wide: number,
    from: number,
    to: number,
    tone: Vec3,
    plain: boolean,
  ): void => {
    const [s, c] = [Math.sin(one.turn), Math.cos(one.turn)];
    const at = (x: number, y: number, z: number): Vec3 => [
      one.x + x * c + z * s,
      one.y + y,
      one.z - x * s + z * c,
    ];
    const face = (
      corners: readonly Vec3[],
      nx: number,
      ny: number,
      nz: number,
      across: number,
      blank: boolean,
    ): void => {
      const v = n * 4;
      for (let k = 0; k < 4; k += 1) {
        positions.set(corners[k] as Vec3, (v + k) * 3);
        normals.set([nx * c + nz * s, ny, -nx * s + nz * c], (v + k) * 3);
        colors.set(tone, (v + k) * 3);
        /* Each building begins somewhere else along the pattern, so no two have the same rooms lit. */
        const shift = blank ? 0 : (one.seed % 8) * 2;
        const rise = blank ? 0 : (Math.floor(one.seed / 8) % 8) * 3.25;
        const u = k === 0 || k === 3 ? 0 : across;
        uvs.set(blank ? [0.12, 0.16] : [u + shift, (k < 2 ? from : to) + rise], (v + k) * 2);
      }
      /* A picture of lights only scales what a surface gives off, so the walls that have windows say they give off. */
      if (!blank) emissive.fill(1, v, v + 4);
      indices.set([v, v + 1, v + 2, v, v + 2, v + 3], n * 6);
      n += 1;
    };
    const fit = (length: number): number => Math.max(2, Math.round((length * 2) / 2) * 2);
    face(
      [at(deep, from, wide), at(deep, from, -wide), at(deep, to, -wide), at(deep, to, wide)],
      1,
      0,
      0,
      fit(wide),
      plain,
    );
    face(
      [at(-deep, from, -wide), at(-deep, from, wide), at(-deep, to, wide), at(-deep, to, -wide)],
      -1,
      0,
      0,
      fit(wide),
      plain,
    );
    face(
      [at(-deep, from, wide), at(deep, from, wide), at(deep, to, wide), at(-deep, to, wide)],
      0,
      0,
      1,
      fit(deep),
      plain,
    );
    face(
      [at(deep, from, -wide), at(-deep, from, -wide), at(-deep, to, -wide), at(deep, to, -wide)],
      0,
      0,
      -1,
      fit(deep),
      plain,
    );
    face(
      [at(-deep, to, wide), at(deep, to, wide), at(deep, to, -wide), at(-deep, to, -wide)],
      0,
      1,
      0,
      1,
      true,
    );
  };
  for (const one of all) {
    const wall = WALLS[Math.floor(one.shade * WALLS.length) % WALLS.length] as Vec3;
    const tone = wall.map(
      (each) => each * (0.85 + ((one.seed * 37) % 10) * 0.03),
    ) as unknown as Vec3;
    const high = one.tall > 26;
    /* A tall one steps in where it is two thirds up, and every roof has something on it. */
    const step = high ? Math.round((one.tall * 0.68) / 3.25) * 3.25 : one.tall;
    box(one, one.deep, one.wide, -3.25, step, tone, false);
    if (high) box(one, one.deep * 0.78, one.wide * 0.74, step, one.tall, tone, false);
    const dark = tone.map((each) => each * 0.7) as unknown as Vec3;
    box(
      one,
      one.deep * 0.3,
      one.wide * 0.26,
      one.tall,
      one.tall + 1.2 + one.shade * 1.8,
      dark,
      true,
    );
  }
  /* A lit room is the colour of its light and not of the glass in front of it. */
  const emissiveColor = new Float32Array(faces * 12).fill(1);
  return {
    positions,
    normals,
    colors,
    uvs,
    emissiveColor,
    emissive,
    roughness: new Float32Array(n * 4).fill(0.9),
    indices,
  };
}

function lampMesh(
  all: readonly StreetLamp[],
  color: Vec3,
): { readonly posts: MeshData; readonly heads: MeshData } {
  const posts = new MeshBuilder();
  const heads = new MeshBuilder();
  const steel: Vec3 = [0.07, 0.075, 0.08];
  for (const { x, y, z, inX, inZ } of all) {
    const top = y + LAMP_HEIGHT;
    const [ax, az] = [x + inX * LAMP_ARM, z + inZ * LAMP_ARM];
    posts.addTube(
      [x, y - 0.6, z, x, top - 0.5, z, x + inX * 0.5, top, z + inZ * 0.5, ax, top + 0.06, az],
      [0.1, 0.075, 0.06, 0.05],
      steel,
      0,
      6,
    );
    posts.addBox([ax, top + 0.07, az], [0.3, 0.06, 0.3], steel);
    heads.addBox([ax, top - 0.005, az], [0.24, 0.018, 0.24], color, 1);
  }
  return { posts: posts.build({ planarUvs: true }), heads: heads.build({ planarUvs: true }) };
}

interface Built {
  readonly key: string;
  readonly meshes: readonly MeshHandle[];
}

export class Streets {
  private readonly built = new Map<string, Built>();
  private readonly walls: SurfaceMaterial<SurfaceTextureHandle> = { reflectivity: 0.12 };
  private readonly steel: SurfaceMaterial<SurfaceTextureHandle> = { reflectivity: 0.15 };
  private readonly light: SurfaceMaterial<SurfaceTextureHandle> = { weathered: 0 };

  constructor(
    private readonly renderer: RendererApi,
    private readonly images: Images,
  ) {}

  private of(id: string, key: string, make: () => readonly MeshData[]): readonly MeshHandle[] {
    const known = this.built.get(id);
    if (known?.key === key) return known.meshes;
    if (known !== undefined) for (const one of known.meshes) this.renderer.disposeMesh(one);
    const meshes = make()
      .filter((one) => one.indices.length > 0)
      .map((one) => this.renderer.createMesh(one, { label: 'street' }));
    this.built.set(id, { key, meshes });
    return meshes;
  }

  private buildings(play: Play, thing: Thing): readonly MeshHandle[] {
    const key = JSON.stringify([
      thing.source.components?.['buildings'],
      play.roads.length,
      play.roads.map((one) => [one.length, one.at[0], one.at[2]]),
    ]);
    return this.of(thing.id, key, () => [streetMesh(buildingsOf(play, thing))]);
  }

  private lamps(thing: Thing): readonly MeshHandle[] {
    if (thing.number('road', 'lamps') <= 0) return [];
    const key = JSON.stringify([
      thing.source.components?.['road'],
      thing.source.position,
      thing.source.rotation,
    ]);
    return this.of(`${thing.id}|lamps`, key, () => {
      const { posts, heads } = lampMesh(
        streetLamps(roadOf(thing), thing.data('road')),
        linearColor(thing.text('road', 'lampColor')) as Vec3,
      );
      return [posts, heads];
    });
  }

  cast(play: Play, sink: ShadowCasterSink): void {
    for (const thing of play.having('buildings'))
      if (thing.shown)
        for (const mesh of this.buildings(play, thing)) sink.mesh(mesh, worldly(thing));
    for (const thing of play.having('road')) {
      const [posts] = thing.shown ? this.lamps(thing) : [];
      if (posts !== undefined) sink.mesh(posts, worldly(thing));
    }
  }

  /** `night` from 0 to 1 is how many of the lights are on. */
  draw(play: Play, night: number): void {
    for (const thing of play.having('buildings')) {
      if (!thing.shown) continue;
      const maps = this.images.pattern('windows');
      if (maps !== null) wear(this.walls, maps, 1);
      const on = 1.6 * night * thing.number('buildings', 'lit');
      this.walls.emissiveScale = [on, on, on];
      this.renderer.setMaterial(this.walls);
      for (const mesh of this.buildings(play, thing)) this.renderer.drawMesh(mesh, worldly(thing));
    }
    for (const thing of play.having('road')) {
      const [posts, heads] = thing.shown ? this.lamps(thing) : [];
      if (posts === undefined || heads === undefined) continue;
      this.renderer.setMaterial(this.steel);
      this.renderer.drawMesh(posts, worldly(thing));
      const on = 0.2 + night * 5;
      this.light.emissiveScale = [on, on, on];
      this.renderer.setMaterial(this.light);
      this.renderer.drawMesh(heads, worldly(thing));
    }
    this.renderer.setMaterial(null);
  }

  sweep(play: Play): void {
    for (const [id, one] of this.built) {
      const owner = play.find(id.replace(/\|lamps$/, ''));
      if (owner?.components.has(id.endsWith('|lamps') ? 'road' : 'buildings') === true) continue;
      for (const mesh of one.meshes) this.renderer.disposeMesh(mesh);
      this.built.delete(id);
    }
  }

  dispose(): void {
    for (const one of this.built.values())
      for (const mesh of one.meshes) this.renderer.disposeMesh(mesh);
    this.built.clear();
  }
}
