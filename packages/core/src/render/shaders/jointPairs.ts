/**
 * How few inputs a skinned vertex takes on WebGL2: eight joints on one of them, and none for the second four where there
 * are only four.
 *
 * Apart from the skinning stage they are read in, because a mesh packs with it and has no use for a shader's text.
 */

/** One more than the largest joint there can be: a palette is four texels a joint across, and no texture is wider. */
const PAIRED = 4096;

/**
 * The eight joints of each vertex on four floats: the first four, and the second four times `PAIRED`. Two whole numbers
 * of twelve bits are exact in the twenty-four a float has.
 */
export function jointPairs(joints: ArrayLike<number>, joints2: ArrayLike<number>): Float32Array {
  const pairs = new Float32Array(joints.length);
  for (let i = 0; i < pairs.length; i += 1)
    pairs[i] = (joints[i] as number) + PAIRED * (joints2[i] as number);
  return pairs;
}

/** What reads them again, by the names the stage above has for the two. */
export const JOINT_PAIRS_GLSL = `layout(location = 14) in vec4 aJointPairs;
#define aJoints (aJointPairs - ${PAIRED}.0 * floor(aJointPairs / ${PAIRED}.0))
#define aJoints2 floor(aJointPairs / ${PAIRED}.0)`;

/**
 * A skinned stage for a mesh of four influences, without the two inputs that only one of eight reads. Any other source is
 * answered as it came.
 *
 * WebGPU compiles both from one stage and needs them declared. On WebGL2 the switch leaves out what reads them and not
 * the two themselves, and a phone's driver counts what is declared: a face on a rig of four was one too many.
 */
export function fourJoints(source: string): string {
  if (!source.includes('const bool SKIN_EIGHT = false;')) return source;
  return source
    .replace('layout(location = 14) in vec4 aJoints2;', 'const vec4 aJoints2 = vec4(0.0);')
    .replace('layout(location = 15) in vec4 aWeights2;', 'const vec4 aWeights2 = vec4(0.0);');
}
