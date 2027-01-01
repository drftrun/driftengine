/**
 * Whether an elbow that points one way flips to the other side of its arm on the way. One responsibility: how far it is thrown at most from one
 * picture to the next, known before anybody reaches.
 *
 * An elbow is told as a way from the chest, and stands on that side of the line from shoulder to hand. **Where that line goes past the way itself there is no side**, and in the next picture it is the
 * other one: half a metre, in the middle of a hold, with a hand that lay still. It comes where a hand is drawn close to its own shoulder, and five pictures of a hold saw nothing of it.
 *
 * What it gives up is what the wrist and the belly make of an elbow after that, by some centimetres. What would make it wrong is an elbow told in the room and not from the chest.
 */
type Vec = readonly [number, number, number];

/**
 * `lines` is the way from the shoulder to where the hand is to be, three numbers a picture, in the chest's own axes and in metres; `way` the elbow's, in the same; `long` the arm's length. Answers metres.
 */
export function flipOf(lines: ArrayLike<number>, way: Vec, long: number): number {
  let most = 0;
  let [wx, wy, wz] = [NaN, NaN, NaN];
  for (let f = 0; f < lines.length; f += 3) {
    const [x, y, z] = [lines[f] as number, lines[f + 1] as number, lines[f + 2] as number];
    const far = Math.hypot(x, y, z) || 1e-6;
    /* Off the line, on the side the way is, by as much as an arm folded so far sticks out. */
    const along = (way[0] * x + way[1] * y + way[2] * z) / (far * far);
    const [ox, oy, oz] = [way[0] - along * x, way[1] - along * y, way[2] - along * z];
    const out =
      Math.sqrt(Math.max(0, long * long - far * far)) / 2 / (Math.hypot(ox, oy, oz) || 1e-6);
    const [ex, ey, ez] = [x / 2 + ox * out, y / 2 + oy * out, z / 2 + oz * out];
    if (f > 0) most = Math.max(most, Math.hypot(ex - wx, ey - wy, ez - wz));
    [wx, wy, wz] = [ex, ey, ez];
  }
  return most;
}
