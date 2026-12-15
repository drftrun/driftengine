/**
 * GLSL made into WGSL by naga, where the game runs: the engine's own shaders are translated when it is built, and somebody's
 * is not there then. naga is 300 KB that only whoever writes a shader needs, and whoever opens a game from its folder: a game
 * that was published or built for the web carries what was made.
 */
import init, { glsl_to_wgsl, initSync } from './naga/naga.mjs';

let ready: Promise<void> | null = null;

/** Have the translator. `bytes` is the module itself, for where there is nothing to fetch it with. */
export function loadNaga(bytes?: BufferSource): Promise<void> {
  if (bytes !== undefined) {
    initSync({ module: bytes });
    ready = Promise.resolve();
  }
  ready ??= init({ module_or_path: new URL('./naga/naga.wasm', import.meta.url) }).then(
    () => undefined,
    (error: unknown) => {
      ready = null;
      throw error;
    },
  );
  return ready;
}

/** A whole fragment shader, GLSL 4.50 with its textures and samplers apart. Throws naga's own words. */
export function translate(glsl: string): string {
  try {
    return glsl_to_wgsl(glsl);
  } catch (error) {
    throw new Error(typeof error === 'string' ? error : String(error), { cause: error });
  }
}
