/**
 * A lit program and what it has been told.
 *
 * A uniform belongs to the program it was written in, so whatever a setter says has to reach every lit program that draws
 * before the next one is told otherwise. Written into all of them at once, a material cost as many times itself as the game
 * has kinds of surface: the plain one, the skinned, the morphed, a batch's, each cloth's and each surface model's, a dozen
 * in a game of people, of which a draw uses one. So each carries what it last heard, and is told the rest when it draws.
 */
export interface LitTarget {
  readonly program: WebGLProgram;
  readonly uniforms: Record<string, WebGLUniformLocation>;
  /** Whether it is one an Intel card may spill registers of: `shaders/flat/registers.ts`. */
  readonly isLong: boolean;
  /** The renderer's counts of materials and of dials it was last written at. 0 is a program that knows the pass and no more. */
  material: number;
  dials: number;
  /** Whether it has yet to be told the pass that is open. */
  passDue: boolean;
  /** The frame something was last drawn with it. */
  drawnAt: number;
}

/**
 * The frames without a draw after which a program is told a pass at its next draw and not as it opens. Not none: a program
 * told late is told of the caller's camera and environment as they are by then, where one told as the pass opens is told of
 * them as they were given, so that is kept to the first draw after a while, as it is for a program just compiled.
 */
export const IDLE_AFTER_FRAMES = 2;

export function litTarget(
  program: WebGLProgram,
  uniforms: Record<string, WebGLUniformLocation>,
  isLong = true,
): LitTarget {
  return {
    program,
    uniforms,
    isLong,
    material: 0,
    dials: 0,
    passDue: true,
    drawnAt: Number.NEGATIVE_INFINITY,
  };
}
