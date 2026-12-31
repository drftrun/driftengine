/**
 * Whether the pages went to surfaces or to the texels kept free round their pieces, and whose pieces those are.
 *
 * Every piece has a rim that nothing else may use, so ten thousand leaves take ten thousand rims however thin the level is drawn: a
 * page is large and mostly empty, and neither its size nor how full it is says why. It is said from about four megabytes of pages
 * on; below that, nobody would lay anything out again for it.
 */
import type { LaidMesh } from './layout.ts';

const WORTH_SAYING = 1 << 20;

/** What to tell somebody whose pages are mostly rims, or null where they are not. */
export function mostlyGutters(meshes: readonly (LaidMesh | null)[]): string | null {
  let room = 0;
  let free = 0;
  let charts = 0;
  for (const one of meshes) {
    if (one === null) continue;
    room += one.room;
    free += one.free;
    charts += one.charts.length;
  }
  if (room < WORTH_SAYING || free < room / 2) return null;
  const worst = meshes
    .flatMap((one, mesh) => (one === null ? [] : [{ mesh, one }]))
    .filter(({ one }) => one.free > free / 10)
    .sort((a, b) => b.one.free - a.one.free)
    .slice(0, 3)
    .map(
      ({ mesh, one }) =>
        `mesh ${mesh} has ${count(one.charts.length)} of them on ${share(one.room, room)} of all that is used`,
    );
  return (
    `${count(charts)} charts, and ${share(free, room)} of what they take is the rim kept free round each: ${worst.join(', ')}. ` +
    `Fewer texels a metre change little there. Lay its pieces together in lightmapUvs of its own, or give it the role "around", and the frame lights it`
  );
}

const count = (n: number): string => n.toLocaleString('en-US');
const share = (part: number, whole: number): string => `${Math.round((part / whole) * 100)}%`;
