/**
 * Everything a project's parts say about one another, found from the tables.
 *
 * A reference is a string in a field whose kind names something: an entity, a prefab, an asset. **Only the table
 * knows which strings those are**: an entity called `player` and the tag `player` are the same letters, and a
 * copy that renamed both would leave an enemy chasing nobody.
 */
import { MATERIAL, partsOf, sayParts } from './surfaceTable.ts';
import { componentKind } from './componentTable.ts';
import { hudKind } from './hudTable.ts';
import {
  THEME,
  nodeKind,
  dataOfNode,
  dataOfScreen,
  SCREEN,
  nodePath,
  nodesOf,
} from './screenTable.ts';
import { doKind, ifKind, whenKind } from './rulesTable.ts';
import { SETTINGS, WORLD } from './worldTable.ts';
import { applies } from './fields.ts';
import type { FieldKind, Kind } from './fields.ts';
import type {
  ComponentData,
  EntityData,
  FieldValue,
  ProjectData,
  Rule,
  RuleStep,
  SceneData,
} from './types.ts';

const NAMING = new Set<FieldKind>([
  'entity',
  'prefab',
  'scene',
  'timeline',
  'moves',
  'material',
  'motion',
  'asset',
  'variable',
  'action',
  'tag',
  'hud',
  'screen',
]);

/** Answer the string to hold in its place. */
export type Mapper = (value: string, kind: FieldKind) => string;

function mapData(kind: Kind | undefined, data: Record<string, FieldValue>, map: Mapper): void {
  for (const one of kind?.fields ?? []) {
    const value = data[one.name];
    if (typeof value !== 'string' || value === '') continue;
    if (NAMING.has(one.kind)) data[one.name] = map(value, one.kind);
    /* A sound of the engine's own is no file, and one of the project's is. */ else if (
      (one.kind === 'sound' || one.kind === 'music') &&
      value.startsWith('assets/')
    )
      data[one.name] = map(value, 'asset');
    else if (one.kind === 'parts')
      data[one.name] = sayParts(
        new Map([...partsOf(value)].map(([part, id]) => [part, map(id, 'material')])),
      );
  }
}

function mapRule(rule: Rule, map: Mapper): void {
  mapData(whenKind(rule.when.type), rule.when, map);
  for (const step of rule.if ?? []) mapData(ifKind(step.type), step, map);
  for (const step of rule.do) mapData(doKind(step.type), step, map);
}

/** Change every reference an entity holds, in place. Give it a copy. */
export function mapReferences(entity: EntityData, map: Mapper): void {
  for (const [type, data] of Object.entries(entity.components ?? {}))
    mapData(componentKind(type), data, map);
  for (const rule of entity.rules ?? []) mapRule(rule, map);
}

/** The steps of a part of a screen. A part is pressed by somebody, and is on nothing unless it stands in the world. */
function readSteps(
  kindOf: (type: string) => Kind | undefined,
  steps: readonly RuleStep[],
  path: readonly (string | number)[],
  out: Reference[],
): void {
  steps.forEach((step, i) => readData(kindOf(step.type), step, [...path, i], out));
}

const FIGHTS = ['move', 'left-punch', 'right-punch', 'left-kick', 'right-kick'] as const;

/** Whether anything gives somebody a jump while the game runs: a rule that sets how high, or a script that names it. */
function liftsSomebody(project: ProjectData): boolean {
  const HEIGHT = 'character.jumpHeight';
  const sets = (all: readonly Rule[] | undefined): boolean =>
    (all ?? []).some((rule) => rule.do.some((step) => step['property'] === HEIGHT));
  const inside = (all: Readonly<Record<string, EntityData>>): boolean =>
    Object.values(all).some((one) => sets(one.rules));
  return (
    Object.values(project.scenes).some((scene) => sets(scene.rules) || inside(scene.entities)) ||
    Object.values(project.prefabs).some((prefab) => inside(prefab.entities)) ||
    Object.values(project.scripts).some((source) => source.includes(HEIGHT))
  );
}

/** Every input something in the project asks for, by its own words or by its usual ones. */
export function actionsUsed(project: ProjectData): Set<string> {
  const used = new Set<string>();
  const lifted = liftsSomebody(project);
  const look = (kind: Kind | undefined, data: Readonly<Record<string, FieldValue>>): void => {
    for (const one of kind?.fields ?? []) {
      if (one.kind !== 'action' || kind === undefined || !applies(one, kind, data)) continue;
      /* Somebody who cannot jump has no use for a button that says so, and on a phone it would do nothing. */
      if (kind.type === 'character' && one.name === 'jump' && data['jumpHeight'] === 0 && !lifted)
        continue;
      const value = data[one.name] ?? one.default;
      if (typeof value === 'string' && value !== '') used.add(value);
    }
  };
  /* A fighter's buttons have names of their own: four and a stick, and the same again for a second player. */
  const hands = (control: FieldValue): void => {
    if (control !== 'player' && control !== 'second') return;
    const end = control === 'second' ? '-2' : '';
    for (const name of FIGHTS) used.add(`${name}${end}`);
  };
  const rules = (all: readonly Rule[] | undefined): void => {
    for (const rule of all ?? []) {
      for (const step of rule.do ?? [])
        if (step['property'] === 'fighter.control') hands(step['value'] ?? null);
      look(whenKind(rule.when.type), rule.when);
      for (const step of rule.if ?? []) look(ifKind(step.type), step);
      for (const step of rule.do) look(doKind(step.type), step);
    }
  };
  const entities = (all: Readonly<Record<string, EntityData>>): void => {
    for (const one of Object.values(all)) {
      for (const [type, data] of Object.entries(one.components ?? {}))
        look(componentKind(type), data);
      const fights = one.components?.['fighter'];
      if (fights !== undefined) hands(fights['control'] ?? 'player');
      rules(one.rules);
    }
  };
  for (const scene of Object.values(project.scenes)) {
    entities(scene.entities);
    rules(scene.rules);
    for (const item of Object.values(scene.hud)) look(hudKind(item.type), item);
  }
  for (const { root } of Object.values(project.screens))
    for (const [node] of nodesOf(root)) {
      for (const step of node.if ?? []) look(ifKind(step.type), step);
      for (const step of node.do ?? []) look(doKind(step.type), step);
    }
  for (const prefab of Object.values(project.prefabs)) entities(prefab.entities);
  /* A script says an input in quotes, and that is where to find it. */
  for (const source of Object.values(project.scripts))
    for (const name of Object.keys(project.game.input))
      if (source.includes(`"${name}"`)) used.add(name);
  return used;
}

