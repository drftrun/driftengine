/**
 * A box of air with smoke and heat in it, stepped: what `driftengine fx` films. Moved along by itself, lifted where it is hot, spun up again where its swirls were lost to the grid, and kept from being squeezed.
 *
 * A cube of cells, each with a speed, a thickness of smoke and a heat, all in shares of the cube and of a second, so a cloud is as large as whoever draws it says. What it gives up is everything finer than a cell, which `film.ts` puts
 * back as grain; and walls, since what reaches the side of the cube goes out of it.
 */
export class Air {
  readonly size: number;
  readonly smoke: Float32Array;
  readonly heat: Float32Array;
  /** Speeds, in cubes a second. */
  readonly u: Float32Array;
  readonly v: Float32Array;
  readonly w: Float32Array;
  /** How much each cell swells: hot gas that is let in all at once pushes the rest away. */
  readonly swells: Float32Array;
  private readonly p: Float32Array;
  private readonly q: Float32Array;
  private readonly div: Float32Array;
  private readonly spare: Float32Array;
  private readonly curl: readonly [Float32Array, Float32Array, Float32Array];

  constructor(size: number) {
    this.size = size;
    const fresh = (): Float32Array => new Float32Array(size ** 3);
    [this.smoke, this.heat, this.u, this.v, this.w, this.swells] = [
      fresh(),
      fresh(),
      fresh(),
      fresh(),
      fresh(),
      fresh(),
    ];
    [this.p, this.q, this.div, this.spare] = [fresh(), fresh(), fresh(), fresh()];
    this.curl = [fresh(), fresh(), fresh()];
  }

  /** `rises` is how strongly heat lifts, `spins` how much of the lost swirl is given back, `thins` and `cools` the shares of smoke and heat that go in a second. */
  step(
    dt: number,
    {
      rises,
      spins,
      thins,
      cools,
    }: {
      readonly rises: number;
      readonly spins: number;
      readonly thins: number;
      readonly cools: number;
    },
  ): void {
    const { smoke, heat, v, size } = this;
    for (let i = 0; i < v.length; i += 1)
      v[i] = (v[i] as number) + dt * (rises * (heat[i] as number) - 0.12 * (smoke[i] as number));
    this.spin(dt * spins);
    this.settle();
    const [u0, v0, w0] = [this.u.slice(), this.v.slice(), this.w.slice()];
    for (const [to, from] of [
      [this.u, u0],
      [this.v, v0],
      [this.w, w0],
      [smoke, smoke.slice()],
      [heat, heat.slice()],
    ] as const)
      this.carry(to, from, u0, v0, w0, dt * size);
    const [thin, cool] = [Math.exp(-thins * dt), Math.exp(-cools * dt)];
    for (let i = 0; i < smoke.length; i += 1) {
      smoke[i] = (smoke[i] as number) * thin;
      heat[i] = (heat[i] as number) * cool;
      this.swells[i] = 0;
    }
  }

  /** Each cell takes what was where it comes from. */
  private carry(
    to: Float32Array,
    from: Float32Array,
    u: Float32Array,
    v: Float32Array,
    w: Float32Array,
    dt: number,
  ): void {
    const n = this.size;
    const last = n - 1.001;
    for (let z = 0, i = 0; z < n; z += 1)
      for (let y = 0; y < n; y += 1)
        for (let x = 0; x < n; x += 1, i += 1) {
          const [px, py, pz] = [
            x - dt * (u[i] as number),
            y - dt * (v[i] as number),
            z - dt * (w[i] as number),
          ];
          if (px < 0 || py < 0 || pz < 0 || px > last || py > last || pz > last) {
            to[i] = 0;
            continue;
          }
          const [ix, iy, iz] = [px | 0, py | 0, pz | 0];
          const [fx, fy, fz] = [px - ix, py - iy, pz - iz];
          const a = ix + n * (iy + n * iz);
          const near =
            ((from[a] as number) * (1 - fx) + (from[a + 1] as number) * fx) * (1 - fy) +
            ((from[a + n] as number) * (1 - fx) + (from[a + n + 1] as number) * fx) * fy;
          const b = a + n * n;
          const far =
            ((from[b] as number) * (1 - fx) + (from[b + 1] as number) * fx) * (1 - fy) +
            ((from[b + n] as number) * (1 - fx) + (from[b + n + 1] as number) * fx) * fy;
          to[i] = near * (1 - fz) + far * fz;
        }
  }

