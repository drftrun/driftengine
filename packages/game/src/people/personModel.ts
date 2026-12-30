/**
 * Somebody as a file: what `figureOf` makes for a game that is running, as meshes with surfaces, a skeleton with its limits, themselves as something
 * solid, and, where they are a real person, a face that does things. Whoever loads it needs nothing of this package.
 *
 * What it gives up is what a game makes anew each time: hair hair by hair, and a coat of cloth. What would make it wrong is a crowd, whose people
 * are smaller made in the game from their looks than fetched.
 */
import type {
  DrftMaterial,
  DrftShade,
  DrftSource,
  DrftTextureSource,
  MeshData,
} from '@driftengine/drft';
import { CODEC_PNG, writeDrft } from '@driftengine/drft';
import { hairLight } from './real/light.ts';
import { faceFile, hairWithFace, withFace } from './real/does.ts';
import { personBytes, personNotice } from './real/bytes.ts';
import { figureOf } from './figure.ts';
import type { Figure } from './figure.ts';
import { limitsOfRig } from './limits.ts';
import { personLook } from './look.ts';
import type { Look } from './look.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from './rig.ts';
import { solidOf } from './solid.ts';
import { ZONES } from './zones.ts';
import type { Zone } from './zones.ts';

/** How fine they are, and whether their face moves and their hands know where their body is. */
export interface PersonModelOptions {
  /** 0 is a real person whole, 2 the lightest. */
  readonly fineness?: 0 | 1 | 2;
  /** What their hands are kept out of. True unless said: it takes a second. */
  readonly solid?: boolean;
  /** Their face does things: ten shapes, teeth and a tongue. True unless said, for a real one. */
  readonly face?: boolean;
  /** The whole of a real person's body beside them, with nothing left out for what they wear: what a tailor cuts from. */
  readonly bare?: boolean;
  /** Two lighter ones of a real person go with them, for far away. True unless said. */
  readonly levels?: boolean;
  /** Bytes of a picture as a PNG: what a page and a machine each have their own of. */
  readonly png: (
    width: number,
    height: number,
    rgba: Uint8Array,
  ) => Promise<Uint8Array> | Uint8Array;
}

/** One zone with the corners it uses, and which corner of the whole each of them was. */
function zoneOf(
  mesh: MeshData,
  runs: Figure['zones'],
  zone: Zone,
): { readonly mesh: MeshData; readonly from: Uint32Array } | null {
  const own = runs.filter((one) => one.zone === zone && one.count > 0);
  if (own.length === 0) return null;
  const at = new Map<number, number>();
  const indices: number[] = [];
  for (const { from, count } of own)
    for (let i = from; i < from + count; i += 1) {
      const corner = mesh.indices[i] as number;
      let now = at.get(corner);
      if (now === undefined) at.set(corner, (now = at.size));
      indices.push(now);
    }
  const from = Uint32Array.from(at.keys());
  const corners = mesh.positions.length / 3;
  const picked: Record<string, unknown> = {};
  for (const [name, values] of Object.entries(mesh)) {
    if (!(values instanceof Float32Array) || values.length % corners !== 0) continue;
    const wide = values.length / corners;
    const out = new Float32Array(from.length * wide);
    from.forEach((corner, now) =>
      out.set(values.subarray(corner * wide, (corner + 1) * wide), now * wide),
    );
    picked[name] = out;
  }
  return { mesh: { ...(picked as unknown as MeshData), indices: Uint32Array.from(indices) }, from };
}

const PLAIN: DrftMaterial = {
  name: '',
  color: [1, 1, 1],
  specular: 0.5,
  roughness: 0.8,
  emissive: 0,
  emissiveColor: [0, 0, 0],
  opacity: 1,
  albedo: -1,
  normalMap: -1,
  ormMap: -1,
  emissiveMap: -1,
  roughnessScale: 1,
  metallicScale: 1,
  occlusionStrength: 0,
  reflectivity: 0,
  cutout: 0,
};

