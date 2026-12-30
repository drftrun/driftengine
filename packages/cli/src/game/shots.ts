/** A picture somebody asks for, by where, what is done and from where it is looked at; and the pictures of it. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { ToolView } from '@driftengine/core';
import type { Texels } from '../pictures.ts';
import { Refusal } from '../task.ts';
import type { PageTools } from './pageTools.ts';
import type { Stage } from './stage.ts';

export const SIDES = ['front', 'left', 'right', 'back', 'above', 'low'] as const;

export interface Shot {
  readonly name?: string;
  /** Where somebody is put. */
  readonly at?: string;
  /** What they do, and how many pictures go by before the first is taken. */
  readonly act?: string;
  readonly after?: number;
  /** So many pictures, one every so many. */
  readonly count?: number;
  readonly every?: number;
  /** Somebody by name, a joint of theirs, and which side it is looked at from. */
  readonly of?: string;
  readonly near?: string;
  readonly from?: (typeof SIDES)[number];
  /** How far off, in metres. */
  readonly away?: number;
  /** Or an eye and what it looks at. */
  readonly view?: ToolView;
}

const LANDS = 60;

/** Take the pictures of one shot, the last ones first in time. The game stands as it was put afterwards. */
export async function taken(
  stage: Stage,
  shot: Shot,
): Promise<{ picture: Texels; says: string }[]> {
  if (shot.at !== undefined) {
    await stage.put(shot.at);
    /* Until they have landed, and a camera that follows has come after them. */
    await stage.run(LANDS);
  }
  const looks =
    shot.view !== undefined ||
    shot.near !== undefined ||
    shot.of !== undefined ||
    shot.from !== undefined;
  const begun = shot.act === undefined ? null : (stage.told.acts[shot.act]?.from ?? null);
  const first = begun === null ? null : await stage.act(begun);
  if (first !== null) await stage.run(45);
  await first?.();
  const end = shot.act === undefined ? null : await stage.act(shot.act);
  await stage.run(shot.after ?? (shot.act === undefined ? 30 : 1));
  const { count = 1, every = 6 } = shot;
  const out: { picture: Texels; says: string }[] = [];
  for (let i = 0; i < count; i++) {
    if (i > 0) await stage.run(every);
    if (looks) await stage.view(await viewOf(stage, shot));
    const frame = (shot.after ?? (shot.act === undefined ? 30 : 1)) + i * every;
    out.push({
      picture: await stage.picture(),
      says: `${nameOf(shot)}${count > 1 ? ` +${(frame / 60).toFixed(2)}s` : ''}`,
    });
  }
  await end?.();
  if (looks) await stage.view(null);
  return out;
}

export const nameOf = ({ name, at, act, near, of, from }: Shot): string =>
  name ?? ([at, act, near ?? of, from].filter((one) => one !== undefined).join(' ') || 'start');

/** From where a shot is looked at: from a side of whoever it is of, as far off as what it shows needs. */
export async function viewOf(
  stage: Stage,
  { of, near, from = 'front', away, view }: Shot,
): Promise<ToolView> {
  if (view !== undefined) return view;
  stage.needs('figures', 'anybody in the picture', 'figures: () => [hero]');
  await stage.tools();
  let place: ReturnType<PageTools['where']>;
  try {
    place = (await stage.page.eval(
      `__driftenginePage.where(${JSON.stringify(of ?? null)}, ${JSON.stringify(near ?? null)})`,
    )) as typeof place;
  } catch (error) {
    throw new Refusal(
      (/Error: (.*)/.exec((error as Error).message)?.[1] ?? (error as Error).message).split(
        '\n',
      )[0]!,
    );
  }
  const { at, faces, size } = place;
  const long = Math.hypot(faces[0], faces[2]) || 1;
  const [fx, fz] = [faces[0] / long, faces[2] / long];
  const way: Record<(typeof SIDES)[number], readonly [number, number, number]> = {
    front: [fx, 0.12, fz],
    back: [-fx, 0.12, -fz],
    left: [fz, 0.12, -fx],
    right: [-fz, 0.12, fx],
    above: [fx * 0.35, 1, fz * 0.35],
    low: [fx, -0.35, fz],
  };
  const to = way[from];
  const far = (away ?? (near === undefined ? size * 2 : size * 2.6)) / Math.hypot(...to);
  return { eye: [at[0] + to[0] * far, at[1] + to[1] * far, at[2] + to[2] * far], at, fovYDeg: 38 };
}

/** What the project is made of now, in a few letters: its commit, and a mark and the state of its files where something is not committed. */
export function buildOf(root: string): string {
  const git = (...told: string[]): string =>
    execFileSync('git', told, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 1 << 28,
    }).trim();
  try {
    const commit = git('rev-parse', '--short=8', 'HEAD');
    const changed = git('status', '--porcelain', '--untracked-files=all', '--', '.')
      .split('\n')
      .filter((line) => line !== '' && !/\.driftengine\//.test(line));
    if (changed.length === 0) return commit;
    const hash = createHash('sha256').update(git('diff', 'HEAD', '--', '.'));
    for (const line of changed) {
      const file = path.join(root, line.slice(3));
      if (line.startsWith('??') && existsSync(file) && statSync(file).isFile())
        hash.update(line).update(readFileSync(file));
    }
    return `${commit}+${hash.digest('hex').slice(0, 6)}`;
  } catch {
    return 'not in git';
  }
}

/** A file with a list of shots. */
export function shotsIn(file: string, named: string): Shot[] {
  if (!existsSync(file))
    throw new Refusal(`${named} is not there`, {
      fix: `It is a list, as [{ "at": "hall" }, { "at": "gate", "act": "run", "count": 6 }, { "near": "hand.L", "from": "left" }]`,
    });
  let list: unknown;
  try {
    list = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Refusal((error as Error).message, { where: named });
  }
  if (!Array.isArray(list) || list.length === 0)
    throw new Refusal('It is no list of shots', { where: named });
  const names = new Set<string>();
  for (const shot of list as Shot[]) {
    const name = nameOf(shot);
    if (names.has(name))
      throw new Refusal(`Two shots are called "${name}"`, {
        where: named,
        fix: 'Give one of them a "name" of its own',
      });
    names.add(name);
    if (shot.from !== undefined && !SIDES.includes(shot.from))
      throw new Refusal(`"${shot.from as string}" is no side to look from`, {
        where: named,
        fix: `There are ${SIDES.join(', ')}`,
      });
  }
  return list as Shot[];
}
