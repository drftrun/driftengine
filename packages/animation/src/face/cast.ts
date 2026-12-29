/**
 * People for one cast: those who are farthest apart from each other, out of many that were drawn.
 *
 * One good face after another makes a cast of cousins, for what is common comes up most. So the two that differ most are taken first, and then again and
 * again whoever is farthest from the nearest of those already there. Each stays a person that was drawn: nobody is a mix of others, since what is between
 * several people is nobody.
 *
 * What it gives up is the likeliest faces, which are the ones left over, and ways of its own to say who is wanted. What would make it wrong is a crowd of
 * hundreds: there, drawing by seed alone does as well and costs nothing.
 */

/** Which of `among` drawn people to take, `count` of them, the farthest apart first. `apart` says how far one is from another by their numbers. */
export function farthest(
  count: number,
  among: number,
  apart: (one: number, other: number) => number,
): number[] {
  if (among < count) throw new Error(`Faces: a cast of ${count} cannot be found among ${among}`);
  if (count < 1) return [];
  let first: [number, number] = [0, 0];
  let most = -1;
  for (let a = 0; a < among; a += 1)
    for (let b = 0; b < a; b += 1) {
      const far = apart(b, a);
      if (far > most) [most, first] = [far, [b, a]];
    }
  const taken = count === 1 ? [first[0]] : [...first];
  const nearest = Float64Array.from({ length: among }, (_, i) =>
    Math.min(...taken.map((one) => apart(one, i))),
  );
  while (taken.length < count) {
    let next = -1;
    for (let i = 0; i < among; i += 1)
      if (!taken.includes(i) && (next < 0 || (nearest[i] as number) > (nearest[next] as number)))
        next = i;
    taken.push(next);
    for (let i = 0; i < among; i += 1) nearest[i] = Math.min(nearest[i] as number, apart(next, i));
  }
  return taken;
}
