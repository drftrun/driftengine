/**
 * The edits a person means by "duplicate this" or "put it under that", each as one change.
 *
 * The editor's menus, an agent's tools and a test all call these, so a copy made by a key and one made by an
 * agent are the same copy. None of them touches a document: they answer a change, and who asked applies it.
 */
import { branchOf, idFrom } from '../project/create.ts';
import { mapReferences } from '../project/references.ts';
import type {
  ComponentData,
  EntityData,
  FieldValue,
  PrefabData,
  ProjectData,
  SceneData,
  Triple,
} from '../project/types.ts';
import type { Change } from './document.ts';
import type { Edit } from './edits.ts';

/** Where entities live: a scene's own, or a prefab's. */
export type Place = readonly ['scenes' | 'prefabs', string];

/** The things of a scene or a prefab. */
export function entitiesAt(
  project: ProjectData,
  place: Place,
): Readonly<Record<string, EntityData>> {
  return project[place[0]][place[1]]?.entities ?? {};
}

const tidy = (entity: EntityData): EntityData => {
  const made: EntityData = { ...entity };
  for (const key of Object.keys(made) as (keyof EntityData)[])
    if (made[key] === undefined) delete made[key];
  return made;
};

/** A change that made something, and the id it was given. */
export interface Added extends Change {
  /** The id the new thing was given. */
  readonly id: string;
}

/** Put a new thing in a scene or a prefab, under an id made from its name. */
export function addEntity(
  project: ProjectData,
  place: Place,
  entity: EntityData,
  id?: string,
): Added {
  const made = id ?? idFrom(entity.name, entitiesAt(project, place));
  return {
    id: made,
    label: `Add ${entity.name}`,
    edits: [{ set: [...place, 'entities', made], to: tidy(entity) }],
  };
}

/** Take entities away, with everything that hangs from them. */
export function removeEntities(project: ProjectData, place: Place, ids: readonly string[]): Change {
  const entities = entitiesAt(project, place);
  const all = new Set(
    ids.flatMap((id) => (entities[id] === undefined ? [] : branchOf(entities, id))),
  );
  const first = entities[ids[0] ?? '']?.name ?? 'nothing';
  return {
    label: ids.length === 1 ? `Delete ${first}` : `Delete ${ids.length} things`,
    edits: [...all].map((id) => ({ remove: [...place, 'entities', id] })),
  };
}

/** Copies of branches, under new ids, with every link between the things copied pointing at the copies. */
export function copyBranches(
  from: Readonly<Record<string, EntityData>>,
  roots: readonly string[],
  into: Readonly<Record<string, EntityData>>,
): { entities: Record<string, EntityData>; roots: string[] } {
  const names = new Map<string, string>();
  const taken = new Set(Object.keys(into));
  const tops = roots.filter(
    (id) => !roots.some((other) => other !== id && branchOf(from, other).includes(id)),
  );
  for (const root of tops) {
    for (const id of branchOf(from, root)) {
      const made = idFrom(id, taken);
      taken.add(made);
      names.set(id, made);
    }
  }
  const entities: Record<string, EntityData> = {};
  for (const [id, made] of names) {
    const source = from[id] as EntityData;
    const copy: EntityData = structuredClone(source);
    if (copy.parent !== undefined) copy.parent = names.get(copy.parent) ?? copy.parent;
    mapReferences(copy, (value, kind) => (kind === 'entity' ? (names.get(value) ?? value) : value));
    if (
      copy.parent !== undefined &&
      !names.has(source.parent ?? '') &&
      into[copy.parent] === undefined
    )
      delete copy.parent;
    entities[made] = copy;
  }
  return { entities, roots: tops.map((id) => names.get(id) as string) };
}

/** Copy things with all that is under them, beside the ones they were copied from. */
export function duplicateEntities(
  project: ProjectData,
  place: Place,
  ids: readonly string[],
): Change & { readonly ids: string[] } {
  const entities = entitiesAt(project, place);
  const here = ids.filter((id) => entities[id] !== undefined);
  const copy = copyBranches(entities, here, entities);
  return {
    ids: copy.roots,
    label:
      here.length === 1
        ? `Duplicate ${entities[here[0] as string]?.name}`
        : `Duplicate ${here.length} things`,
    edits: Object.entries(copy.entities).map(([id, to]) => ({
      set: [...place, 'entities', id],
      to,
    })),
  };
}