/** What a mesh is coloured and how rough it is, on the whole, for whoever reads the surface and not its corners. */
function meanOf({ colors, roughness }: MeshData): Pick<DrftMaterial, 'color' | 'roughness'> {
  const n = colors.length / 3;
  const sum = [0, 0, 0];
  for (let i = 0; i < colors.length; i += 1)
    sum[i % 3] = (sum[i % 3] as number) + (colors[i] as number) / n;
  return {
    color: [sum[0] as number, sum[1] as number, sum[2] as number],
    roughness: roughness === undefined ? 0.8 : roughness.reduce((a, b) => a + b, 0) / n,
  };
}

/** Which joints a real person has beside those everybody has, and where each hangs. */
function jointsOf(names: readonly string[]): { readonly name: string; readonly parent: number }[] {
  return names.map((name, j) => {
    if (j < JOINTS.length) return SKELETON_JOINTS[j] as { name: string; parent: number };
    if (name === 'hair' || /Eye|Lid/.test(name)) return { name, parent: indexOf('head') };
    if (name === 'hairEnd') return { name, parent: names.indexOf('hair') };
    const [, side, finger, along] = /^(left|right)([A-Z][a-z]+)(\d)$/.exec(name) as unknown as [
      string,
      'left' | 'right',
      string,
      string,
    ];
    return {
      name,
      parent:
        along === '1'
          ? indexOf(`${side}Hand`)
          : names.indexOf(`${side}${finger}${Number(along) - 1}`),
    };
  });
}

/** What hair is drawn with: a picture of strands, which way they run in it, and how light goes round them. `first` is how many pictures there are before these two. */
export async function hairSurface(
  color: string,
  png: PersonModelOptions['png'],
  first: number,
): Promise<{
  readonly textures: readonly DrftTextureSource[];
  readonly material: Partial<DrftMaterial>;
}> {
  const { strands } = await import('./real/pictures.ts');
  const { color: seen, way } = strands();
  const { scatter, backlit } = hairLight(color);
  return {
    textures: await Promise.all(
      (
        [
          ['hair.png', seen],
          ['hair-way.png', way],
        ] as const
      ).map(async ([name, { width, height, data }]) => ({
        name,
        codec: CODEC_PNG,
        width,
        height,
        bytes: await png(width, height, new Uint8Array(data.buffer, data.byteOffset, data.length)),
      })),
    ),
    material: {
      albedo: first,
      cutout: 0.35,
      doubleSided: true,
      shade: { kind: 'hair', shift: 0.07, scatter, backlit, map: first + 1 },
    },
  };
}

