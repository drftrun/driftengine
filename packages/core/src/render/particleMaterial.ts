/**
 * Which particle material a caller wants, by name rather than by source.
 *
 * **The same change `PlumeMaterial` documents, for the same reason.**
 * `ParticleBatchOptions.fragmentSource` was a GLSL string, and a caller-supplied GLSL string
 * is a capability that can only ever exist on WebGL2 — WebGPU has no runtime compiler and this
 * package must never ship one. Naming the material lets each backend resolve what it can
 * compile.
 *
 * **The three are not interchangeable and never were**, which is why the names read as
 * materials rather than as shaders: `erosion` is ignored by the spark and the mote, `coreGain`
 * by the smoke and the mote, and `fog` by the spark and the smoke — and the options already
 * document that. Naming them makes the pairing explicit instead of leaving it to a caller to
 * match a source with the constants that suit it.
 */
export type ParticleMaterial = 'smoke' | 'spark' | 'mote' | 'sprite' | 'puff';

/** The two that draw an image a caller gives. */
export function drawsImage(material: ParticleMaterial): boolean {
  return material === 'sprite' || material === 'puff';
}

/** The three drawn as cards large enough to be seen cutting a floor, which fade there. See `ParticleBatchOptions.softDepth`. */
export function fadesAsCard(material: ParticleMaterial): boolean {
  return material === 'smoke' || drawsImage(material);
}

/**
 * A material's shaders from one backend's table of them, or say which names exist. Two tables, each
 * with every name, for the reason `plumeShaders` gives.
 */
export function particleShaders<Shaders>(
  table: Readonly<Record<ParticleMaterial, Shaders>>,
  material: ParticleMaterial,
): Shaders {
  const found = table[material];
  if (found === undefined) {
    throw new Error(
      `createParticles: unknown particle material "${String(material)}". ` +
        `Known materials: ${Object.keys(table).join(', ')}.`,
    );
  }
  return found;
}
