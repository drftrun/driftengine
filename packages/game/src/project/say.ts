/** A rule as a sentence, for the editor, for an agent and for anybody reading a file aloud. */
import { doKind, ifKind, whenKind } from './rulesTable.ts';
import type { StepKind } from './rulesTable.ts';
import { componentKind } from './componentTable.ts';
import { defaultsOf } from './fields.ts';
import { WORLD } from './worldTable.ts';
import type { Field } from './fields.ts';
import type { EntityData, FieldValue, Rule, RuleStep } from './types.ts';

/** How the things of a game are called, for saying a rule in words. */
export interface Names {
  readonly entities?: Readonly<Record<string, Pick<EntityData, 'name'>>>;
}

function wordFor(one: Field, value: FieldValue, names: Names): string {
  if (one.kind === 'entity') {
    if (value === 'self') return 'this';
    if (value === 'other') return 'the one that touched it';
    if (value === null || value === '') return 'nothing yet';
    if (typeof value === 'string' && value.startsWith('#'))
      return `everything tagged ${value.slice(1)}`;
    return names.entities?.[String(value)]?.name ?? `“${String(value)}”, which is gone`;
  }
  if (one.kind === 'tag') return value === '' || value === null ? 'anything' : String(value);
  if (one.kind === 'choice')
    return one.options?.find((option) => option.value === value)?.label ?? String(value);
  if (one.kind === 'property') {
    const [type, name] = String(value).split('.') as [string, string | undefined];
    const kind = type === 'world' ? WORLD : componentKind(type);
    const label = kind?.fields.find((field) => field.name === name)?.label;
    if (kind === undefined || label === undefined) return String(value);
    return `${type === 'world' ? '' : `${kind.label} `}${label}`.toLowerCase();
  }
  if (one.kind === 'asset') return value === null ? '' : String(value).replace(/^assets\//, '');
  if (Array.isArray(value)) return value.join(', ');
  if (value === true) return 'on';
  if (value === false) return 'off';
  if (value === null || value === '') return 'nothing yet';
  return String(value);
}

function sayWith(kind: StepKind | undefined, step: RuleStep, names: Names): string {
  if (kind === undefined) return `“${step.type}”, which this version does not know`;
  const defaults = defaultsOf(kind);
  return kind.say.replace(/\{(\w+)\}/g, (_, name: string) => {
    const one = kind.fields.find((field) => field.name === name);
    if (one === undefined) return '';
    if (one.when !== undefined) {
      const held = step[one.when.field] ?? defaults[one.when.field] ?? null;
      if (!one.when.is.includes(held)) return '';
    }
    return wordFor(one, step[name] ?? one.default, names);
  });
}

/** What a rule waits for, in words. */
export const sayWhen = (step: RuleStep, names: Names = {}): string =>
  sayWith(whenKind(step.type), step, names);
/** What a rule asks, in words. */
export const sayIf = (step: RuleStep, names: Names = {}): string =>
  sayWith(ifKind(step.type), step, names);
/** What a rule does, in words. */
export const sayDo = (step: RuleStep, names: Names = {}): string =>
  sayWith(doKind(step.type), step, names);

/** A whole rule as a sentence. */
export function sayRule(rule: Rule, names: Names = {}): string {
  if (rule.name !== undefined && rule.name !== '') return rule.name;
  const checks = (rule.if ?? []).map((step) => sayIf(step, names));
  const acts = rule.do.map((step) => sayDo(step, names));
  const head = `When ${sayWhen(rule.when, names)}`;
  const middle = checks.length === 0 ? '' : ` and ${checks.join(' and ')}`;
  return `${head}${middle}, ${acts.length === 0 ? 'do nothing' : acts.join(', then ')}.`;
}
