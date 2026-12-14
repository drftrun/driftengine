/** Lines drawn over the scene: the grid, outlines, links and the reach of things. */
import { createLineSegments } from '@driftengine/core';
import type { LineHandle, LineSegments, RendererApi, Vec3 } from '@driftengine/core';

export class LinePen {
  readonly data: LineSegments;
  private readonly handle: LineHandle;

  constructor(
    private readonly renderer: RendererApi,
    capacity: number,
    label: string,
  ) {
    this.data = createLineSegments(capacity);
    this.handle = renderer.createLines(capacity, label);
  }

  clear(): void {
    this.data.count = 0;
  }

  line(a: ArrayLike<number>, b: ArrayLike<number>): void {
    const { data } = this;
    if (data.count >= data.capacity) return;
    const at = data.count * 3;
    for (let i = 0; i < 3; i += 1) {
      data.from[at + i] = a[i] as number;
      data.to[at + i] = b[i] as number;
    }
    data.count += 1;
  }

  /** The twelve edges of a box of these halves, placed by a matrix. */
  box(
    m: ArrayLike<number>,
    half: readonly [number, number, number],
    middle: readonly [number, number, number],
  ): void {
    const corner = (i: number): Vec3 => {
      const [x, y, z] = [
        middle[0] + (i & 1 ? half[0] : -half[0]),
        middle[1] + (i & 2 ? half[1] : -half[1]),
        middle[2] + (i & 4 ? half[2] : -half[2]),
      ];
      return [0, 1, 2].map(
        (k) =>
          (m[k] as number) * x +
          (m[4 + k] as number) * y +
          (m[8 + k] as number) * z +
          (m[12 + k] as number),
      ) as Vec3;
    };
    for (const [a, b] of [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ] as const)
      this.line(corner(a), corner(b));
  }

  /** A circle about an axis, 0 for x, 1 for y and 2 for z. */
  circle(at: ArrayLike<number>, radius: number, axis: 0 | 1 | 2, sides = 48): void {
    const point = (i: number): Vec3 => {
      const a = (i / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(a) * radius, Math.sin(a) * radius];
      const out: Vec3 = [at[0] as number, at[1] as number, at[2] as number];
      out[(axis + 1) % 3] = (out[(axis + 1) % 3] as number) + c;
      out[(axis + 2) % 3] = (out[(axis + 2) % 3] as number) + s;
      return out;
    };
    for (let i = 0; i < sides; i += 1) this.line(point(i), point(i + 1));
  }

  /** A line with a head at its end. */
  arrow(
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    head = 0.28,
  ): void {
    this.line(a, b);
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const length = Math.hypot(...d) || 1;
    const u = d.map((one) => one / length) as Vec3;
    const side: Vec3 = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]];
    for (const s of [-1, 1])
      this.line(b, [
        b[0] - u[0] * head + side[0] * head * 0.5 * s,
        b[1] - u[1] * head,
        b[2] - u[2] * head + side[2] * head * 0.5 * s,
      ]);
  }

  get batch(): LineHandle {
    return this.handle;
  }

  dispose(): void {
    this.renderer.disposeLines(this.handle);
  }
}
