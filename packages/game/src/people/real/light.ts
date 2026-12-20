/**
 * How much light a head of hair scatters and lets through, by its colour.
 *
 * A dark fibre swallows most of what enters it and a pale one hands it on to the next, so one number for all of them has
 * silver come out as slate or black against the sun as blonde. **What it gives up** is hair of two colours, whose tips are
 * lit as its roots are. Tips far paler than their roots would want it said strand by strand, in the model's own picture.
 */
import { linearColor } from '../../runtime/math.ts';

const read: [number, number, number] = [0, 0, 0];

export function hairLight(color: string): { readonly scatter: number; readonly backlit: number } {
  linearColor(color, read);
  const light = read[0] * 0.2126 + read[1] * 0.7152 + read[2] * 0.0722;
  return {
    scatter: Math.min(1, 0.12 + light * 1.4),
    backlit: Math.min(0.7, 0.35 + light * 0.5),
  };
}
