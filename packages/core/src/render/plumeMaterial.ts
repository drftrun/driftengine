/**
 * Which plume material a caller wants, by name rather than by source.
 *
 * **`PlumeOptions` used to take GLSL strings, and that could not cross to a second backend.**
 * WebGPU has no runtime GLSL compiler and this package must never ship one — the toolchain is
 * dev-only, for the licensing and size reasons the WGSL toolchain design
 * records — so a caller-supplied `vertexSource` was a capability that existed on exactly one
 * backend and could never exist on the other.
 *
 * Naming the material instead makes it universal by construction: each backend resolves the
 * name to the shader it can actually compile, and neither can be handed something it cannot
 * use. **The cost is real and was accepted deliberately**: a caller can no longer supply its
 * own plume shader at all. That capability was documented — `uCameraRight` is set
 * unconditionally precisely so a caller's own vertex shader could billboard against it — and
 * it is gone. A world that needs a plume this engine does not ship now needs the engine to
 * ship it.
 */
export type PlumeMaterial = 'fire' | 'smoke' | 'arcane';

/**
 * A material's shaders from one backend's table of them, or say which names exist.
 *
 * **A table a backend, each with every name**, which their types hold them to: a material present in one
 * and absent from the other would be a plume that draws on WebGL2 and throws on WebGPU, the drift the
 * 2026-08-13 rule in `AGENTS.md` exists to prevent. They are two tables and not one because a page draws
 * with one backend, and one table handed it the other's shaders too.
 */
export function plumeShaders<Shaders>(
  table: Readonly<Record<PlumeMaterial, Shaders>>,
  material: PlumeMaterial,
): Shaders {
  const found = table[material];
  if (found === undefined) {
    throw new Error(
      `createPlumes: unknown plume material "${String(material)}". ` +
        `Known materials: ${Object.keys(table).join(', ')}.`,
    );
  }
  return found;
}
