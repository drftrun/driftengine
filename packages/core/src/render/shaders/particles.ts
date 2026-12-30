/** Every particle material this engine ships, as WebGL2 compiles it. See `particleMaterial.ts`. */
import type { ParticleMaterial } from '../particleMaterial.ts';
import {
  PARTICLE_MOTE_FRAG,
  PARTICLE_PUFF_FRAG,
  PARTICLE_SMOKE_FRAG,
  PARTICLE_SPARK_FRAG,
  PARTICLE_SPRITE_FRAG,
  PARTICLE_VERT,
} from './particle.ts';

export const PARTICLE_GLSL: Readonly<
  Record<ParticleMaterial, { label: string; vertexSource: string; fragmentSource: string }>
> = {
  smoke: {
    label: 'particle:smoke',
    vertexSource: PARTICLE_VERT,
    fragmentSource: PARTICLE_SMOKE_FRAG,
  },
  spark: {
    label: 'particle:spark',
    vertexSource: PARTICLE_VERT,
    fragmentSource: PARTICLE_SPARK_FRAG,
  },
  mote: { label: 'particle:mote', vertexSource: PARTICLE_VERT, fragmentSource: PARTICLE_MOTE_FRAG },
  /* An image a consumer supplies, not a shape this engine draws: see `PARTICLE_SPRITE_FRAG`. */
  sprite: {
    label: 'particle:sprite',
    vertexSource: PARTICLE_VERT,
    fragmentSource: PARTICLE_SPRITE_FRAG,
  },
  puff: {
    label: 'particle:puff',
    vertexSource: PARTICLE_VERT,
    fragmentSource: PARTICLE_PUFF_FRAG,
  },
};
