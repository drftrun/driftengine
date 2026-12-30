/**
 * Hot air: what is behind it wavers, over a fire, a road in summer, the end of a pipe. A card that bends the finished picture (`refraction`), with a map to bend it by, and with everything taken away that gives such a card away.
 *
 * **It is nothing at its rim.** A card that bends the same everywhere has an edge where the picture jumps, and on a small screen with large pixels that is all anybody sees of it. This one lets the picture through unbent there, more and
 * more toward its middle and its foot, by each point's own opacity. **It bends by a share of the picture and not by so many pixels**, so it wavers as much on a phone as on a wall; and its map is smooth, made of a few long waves that
 * fill the whole range of its eight bits, since a map made of grain bends each pixel its own way, which is a stain and no air.
 *
 * ```ts
 * const card = renderer.createMesh(hotAirMesh(1.2, 1.6));
 * const waves = hotAirPicture();
 * const normal = renderer.createSurfaceTexture(new ImageData(waves.normal, waves.size, waves.size));
 * // …after everything opaque
 * renderer.setMaterial({ normal, ...hotAirMoves(clock) });
 * renderer.drawTranslucentMesh(card, facingTheEye, 1, HOT_AIR);
 * ```
 *
 * What it gives up is what stands before it: the picture that is bent has that in it as well, so its outline wavers with the rest, by the four thousandths of the picture this bends at most. What would make it wrong is a frame with no
 * copy of itself to bend, and the renderer says so then.
 */
import type { MeshData } from './mesh.ts';

/** How it is drawn: seen through whole, lit by nothing, and bent by no more than an eye takes for air. */
export const HOT_AIR = { refraction: 0.004, lit: false, fogged: false } as const;

const soft = (t: number): number => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

/** An upright card, so wide and so high in metres, standing on its foot and looking along z. Eight across and ten up, which is what its fading needs. */
export function hotAirMesh(wide: number, high: number): MeshData {
  const [columns, rows] = [8, 10];
  const count = (columns + 1) * (rows + 1);
  const mesh = {
    positions: new Float32Array(count * 3),
    normals: new Float32Array(count * 3),
    colors: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count),
    uvs: new Float32Array(count * 2),
    tangents: new Float32Array(count * 4),
    channel: new Float32Array(count * 4),
    indices: new Uint32Array(columns * rows * 6),
  };
  for (let r = 0; r <= rows; r += 1)
    for (let c = 0; c <= columns; c += 1) {
      const v = r * (columns + 1) + c;
      const [x, y] = [c / columns, r / rows];
      mesh.positions.set([(x - 0.5) * wide, y * high, 0], v * 3);
      mesh.normals.set([0, 0, 1], v * 3);
      mesh.tangents.set([1, 0, 0, 1], v * 4);
      mesh.uvs.set([x * wide, y * high], v * 2);
      /* Nothing at its sides, its foot and its head; most of it low down, where it is hottest. */
      const there = soft((1 - Math.abs(x * 2 - 1)) * 1.6) * soft(y * 5) * soft((1 - y) * 1.35);
      mesh.channel.set([0, 1, there, 0], v * 4);
      if (r === rows || c === columns) continue;
      const w = columns + 1;
      mesh.indices.set([v, v + 1, v + w + 1, v, v + w + 1, v + w], (r * columns + c) * 6);
    }
  return mesh;
}

/** The way it bends, as a normal map that goes on at its edges: long waves crossing each other, and no grain. */
export function hotAirPicture(
  size = 256,
  seed = 1,
): { readonly size: number; readonly normal: Uint8ClampedArray<ArrayBuffer> } {
  const waves = Array.from({ length: 9 }, (_, n) => {
    const of = (k: number): number => {
      const x = Math.sin((n + 1) * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453;
      return x - Math.floor(x);
    };
    /* Longer up than across: hot air goes up in ropes. */
    const [a, b] = [1 + Math.floor(of(1) * 4), Math.floor(of(2) * 5) - 2];
    return [a, b, of(3) * Math.PI * 2, 1 / Math.hypot(a, b)] as const;
  });
  const slopes = new Float32Array(size * size * 2);
  let most = 1e-6;
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      let [sx, sy] = [0, 0];
      for (const [a, b, phase, strong] of waves) {
        const at = Math.cos(((a * x + b * y) / size) * Math.PI * 2 + phase) * strong;
        sx += a * at;
        sy += b * at;
      }
      slopes.set([sx, sy], (y * size + x) * 2);
      most = Math.max(most, Math.hypot(sx, sy));
    }
  const normal = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const [nx, ny] = [
      ((slopes[i * 2] as number) / most) * 0.95,
      ((slopes[i * 2 + 1] as number) / most) * 0.95,
    ];
    normal.set(
      [
        nx * 127.5 + 127.5,
        ny * 127.5 + 127.5,
        Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 127.5 + 127.5,
        255,
      ],
      i * 4,
    );
  }
  return { size, normal };
}

/** Where its map is at a moment, for `setMaterial`: it goes up, and a little to and fro. By the clock alone, so it holds still when that does. */
export function hotAirMoves(
  timeSec: number,
  risesMps = 0.55,
): { readonly uOffset: number; readonly vOffset: number } {
  /* A whole number of maps is no way at all: kept small, or a long evening would be bent in steps. */
  return { uOffset: Math.sin(timeSec * 0.9) * 0.04, vOffset: -((timeSec * risesMps) % 1) };
}