/** A place in a project that names something else in it. */
export interface Reference {
  readonly kind: FieldKind;
  readonly value: string;
  /** Where it is written, from the top of the project. */
  readonly path: readonly (string | number)[];
}

function readData(
  kind: Kind | undefined,
  data: ComponentData | RuleStep,
  path: readonly (string | number)[],
  out: Reference[],
): void {
  for (const one of kind?.fields ?? []) {
    const value = data[one.name];
    if (typeof value === 'string' && value !== '' && NAMING.has(one.kind))
      out.push({ kind: one.kind, value, path: [...path, one.name] });
    /* A sound is one of the engine's own by its name, or a file. */
    if (
      (one.kind === 'sound' || one.kind === 'music') &&
      typeof value === 'string' &&
      value.startsWith('assets/')
    )
      out.push({ kind: 'asset', value, path: [...path, one.name] });
    if (one.kind === 'parts')
      for (const id of new Set(partsOf(value).values()))
        out.push({ kind: 'material', value: id, path: [...path, one.name] });
  }
}

function readRules(
  rules: readonly Rule[],
  path: readonly (string | number)[],
  out: Reference[],
): void {
  rules.forEach((rule, i) => {
    readData(whenKind(rule.when?.type), rule.when ?? { type: '' }, [...path, i, 'when'], out);
    (rule.if ?? []).forEach((step, k) =>
      readData(ifKind(step.type), step, [...path, i, 'if', k], out),
    );
    (rule.do ?? []).forEach((step, k) =>
      readData(doKind(step.type), step, [...path, i, 'do', k], out),
    );
  });
}

function readEntities(
  entities: Readonly<Record<string, EntityData>>,
  path: readonly (string | number)[],
  out: Reference[],
): void {
  for (const [id, one] of Object.entries(entities)) {
    for (const [type, data] of Object.entries(one.components ?? {}))
      readData(componentKind(type), data, [...path, id, 'components', type], out);
    readRules(one.rules ?? [], [...path, id, 'rules'], out);
  }
}

function readScene(scene: SceneData, path: readonly (string | number)[], out: Reference[]): void {
  readData(WORLD, scene.world, [...path, 'world'], out);
  readEntities(scene.entities, [...path, 'entities'], out);
  for (const [id, one] of Object.entries(scene.hud))
    readData(hudKind(one.type), one, [...path, 'hud', id], out);
  readRules(scene.rules, [...path, 'rules'], out);
}

/** Every reference in a project, in the order the files hold them. */
export function referencesIn(project: ProjectData): Reference[] {
  const out: Reference[] = [];
  readData(SETTINGS, project.game.settings, ['game', 'settings'], out);
  for (const [id, scene] of Object.entries(project.scenes)) readScene(scene, ['scenes', id], out);
  for (const [id, one] of Object.entries(project.prefabs))
    readEntities(one.entities, ['prefabs', id, 'entities'], out);
  readData(THEME, project.game.theme ?? {}, ['game', 'theme'], out);
  for (const [id, one] of Object.entries(project.screens)) {
    readData(SCREEN, dataOfScreen(one), ['screens', id], out);
    readData(THEME, one.theme ?? {}, ['screens', id, 'theme'], out);
    for (const [node, at] of nodesOf(one.root)) {
      const path = nodePath(id, at);
      readData(nodeKind(node.type), dataOfNode(node), path, out);
      readSteps(ifKind, node.if ?? [], [...path, 'if'], out);
      readSteps(doKind, node.do ?? [], [...path, 'do'], out);
    }
  }
  for (const [id, one] of Object.entries(project.materials))
    readData(MATERIAL, one.surface, ['materials', id, 'surface'], out);
  for (const [id, one] of Object.entries(project.animations))
    if (one.skeleton.startsWith('assets/'))
      out.push({ kind: 'asset', value: one.skeleton, path: ['animations', id, 'skeleton'] });
  for (const [id, line] of Object.entries(project.timelines)) {
    line.tracks.forEach((track, i) => {
      if (track.target !== '')
        out.push({
          kind: 'entity',
          value: track.target,
          path: ['timelines', id, 'tracks', i, 'target'],
        });
      if (track.property === 'sound')
        track.keys.forEach((key, k) => {
          if (typeof key.value === 'string' && key.value.startsWith('assets/'))
            out.push({
              kind: 'asset',
              value: key.value,
              path: ['timelines', id, 'tracks', i, 'keys', k, 'value'],
            });
        });
    });
  }
  /* A step that shows something names an item of its scene's, or else one of the game's screens. */
  return out.map((one) =>
    one.kind === 'hud' &&
    project.screens[one.value] !== undefined &&
    (one.path[0] !== 'scenes' || project.scenes[String(one.path[1])]?.hud[one.value] === undefined)
      ? { ...one, kind: 'screen' }
      : one,
  );
}
