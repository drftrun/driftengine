/**
 * The light at a place in the air, out of the ones that were baked: for a character, a door that swings, or dust.
 *
 * A baked page lights the walls it was baked for. What walks between them asks here, and is drawn with what it gets
 * (`setAmbientSH`), so it is dark in the cellar and lit from the door. Between places the light is that of the nearest four,
 * each by how near it is, so nobody steps from one light into another.
 *
 * What it gives up: it does not know walls. Of two places the nearer one counts more, and a wall as thin as a hand between
 * them lets the light of the next room through. So places are baked where somebody can stand, and close together where rooms
 * meet.
 */
import type { DrftLightSamples } from '@driftengine/drft';
import { LIGHT_SAMPLE } from '@driftengine/drft';

const NEAREST = 4;

/** The baked light at any place in the air, for whoever walks there. */
export interface LightSampler {
  /** How many places there are. */
  readonly count: number;
  /** The light at a place into 27 numbers of the caller's, as `setAmbientSH` takes them. Nothing is allocated. */
  at(x: number, y: number, z: number, out: Float32Array): void;
}

/** Everything a sampler needs worked out once: which places lie in which cube of a grid that holds a few each. */
export function createLightSampler({ positions, light }: DrftLightSamples): LightSampler {
  const count = positions.length / 3;
  const least = new Float64Array(3).fill(Infinity);
  const most = new Float64Array(3).fill(-Infinity);
  for (let i = 0; i < positions.length; i++) {
    const c = i % 3;
    least[c] = Math.min(least[c] as number, positions[i] as number);
    most[c] = Math.max(most[c] as number, positions[i] as number);
  }
  const span = (c: number): number => Math.max((most[c] as number) - (least[c] as number), 1e-3);
  /* Places lie along ways and floors more than they fill a room, so the cube goes by the two longer sides. */
  const sides = [span(0), span(1), span(2)].sort((a, b) => b - a) as [number, number, number];
  const cube = Math.max(
    Math.sqrt((sides[0] * sides[1]) / Math.max(1, count / 2)),
    sides[0] / 256,
    1e-3,
  );
  const cells = [0, 1, 2].map((c) => Math.floor(span(c) / cube) + 1) as [number, number, number];
  const cellOf = (at: number, c: number): number =>
    Math.max(0, Math.min((cells[c] as number) - 1, Math.floor((at - (least[c] as number)) / cube)));
  const starts = new Uint32Array(cells[0] * cells[1] * cells[2] + 1);
  const cellAt = new Uint32Array(count);
  for (let i = 0; i < count; i++) {
    const cell =
      cellOf(positions[i * 3] as number, 0) +
      cells[0] *
        (cellOf(positions[i * 3 + 1] as number, 1) +
          cells[1] * cellOf(positions[i * 3 + 2] as number, 2));
    cellAt[i] = cell;
    starts[cell + 1] = (starts[cell + 1] as number) + 1;
  }
  for (let i = 1; i < starts.length; i++)
    starts[i] = (starts[i] as number) + (starts[i - 1] as number);
  const listed = new Uint32Array(count);
  const filled = starts.slice(0, -1);
  for (let i = 0; i < count; i++) {
    const cell = cellAt[i] as number;
    listed[filled[cell] as number] = i;
    filled[cell] = (filled[cell] as number) + 1;
  }

  const best = new Uint32Array(NEAREST);
  const far = new Float64Array(NEAREST);
  /** Take the places of one cube among the nearest so far. */
  const look = (cx: number, cy: number, cz: number, x: number, y: number, z: number): void => {
    if (cx < 0 || cy < 0 || cz < 0 || cx >= cells[0] || cy >= cells[1] || cz >= cells[2]) return;
    const cell = cx + cells[0] * (cy + cells[1] * cz);
    for (let k = starts[cell] as number; k < (starts[cell + 1] as number); k++) {
      const i = listed[k] as number;
      const dx = (positions[i * 3] as number) - x;
      const dy = (positions[i * 3 + 1] as number) - y;
      const dz = (positions[i * 3 + 2] as number) - z;
      const square = dx * dx + dy * dy + dz * dz;
      let slot = NEAREST;
      while (slot > 0 && square < (far[slot - 1] as number)) slot -= 1;
      if (slot === NEAREST) continue;
      for (let s = NEAREST - 1; s > slot; s--) {
        far[s] = far[s - 1] as number;
        best[s] = best[s - 1] as number;
      }
      far[slot] = square;
      best[slot] = i;
    }
  };
  return {
    count,
    at(x, y, z, out) {
      out.fill(0, 0, LIGHT_SAMPLE);
      if (count === 0) return;
      far.fill(Infinity);
      const cx = cellOf(x, 0);
      const cy = cellOf(y, 1);
      const cz = cellOf(z, 2);
      const widest = Math.max(cells[0], cells[1], cells[2]);
      /* Shell after shell of cubes, until the furthest of the four is nearer than anything a further shell can hold. */
      for (let ring = 0; ring <= widest; ring++) {
        for (let dz = -ring; dz <= ring; dz++)
          for (let dy = -ring; dy <= ring; dy++) {
            const isFace = Math.abs(dz) === ring || Math.abs(dy) === ring;
            for (let dx = -ring; dx <= ring; dx += isFace || ring === 0 ? 1 : 2 * ring)
              look(cx + dx, cy + dy, cz + dz, x, y, z);
          }
        if ((far[NEAREST - 1] as number) <= (ring * cube) ** 2) break;
      }
      /* The fourth counts for nothing where it stands, so that another may take its place without a step. */
      const edge = Math.sqrt(far[NEAREST - 1] as number);
      const reach = Number.isFinite(edge) && edge > 1e-9 ? edge : Infinity;
      let whole = 0;
      for (let s = 0; s < NEAREST; s++) {
        const square = far[s] as number;
        if (square === Infinity) continue;
        const away = Math.sqrt(square);
        const share =
          reach === Infinity ? 1 / (away + 1e-6) : Math.max(1 - away / reach, 0) / (away + 1e-6);
        whole += share;
        const from = (best[s] as number) * LIGHT_SAMPLE;
        for (let c = 0; c < LIGHT_SAMPLE; c++)
          out[c] = (out[c] as number) + (light[from + c] as number) * share;
      }
      if (whole > 0) for (let c = 0; c < LIGHT_SAMPLE; c++) out[c] = (out[c] as number) / whole;
      else {
        /* Four at one distance: as much of each. */
        const from = (best[0] as number) * LIGHT_SAMPLE;
        for (let c = 0; c < LIGHT_SAMPLE; c++) out[c] = light[from + c] as number;
      }
    },
  };
}
