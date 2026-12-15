/**
 * Values written in a program's code: which of them could be turned while it runs, and how one that was turned is written
 * back where it stands.
 *
 * `const JUMP = { height: 2.4, coyote: 0.1 };` says two numbers somebody will want to try. Wrapped in `tunable`, it is the
 * same object, its comments stay where they are, and the studio shows both as fields.
 */
import ts from 'typescript';
import type { TextEdit } from './text.ts';

export type Literal = number | boolean | string | readonly number[];

/** A group of values that has no name the studio could show it by yet. */
export interface Loose {
  readonly path: string;
  /** As the code calls it, and as somebody would read it. */
  readonly called: string;
  readonly title: string;
  /** What it starts as, in letters of the file: the place `tunable(…)` goes round. */
  readonly from: number;
  readonly to: number;
  readonly keys: readonly string[];
}

const numberIn = (node: ts.Expression): number | null =>
  ts.isNumericLiteral(node)
    ? Number(node.text)
    : ts.isPrefixUnaryExpression(node) &&
        node.operator === ts.SyntaxKind.MinusToken &&
        ts.isNumericLiteral(node.operand)
      ? -Number(node.operand.text)
      : null;

/** What a value is, where it is written out, or null where it is worked out from something else. */
function literalIn(node: ts.Expression): Literal | null {
  const number = numberIn(node);
  if (number !== null) return number;
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isStringLiteral(node)) return node.text;
  if (!ts.isArrayLiteralExpression(node) || node.elements.length < 2 || node.elements.length > 4)
    return null;
  const row = node.elements.map(numberIn);
  return row.every((one) => one !== null) ? (row as number[]) : null;
}

/** The object behind `as const`, `satisfies Jump` and brackets. */
function objectIn(node: ts.Expression | undefined): ts.ObjectLiteralExpression | null {
  if (node === undefined) return null;
  if (ts.isObjectLiteralExpression(node)) return node;
  return ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isParenthesizedExpression(node)
    ? objectIn(node.expression)
    : null;
}

const readable = (name: string): string => {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_+/g, ' ')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const parsed = (path: string, text: string): ts.SourceFile =>
  ts.createSourceFile(path, text, ts.ScriptTarget.ES2022, true);

const OURS = /\.(test|spec|config|d)\.[cm]?tsx?$|(^|\/)(scripts|tools|tests?|node_modules)\//;

/** Every group there is, the largest first. Those of tests and tools are nobody's to turn. */
export function looseValues(files: Readonly<Record<string, string>>): Loose[] {
  const found: Loose[] = [];
  const titles = new Set<string>();
  for (const [path, text] of Object.entries(files)) {
    if (!/\.[cm]?[jt]sx?$/.test(path) || OURS.test(path) || !text.includes('{')) continue;
    const source = parsed(path, text);
    for (const statement of source.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      if ((statement.declarationList.flags & ts.NodeFlags.Const) === 0) continue;
      for (const one of statement.declarationList.declarations) {
        const held = objectIn(one.initializer);
        if (held === null || one.initializer === undefined || !ts.isIdentifier(one.name)) continue;
        const values = held.properties.map((each) =>
          ts.isPropertyAssignment(each) && ts.isIdentifier(each.name)
            ? ([each.name.text, literalIn(each.initializer)] as const)
            : null,
        );
        if (values.some((each) => each === null || each[1] === null)) continue;
        const known = values as (readonly [string, Literal])[];
        /* Two numbers at least: a table of names is not what somebody turns while a game runs. */
        const numbers = known.filter(
          ([, value]) => typeof value === 'number' || Array.isArray(value),
        );
        if (numbers.length < 2 || known.length > 40) continue;
        let title = readable(one.name.text);
        if (titles.has(title))
          title = `${title}, ${path.slice(path.lastIndexOf('/') + 1).replace(/\.\w+$/, '')}`;
        titles.add(title);
        found.push({
          path,
          called: one.name.text,
          title,
          from: one.initializer.getStart(source),
          to: one.initializer.getEnd(),
          keys: known.map(([key]) => key),
        });
      }
    }
  }
  return found.sort((a, b) => b.keys.length - a.keys.length);
}

const word = (value: Literal): string =>
  typeof value === 'string'
    ? `'${value.replace(/[\\']/g, '\\$&')}'`
    : Array.isArray(value)
      ? `[${value.join(', ')}]`
      : String(value);

/** What has to be written where for the group of that name to start as these, or null where it is in none of the files. */
export function literalEdits(
  files: Readonly<Record<string, string>>,
  group: string,
  values: Readonly<Record<string, Literal>>,
): { readonly path: string; readonly edits: readonly TextEdit[] } | null {
  for (const [path, text] of Object.entries(files)) {
    if (!text.includes('tunable')) continue;
    const source = parsed(path, text);
    let found: ts.ObjectLiteralExpression | null = null;
    const look = (node: ts.Node): void => {
      if (found !== null) return;
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const [name, held] = node.arguments;
        if (
          node.expression.text === 'tunable' &&
          name !== undefined &&
          ts.isStringLiteralLike(name) &&
          name.text === group
        )
          found = objectIn(held);
      }
      ts.forEachChild(node, look);
    };
    look(source);
    if (found === null) continue;
    const edits: TextEdit[] = [];
    for (const one of (found as ts.ObjectLiteralExpression).properties) {
      if (!ts.isPropertyAssignment(one)) continue;
      const key = ts.isIdentifier(one.name) || ts.isStringLiteral(one.name) ? one.name.text : '';
      const next = values[key];
      const now = literalIn(one.initializer);
      if (next === undefined || now === null || JSON.stringify(next) === JSON.stringify(now))
        continue;
      edits.push({
        from: one.initializer.getStart(source),
        to: one.initializer.getEnd(),
        insert: word(next),
      });
    }
    return { path, edits };
  }
  return null;
}
