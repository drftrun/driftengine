/**
 * What a matrix that mirrors does to a mesh besides moving it: which way round its triangles go, and the hand of its tangent frame.
 *
 * **Positions and normals through such a matrix are both right, and the two then disagree.** A mirror carries a triangle to the other hand, so the side
 * it is wound anticlockwise from is its back, while the normal that went through with it still looks out of its front. Drawn from one side the part
 * shows its inside, and drawn from both it is lit from behind. glTF says it in as many words: below nothing, the determinant of a node's place in the
 * world turns the winding round. A tangent frame's bitangent is worked out from its normal and its tangent, so its hand turns as well, or a bump on one
 * half of a car is a dent.
 *
 * What it gives up: a file whose maker turned the triangles round by hand to make up for a reader that did not is turned round once more, and has to be
 * put back as it was. And a mesh with a skin is not asked about, since its vertices are placed by its joints and not here. What would make it wrong is a
 * matrix that is flat, which has no hand: it is taken for one that does not mirror.
 */

/** Whether a 4x4 mirrors, by rows or by columns: turned on its side a matrix has the determinant it had. */
export function mirrors(m: ArrayLike<number>): boolean {
  const at = (i: number): number => m[i] as number;
  return (
    at(0) * (at(5) * at(10) - at(6) * at(9)) -
      at(1) * (at(4) * at(10) - at(6) * at(8)) +
      at(2) * (at(4) * at(9) - at(5) * at(8)) <
    0
  );
}

/** Every triangle the other way round, in place, its first corner where it was. */
export function turnTrianglesRound(indices: Uint32Array | number[]): void {
  for (let at = 0; at + 2 < indices.length; at += 3) {
    const second = indices[at + 1] as number;
    indices[at + 1] = indices[at + 2] as number;
    indices[at + 2] = second;
  }
}

/** The hand of every tangent the other one, in place: the fourth number of each. */
export function turnHands(tangents: Float32Array): void {
  for (let at = 3; at < tangents.length; at += 4) tangents[at] = -(tangents[at] as number);
}
