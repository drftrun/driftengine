/**
 * What is wrong with a project, in words somebody can act on, and where.
 *
 * **Nothing here stops a game from running.** The player fills in what is missing and carries on, because a
 * game half made is how every game is made. This is the list beside it: `error` is a thing that will not do what
 * it says, `warning` is one that probably does not.
 */
import { COMPONENTS, componentKind, isScripted } from './componentTable.ts';
import { readCommand } from '../fight/commands.ts';
import { motionNamed } from '../people/motions.ts';
import { hudKind } from './hudTable.ts';
import { MOVE, NEXT } from './movesTable.ts';
import { isVersion } from './version.ts';
import { sharedPlanes } from './planes.ts';
import { referencesIn } from './references.ts';
import { doKind, ifKind, whenKind } from './rulesTable.ts';
import { SETTINGS, WORLD } from './worldTable.ts';
import type { Field, Kind } from './fields.ts';
import type {
  ComponentData,
  EntityData,
  FieldValue,
  MovesData,
  ProjectData,
  Rule,
  RuleStep,
} from './types.ts';

/** Something wrong with a project: how bad, where, and what to do about it. */
export interface Problem {
  readonly severity: 'error' | 'warning';
  readonly message: string;
  /** Where, from the top of the project. */
  readonly path: readonly (string | number)[];
}

type Path = readonly (string | number)[];

const isTriple = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length === 3 &&
  value.every((one) => typeof one === 'number' && Number.isFinite(one));

/** Why a value cannot go in a field, or null where it can. */
export function refusal(one: Field, value: FieldValue | undefined): string | null {
  if (value === undefined) return null;
  switch (one.kind) {
    case 'number':
    case 'integer': {
      if (typeof value !== 'number' || !Number.isFinite(value))
        return `${one.label} has to be a number`;
      if (one.kind === 'integer' && !Number.isInteger(value))
        return `${one.label} has to be a whole number`;
      if (one.min !== undefined && value < one.min)
        return `${one.label} cannot be under ${one.min}`;
      if (one.max !== undefined && value > one.max) return `${one.label} cannot be over ${one.max}`;
      return null;
    }
    case 'toggle':
      return typeof value === 'boolean' ? null : `${one.label} has to be true or false`;
    case 'choice':
      return one.options?.some((option) => option.value === value)
        ? null
        : `${one.label} has to be one of ${one.options?.map((option) => option.value).join(', ')}`;
    case 'color':
      return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
        ? null
        : `${one.label} has to be a colour such as #ff8800`;
    case 'vector':
      return isTriple(value) ? null : `${one.label} has to be three numbers, [x, y, z]`;
    case 'points':
      return Array.isArray(value) && value.length > 0 && value.every(isTriple)
        ? null
        : `${one.label} has to be a list of points, [[x, y, z], ...]`;
    case 'any':
      return value === null || Array.isArray(value)
        ? `${one.label} has to be a number, a word, true or false`
        : null;
    case 'text':
    case 'longtext':
      return typeof value === 'string' ? null : `${one.label} has to be words`;
    default:
      return value === null || typeof value === 'string' ? null : `${one.label} has to be a name`;
  }
}

/** Check data against its kind: fields it does not have, and values that do not fit. */
export function checkData(kind: Kind, data: Readonly<ComponentData>, path: Path): Problem[] {
  const problems: Problem[] = [];
  for (const [name, value] of Object.entries(data)) {
    if (name === 'type') continue;
    const one = kind.fields.find((field) => field.name === name);
    if (one === undefined) {
      problems.push({
        severity: 'warning',
        message: `${kind.label} has no setting called ${name}. It has ${kind.fields.map((field) => field.name).join(', ')}.`,
        path: [...path, name],
      });
      continue;
    }
    const why = refusal(one, value);
    if (why !== null)
      problems.push({ severity: 'error', message: `${why}.`, path: [...path, name] });
  }
  return problems;
}

function checkStep(
  step: RuleStep | undefined,
  find: (type: string) => Kind | undefined,
  what: string,
  path: Path,
): Problem[] {
  const kind = step === undefined ? undefined : find(step.type);
  if (step === undefined || kind === undefined)
    return [{ severity: 'error', message: `No rule can ${what} “${step?.type ?? ''}”.`, path }];
  return checkData(kind, step, path);
}

/** What is wrong with one rule, and where in it. */
export function checkRule(rule: Rule, path: Path): Problem[] {
  const problems = [
    ...checkStep(rule.when, whenKind, 'wait for', [...path, 'when']),
    ...(rule.if ?? []).flatMap((step, i) => checkStep(step, ifKind, 'check', [...path, 'if', i])),
    ...(rule.do ?? []).flatMap((step, i) => checkStep(step, doKind, 'do', [...path, 'do', i])),
  ];
  if ((rule.do ?? []).length === 0)
    problems.push({ severity: 'warning', message: 'This rule does nothing yet.', path });
  return problems;
}

