/**
 * What the light a thing gives off by itself is multiplied by: the pass's gain, and on it the
 * material's own (`SurfaceMaterial.emissiveGain`).
 *
 * **In a row that was there already.** The lit stage has always multiplied a glow by `uEmission.x`,
 * so a material's gain is folded into that number before it is written and no shader learns a new
 * word: no binding, no variant, and a material that says nothing multiplies by one, which changes
 * nothing to the last bit. The third lane carries the material's alone, for the one term that is not
 * the pass's to scale: what shines on the side away from the sun (`nightEmissive`).
 *
 * **What it gives up** is a gain for one copy in a batch: a batch is one material, and an instance's
 * numbers are all spoken for (`MeshInstances`). **What would make it wrong** is a glow the lit stage
 * adds without reading `uEmission`: that one would go on shining with the gain at nothing. The two
 * that do so on purpose are a draw's overlay and a surface made by code, each of which has a
 * strength of its own.
 */

/** A material's own gain: 1 where it names none or one that is no number, and never below nothing. */
export function emissiveGainOf(material: { readonly emissiveGain?: number } | null): number {
  const gain = material?.emissiveGain;
  if (gain === undefined || !Number.isFinite(gain)) return 1;
  return Math.max(0, gain);
}

/**
 * `uEmission` for a draw, into `out` from `at`: the pass's gain times the material's, the night factor
 * emission is gated on, and the material's gain by itself.
 */
export function resolveEmission(
  passGain: number,
  nightFactor: number,
  materialGain: number,
  out: Float32Array,
  at = 0,
): Float32Array {
  out[at] = passGain * materialGain;
  out[at + 1] = nightFactor;
  out[at + 2] = materialGain;
  return out;
}
