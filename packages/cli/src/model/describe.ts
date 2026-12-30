/**
 * What is in a model, and what looks wrong with it: for a list in the workshop, for somebody at a command line and for an agent that
 * cannot see it. Measured from the model as it is and never from what it says of itself.
 */
import { facingSheets, jointsOf, placesOf, woundAgainst } from '@driftengine/assets';
import { codecName } from '@driftengine/drft';
import type { DrftMaterial, MeshData } from '@driftengine/drft';
import { namesOf } from './parts.ts';
import { boxOf } from './place.ts';
import { type Model, type Triple, meshOf } from './step.ts';

export interface PartSaid {
  readonly name: string;
  readonly surface: string;
  readonly triangles: number;
  readonly vertices: number;
  /** The middle of its foot, and how far it goes each way. */
  readonly at: Triple;
  readonly size: Triple;
  readonly copies: number;
  /** What it has beside its shape: `picture`, `relief`, `bones`, `shapes`, `light`, `glass`, `holes`. */
  readonly has: readonly string[];
}
export interface ModelSaid {
  readonly name: string;
  readonly size: Triple;
  readonly foot: Triple;
  readonly triangles: number;
  readonly vertices: number;
  readonly parts: readonly PartSaid[];
  readonly surfaces: readonly string[];
  readonly pictures: readonly {
    readonly name: string;
    readonly size: string;
    readonly bytes: number;
  }[];
  readonly bones: readonly { readonly joints: number; readonly names: readonly string[] }[];
  readonly movements: readonly { readonly name: string; readonly seconds: number }[];
  readonly lamps: readonly { readonly name: string; readonly kind: string; readonly at: Triple }[];
  /** Everything else that is in the file, by what it is and how much of it. */
  readonly more: Readonly<Record<string, number>>;
  readonly wrong: readonly string[];
}

const near = (at: readonly number[]): Triple =>
  at.map((x) => Math.round(x * 1000) / 1000 + 0) as unknown as Triple;

/** What is in a model and what looks wrong with it, measured, for somebody who cannot see it. */
export function describe(model: Model): ModelSaid {
  const names = namesOf(model);
  const all = model.meshes.map((_, i) => i);
  const flat = all.filter((i) => 'positions' in model.meshes[i]!);
  const box = boxOf(model, flat);
  const lit = new Set((model.lightBinds ?? []).map(({ mesh }) => mesh));
  const parts = all.map((i): PartSaid => {
    const mesh = model.meshes[i]!;
    const surface = model.materials?.[i];
    if (!('positions' in mesh))
      return {
        name: names[i]!,
        surface: 'a kit',
        triangles: 0,
        vertices: 0,
        at: [0, 0, 0],
        size: [0, 0, 0],
        copies: mesh.pieces.length,
        has: ['copied out of a kit'],
      };
    const own = boxOf(model, [i]);
    return {
      name: names[i]!,
      surface: surface?.name ?? '',
      triangles: mesh.indices.length / 3,
      vertices: mesh.positions.length / 3,
      at: own === null ? [0, 0, 0] : near([own.middle[0], own.low[1], own.middle[2]]),
      size: own === null ? [0, 0, 0] : near(own.high.map((x, c) => x - own.low[c]!)),
      copies: [
        ...(model.instances ?? []),
        ...(model.regions ?? []).flatMap(({ instances }) => instances),
      ]
        .filter((one) => one.mesh === i)
        .reduce((sum, { transforms }) => sum + transforms.length / 16, 0),
      has: hasOf(mesh, surface, lit.has(i)),
    };
  });
  const count = (list: { readonly length: number } | undefined): number => list?.length ?? 0;
  const more = {
    'bodies it collides as': count(model.colliders),
    'lighter levels': count(model.levels),
    'pages of light': count(model.lightPages),
    'places with light': (model.lightSamples?.positions.length ?? 0) / 3,
    regions: count(model.regions),
    'parts that move': jointsOf(model.nodes ?? []).length,
    'the game’s own data': count(model.data),
    'meshes for shadows alone': count(model.shadows),
    networks: count(model.networks) + count(model.graphs),
    'compressed surfaces': count(model.dtex),
    'distance fields': count(model.fields),
    'ground to walk on': model.navigation === undefined ? 0 : 1,
    'places with names': placesOf({ nodes: model.nodes ?? [] }).length,
    'objects of a scene': model.entities === undefined ? 0 : 1,
  };
  return {
    name: model.head?.name ?? '',
    size: box === null ? [0, 0, 0] : near(box.high.map((x, c) => x - box.low[c]!)),
    foot: box === null ? [0, 0, 0] : near([box.middle[0], box.low[1], box.middle[2]]),
    triangles: parts.reduce((sum, { triangles }) => sum + triangles, 0),
    vertices: parts.reduce((sum, { vertices }) => sum + vertices, 0),
    parts,
    surfaces: [...new Set((model.materials ?? []).map(({ name }) => name))],
    pictures: (model.textures ?? []).map(({ name, codec, width, height, bytes }) => ({
      name,
      size: `${width} × ${height} ${codecName(codec)}`,
      bytes: bytes.length,
    })),
    bones: (model.skins ?? []).map(({ joints }) => ({
      joints: joints.length,
      names: joints.map(({ name }) => name),
    })),
    movements: (model.clips ?? []).map(({ name, durationSec }) => ({
      name,
      seconds: Math.round(durationSec * 100) / 100,
    })),
    lamps: (model.lights ?? []).map(({ name, kind, position }) => ({
      name,
      kind,
      at: near(position),
    })),
    more: Object.fromEntries(Object.entries(more).filter(([, n]) => n > 0)),
    wrong: wrongWith(model),
  };
}