/** `scripted` is the names of the components the project's scripts declare. */
export function checkEntity(
  entity: EntityData,
  path: Path,
  scripted: ReadonlySet<string>,
): Problem[] {
  const problems: Problem[] = [];
  const components = entity.components ?? {};
  for (const [type, data] of Object.entries(components)) {
    const at = [...path, 'components', type];
    const kind = componentKind(type);
    if (kind !== undefined) problems.push(...checkData(kind, data, at));
    else if (!isScripted(type))
      problems.push({
        severity: 'error',
        message: `There is no component called ${type}. There are ${COMPONENTS.map((one) => one.type).join(', ')}.`,
        path: at,
      });
    else if (!scripted.has(type))
      problems.push({
        severity: 'error',
        message: `No script declares a component called ${type}.`,
        path: at,
      });
  }
  for (const name of ['position', 'rotation', 'scale'] as const) {
    const value = entity[name];
    if (value !== undefined && !isTriple(value))
      problems.push({
        severity: 'error',
        message: `${name} has to be three numbers, [x, y, z].`,
        path: [...path, name],
      });
  }
  if (components['fighter'] !== undefined) {
    const other = ['character', 'vehicle', 'mind', 'body'].find(
      (type) => components[type] !== undefined,
    );
    if (other !== undefined)
      problems.push({
        severity: 'error',
        message: `${entity.name} is a fighter and a ${other}. A fighter walks, leaps and is solid by itself.`,
        path: [...path, 'components', other],
      });
  }
  const moving = ['character', 'vehicle', 'mind'].filter((type) => components[type] !== undefined);
  if (components['body'] !== undefined && moving.length > 0)
    problems.push({
      severity: 'warning',
      message: `${entity.name} has a solid body and a ${moving[0]}. The ${moving[0]} is already solid, and the body is left out.`,
      path: [...path, 'components', 'body'],
    });
  if (components['mind'] !== undefined && components['vehicle'] !== undefined)
    problems.push({
      severity: 'warning',
      message: `${entity.name} cannot both walk by itself and be driven.`,
      path: [...path, 'components', 'mind'],
    });
  (entity.rules ?? []).forEach((rule, i) =>
    problems.push(...checkRule(rule, [...path, 'rules', i])),
  );
  return problems;
}

/** What is in a hand needs somebody whose hand it is: a person, or a model, whose skeleton only the player knows. */
function checkHeld(entities: Readonly<Record<string, EntityData>>, path: Path): Problem[] {
  return Object.entries(entities).flatMap(([id, one]) => {
    if (one.components?.['held'] === undefined) return [];
    const by = entities[one.parent ?? '']?.components;
    if (by?.['person'] !== undefined || by?.['model'] !== undefined) return [];
    return [
      {
        severity: 'warning' as const,
        message: `${one.name} is held by nobody. Put it under a person, or a model with a skeleton.`,
        path: [...path, id, 'components', 'held'],
      },
    ];
  });
}

/** What is wrong with what a fighter can do: buttons nobody can press, and a string into a move that is not there. */
export function checkMoves(set: MovesData, path: Path): Problem[] {
  const problems: Problem[] = [];
  const wrong = (severity: Problem['severity'], message: string, at: Path): number =>
    problems.push({ severity, message, path: at });
  const reached = new Set(
    Object.values(set.moves).flatMap((one) => (one.next ?? []).map((next) => String(next['move']))),
  );
  if (Object.keys(set.moves).length === 0) wrong('warning', `${set.name} has no moves.`, path);
  for (const [id, move] of Object.entries(set.moves)) {
    const at = [...path, 'moves', id];
    const row = move.data ?? {};
    problems.push(...checkData(MOVE, row, [...at, 'data']));
    const input = row['input'];
    if (typeof input === 'string' && input !== '') {
      const read = readCommand(input);
      if ('why' in read)
        wrong('error', `${move.name}: “${input}” cannot be pressed. ${read.why}`, [
          ...at,
          'data',
          'input',
        ]);
    } else if (input === '' && !reached.has(id))
      wrong('warning', `${move.name} has no buttons and nothing goes on into it.`, at);
    if (typeof row['motion'] === 'string' && motionNamed(row['motion']) === undefined)
      wrong(
        'warning',
        `${move.name}: no motion is called ${row['motion']}, so it needs a clip of that name in the fighter's model.`,
        [...at, 'data', 'motion'],
      );
    for (const [i, next] of (move.next ?? []).entries()) {
      const here = [...at, 'next', i];
      problems.push(...checkData(NEXT, next, here));
      if (set.moves[String(next['move'])] === undefined)
        wrong(
          'error',
          `${move.name} goes on into “${String(next['move'] ?? '')}”, which is not one of these moves.`,
          here,
        );
      const said = next['input'];
      const read = typeof said === 'string' && said !== '' ? readCommand(said) : null;
      if (read !== null && 'why' in read)
        wrong('error', `${move.name}: “${String(said)}” cannot be pressed. ${read.why}`, [
          ...here,
          'input',
        ]);
    }
  }
  return problems;
}

const SELF = new Set(['self', 'other']);