/** Somebody made out of a description, as a model that any game loads. */
export async function personModel(
  said: Partial<Look>,
  { fineness = 0, solid = true, face = true, levels = true, bare = false, png }: PersonModelOptions,
): Promise<DrftSource & { readonly notes: readonly string[]; readonly body?: MeshData }> {
  const look = personLook(said);
  let figure: Figure;
  let body: MeshData | undefined;
  const notes: string[] = [];
  if (look.body === 'real') {
    const [{ realFigureOf }, { readPerson }, bytes] = await Promise.all([
      import('./real/figure.ts'),
      import('./real/file.ts'),
      personBytes(),
    ]);
    figure = realFigureOf(
      readPerson(bytes),
      look,
      fineness,
      false,
      face ? await faceFile() : undefined,
    );
    if (bare) {
      const all = realFigureOf(
        readPerson(bytes),
        { ...look, top: 'none', bottoms: 'none', shoes: 'none' },
        fineness,
        false,
      );
      body = zoneOf(all.mesh, all.zones, 'skin')?.mesh;
    }
    notes.push(await personNotice());
  } else figure = figureOf(look);
  const { rig, mesh, zones, real } = figure;
  const meshes: MeshData[] = [];
  const materials: DrftMaterial[] = [];
  const textures: DrftTextureSource[] = [];
  const picture = async (
    name: string,
    {
      width,
      height,
      data,
    }: { readonly width: number; readonly height: number; readonly data: Uint8ClampedArray },
  ): Promise<number> => {
    textures.push({
      name,
      codec: CODEC_PNG,
      width,
      height,
      bytes: await png(width, height, new Uint8Array(data.buffer, data.byteOffset, data.length)),
    });
    return textures.length - 1;
  };
  const pictures = real === undefined ? null : await import('./real/pictures.ts');
  let skinPicture = -1;
  if (pictures !== null) {
    const pores = pictures.pores();
    /* As deep as a person has them: the picture is of them at three times that. */
    const data = pores.data.slice();
    for (let i = 0; i < data.length; i += 4) {
      const [x, y] = [0, 1].map((c) => (((data[i + c] as number) - 127.5) / 127.5) * 0.3) as [
        number,
        number,
      ];
      data[i] = Math.round(x * 127.5 + 127.5);
      data[i + 1] = Math.round(y * 127.5 + 127.5);
      data[i + 2] = Math.round(Math.sqrt(Math.max(0, 1 - x * x - y * y)) * 127.5 + 127.5);
    }
    skinPicture = await picture('skin-normal.png', { ...pores, data });
  }
  const add = (name: string, one: MeshData, over: Partial<DrftMaterial> = {}): void => {
    meshes.push(one);
    materials.push({ ...PLAIN, ...meanOf(one), ...over, name });
  };
  const { does } = real ?? {};
  for (const zone of Object.keys(ZONES) as Zone[]) {
    const own = zoneOf(mesh, zones, zone);
    if (own === null) continue;
    const skin: DrftShade = {
      kind: 'skin',
      scatterColor: [0.85, 0.35, 0.22],
      radius: 0.007,
      transmission: 0.22,
    };
    if (zone === 'skin' && real !== undefined)
      add(
        'skin',
        does === undefined
          ? own.mesh
          : withFace(
              own.mesh,
              Array.from(own.from, (corner) => does.pointOf[corner] as number),
              does.first,
              does.moves,
            ),
        { normalMap: skinPicture, shade: skin },
      );
    else add(zone, own.mesh, zone === 'eyes' ? { reflectivity: 0.2 } : {});
  }
  if (does !== undefined) add('mouth', does.mouth, { reflectivity: 0.1 });
  if (real?.hair != null && pictures !== null) {
    const { textures: strands, material } = await hairSurface(look.hairColor, png, textures.length);
    textures.push(...strands);
    add(
      'hair',
      does === undefined ? real.hair : hairWithFace(real.hair, does.points, does.first, does.moves),
      material,
    );
  }
  const lighter: Uint8Array[] = [];
  if (real !== undefined && levels)
    for (let less = fineness + 1; less <= 2; less += 1) {
      const {
        notes: _,
        body: __,
        ...one
      } = await personModel(said, {
        fineness: less as 1 | 2,
        solid: false,
        face: false,
        levels: false,
        png,
      });
      lighter.push(new Uint8Array(writeDrft({ ...one, quantise: true })));
    }
  const names = real?.names ?? JOINTS;
  const joints = jointsOf(names);
  const inverseBind = real?.inverseBind ?? rig.inverseBind;
  return {
    meshes,
    materials,
    ...(textures.length === 0 ? {} : { textures }),
    skins: [
      {
        joints,
        inverseBind,
        limits: limitsOfRig(rig),
        ...(solid ? { solid: solidOf(figure) } : {}),
      },
    ],
    clips: [],
    ...(lighter.length === 0 ? {} : { levels: lighter }),
    data: [
      { name: 'person', values: JSON.stringify({ look }) },
      ...(notes.length === 0 ? [] : [{ name: 'notice', values: notes.join('\n') }]),
    ],
    notes,
    ...(body === undefined ? {} : { body }),
  };
}