const hasOf = (mesh: MeshData, surface: DrftMaterial | undefined, isLit: boolean): string[] => [
  ...((surface?.albedo ?? -1) >= 0 ? ['picture'] : []),
  ...((surface?.normalMap ?? -1) >= 0 ? ['relief'] : []),
  ...((surface?.emissive ?? 0) > 0 ? ['glow'] : []),
  ...((surface?.transmission ?? 0) > 0
    ? ['glass']
    : (surface?.opacity ?? 1) < 1 || surface?.blend === true
      ? ['seen through']
      : []),
  ...((surface?.cutout ?? 0) > 0 ? ['holes'] : []),
  ...(mesh.joints === undefined ? [] : ['bones']),
  ...(mesh.morphTargets === undefined ? [] : [`${mesh.morphTargetCount ?? 0} shapes`]),
  ...(isLit ? ['baked light'] : []),
];

/** What somebody would want to know before a player sees it, a sentence each with what mends it. */
export function wrongWith(model: Model): string[] {
  const out: string[] = [];
  const names = namesOf(model);
  const flat = model.meshes.flatMap((mesh, i) => ('positions' in mesh ? [i] : []));
  const box = boxOf(model, flat);
  if (box === null) return [];
  const large = Math.max(...box.high.map((x, c) => x - box.low[c]!));
  if (large > 5000)
    out.push(
      `it is ${Math.round(large).toLocaleString('en')} m long: was it made in centimetres or millimetres? "size" makes it smaller`,
    );
  if (large < 0.01) out.push(`it is ${(large * 1000).toFixed(2)} mm long: "size" makes it larger`);
  const some = (parts: readonly number[]): string =>
    `${parts
      .slice(0, 4)
      .map((i) => `"${names[i]}"`)
      .join(', ')}${parts.length > 4 ? ` and ${parts.length - 4} more` : ''}`;
  const broken = flat.filter((i) => {
    const { positions, normals } = meshOf(model, i);
    return positions.some((x) => !Number.isFinite(x)) || normals.some((x) => !Number.isFinite(x));
  });
  if (broken.length > 0) out.push(`${some(broken)}: places or normals that are no numbers`);
  const thin = flat.filter((i) => areas(meshOf(model, i)).none > 0.02);
  if (thin.length > 0)
    out.push(`${some(thin)}: triangles with no area, which "weld" and "simplify" take out`);
  const bare = flat.filter(
    (i) =>
      meshOf(model, i).uvs === undefined &&
      [
        model.materials?.[i]?.albedo,
        model.materials?.[i]?.normalMap,
        model.materials?.[i]?.ormMap,
      ].some((at) => (at ?? -1) >= 0),
  );
  if (bare.length > 0)
    out.push(`${some(bare)}: a picture and no coordinates for it, which "wrap" gives`);
  const oneSided = flat.filter((i) => model.materials?.[i]?.doubleSided !== true);
  const turned = woundAgainst(oneSided.map((i) => meshOf(model, i)));
  if (turned !== null)
    out.push(
      `"${names[oneSided[turned.mesh]!]}": ${turned.triangles} triangles are turned the other way round from what they join, and are holes from one side`,
    );
  for (const i of flat) {
    const facing = facingSheets(meshOf(model, i), {});
    if (facing !== null && model.materials?.[i]?.doubleSided === true)
      out.push(
        `"${names[i]}": sheets that lie back to back and are both seen from both sides, so they flicker: make it one-sided`,
      );
  }
  const pictures = (model.textures ?? []).filter(
    ({ width, height }) => Math.max(width, height) > 4096,
  );
  if (pictures.length > 0)
    out.push(
      `${pictures
        .map(({ name }) => name)
        .slice(0, 3)
        .join(
          ', ',
        )}: longer than 4096 texels, which some phones cannot show. "pictures" makes them smaller`,
    );
  const twice = new Map<string, number>();
  for (const i of flat) {
    const own = boxOf(model, [i]);
    if (own === null || meshOf(model, i).joints !== undefined) continue;
    const key =
      [...own.low, ...own.high].map((x) => Math.round(x * 1000)).join() +
      meshOf(model, i).indices.length;
    const other = twice.get(key);
    if (other !== undefined)
      out.push(
        `"${names[i]}" lies exactly where "${names[other]}" does, and both flicker: take one away`,
      );
    else twice.set(key, i);
  }
  return out;
}

