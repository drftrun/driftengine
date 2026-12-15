/**
 * Putting things in a group and taking a group apart, each as one change that moves nothing on screen.
 *
 * A group is a thing with no components that others hang from. A child's place, turn and scale are its parent's
 * terms, so both edits rewrite them: grouping puts the group in the middle of what it holds, unturned and at full
 * size, and takes that middle off each of them; taking it apart folds the group's place, turn and scale into each
 * child. What it gives up: a group scaled unevenly over a turned child cannot be undone exactly, because the result
 * would be a shear no thing can hold, so its scale is multiplied axis by axis there.
 */
import { branchOf, idFrom } from '../project/create.ts';
import type { EntityData, Triple } from '../project/types.ts';
import type { Change } from './document.ts';
import { entitiesAt } from './operations.ts';
import type { Added, Place } from './operations.ts';
import type { ProjectData } from '../project/types.ts';

/** To a tenth of a millimetre, and to a ten-thousandth of a degree: what a file keeps without noise. */
const tidy = (value: number): number => Math.round(value * 1e4) / 1e4 + 0;

/**
 * Hang things from a new group, named for them when they share a name, standing first where the first of them
 * stood. Refused in words where they hang from different places, since one group can hang from only one.
 */
export function groupEntities(
  project: ProjectData,
  place: Place,
  ids: readonly string[],
): Added | string {
  const entities = entitiesAt(project, place);
  const asked = [...new Set(ids)].filter((id) => entities[id] !== undefined);
  /* What hangs from another of them goes with it, so only the tops are grouped. */
  const tops = asked.filter(
    (id) => !asked.some((other) => other !== id && branchOf(entities, other).includes(id)),
  );
  if (tops.length === 0) return 'Pick something to group.';
  const ups = new Set(tops.map((id) => entities[id]?.parent ?? ''));
  if (ups.size > 1)
    return 'These hang from different places, so one group cannot hold them. Group the ones under one thing.';
  const [up] = [...ups];
  const members = Object.keys(entities).filter((id) => tops.includes(id));
  const names = new Set(members.map((id) => entities[id]?.name));
  const name = names.size === 1 ? (entities[members[0] as string]?.name as string) : 'Group';
  const places = members.map((id) => entities[id]?.position ?? [0, 0, 0]);
  const middle = [0, 1, 2].map(
    (axis) =>
      Math.round(
        (places.reduce((sum, at) => sum + (at[axis] as number), 0) / places.length) * 100,
      ) / 100,
  ) as Triple;
  const id = idFrom(name, entities);
  const group: EntityData =
    up === '' || up === undefined
      ? { name, position: middle }
      : { name, parent: up, position: middle };
  const record: Record<string, EntityData> = {};
  for (const [key, one] of Object.entries(entities)) {
    if (key === members[0]) record[id] = group;
    const at = members.indexOf(key);
    record[key] =
      at < 0
        ? one
        : {
            ...one,
            parent: id,
            position: (places[at] as Triple).map((value, axis) =>
              tidy(value - (middle[axis] as number)),
            ) as Triple,
          };
  }
  return {
    id,
    label: members.length === 1 ? `Group ${name}` : `Group ${members.length} things`,
    edits: [{ set: [...place, 'entities'], to: record }],
  };
}

/** Take groups apart: what hung from each hangs from where the group did, standing exactly where it stood. */
export function ungroupEntities(
  project: ProjectData,
  place: Place,
  ids: readonly string[],
): Change & { readonly ids: string[] } {
  const record: Record<string, EntityData> = { ...entitiesAt(project, place) };
  const freed: string[] = [];
  for (const id of ids) {
    const group = record[id];
    const children = Object.keys(record).filter((key) => record[key]?.parent === id);
    if (
      group === undefined ||
      Object.keys(group.components ?? {}).length > 0 ||
      children.length === 0
    )
      continue;
    for (const key of children) {
      record[key] = foldInto(group, record[key] as EntityData);
      freed.push(key);
    }
    delete record[id];
  }
  return {
    ids: freed,
    label: 'Ungroup',
    edits: freed.length === 0 ? [] : [{ set: [...place, 'entities'], to: record }],
  };
}

/** A child as it would be written where its group hangs, standing, turned and sized exactly as before. */
function foldInto(group: EntityData, child: EntityData): EntityData {
  const turn = turnOf(group.rotation ?? [0, 0, 0]);
  const size = group.scale ?? [1, 1, 1];
  const [x, y, z] = (child.position ?? [0, 0, 0]).map(
    (value, axis) => value * (size[axis] as number),
  );
  const offset = group.position ?? [0, 0, 0];
  const position = [0, 1, 2].map((row) =>
    tidy(
      (turn[row * 3] as number) * (x as number) +
        (turn[row * 3 + 1] as number) * (y as number) +
        (turn[row * 3 + 2] as number) * (z as number) +
        (offset[row] as number),
    ),
  ) as Triple;
  const rotation = anglesOf(times(turn, turnOf(child.rotation ?? [0, 0, 0]))).map(tidy) as Triple;
  const scale = (child.scale ?? [1, 1, 1]).map((value, axis) =>
    tidy(value * (size[axis] as number)),
  ) as Triple;
  const { parent: _, rotation: _turn, scale: _size, ...rest } = child;
  const made: EntityData = { ...rest, position };
  if (group.parent !== undefined) made.parent = group.parent;
  if (rotation.some((value) => value !== 0)) made.rotation = rotation;
  if (scale.some((value) => value !== 1)) made.scale = scale;
  return made;
}

/** Degrees about x, y and z as a turn, applied about z, then x, then y, as a thing's rotation is. Rows first. */
function turnOf(degrees: Triple): number[] {
  const [b, a, c] = degrees.map((value) => (value * Math.PI) / 180) as Triple;
  const [ca, sa, cb, sb, cc, sc] = [
    Math.cos(a),
    Math.sin(a),
    Math.cos(b),
    Math.sin(b),
    Math.cos(c),
    Math.sin(c),
  ];
  return [
    ca * cc + sa * sb * sc,
    -ca * sc + sa * sb * cc,
    sa * cb,
    cb * sc,
    cb * cc,
    -sb,
    -sa * cc + ca * sb * sc,
    sa * sc + ca * sb * cc,
    ca * cb,
  ];
}

/** The degrees about x, y and z of a turn, the inverse of `turnOf`; straight up or down, all of the turn is about y. */
function anglesOf(turn: readonly number[]): Triple {
  const toDegrees = (radians: number): number => (radians * 180) / Math.PI;
  const down = -(turn[5] as number);
  const b = Math.asin(Math.max(-1, Math.min(1, down)));
  if (Math.abs(down) > 0.9999999)
    return [toDegrees(b), toDegrees(Math.atan2(-(turn[6] as number), turn[0] as number)), 0];
  return [
    toDegrees(b),
    toDegrees(Math.atan2(turn[2] as number, turn[8] as number)),
    toDegrees(Math.atan2(turn[3] as number, turn[4] as number)),
  ];
}

function times(a: readonly number[], b: readonly number[]): number[] {
  const out: number[] = [];
  for (let row = 0; row < 3; row += 1)
    for (let column = 0; column < 3; column += 1)
      out.push(
        (a[row * 3] as number) * (b[column] as number) +
          (a[row * 3 + 1] as number) * (b[3 + column] as number) +
          (a[row * 3 + 2] as number) * (b[6 + column] as number),
      );
  return out;
}
