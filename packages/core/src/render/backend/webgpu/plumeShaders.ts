/** Every plume this engine ships, as WebGPU compiles it. See `plumeMaterial.ts`. */
import type { PlumeMaterial } from '../../plumeMaterial.ts';
import { ARCANE_BINDINGS, ARCANE_FRAG_WGSL } from '../../shaders/generated/arcane.wgsl.ts';
import {
  FIRE_BINDINGS,
  FIRE_FRAG_WGSL,
  PLUME_VERT_WGSL,
} from '../../shaders/generated/fire.wgsl.ts';
import { SMOKE_BINDINGS, SMOKE_FRAG_WGSL } from '../../shaders/generated/smoke.wgsl.ts';

export interface PlumeWgsl {
  readonly label: string;
  readonly vertexWgsl: string;
  readonly fragmentWgsl: string;
  /** What the generator recorded about each stage's uniform block. */
  readonly vertexBindings: unknown;
  readonly fragmentBindings: unknown;
}

/** They share one vertex stage, whose block the fire's own file records. */
const VERTEX = { vertexWgsl: PLUME_VERT_WGSL, vertexBindings: FIRE_BINDINGS.PLUME_VERT } as const;

export const PLUME_WGSL: Readonly<Record<PlumeMaterial, PlumeWgsl>> = {
  fire: {
    ...VERTEX,
    label: 'plume:fire',
    fragmentWgsl: FIRE_FRAG_WGSL,
    fragmentBindings: FIRE_BINDINGS.FIRE_FRAG,
  },
  smoke: {
    ...VERTEX,
    label: 'plume:smoke',
    fragmentWgsl: SMOKE_FRAG_WGSL,
    fragmentBindings: SMOKE_BINDINGS.SMOKE_FRAG,
  },
  arcane: {
    ...VERTEX,
    label: 'plume:arcane',
    fragmentWgsl: ARCANE_FRAG_WGSL,
    fragmentBindings: ARCANE_BINDINGS.ARCANE_FRAG,
  },
};