/** Everything wrong with a project that can be seen without playing it. */
export function validate(
  project: ProjectData,
  scripted: ReadonlySet<string> = new Set(),
): Problem[] {
  const problems: Problem[] = [...checkData(SETTINGS, project.game.settings, ['game', 'settings'])];
  if (!isVersion(project.game.version))
    problems.push({
      severity: 'error',
      message: `The game’s version is “${project.game.version}”. A version is three numbers, like 1.2.0.`,
      path: ['game', 'version'],
    });
  if (project.scenes[project.game.start] === undefined)
    problems.push({
      severity: 'error',
      message: `The game starts in a scene called ${project.game.start}, which is not there.`,
      path: ['game', 'start'],
    });

  for (const [id, scene] of Object.entries(project.scenes)) {
    const at: Path = ['scenes', id];
    problems.push(...checkData(WORLD, scene.world, [...at, 'world']));
    for (const [key, one] of Object.entries(scene.entities)) {
      problems.push(...checkEntity(one, [...at, 'entities', key], scripted));
      if (one.parent !== undefined && scene.entities[one.parent] === undefined)
        problems.push({
          severity: 'error',
          message: `${one.name} hangs from ${one.parent}, which is not there.`,
          path: [...at, 'entities', key, 'parent'],
        });
    }
    for (const [key, one] of Object.entries(scene.hud)) {
      const kind = hudKind(one.type);
      if (kind === undefined)
        problems.push({
          severity: 'error',
          message: `Nothing on the screen is called ${one.type}.`,
          path: [...at, 'hud', key],
        });
      else problems.push(...checkData(kind, one, [...at, 'hud', key]));
    }
    scene.rules.forEach((rule, i) => problems.push(...checkRule(rule, [...at, 'rules', i])));
    problems.push(...sharedPlanes(scene.entities, [...at, 'entities']));
    problems.push(...checkHeld(scene.entities, [...at, 'entities']));
    const fighters = Object.entries(scene.entities).filter(
      ([, one]) => one.components?.['fighter'] !== undefined,
    );
    const match = Object.entries(scene.entities).find(
      ([, one]) => one.components?.['match'] !== undefined,
    );
    if (match !== undefined && fighters.length < 2)
      problems.push({
        severity: 'error',
        message: `${match[1].name} is a match with ${fighters.length === 0 ? 'nobody' : 'only one'} to fight it. It needs two things with fighter.`,
        path: [...at, 'entities', match[0], 'components', 'match'],
      });
    for (const [key, one] of fighters)
      if (one.components?.['person'] === undefined && one.components?.['model'] === undefined)
        problems.push({
          severity: 'warning',
          message: `${one.name} fights and has no body to be seen doing it: give it a person, or a model.`,
          path: [...at, 'entities', key],
        });
    if (!Object.values(scene.entities).some((one) => one.components?.['camera'] !== undefined))
      problems.push({
        severity: 'warning',
        message: `${scene.name} has no camera, so it is seen from where the engine puts one.`,
        path: at,
      });
  }
  for (const [id, one] of Object.entries(project.prefabs)) {
    if (one.entities[one.root] === undefined)
      problems.push({
        severity: 'error',
        message: `${one.name} has no ${one.root} to stand for it.`,
        path: ['prefabs', id, 'root'],
      });
    problems.push(...sharedPlanes(one.entities, ['prefabs', id, 'entities']));
    problems.push(...checkHeld(one.entities, ['prefabs', id, 'entities']));
    for (const [key, held] of Object.entries(one.entities))
      problems.push(...checkEntity(held, ['prefabs', id, 'entities', key], scripted));
  }

  for (const [id, one] of Object.entries(project.moves))
    problems.push(...checkMoves(one, ['moves', id]));

  for (const { kind, value, path } of referencesIn(project)) {
    const missing = (what: string): number =>
      problems.push({
        severity: 'error',
        message: `This names ${what} “${value}”, which is not in the project.`,
        path,
      });
    if (kind === 'prefab' && project.prefabs[value] === undefined) missing('the prefab');
    if (kind === 'scene' && project.scenes[value] === undefined) missing('the scene');
    if (kind === 'timeline' && project.timelines[value] === undefined) missing('the timeline');
    if (kind === 'moves' && project.moves[value] === undefined) missing('the moves');
    if (kind === 'asset' && project.assets[value] === undefined) missing('the file');
    if (kind === 'action' && project.game.input[value] === undefined) missing('the input');
    if (kind === 'variable' && project.game.variables[value] === undefined)
      problems.push({
        severity: 'warning',
        message: `The variable ${value} is not in the game's list, so it starts at 0.`,
        path,
      });
    if (kind === 'entity' && !SELF.has(value) && !value.startsWith('#')) {
      const [top, id] = path as [string, string];
      const here =
        top === 'scenes'
          ? project.scenes[id]?.entities
          : top === 'prefabs'
            ? project.prefabs[id]?.entities
            : undefined;
      if (here !== undefined && here[value] === undefined) missing('something called');
    }
  }
  return problems;
}
