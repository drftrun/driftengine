import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { Project } from './project.ts';

/**
 * What is in a model, by the names a game asks for it by: the clips it can play, the bones something can
 * be attached to, the materials a look is given to.
 *
 * A `.drft` is read by the project's own `@driftengine/drft`. A glTF is JSON, of which the parts with
 * names are read here; any other format says to bake it.
 */
export async function describeModel(project: Project, file: string): Promise<string> {
  const full = project.inside(file);
  const bytes = readFileSync(full);
  const kind = path.extname(file).toLowerCase();
  if (kind === '.drft') return await describeDrft(project, file, bytes);
  if (kind === '.glb' || kind === '.gltf') return describeGltf(file, gltfOf(bytes, kind));
  throw new Error(
    `${file} is not a .drft, a .glb or a .gltf. Bake it to a .drft with the engine's baker, and look at that.`,
  );
}

interface Named {
  readonly name?: string;
}
interface Gltf {
  readonly asset?: { readonly generator?: string };
  readonly meshes?: readonly (Named & { readonly primitives: readonly unknown[] })[];
  readonly materials?: readonly Named[];
  readonly nodes?: readonly Named[];
  readonly skins?: readonly (Named & { readonly joints: readonly number[] })[];
  readonly animations?: readonly (Named & {
    readonly samplers: readonly { readonly input: number }[];
  })[];
  readonly accessors?: readonly { readonly count: number; readonly max?: readonly number[] }[];
  readonly images?: readonly (Named & { readonly mimeType?: string; readonly uri?: string })[];
  readonly extensionsUsed?: readonly string[];
}

function gltfOf(bytes: Buffer, kind: string): Gltf {
  if (kind === '.gltf') return JSON.parse(bytes.toString('utf8')) as Gltf;
  if (bytes.toString('latin1', 0, 4) !== 'glTF')
    throw new Error('not a .glb: its first bytes say so');
  const length = bytes.readUInt32LE(12);
  return JSON.parse(bytes.toString('utf8', 20, 20 + length)) as Gltf;
}

const names = (list: readonly Named[] | undefined, most = 80): string => {
  const all = (list ?? []).map(({ name }, i) => name ?? `(${i}, unnamed)`);
  return all.length <= most
    ? all.join(', ')
    : `${all.slice(0, most).join(', ')}, and ${all.length - most} more`;
};

function describeGltf(file: string, gltf: Gltf): string {
  const clips = (gltf.animations ?? []).map(({ name, samplers }, i) => {
    const ends = samplers.map(({ input }) => gltf.accessors?.[input]?.max?.[0] ?? 0);
    return `${name ?? `(${i}, unnamed)`} ${Math.max(0, ...ends).toFixed(2)} s`;
  });
  const bones = (gltf.skins ?? []).map(({ name, joints }, i) => {
    const called = joints.map((joint) => gltf.nodes?.[joint]?.name ?? `node ${joint}`);
    return `${name ?? `skin ${i}`}, ${joints.length} joints: ${called.join(', ')}`;
  });
  return lines(file, [
    ['made by', gltf.asset?.generator ?? ''],
    ['meshes', names(gltf.meshes)],
    ['materials', names(gltf.materials)],
    ['clips', clips.join(', ')],
    ['skins', bones.join('\n  ')],
    ['nodes', names(gltf.nodes)],
    ['pictures', names(gltf.images)],
    ['extensions', (gltf.extensionsUsed ?? []).join(', ')],
  ]);
}

/** As much of `DrftAsset` as is said here. */
interface Asset {
  readonly head: {
    readonly name: string;
    readonly generator: string;
    readonly bounds: readonly number[];
  };
  readonly meshes: readonly { readonly indices: Uint32Array }[];
  readonly materials: readonly Named[];
  readonly textures: readonly {
    readonly name: string;
    readonly width: number;
    readonly height: number;
  }[];
  readonly skins: readonly { readonly joints: readonly Named[] }[];
  readonly clips: readonly { readonly name: string; readonly durationSec: number }[];
  readonly nodes: readonly Named[];
  readonly lights: readonly unknown[];
  readonly instances: readonly unknown[];
}

async function describeDrft(project: Project, file: string, bytes: Buffer): Promise<string> {
  const { readDrft } = await project.load<{ readDrft(buffer: ArrayBuffer): Asset }>(
    '@driftengine/drft',
    'reading a .drft',
  );
  const { buffer, byteOffset, length } = bytes;
  const asset = readDrft(buffer.slice(byteOffset, byteOffset + length) as ArrayBuffer);
  const triangles = asset.meshes.reduce((sum, { indices }) => sum + indices.length / 3, 0);
  const { name, generator, bounds } = asset.head;
  const size = [0, 1, 2].map((axis) => ((bounds[axis + 3] ?? 0) - (bounds[axis] ?? 0)).toFixed(2));
  return lines(file, [
    ['name', name],
    ['made by', generator],
    ['geometry', `${asset.meshes.length} meshes, ${Math.round(triangles)} triangles`],
    ['size', `${size.join(' x ')} units, before any fit a loader gives it`],
    ['materials', names(asset.materials)],
    [
      'clips',
      asset.clips.map((clip) => `${clip.name} ${clip.durationSec.toFixed(2)} s`).join(', '),
    ],
    [
      'skins',
      asset.skins
        .map(({ joints }) => `${joints.length} joints: ${names(joints, 200)}`)
        .join('\n  '),
    ],
    ['nodes', names(asset.nodes)],
    [
      'pictures',
      asset.textures.map((each) => `${each.name} ${each.width}x${each.height}`).join(', '),
    ],
    ['lights', asset.lights.length === 0 ? '' : String(asset.lights.length)],
    ['drawn many times', asset.instances.length === 0 ? '' : `${asset.instances.length} meshes`],
  ]);
}

const lines = (file: string, rows: readonly (readonly [string, string])[]): string =>
  [file, ...rows.filter(([, said]) => said !== '').map(([what, said]) => `${what}: ${said}`)].join(
    '\n',
  );
