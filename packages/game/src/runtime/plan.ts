/**
 * A mind's plan: lines of what it does and when, the first whose when holds being what it does, as a person writes it.
 *
 *     flee when hurt
 *     chase when sees and not far
 *     patrol
 *
 * Read into the engine's behaviour tree: a selector of branches, each guarded by its when, so that a branch it is in is
 * left the moment its when stops holding and the one above takes over. One tree for each plan written, one runner for each
 * mind that follows it, ticked a step at a time in the run.
 */
import { BehaviorRunner, RUNNING, buildBehaviorTree } from '@driftengine/core';
import type { BehaviorSpec, BehaviorTree } from '@driftengine/core';
import { readPlan } from '../project/plans.ts';
import type { Doing, When } from '../project/plans.ts';
import { healthOf } from './harm.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

/** What a mind's step reads off its plan: what it does, and about whom. */
export interface Planned {
  doing: Doing;
}

/** What a mind's plan is ticked with. */
interface Mind {
  play: Play;
  thing: Thing;
  /** Whom it sees this step, worked out once by the step. */
  seen: Thing | undefined;
  out: Planned;
}

const trees = new Map<string, BehaviorTree | null>();

/** The tree a plan reads into, made once for each text: null where it cannot be read. */
function treeOf(text: string): BehaviorTree | null {
  const known = trees.get(text);
  if (known !== undefined) return known;
  const lines = readPlan(text);
  let made: BehaviorTree | null = null;
  if (typeof lines !== 'string') {
    const actions: Record<string, (mind: Mind) => typeof RUNNING> = {};
    const conditions: Record<string, (mind: Mind) => boolean> = {};
    const branches: BehaviorSpec[] = lines.map((line, i) => {
      actions[`do${i}`] = (mind) => {
        mind.out.doing = line.doing;
        return RUNNING;
      };
      const does: BehaviorSpec = { name: line.doing, action: `do${i}` };
      if (line.whens.length === 0) return does;
      conditions[`when${i}`] = (mind) =>
        line.whens.every(({ when, not }) => holds(mind, when) !== not);
      return { name: `${line.doing} when`, whileTrue: `when${i}`, does };
    });
    made = buildBehaviorTree({ name: 'plan', selector: branches }, { actions, conditions });
  }
  if (trees.size > 100) trees.clear();
  trees.set(text, made);
  return made;
}

function holds(mind: Mind, when: When): boolean {
  const { thing, seen } = mind;
  switch (when) {
    case 'sees':
      return seen !== undefined;
    case 'hurt':
      return (
        thing.components.has('health') &&
        healthOf(thing).amount < thing.number('health', 'amount') / 2
      );
    case 'near':
    case 'far': {
      if (seen === undefined) return when === 'far';
      const close =
        Math.hypot(seen.x - thing.x, seen.z - thing.z) < thing.number('mind', 'keep') * 3;
      return when === 'near' ? close : !close;
    }
    case 'night': {
      const hour = Number(mind.play.world['hour']);
      return hour < 6.5 || hour > 19.5;
    }
  }
}

const ticked: Mind = {
  play: null as never,
  thing: null as never,
  seen: undefined,
  out: { doing: 'stand' },
};

/** What a mind's plan has it do this step, given whom it sees: or null where its plan cannot be read. */
export function planOf(play: Play, thing: Thing, seen: Thing | undefined): Doing | null {
  const text = thing.text('mind', 'plan');
  const tree = treeOf(text);
  if (tree === null) return null;
  const kept = thing.remember('plan', () => ({ text, runner: new BehaviorRunner<Mind>(tree) }));
  if (kept.text !== text) {
    kept.text = text;
    kept.runner = new BehaviorRunner<Mind>(tree);
  }
  ticked.play = play;
  ticked.thing = thing;
  ticked.seen = seen;
  ticked.out.doing = 'stand';
  kept.runner.tick(ticked);
  return ticked.out.doing;
}