  /** What flows into a cell flows out of it, but for what swells. */
  private settle(): void {
    const { size: n, u, v, w, div, swells } = this;
    let { p, q } = this;
    const [sy, sz] = [n, n * n];
    const inside = (visit: (i: number) => void): void => {
      for (let z = 1; z < n - 1; z += 1)
        for (let y = 1; y < n - 1; y += 1)
          for (let x = 1, i = 1 + n * (y + n * z); x < n - 1; x += 1, i += 1) visit(i);
    };
    inside((i) => {
      div[i] =
        -0.5 *
          ((u[i + 1] as number) -
            (u[i - 1] as number) +
            (v[i + sy] as number) -
            (v[i - sy] as number) +
            (w[i + sz] as number) -
            (w[i - sz] as number)) +
        (swells[i] as number);
    });
    p.fill(0);
    for (let turn = 0; turn < 28; turn += 1) {
      for (let z = 1; z < n - 1; z += 1)
        for (let y = 1; y < n - 1; y += 1)
          for (let x = 1, i = 1 + n * (y + n * z); x < n - 1; x += 1, i += 1)
            q[i] =
              ((div[i] as number) +
                (p[i - 1] as number) +
                (p[i + 1] as number) +
                (p[i - sy] as number) +
                (p[i + sy] as number) +
                (p[i - sz] as number) +
                (p[i + sz] as number)) /
              6;
      [p, q] = [q, p];
    }
    inside((i) => {
      u[i] = (u[i] as number) - 0.5 * ((p[i + 1] as number) - (p[i - 1] as number));
      v[i] = (v[i] as number) - 0.5 * ((p[i + sy] as number) - (p[i - sy] as number));
      w[i] = (w[i] as number) - 0.5 * ((p[i + sz] as number) - (p[i - sz] as number));
    });
  }

  /** Swirls wind themselves up toward where they are strongest: what a coarse grid wears off them, back again. */
  private spin(by: number): void {
    if (by <= 0) return;
    const { size: n, u, v, w, spare: strong } = this;
    const [cx, cy, cz] = this.curl;
    const [sy, sz] = [n, n * n];
    for (let z = 1; z < n - 1; z += 1)
      for (let y = 1; y < n - 1; y += 1)
        for (let x = 1, i = 1 + n * (y + n * z); x < n - 1; x += 1, i += 1) {
          const a = (cx[i] =
            0.5 *
            ((w[i + sy] as number) -
              (w[i - sy] as number) -
              (v[i + sz] as number) +
              (v[i - sz] as number)));
          const b = (cy[i] =
            0.5 *
            ((u[i + sz] as number) -
              (u[i - sz] as number) -
              (w[i + 1] as number) +
              (w[i - 1] as number)));
          const c = (cz[i] =
            0.5 *
            ((v[i + 1] as number) -
              (v[i - 1] as number) -
              (u[i + sy] as number) +
              (u[i - sy] as number)));
          strong[i] = Math.sqrt(a * a + b * b + c * c);
        }
    for (let z = 2; z < n - 2; z += 1)
      for (let y = 2; y < n - 2; y += 1)
        for (let x = 2, i = 2 + n * (y + n * z); x < n - 2; x += 1, i += 1) {
          const gx = (strong[i + 1] as number) - (strong[i - 1] as number);
          const gy = (strong[i + sy] as number) - (strong[i - sy] as number);
          const gz = (strong[i + sz] as number) - (strong[i - sz] as number);
          const l = by / (Math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-5);
          u[i] = (u[i] as number) + l * (gy * (cz[i] as number) - gz * (cy[i] as number));
          v[i] = (v[i] as number) + l * (gz * (cx[i] as number) - gx * (cz[i] as number));
          w[i] = (w[i] as number) + l * (gx * (cy[i] as number) - gy * (cx[i] as number));
        }
  }
}
