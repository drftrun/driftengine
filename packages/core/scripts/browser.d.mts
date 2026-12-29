import type { CdpClient } from './cdp.d.mts';

/** A running browser's debugging port, and how to stop it. */
export interface LaunchedBrowser {
  readonly port: number;
  readonly binary: string;
  close(): Promise<void>;
}

/** Where a Chromium-based browser lives on a platform, in the order `chromePath` tries them. */
export function browserCandidates(
  platform?: string,
  env?: Readonly<Record<string, string | undefined>>,
): string[];
export function chromePath(): string;
export function launch(options?: {
  flags?: readonly string[];
  headless?: boolean;
  timeoutMs?: number;
  /** A folder to keep the browser's compiled shaders in from one launch to the next. */
  cache?: string | null;
}): Promise<LaunchedBrowser>;
export const SHADER_CACHES: readonly string[];
export function copyShaderCaches(from: string, to: string): void;
export function rendererName(client: CdpClient): Promise<string>;
export function requireHardwareGpu(client: CdpClient): Promise<string>;
