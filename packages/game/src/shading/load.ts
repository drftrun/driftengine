/**
 * The shaders of a project ready for whichever backend draws them. The translator is fetched here and nowhere before: only a
 * game with a shader in it, opened from its files on WebGPU, has any use for it.
 */
import { compileShaders } from './compile.ts';
import type { CompiledShaders, Translate } from './compile.ts';

/** naga, ready to be asked. `bytes` is its module, for where nothing can fetch it: `shaders/naga/naga.wasm` of this package. */
export async function loadTranslator(bytes?: BufferSource): Promise<Translate> {
  const { loadNaga, translate } = await import('./translate.ts');
  await loadNaga(bytes);
  return translate;
}

/** Every shader of a project, with WebGPU's half of each where `webgpu` is asked for. */
export async function loadShaders(
  files: Readonly<Record<string, string>>,
  webgpu: boolean,
): Promise<CompiledShaders> {
  if (Object.keys(files).length === 0) return { shaders: [], problems: [] };
  return compileShaders(files, webgpu ? await loadTranslator() : null);
}
