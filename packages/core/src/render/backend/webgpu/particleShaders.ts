/** Every particle material this engine ships, as WebGPU compiles it. See `particleMaterial.ts`. */
import type { ParticleMaterial } from '../../particleMaterial.ts';
import {
  PARTICLE_BINDINGS,
  PARTICLE_MOTE_FRAG_WGSL,
  PARTICLE_PUFF_FRAG_WGSL,
  PARTICLE_SMOKE_FRAG_WGSL,
  PARTICLE_SPARK_FRAG_WGSL,
  PARTICLE_SPRITE_FRAG_WGSL,
  PARTICLE_VERT_WGSL,
} from '../../shaders/generated/particle.wgsl.ts';

/** What the generator recorded about the vertex stage they share. */
export const PARTICLE_VERT_BINDINGS = PARTICLE_BINDINGS.PARTICLE_VERT;

export const PARTICLE_WGSL: Readonly<
  Record<ParticleMaterial, { label: string; vertexWgsl: string; fragmentWgsl: string }>
> = {
  smoke: {
    label: 'particle:smoke',
    vertexWgsl: PARTICLE_VERT_WGSL,
    fragmentWgsl: PARTICLE_SMOKE_FRAG_WGSL,
  },
  spark: {
    label: 'particle:spark',
    vertexWgsl: PARTICLE_VERT_WGSL,
    fragmentWgsl: PARTICLE_SPARK_FRAG_WGSL,
  },
  mote: {
    label: 'particle:mote',
    vertexWgsl: PARTICLE_VERT_WGSL,
    fragmentWgsl: PARTICLE_MOTE_FRAG_WGSL,
  },
  sprite: {
    label: 'particle:sprite',
    vertexWgsl: PARTICLE_VERT_WGSL,
    fragmentWgsl: PARTICLE_SPRITE_FRAG_WGSL,
  },
  puff: {
    label: 'particle:puff',
    vertexWgsl: PARTICLE_VERT_WGSL,
    fragmentWgsl: PARTICLE_PUFF_FRAG_WGSL,
  },
};
