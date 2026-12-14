/**
 * Where a camera looks for each side of a probe's cube, in the order a cube numbers them: `+X, -X, +Y, -Y, +Z, -Z`.
 *
 * **A probe keeps the world mirrored left to right, and whoever reads its cube turns it back.** The specification lays a
 * side out as it is seen from outside the cube, so from inside, where the camera is, every side is the wrong way round:
 * along +X the columns run toward -Z, and the camera's right is +Z. A camera cannot turn its picture over without turning
 * every triangle's winding over too, which on WebGPU is a second set of pipelines. Looking the mirrored way instead costs
 * nothing: the side for +X is drawn looking along -X, and what comes out is the mirrored world laid out as a cube is. Then
 * the one pass that reads this cube negates x (`shaders/prefilter.ts`), and everything after it is the true world.
 *
 * **Until 4.18.0 each side was drawn looking its own way and read as it was**, so every side of every photograph was
 * mirrored in itself: a lamp on the right of the wall ahead was reflected on the left of it, and what stood beside the
 * probe was reflected before it. A room went on looking like a room, and a colour a side, a band round the walls and a
 * symmetric space all pass. What sees it is something off the middle of a side, compared with the same sky loaded as an
 * image: `probeFaces.test.ts` is that, by arithmetic, corner by corner.
 *
 * One table for both backends, because there were two, and one of them once had +Z and -Z the wrong way round.
 *
 * `Camera`'s yaw 0 looks toward -Z and positive yaw turns toward +X.
 */
export const PROBE_FACES: readonly { readonly yaw: number; readonly pitch: number }[] = [
  { yaw: -Math.PI / 2, pitch: 0 },
  { yaw: Math.PI / 2, pitch: 0 },
  { yaw: Math.PI, pitch: Math.PI / 2 },
  { yaw: Math.PI, pitch: -Math.PI / 2 },
  { yaw: Math.PI, pitch: 0 },
  { yaw: 0, pitch: 0 },
];
