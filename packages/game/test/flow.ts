/** What the tests of the flows read with: the language's parser, and the engine's functions as they are described. */
import { readFileSync } from 'node:fs';
import { parse } from 'driftscript/compiler';
import { HOST_COMPONENTS } from '../src/runtime/scriptHost.ts';
import type { ChangeOptions } from '../src/flow/change.ts';
import type { Parse, ReadOptions } from '../src/flow/read.ts';
import type { Callable } from '../src/flow/types.ts';

interface Told {
  readonly module: string;
  readonly name: string;
  readonly params: Callable['params'];
  readonly returns: string;
  readonly doc: string;
}
const told = JSON.parse(
  readFileSync(new URL('../../script/capabilities.json', import.meta.url), 'utf8'),
) as { readonly capabilities: readonly Told[] };

export const CALLS: readonly Callable[] = told.capabilities;
export const READ: ReadOptions = {
  parse: ((source) => parse(source, 'a.drs')) satisfies Parse,
  calls: CALLS,
};
export const CHANGE: ChangeOptions = { ...READ, host: HOST_COMPONENTS };
