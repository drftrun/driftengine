import type { Bindings } from './transform.d.mts';

/**
 * Returns nothing on purpose: the emscripten Module is a thenable, and handing it across a
 * promise boundary makes every `await` on it hang. See the note in `compile.mjs`.
 */
export function loadGlslang(): Promise<void>;
export function hasNaga(): boolean;
export function compileToWgsl(
  glsl: string,
  stage: 'vertex' | 'fragment',
  label?: string,
): Promise<{ wgsl: string; bindings: Bindings }>;
/** Throw, naming the shader, unless naga accepts `wgsl` as it stands. */
export function validateWgsl(wgsl: string, label?: string): void;
/** The WGSL with every remainder of two whole numbers taken in whole numbers, and not by a division that may come out a hair short. */
export function wholeRemainders(wgsl: string, label?: string): string;
