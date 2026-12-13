/** The shape every particle is drawn on, which both backends build and the shaders only read. */

/**
 * Blades in the cross, and the vertices and indices that costs.
 *
 * Still two under `facing: 'camera'`, where the second is collapsed to zero area in the
 * vertex stage rather than dropped here — so one pair of buffers serves both facings and a
 * batch chooses per pool. See `uCameraFacing`.
 */
export const PARTICLE_BLADES = 2;
export const PARTICLE_VERTS = PARTICLE_BLADES * 4;
export const PARTICLE_INDICES = PARTICLE_BLADES * 6;