/** Hang an entity from another, or from nothing. Refused in words where it would hang from itself. */
export function reparent(
  project: ProjectData,
  place: Place,
  id: string,
  parent: string | null,
  before?: string,
): Change | string {
  const entities = entitiesAt(project, place);
  const one = entities[id];
  if (one === undefined) return `There is nothing called ${id} here.`;
  if (parent !== null && branchOf(entities, id).includes(parent))
    return `${one.name} cannot hang from itself.`;
  const edits: Edit[] = [];
  const key = [...place, 'entities', id];
  edits.push(
    parent === null ? { remove: [...key, 'parent'] } : { set: [...key, 'parent'], to: parent },
  );
  if (before !== undefined && before !== id && entities[before] !== undefined) {
    /* The order of the keys is the order in the tree, so a new order is the whole record again. */
    const moved: Record<string, EntityData> = {};
    const changed: EntityData = { ...one };
    if (parent === null) delete changed.parent;
    else changed.parent = parent;
    for (const [other, value] of Object.entries(entities)) {
      if (other === before) moved[id] = changed;
      if (other !== id) moved[other] = value;
    }
    return { label: `Move ${one.name}`, edits: [{ set: [...place, 'entities'], to: moved }] };
  }
  return { label: `Move ${one.name}`, edits };
}

/** Change one property of a thing: its name, its place, its parent. */
export function setEntity<K extends keyof EntityData>(
  place: Place,
  id: string,
  key: K,
  value: EntityData[K] | undefined,
  label: string,
  merge?: string,
): Change {
  const path = [...place, 'entities', id, key];
  return {
    label,
    edits: [value === undefined ? { remove: path } : { set: path, to: value }],
    merge,
  };
}

/** Change one field of a component. */
export function setField(
  place: Place,
  id: string,
  component: string,
  field: string,
  value: FieldValue,
  label: string,
): Change {
  return {
    label,
    edits: [{ set: [...place, 'entities', id, 'components', component, field], to: value }],
    merge: `${place.join('/')}/${id}/${component}/${field}`,
  };
}

/** Give a thing a component, with the values it starts from. Answers the edits, undone in one step. */
export function addComponent(
  place: Place,
  id: string,
  component: string,
  data: ComponentData = {},
): Change {
  return {
    label: `Add ${component}`,
    edits: [{ set: [...place, 'entities', id, 'components', component], to: data }],
  };
}

/** Take a component off a thing. */
export function removeComponent(place: Place, id: string, component: string): Change {
  return {
    label: `Remove ${component}`,
    edits: [{ remove: [...place, 'entities', id, 'components', component] }],
  };
}

/** Make a prefab of a branch, and put a copy of the prefab where the branch was. */
export function makePrefab(project: ProjectData, scene: string, id: string): Added | string {
  const entities = entitiesAt(project, ['scenes', scene]);
  const one = entities[id];
  if (one === undefined) return `There is nothing called ${id} here.`;
  const made = idFrom(one.name, project.prefabs);
  const branch = branchOf(entities, id);
  const held: Record<string, EntityData> = {};
  for (const key of branch) held[key] = structuredClone(entities[key] as EntityData);
  const root = held[id] as EntityData;
  delete root.parent;
  /* It stands on the prefab's own ground, so a copy made at a place on the floor stands on the floor. */
  const size = root.components?.['shape']?.['size'] as Triple | undefined;
  const level = (root.rotation ?? [0, 0, 0]).every((angle, i) => i === 1 || angle === 0);
  const up = size === undefined || !level ? 0 : (size[1] / 2) * (root.scale?.[1] ?? 1);
  if (up === 0) delete root.position;
  else root.position = [0, Math.round(up * 1000) / 1000, 0];
  const prefab: PrefabData = { name: one.name, root: id, entities: held };
  const stands: EntityData = tidy({
    name: one.name,
    parent: one.parent,
    position: one.position,
    components: { prefab: { prefab: made } },
  });
  return {
    id: made,
    label: `Make a prefab of ${one.name}`,
    edits: [
      { set: ['prefabs', made], to: prefab },
      ...branch.slice(1).map((key): Edit => ({ remove: ['scenes', scene, 'entities', key] })),
      { set: ['scenes', scene, 'entities', id], to: stands },
    ],
  };
}

/** Put a new scene in a project, under an id made from its name. */
export function addScene(project: ProjectData, scene: SceneData): Added {
  const id = idFrom(scene.name, project.scenes);
  return { id, label: `Add ${scene.name}`, edits: [{ set: ['scenes', id], to: scene }] };
}

/** Where something stands in the world, through everything it hangs from. Turning and scaling included. */
export function worldPosition(entities: Readonly<Record<string, EntityData>>, id: string): Triple {
  let [x, y, z] = entities[id]?.position ?? [0, 0, 0];
  let up = entities[id]?.parent;
  for (let guard = 0; up !== undefined && guard < 64; guard += 1) {
    const one = entities[up];
    if (one === undefined) break;
    const [sx, sy, sz] = one.scale ?? [1, 1, 1];
    const [rx, ry, rz] = (one.rotation ?? [0, 0, 0]).map(
      (degrees) => (degrees * Math.PI) / 180,
    ) as Triple;
    x *= sx;
    y *= sy;
    z *= sz;
    [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
    [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
    [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
    const [px, py, pz] = one.position ?? [0, 0, 0];
    x += px;
    y += py;
    z += pz;
    up = one.parent;
  }
  return [x, y, z];
}
