/** A file's shaders stored once, and each shader's items. See `storeShaders`. */
export interface Stored {
  texts: string[];
  needs: string[];
  items: { name: string; body: number[]; calls: (number | string)[] }[];
  tables: Record<string, number[]>;
}
export const RUN: -1;
export function shortNames(shaders: readonly string[]): Map<string, string>;
export function foldTemporaries(text: string, functions: ReadonlySet<string>): string;
export function localNames(text: string): string;
export function conditionsOf(
  text: string,
  switches: readonly string[],
): { lines: string[]; needs: string[][] };
export function storeShaders(
  shaders: Readonly<Record<string, readonly string[]>>,
  switches: readonly string[],
): Stored;
export function compactItems(wgsl: string, names: ReadonlyMap<string, string>): string[];
export function compactText(wgsl: string, names: ReadonlyMap<string, string>): string;
export function assemble(
  store: Pick<Stored, 'texts' | 'needs' | 'items'>,
  table: readonly number[],
  on: ReadonlySet<string> | null,
): string;