/** How large a mesh's triangles are together, and how many of them are none. */
export function areas({ positions: p, indices }: MeshData): {
  readonly all: number;
  readonly none: number;
} {
  let [all, none] = [0, 0];
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const [ux, uy, uz] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const [vx, vy, vz] = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
    const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    all += area;
    if (area < 1e-12) none += 1;
  }
  return { all, none: indices.length === 0 ? 0 : none / (indices.length / 3) };
}

/** All of it as lines to read. */
export function inWords(said: ModelSaid, file: string, bytes: number, most = 40): string[] {
  const mb = (n: number): string =>
    n > 1e5 ? `${(n / 1048576).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`;
  const by = (size: Triple): string =>
    size.map((x) => (x >= 10 ? x.toFixed(1) : x.toFixed(2))).join(' × ');
  const wide = Math.min(
    32,
    Math.max(6, ...said.parts.slice(0, most).map(({ name }) => name.length)),
  );
  return [
    `${file}: ${mb(bytes)}, ${by(said.size)} m, ${said.triangles.toLocaleString('en')} triangles in ${said.parts.length} ${said.parts.length === 1 ? 'part' : 'parts'}`,
    `  its foot is at ${said.foot.join(', ')}`,
    ...said.parts
      .slice(0, most)
      .map(
        (part) =>
          `  ${part.name.slice(0, wide).padEnd(wide)}  ${String(part.triangles).padStart(7)}  ${by(part.size)} m at ${part.at.map((x) => x.toFixed(2)).join(', ')}${part.copies > 0 ? `, ${part.copies} times` : ''}${part.surface === '' ? '' : `  ${part.surface}`}${part.has.length === 0 ? '' : `  (${part.has.join(', ')})`}`,
      ),
    ...(said.parts.length > most ? [`  and ${said.parts.length - most} more`] : []),
    ...(said.pictures.length === 0
      ? []
      : [
          `  pictures: ${said.pictures
            .slice(0, 12)
            .map(({ name, size, bytes: own }) => `${name} ${size} ${mb(own)}`)
            .join(
              '; ',
            )}${said.pictures.length > 12 ? ` and ${said.pictures.length - 12} more` : ''}`,
        ]),
    ...said.bones.map(({ joints }) => `  a skeleton of ${joints} joints`),
    ...(said.movements.length === 0
      ? []
      : [
          `  movements: ${said.movements.map(({ name, seconds }) => `${name} ${seconds} s`).join(', ')}`,
        ]),
    ...(said.lamps.length === 0
      ? []
      : [
          `  lamps: ${said.lamps
            .slice(0, 12)
            .map(({ name, kind }) => `${name === '' ? 'unnamed' : name} (${kind})`)
            .join(', ')}${said.lamps.length > 12 ? ` and ${said.lamps.length - 12} more` : ''}`,
        ]),
    ...(Object.keys(said.more).length === 0
      ? []
      : [
          `  and ${Object.entries(said.more)
            .map(([what, n]) => `${what}: ${n.toLocaleString('en')}`)
            .join(', ')}`,
        ]),
    ...said.wrong.map((one) => `  ! ${one}`),
  ];
}
