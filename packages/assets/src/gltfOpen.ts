/**
 * A glTF as a document and its buffers, wherever the file keeps them: in a `.glb` around it, in the text as
 * base64, or beside it by name. What reading a model and packing one both begin with.
 */
import { DrftError } from '@driftengine/drft';

import type { GltfDocument } from './gltf.ts';
import { readGlb } from './gltf.ts';

export interface GltfFile {
  readonly name: string;
  readonly bytes: Uint8Array;
  readonly beside?: (name: string) => Promise<Uint8Array | null>;
}

export async function openGltf({
  name,
  bytes,
  beside,
}: GltfFile): Promise<{ doc: GltfDocument; buffers: Uint8Array[] }> {
  if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) {
    const whole =
      bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
        ? bytes.buffer
        : bytes.slice().buffer;
    const { json, binary } = readGlb(whole as ArrayBuffer);
    return { doc: json, buffers: binary === null ? [] : [binary] };
  }
  const doc = JSON.parse(new TextDecoder().decode(bytes)) as GltfDocument;
  const buffers: Uint8Array[] = [];
  for (const entry of doc.buffers ?? []) {
    /* The plain form of what is packed in another buffer, which is read there. */
    const { EXT_meshopt_compression: ext, KHR_meshopt_compression: khr } = entry.extensions ?? {};
    if (ext?.fallback === true || khr?.fallback === true) {
      buffers.push(new Uint8Array(0));
      continue;
    }
    if (entry.uri === undefined) throw new DrftError('gltf: a buffer with no uri needs a .glb');
    const inline = dataBytes(entry.uri);
    if (inline !== null) {
      buffers.push(inline);
      continue;
    }
    if (beside === undefined) {
      throw new DrftError(
        `${name}: a .gltf with external buffers needs a "beside" to be read, which finds them by name.`,
      );
    }
    const found = await beside(decodeURIComponent(entry.uri));
    if (found === null)
      throw new DrftError(`gltf: the buffer "${entry.uri}" was not found beside the model`);
    buffers.push(found);
  }
  return { doc, buffers };
}

/** What a `data:` address holds, or null for an address of somewhere else. Without Node's Buffer, for a browser. */
export function dataBytes(uri: string): Uint8Array | null {
  if (!uri.startsWith('data:')) return null;
  const binary = atob(uri.slice(uri.indexOf(',') + 1));
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}
