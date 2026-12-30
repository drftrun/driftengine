/**
 * The parts of a model: what each is called, which ones somebody means, and everything that points at one by its number.
 *
 * A file says "mesh 7" in a dozen places. Whatever takes parts out, puts some in or changes their order goes through `arranged`, so that
 * no step has to know them all and none can forget one.
 */
import type { DrftInstanceGroup, DrftMaterial, DrftNode, MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import type { Model } from './step.ts';

/** What each part is called: its object's name, or its surface's, with that of its surface where an object is made of several. */
export function namesOf(model: Model): string[] {
  const objects = model.meshes.map(
    (_, i) => model.nodes?.find(({ mesh }) => mesh === i)?.name ?? '',
  );
  const surfaces = model.meshes.map((_, i) => model.materials?.[i]?.name ?? '');
  const often = (list: readonly string[], one: string): boolean =>
    one !== '' && list.indexOf(one) !== list.lastIndexOf(one);
  const said = objects.map((object, i) => {
    const surface = surfaces[i]!;
    if (object === '') return surface === '' ? `part ${i}` : surface;
    return often(objects, object) && surface !== '' ? `${object}.${surface}` : object;
  });
  const seen = new Map<string, number>();
  return said.map((name) => {
    const count = (seen.get(name) ?? 0) + 1;
    seen.set(name, count);
    return count === 1 ? name : `${name} ${count}`;
  });
}

const fits = (pattern: string, name: string): boolean =>
  new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`, 'i').test(
    name,
  );

/** The parts somebody means, in their order; all of them where nothing was said. One that fits none is a mistake. */
export function meant(model: Model, what: string | readonly string[] | undefined): number[] {
  const names = namesOf(model);
  if (what === undefined) return names.map((_, i) => i);
  const found = new Set<number>();
  for (const one of typeof what === 'string'
    ? what
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
    : what) {
    const before = found.size;
    const ordinal = /^#(\d+)$/.exec(one)?.[1];
    const surface = /^material:(.+)$/i.exec(one)?.[1];
    const group = /^under:(.+)$/i.exec(one)?.[1];
    names.forEach((name, i) => {
      if (
        ordinal !== undefined
          ? i === Number(ordinal)
          : surface !== undefined
            ? fits(surface, model.materials?.[i]?.name ?? '')
            : group !== undefined
              ? isUnder(model, i, group)
              : fits(one, name)
      )
        found.add(i);
    });
    if (found.size === before && !names.some((name, i) => found.has(i) && fits(one, name)))
      throw new Refusal(`No part is called "${one}"`, {
        fix: `There ${names.length === 1 ? 'is' : 'are'} ${names.slice(0, 12).join(', ')}${names.length > 12 ? ` and ${names.length - 12} more` : ''}`,
      });
  }
  return [...found].sort((a, b) => a - b);
}

/** Whether a part hangs under an object of that name, or is it. */
function isUnder(model: Model, mesh: number, name: string): boolean {
  const nodes = model.nodes ?? [];
  let at = nodes.findIndex((node) => node.mesh === mesh);
  for (let up = 0; at >= 0 && up <= nodes.length; up++) {
    if (fits(name, nodes[at]!.name)) return true;
    at = nodes[at]!.parent;
  }
  return false;
}

/** Where a mesh of its own may be put in: ahead of those that arrive with a region of a world, which the format keeps last. */
export const endOf = (model: Model): number =>
  (model.regions ?? []).reduce(
    (least, { levels }) => Math.min(least, ...levels.flatMap(({ meshes }) => meshes)),
    model.meshes.length,
  );

/**
 * The model with `order` for its parts: which of the old ones stands where. One that is not named is gone, with whatever was only about
 * it, and one that is named twice is there twice.
 */
export function arranged(model: Model, order: readonly number[]): Model {
  const to = new Map<number, number>();
  order.forEach((from, i) => {
    if (!to.has(from)) to.set(from, i);
  });
  const moved = <T extends { readonly mesh: number }>(
    list: readonly T[] | undefined,
  ): readonly T[] | undefined => {
    if (list === undefined) return undefined;
    const out = list.flatMap((one) => {
      const mesh = to.get(one.mesh);
      return mesh === undefined ? [] : [{ ...one, mesh }];
    });
    return out.length === 0 ? undefined : out;
  };
  const byPlace = <T extends { readonly material: number }>(
    list: readonly T[] | undefined,
  ): readonly T[] | undefined => {
    const out = list?.flatMap((one) => {
      const material = to.get(one.material);
      return material === undefined ? [] : [{ ...one, material }];
    });
    return out === undefined || out.length === 0 ? undefined : out;
  };
  const regions = model.regions?.map((region) => ({
    ...region,
    levels: region.levels.map((level) => ({
      ...level,
      meshes: level.meshes.flatMap((mesh) => to.get(mesh) ?? []),
    })),
    instances: moved<DrftInstanceGroup>(region.instances) ?? [],
  }));
  return without({
    ...model,
    meshes: order.map((from) => model.meshes[from]!),
    materials:
      model.materials === undefined ? undefined : order.map((from) => model.materials![from]!),
    nodes: model.nodes?.map((node) => ({
      ...node,
      mesh: node.mesh < 0 ? -1 : (to.get(node.mesh) ?? -1),
    })),
    kit: model.kit?.flatMap((mesh) => to.get(mesh) ?? []),
    instances: moved(model.instances),
    fields: moved(model.fields),
    lightBinds: moved(model.lightBinds),
    substances: byPlace(model.substances),
    dtex: byPlace(model.dtex as readonly { material: number }[] | undefined) as Model['dtex'],
    regions,
  });
}

/** An object without the fields that are nothing, which `writeDrft` takes for said and empty. */
export function without(model: {
  readonly [Field in keyof Model]: Model[Field] | undefined;
}): Model {
  return Object.fromEntries(
    Object.entries(model).filter(([, value]) => value !== undefined),
  ) as unknown as Model;
}

/** A surface nobody said anything of: matt, white, and no picture on it. */
export const PLAIN: DrftMaterial = {
  name: '',
  color: [1, 1, 1],
  specular: 0,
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

export interface NewPart {
  readonly name: string;
  readonly mesh: MeshData;
  readonly material?: DrftMaterial;
  readonly node?: Partial<DrftNode>;
}

/** The model with parts put in, each an object of its own that can be named afterwards. */
export function withParts(model: Model, parts: readonly NewPart[]): Model {
  if (parts.length === 0) return model;
  const count = model.meshes.length;
  const at = endOf(model);
  const all: Model = without({
    ...model,
    meshes: [...model.meshes, ...parts.map(({ mesh }) => mesh)],
    /* One for each or none at all is what the format holds. */
    materials: [
      ...(model.materials ?? model.meshes.map((_, i) => ({ ...PLAIN, name: `part ${i}` }))),
      ...parts.map(({ name, material }) => material ?? { ...PLAIN, name }),
    ],
    nodes: [
      ...(model.nodes ??
        model.meshes.map((_, mesh): DrftNode => ({
          parent: -1,
          translation: [0, 0, 0],
          rotation: [0, 0, 0, 1],
          scale: [1, 1, 1],
          mesh,
          name: model.materials?.[mesh]?.name ?? `part ${mesh}`,
        }))),
      ...parts.map(({ name, node }, i): DrftNode => ({
        parent: -1,
        translation: [0, 0, 0],
        rotation: [0, 0, 0, 1],
        scale: [1, 1, 1],
        ...node,
        mesh: count + i,
        name,
      })),
    ],
  });
  const order = Array.from({ length: count + parts.length }, (_, i) => i);
  return at === count
    ? all
    : arranged(all, [...order.slice(0, at), ...order.slice(count), ...order.slice(at, count)]);
}

/** The model with some of its meshes made anew. Light that was baked onto one is not on what it became, and is taken off it. */
export function withMeshes(
  model: Model,
  made: ReadonlyMap<number, MeshData>,
  keepsLight = false,
): Model {
  if (made.size === 0) return model;
  const next = { ...model, meshes: model.meshes.map((mesh, i) => made.get(i) ?? mesh) };
  if (keepsLight || model.lightBinds === undefined) return next;
  const binds = model.lightBinds.filter(({ mesh }) => !made.has(mesh));
  return without({
    ...next,
    lightBinds: binds.length === 0 ? undefined : binds,
    fields: next.fields?.filter(({ mesh }) => !made.has(mesh)),
  });
}
