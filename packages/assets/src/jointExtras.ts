/**
 * What an author says of a joint in its `extras`, which is where Blender puts a bone's custom properties: how far it goes, and whose turn
 * it goes along with. Read into the skin and written out of one, so that both come back from an export.
 *
 * `drift_limit` is a `JointLimit` without its joint, and `drift_follows` a `JointFollow` with names for joints: the engine's own names, since a rig
 * may have had a `limit` of its own for years. Either may be text that is JSON, since a
 * property in Blender's own panel is a number or a line of text and nothing deeper. What cannot be understood is refused and not left
 * out: a limit that is quietly dropped is an elbow that breaks with nobody told.
 */
import type { DrftSkin, Joint, JointFollow, JointLimit } from '@driftengine/drft';
import { DrftError } from '@driftengine/drft';

const LIMIT = 'drift_limit';
const FOLLOWS = 'drift_follows';

type Told = Readonly<Record<string, unknown>>;

/** The limits and followers a skin's joints say they have, by their `extras` in the order of the joints. */
export function jointRules(
  joints: readonly Joint[],
  extras: (joint: number) => unknown,
): Pick<DrftSkin, 'limits' | 'follows'> {
  const limits: JointLimit[] = [];
  const follows: JointFollow[] = [];
  joints.forEach(({ name }, joint) => {
    const said = extras(joint) as Told | null | undefined;
    if (typeof said !== 'object' || said === null) return;
    const limit = told(said[LIMIT], `the limit of "${name}"`);
    if (limit !== undefined) limits.push(limitOf(limit, joint, name));
    const follow = told(said[FOLLOWS], `what "${name}" follows`);
    if (follow === undefined) return;
    const named = (key: 'of' | 'in'): number | undefined => {
      const who = follow[key];
      if (who === undefined) return undefined;
      const at = joints.findIndex((one) => one.name === who);
      if (at < 0)
        throw new DrftError(
          `"${name}" follows ${JSON.stringify(who)}, and no joint is called that`,
        );
      return at;
    };
    const [of, within] = [named('of'), named('in')];
    if (of === undefined) throw new DrftError(`"${name}" follows, and does not say \`of\` whom`);
    const turn = follow['turn'] ?? 'all';
    if (turn !== 'all' && turn !== 'twist' && turn !== 'swing')
      throw new DrftError(
        `"${name}" follows a turn of ${JSON.stringify(turn)}: all, twist or swing`,
      );
    follows.push({
      joint,
      of,
      ...(within === undefined ? {} : { in: within }),
      share: number(follow['share'] ?? 0.5, `the share of "${name}"`),
      ...(turn === 'all'
        ? {}
        : { turn, axis: numbers(follow['axis'], 3, `the axis of "${name}"`) }),
    });
  });
  return {
    ...(limits.length === 0 ? {} : { limits }),
    ...(follows.length === 0 ? {} : { follows }),
  };
}

/** The other way about: what each joint of a skin says, for its node, or undefined where it says nothing. */
export function jointExtras(skin: DrftSkin, joint: number): Record<string, unknown> | undefined {
  const limit = skin.limits?.find((one) => one.joint === joint);
  const follow = skin.follows?.find((one) => one.joint === joint);
  if (limit === undefined && follow === undefined) return undefined;
  const out: Record<string, unknown> = {};
  if (limit !== undefined) {
    const { joint: _, ...rest } = limit;
    out[LIMIT] = rest;
  }
  if (follow !== undefined) {
    const { joint: _, of, in: within, ...rest } = follow;
    const name = (j: number): string | undefined => skin.joints[j]?.name;
    out[FOLLOWS] = {
      of: name(of),
      ...(within === undefined ? {} : { in: name(within) }),
      ...rest,
    };
  }
  return out;
}

/** An object, or text that is one, or undefined where nothing was said. */
function told(value: unknown, what: string): Told | undefined {
  if (value === undefined || value === null) return undefined;
  let read: unknown = value;
  if (typeof value === 'string')
    try {
      read = JSON.parse(value) as unknown;
    } catch {
      throw new DrftError(`${what} is no JSON: ${value.slice(0, 80)}`);
    }
  if (typeof read !== 'object' || read === null || Array.isArray(read))
    throw new DrftError(`${what} is ${JSON.stringify(read)}, and has to say more than that`);
  return read as Told;
}

function limitOf(said: Told, joint: number, name: string): JointLimit {
  const what = (key: string): string => `\`${key}\` of the limit of "${name}"`;
  const way = (key: string) => numbers(said[key], 3, what(key));
  const one = (key: string): number => number(said[key], what(key));
  if (said['kind'] === 'hinge') {
    const play = said['play'] === undefined ? 0 : one('play');
    const limit = {
      joint,
      kind: 'hinge',
      axis: way('axis'),
      from: one('from'),
      to: one('to'),
    } as const;
    return play === 0 ? limit : { ...limit, play };
  }
  if (said['kind'] !== 'ball')
    throw new DrftError(
      `the limit of "${name}" is a ${JSON.stringify(said['kind'])}: a hinge or a ball`,
    );
  const twists = told(said['twists'], what('twists'));
  const side = twists === undefined ? 0 : number(twists['side'], what('twists.side'));
  const grid = (key: string): number[] =>
    numbers(twists?.[key], side * side, what(`twists.${key}`));
  return {
    joint,
    kind: 'ball',
    axis: way('axis'),
    ...(said['about'] === undefined ? {} : { about: way('about') }),
    toward: way('toward'),
    swing: numbers(said['swing'], 4, what('swing')),
    twist: numbers(said['twist'], 2, what('twist')),
    ...(twists === undefined
      ? {}
      : {
          twists: { side, to: grid('to'), from: grid('from') },
        }),
    ...(said['folds'] === true ? { folds: true } : {}),
  };
}

function number(value: unknown, what: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new DrftError(`${what} is ${JSON.stringify(value)}, and has to be a number`);
  return value;
}

type Many<N extends number> = N extends 2
  ? [number, number]
  : N extends 3
    ? [number, number, number]
    : N extends 4
      ? [number, number, number, number]
      : number[];
function numbers<N extends number>(value: unknown, count: N, what: string): Many<N> {
  if (!Array.isArray(value) || value.length !== count)
    throw new DrftError(`${what} is ${JSON.stringify(value)}, and has to be ${count} numbers`);
  return value.map((x) => number(x, what)) as Many<N>;
}
