/** What `Clouds` asks of whichever graphics API draws them. */
import type { CloudNoise } from './cloudNoise.ts';
import type { MassMap } from './cloudMasses.ts';
import type { CloudValues } from './cloudState.ts';

/** How the pass a draw lands in wants its colours. See `PassContext`. */
export interface CloudGrade {
  readonly outputTransform: number;
  readonly outputExposure: number;
}

export interface CloudBackend {
  /** Whether every program of theirs is compiled, so that a frame that draws with them waits for none. */
  readonly isCompiled: boolean;
  /** Done once `isCompiled` is. Compiling begins with the backend and waits for nothing else. */
  readonly compiled: Promise<unknown>;
  /** What they are carved from. Nothing is drawn before it. */
  setNoise(noise: CloudNoise): void;
  /** Change what is put by hand, or take it all away. */
  setMasses(map: MassMap | null): void;
  /** How large the clouds' own picture is, before anything is drawn into it. */
  resize(width: number, height: number): void;
  dispose(): void;
  /** Make the picture, and the shadow map with it where `shadow` says to. */
  prepare(values: CloudValues, shadow: boolean, encoder?: GPUCommandEncoder): void;
}
