/** A model of a head as one surface, with the colour it has at any place of it. */
import type { MeshData } from '@driftengine/drft';
import type { Model, ModelHands } from '../step.ts';
import { meshOf } from '../step.ts';
import { surfacesOf } from '../surface.ts';
import type { Sculpt } from './lay.ts';

type Point = readonly [number, number, number];
const linear = (x: number): number => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);

/** `turned` is how many quarters of a turn to the left it takes to look along +z. */
export async function sculptOf(
  model: Model,
  turned: number,
  texels: ModelHands['texels'],
): Promise<Sculpt> {
  const surfaces = surfacesOf(model);
  const parts = model.meshes.map((_, i) => meshOf(model, i));
  const [cos, sin] = [
    Math.round(Math.cos((turned * Math.PI) / 2)),
    Math.round(Math.sin((turned * Math.PI) / 2)),
  ];
  const corners = parts.reduce((sum, { positions }) => sum + positions.length, 0);
  const positions = new Float32Array(corners);
  const indices = new Uint32Array(parts.reduce((sum, one) => sum + one.indices.length, 0));
  const starts: { readonly part: number; readonly triangle: number; readonly corner: number }[] =
    [];
  let [c, i] = [0, 0];
  parts.forEach((mesh, part) => {
    starts.push({ part, triangle: i / 3, corner: c });
    mesh.indices.forEach((v, k) => {
      indices[i + k] = v + c;
    });
    for (let v = 0; v < mesh.positions.length; v += 3) {
      const [x, y, z] = [mesh.positions[v]!, mesh.positions[v + 1]!, mesh.positions[v + 2]!];
      positions.set([x * cos + z * sin, y, z * cos - x * sin], c * 3 + v);
    }
    c += mesh.positions.length / 3;
    i += mesh.indices.length;
  });
  const pictures = await Promise.all(
    surfaces.map(async ({ albedo }) => {
      const texture = model.textures?.[albedo];
      return texture === undefined || texels === undefined ? null : texels(texture);
    }),
  );
  /* All of one colour is no colour of its own: a sculpt in clay leaves the skin as it was. */
  const isPlain =
    pictures.every((one) => one === null) &&
    parts.every(({ colors }) => colors.every((x, k) => Math.abs(x - colors[k % 3]!) < 0.02));
  if (isPlain) return { mesh: { positions, indices } };
  return {
    mesh: { positions, indices },
    colourAt: (triangle, u, v) => {
      let s = starts.length - 1;
      while (s > 0 && starts[s]!.triangle > triangle) s -= 1;
      const { part, triangle: from } = starts[s]!;
      const mesh: MeshData = parts[part]!;
      const own = [0, 1, 2].map((k) => mesh.indices[(triangle - from) * 3 + k]!);
      const shares = [1 - u - v, u, v];
      const mean = (values: ArrayLike<number>, wide: number, k: number): number =>
        own.reduce((sum, corner, q) => sum + values[corner * wide + k]! * shares[q]!, 0);
      const out = [0, 1, 2].map((k) => mean(mesh.colors, 3, k));
      const picture = pictures[part];
      if (picture != null && mesh.uvs !== undefined) {
        const [x, y] = [mean(mesh.uvs, 2, 0), mean(mesh.uvs, 2, 1)];
        const px = Math.min(picture.width - 1, Math.floor((x - Math.floor(x)) * picture.width));
        const py = Math.min(picture.height - 1, Math.floor((y - Math.floor(y)) * picture.height));
        for (let k = 0; k < 3; k += 1)
          out[k]! *= linear(picture.rgba[(py * picture.width + px) * 4 + k]! / 255);
      }
      return out as unknown as Point;
    },
  };
}
