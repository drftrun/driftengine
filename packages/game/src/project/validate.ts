/**
 * What is wrong with a project, in words somebody can act on, and where.
 *
 * **Nothing here stops a game from running.** The player fills in what is missing and carries on, because a
 * game half made is how every game is made. This is the list beside it: `error` is a thing that will not do what
 * it says, `warning` is one that probably does not.
 */
import { readPlan } from './plans.ts';
import { readShader } from '../shading/read.ts';
import { isOurKind, COMPONENTS, componentKind, isScripted } from './componentTable.ts';
import { readCommand } from '../fight/commands.ts';
import { motionNamed } from '../people/motions.ts';
import { JOINTS } from '../people/rig.ts';
import { hudKind } from './hudTable.ts';
import {
  NODES,
  SCREEN,
  THEME,
  dataOfNode,
  dataOfScreen,
  nodeKind,
  nodePath,
  nodesOf,
} from './screenTable.ts';
import { MOVE, NEXT } from './movesTable.ts';
import { ONLINE, floorsOf, onlineOf } from './onlineTable.ts';
import { isVersion } from './version.ts';
import { sharedPlanes } from './planes.ts';
import { referencesIn } from './references.ts';
import { doKind, ifKind, whenKind } from './rulesTable.ts';
import { SOUNDS, TUNES, isMusic, isSound } from './soundNames.ts';
import { MATERIAL } from './surfaceTable.ts';
import { SETTINGS, WORLD } from './worldTable.ts';
import type { Field, Kind } from './fields.ts';
import { MOST_SERVERS, serversOf } from './servers.ts';
import { mainOf } from '../code/bundle.ts';
import type {
  ComponentData,
  EntityData,
  FieldValue,
  MovesData,
  AnimationData,
  ProjectData,
  Rule,
  RuleStep,
  ScreenData,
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
    case 'sound':
      return typeof value === 'string' && (value === '' || isSound(value))
        ? null
        : `${one.label} has to be a sound: ${Object.keys(SOUNDS).join(', ')}, none, or a file under assets/`;
    case 'music':
      return value === null || (typeof value === 'string' && isMusic(value))
        ? null
        : `${one.label} has to be music: ${Object.keys(TUNES).join(', ')}, none, or a file under assets/`;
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
    case 'size':
      return value === 'fit' ||
        value === 'grow' ||
        (typeof value === 'number' && value >= 0 && value <= 20_000)
        ? null
        : `${one.label} has to be a number of pixels, fit or grow`;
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

/** `scripted` is the names of the components the project's scripts declare, and any other there is no table for. */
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
    else if (scripted.has(type)) continue;
    else if (!isScripted(type))
      problems.push({
        severity: 'error',
        message: `There is no component called ${type}. There are ${COMPONENTS.map((one) => one.type).join(', ')}.`,
        path: at,
      });
    else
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
  const mind = components['mind'];
  if (mind?.['kind'] === 'plan') {
    const read = readPlan(typeof mind['plan'] === 'string' ? mind['plan'] : '');
    if (typeof read === 'string')
      problems.push({
        severity: 'error',
        message: `${entity.name}'s plan cannot be followed. ${read}`,
        path: [...path, 'components', 'mind', 'plan'],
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
export function checkMoves(
  set: MovesData,
  path: Path,
  /** The game's own animations, any of which a move can be shown with. */
  animations: Readonly<ProjectData['animations']> = {},
): Problem[] {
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
    if (
      typeof row['motion'] === 'string' &&
      animations[row['motion']] === undefined &&
      motionNamed(row['motion']) === undefined
    )
      wrong(
        'warning',
        `${move.name}: no motion or animation is called ${row['motion']}, so it needs a clip of that name in the fighter's model.`,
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

/** What is wrong with a screen: parts there are none of, fields that do not fit, and what could never be pressed. */
export function checkScreen(one: ScreenData, id: string): Problem[] {
  const at: Path = ['screens', id];
  const problems = [
    ...checkData(SCREEN, dataOfScreen(one), at),
    ...checkData(THEME, one.theme ?? {}, [...at, 'theme']),
  ];
  const wrong = (severity: Problem['severity'], message: string, path: Path): number =>
    problems.push({ severity, message, path });
  let presses = 0;
  for (const [node, place] of nodesOf(one.root)) {
    const path = nodePath(id, place);
    const kind = nodeKind(node.type);
    if (kind === undefined) {
      wrong(
        'error',
        `No part of a screen is called ${node.type}. There are ${NODES.map((each) => each.type).join(', ')}.`,
        path,
      );
      continue;
    }
    problems.push(...checkData(kind, dataOfNode(node), path));
    (node.if ?? []).forEach((step, i) =>
      problems.push(...checkStep(step, ifKind, 'check', [...path, 'if', i])),
    );
    (node.do ?? []).forEach((step, i) =>
      problems.push(...checkStep(step, doKind, 'do', [...path, 'do', i])),
    );
    if ((node.if ?? []).some((step) => step.type === 'chance'))
      wrong(
        'error',
        'What is on a screen cannot be there by chance: it is asked at every picture, and would come and go.',
        [...path, 'if'],
      );
    if (!kind.holds && (node.children ?? []).length > 0)
      wrong('warning', `${kind.label} has nothing in it, so its children are not drawn.`, [
        ...path,
        'children',
      ]);
    if (kind.pressed) presses += 1;
    else if ((node.do ?? []).length > 0)
      wrong(
        'warning',
        `${kind.label} is not pressed, so what it does never happens. Put it in a button.`,
        [...path, 'do'],
      );
    if (node.type === 'button' && (node.do ?? []).length === 0)
      wrong('warning', `The button “${String(node['text'] ?? 'Press')}” does nothing yet.`, path);
    if ((node.type === 'toggle' || node.type === 'slider') && !node['variable'])
      wrong('warning', `${kind.label} changes no variable yet.`, path);
  }
  if (one.holds === true && one.back === false && presses === 0)
    wrong(
      'error',
      `${one.name} holds the game and nothing on it can be pressed, so nobody gets out of it.`,
      at,
    );
  return problems;
}

/** A variable a screen shows, where it is what a thing has: `health.left`, or a component and its field. */
const ofAThing = (name: string): boolean => {
  const [type = '', field, more] = name.split('.');
  return (
    more === undefined &&
    field !== undefined &&
    (name === 'health.left' ||
      componentKind(type)?.fields.some((one) => one.name === field) === true)
  );
};

const SELF = new Set(['self', 'other']);

/** What a browser calls the keys of a keyboard and the buttons of a mouse. */
const KEY =
  /^(Key[A-Z]|Digit\d|Mouse[0-4]|Arrow(Up|Down|Left|Right)|F([1-9]|1\d|2[0-4])|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal|Enter|Equal|Comma)|(Shift|Control|Alt|Meta)(Left|Right)|Space|Enter|Tab|Escape|Backspace|Delete|Insert|Home|End|Page(Up|Down)|CapsLock|ContextMenu|Pause|ScrollLock|PrintScreen|NumLock|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Backquote|Backslash|Comma|Period|Slash|Intl\w+)$/;

/** Inputs that wait for a key no keyboard has, which is a word that was guessed. */
function keyProblems(project: ProjectData): Problem[] {
  return Object.entries(project.game.input).flatMap(([id, one]) =>
    (['keys', 'up', 'down', 'left', 'right'] as const).flatMap((list) =>
      ((one as unknown as Readonly<Record<string, readonly string[] | undefined>>)[list] ?? [])
        .filter((key) => !KEY.test(key))
        .map((key): Problem => ({
          severity: 'error',
          message: `${one.label ?? id} waits for “${key}”, which is no key. A letter is KeyF, the space bar is Space, and the left button of the mouse is Mouse0.`,
          path: ['game', 'input', id, list],
        })),
    ),
  );
}

/** What keeps a game for several from being played by several. */
function onlineProblems(project: ProjectData): Problem[] {
  const { game } = project;
  if (game.online === undefined) return [];
  const { each, ...rest } = game.online;
  const problems = checkData(ONLINE, rest as ComponentData, ['game', 'online']);
  const online = onlineOf(game);
  if (online === null) return problems;
  const scenes = Object.entries(project.scenes);
  const first = project.scenes[game.start];
  const people = Object.values(first?.entities ?? {}).some(
    (one) => one.tags?.includes('player') === true || one.components?.['fighter'] !== undefined,
  );
  if (first !== undefined && !people)
    problems.push({
      severity: 'error',
      message: `${online.players} can play this, and nobody in “${first.name}” has the tag player. Whoever has it is who each of them is.`,
      path: ['scenes', game.start],
    });
  if (online.ranked && (online.way !== 'together' || online.players !== 2) && game.custom !== true)
    problems.push({
      severity: 'error',
      message:
        'A ranked match is between two who play in step: set the players to 2, and what keeps them together to every computer.',
      path: ['game', 'online', 'ranked'],
    });
  for (const wrong of floorsOf(game.online.floors).wrong)
    problems.push({
      severity: 'error',
      message: `${wrong} is no floor. Write ratings with spaces between, such as 1600 1800 2000.`,
      path: ['game', 'online', 'floors'],
    });
  for (const name of each ?? [])
    if (game.variables[name] === undefined)
      problems.push({
        severity: 'warning',
        message: `Each player has ${name}, and no variable is called that.`,
        path: ['game', 'online', 'each'],
      });
  for (const [id, scene] of scenes)
    for (const [key, one] of Object.entries(scene.entities))
      if (
        online.way === 'host' &&
        one.tags?.includes('player') === true &&
        one.components?.['health']?.['atZero'] === 'lose'
      )
        problems.push({
          severity: 'warning',
          message: `${one.name} loses the game for everybody when their health runs out. With several, let them come back where they started.`,
          path: ['scenes', id, 'entities', key, 'components', 'health', 'atZero'],
        });
  return problems;
}

/** Everything wrong with a project that can be seen without playing it. */
export function validate(
  project: ProjectData,
  scripted: ReadonlySet<string> = new Set(),
): Problem[] {
  const problems: Problem[] = [...checkData(SETTINGS, project.game.settings, ['game', 'settings'])];
  problems.push(...keyProblems(project), ...onlineProblems(project));
  for (const one of serversOf(project.game.settings).wrong)
    problems.push({
      severity: 'error',
      message: `${one} is not a server the game can talk to. Write each whole, like https://scores.example, and ${MOST_SERVERS} at most.`,
      path: ['game', 'settings', 'servers'],
    });
  if (!isVersion(project.game.version))
    problems.push({
      severity: 'error',
      message: `The game’s version is “${project.game.version}”. A version is three numbers, like 1.2.0.`,
      path: ['game', 'version'],
    });
  for (const [path, text] of Object.entries(project.shaders)) {
    const read = readShader(path, text);
    if ('kind' in read) {
      if (isOurKind(read.type))
        problems.push({
          severity: 'error',
          message: `${path} would be the component ${read.type}, and that is one of ours. Call the file something else.`,
          path: ['shaders', path],
        });
    } else
      for (const one of read)
        problems.push({
          severity: 'error',
          message: `${path}:${one.line} ${one.message}`,
          path: ['shaders', path],
        });
  }
  if (project.game.custom === true) {
    /* Its scenes are data for its code, and what is in them is that code's to judge. */
    if (mainOf(project.code) === null)
      problems.push({
        severity: 'error',
        message: 'This is a custom game, and code/main.ts, which it runs from, is not there.',
        path: ['code'],
      });
    return problems;
  }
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
    problems.push(...checkMoves(one, ['moves', id], project.animations));
  problems.push(...checkData(THEME, project.game.theme ?? {}, ['game', 'theme']));
  for (const [id, one] of Object.entries(project.screens)) problems.push(...checkScreen(one, id));
  for (const [id, scene] of Object.entries(project.scenes))
    for (const key of Object.keys(scene.hud))
      if (project.screens[key] !== undefined)
        problems.push({
          severity: 'warning',
          message: `${scene.name} has something on its screen called ${key}, and so is one of the game's screens. A rule that shows ${key} there means the first.`,
          path: ['scenes', id, 'hud', key],
        });
  for (const [id, one] of Object.entries(project.materials))
    problems.push(...checkData(MATERIAL, one.surface, ['materials', id, 'surface']));
  for (const [id, one] of Object.entries(project.animations))
    problems.push(...checkAnimation(project, one, ['animations', id]));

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
    if (kind === 'material' && project.materials[value] === undefined) missing('the material');
    if (kind === 'asset' && project.assets[value] === undefined) missing('the file');
    if (kind === 'action' && project.game.input[value] === undefined) missing('the input');
    if (kind === 'screen' && project.screens[value] === undefined) missing('the screen');
    if (
      kind === 'hud' &&
      !Object.values(project.scenes).some((scene) => scene.hud[value] !== undefined)
    )
      missing('something on the screen called');
    if (kind === 'variable' && path[0] === 'screens' && ofAThing(value)) continue;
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
      /* A copy of a prefab finds a name among its own things first, then among the scene's it is made in. */
      const inAScene =
        top === 'prefabs' &&
        Object.values(project.scenes).some((one) => one.entities[value] !== undefined);
      if (here !== undefined && here[value] === undefined && !inAScene) missing('something called');
    }
  }
  return problems;
}

const BONES_OF_A_PERSON: ReadonlySet<string> = new Set(JOINTS);

/** What an animation names that its skeleton has not, and keys that fall outside it. */
export function checkAnimation(
  project: ProjectData,
  one: AnimationData,
  path: readonly (string | number)[],
): Problem[] {
  const problems: Problem[] = [];
  const person = one.skeleton === 'person';
  if (
    !person &&
    project.assets[one.skeleton]?.kind !== 'model' &&
    project.assets[one.skeleton] !== undefined
  )
    problems.push({
      severity: 'error',
      message: `${one.skeleton} is not a model.`,
      path: [...path, 'skeleton'],
    });
  if (one.lands !== undefined && (one.lands <= 0 || one.lands >= one.length))
    problems.push({
      severity: 'warning',
      message: `It lands at ${one.lands} s, which is not inside the ${one.length} s it lasts.`,
      path: [...path, 'lands'],
    });
  for (const [i, bone] of (one.free ?? []).entries())
    if (person && !BONES_OF_A_PERSON.has(bone))
      problems.push({
        severity: 'warning',
        message: `A person has no bone called ${bone}, so there is none to let go farther.`,
        path: [...path, 'free', i],
      });
  for (const [i, rest] of (one.rests ?? []).entries()) {
    const at = [...path, 'rests', i];
    const say = (message: string): void => {
      problems.push({ severity: 'warning', message, path: at });
    };
    if (!person) say('Only a person rests a hand on themselves, so this does nothing for a model.');
    for (const bone of rest.on)
      if (person && !BONES_OF_A_PERSON.has(bone))
        say(`A person has no bone called ${bone}, so nothing rests on it.`);
    if (rest.to <= rest.from || rest.from >= one.length)
      say(
        `Its ${rest.hand} hand rests from ${rest.from} s to ${rest.to} s, which is no part of the ${one.length} s it lasts.`,
      );
  }
  for (const [bone, track] of Object.entries(one.bones)) {
    if (person && !BONES_OF_A_PERSON.has(bone))
      problems.push({
        severity: 'warning',
        message: `A person has no bone called ${bone}, so its keys do nothing.`,
        path: [...path, 'bones', bone],
      });
    for (const side of ['turn', 'move'] as const)
      (track[side] ?? []).forEach((key, k) => {
        if (key.at < 0 || key.at > one.length + 1e-6)
          problems.push({
            severity: 'warning',
            message: `A key of ${bone} at ${key.at} s is outside the ${one.length} s it lasts.`,
            path: [...path, 'bones', bone, side, k, 'at'],
          });
      });
  }
  return problems;
}
