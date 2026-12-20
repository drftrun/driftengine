/**
 * The words of GLSL that a surface is written in: its types, its functions, and what each is called in WGSL.
 *
 * Plain text and not tables made as the module loads, so a game that writes no surface carries none of it.
 */

/** A type as GLSL names it: `float`, `ivec2`, `mat3`, and `void` for what answers nothing. */
export type Kind = string;

export interface Shape {
  readonly element: 'float' | 'int' | 'uint' | 'bool';
  /** How many numbers a vector of it holds, or a column of a matrix. */
  readonly size: number;
  /** How many columns, or 0 for what is no matrix. */
  readonly columns: number;
}

export function shapeOf(kind: Kind): Shape | null {
  const found = /^(?:(float|int|uint|bool)|([iub]?)vec([234])|mat([234]))$/.exec(kind);
  if (found === null) return null;
  const [, one, of, many, square] = found;
  if (one !== undefined) return { element: one as Shape['element'], size: 1, columns: 0 };
  if (square !== undefined)
    return { element: 'float', size: Number(square), columns: Number(square) };
  const element = of === 'i' ? 'int' : of === 'u' ? 'uint' : of === 'b' ? 'bool' : 'float';
  return { element, size: Number(many), columns: 0 };
}

/** The vector of so many of an element, or the element by itself. */
export const kindFor = (element: Shape['element'], size: number): Kind =>
  size === 1 ? element : `${element === 'float' ? '' : element[0]}vec${size}`;

const elementOf = (element: Shape['element']): string =>
  element === 'bool' ? 'bool' : `${element[0]}32`;

/** A type's name in WGSL. */
export function kindInWgsl(kind: Kind): string {
  const { element, size, columns } = shapeOf(kind) as Shape;
  if (columns > 0) return `mat${columns}x${size}<f32>`;
  return size === 1 ? elementOf(element) : `vec${size}<${elementOf(element)}>`;
}

/** Functions that take one number, or a vector of them, and answer as many. What is called otherwise is `glsl:wgsl`. */
const EACH =
  ' radians degrees sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh exp log exp2 log2 sqrt ' +
  'inversesqrt:inverseSqrt abs sign floor ceil fract round roundEven:round trunc dFdx:dpdx fwidth ';
/**
 * Functions over several, each a vector or one number for all of it where `.` stands: `step(0.5, p)` is a step to each. WGSL
 * has no such, and wants the one written as many times as there are.
 */
const OVER = ' min:v. max:v. mod:v. pow:vv atan:vv clamp:v.. mix:vv. step:.v smoothstep:..v ';
/** Functions of vectors, by what they take and what they answer: `v` a vector, `f` a number, `3` a vec3. */
const WITH =
  ' length:v>f distance:vv>f dot:vv>f normalize:v>v reflect:vv>v refract:vvf>v faceforward:vvv>v cross:33>3 ';

const find = (words: string, name: string): string | null => {
  const at = words.indexOf(` ${name}:`);
  return at < 0 ? null : words.slice(at + name.length + 2, words.indexOf(' ', at + 1));
};

/** What a function of one is called in WGSL, or null where there is none of that name. */
export const eachInWgsl = (name: string): string | null =>
  EACH.includes(` ${name} `) ? name : find(EACH, name);
export const overTakes = (name: string): string | null => find(OVER, name);
export const withTakes = (name: string): string | null => find(WITH, name);
