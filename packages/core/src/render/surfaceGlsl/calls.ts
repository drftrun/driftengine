/** What a surface calls and what it makes: the functions of GLSL, its own, and numbers made into vectors and matrices. */
import { Expressions } from './expression.ts';
import { held, said, type Named, type Own, type Said } from './reader.ts';
import type { Token } from './tokens.ts';
import {
  eachInWgsl,
  kindFor,
  kindInWgsl,
  overTakes,
  shapeOf,
  withTakes,
  type Kind,
  type Shape,
} from './words.ts';

export class Calls extends Expressions {
  protected readonly owns = new Map<string, Own[]>();
  /** The sizes `mod` was asked for in, which is a function of ours: WGSL has none. */
  protected readonly mods = new Set<number>();

  private given(): Said[] {
    const out: Said[] = [];
    this.need('(');
    if (this.take(')')) return out;
    do out.push(this.expression());
    while (this.take(','));
    this.need(')');
    return out;
  }

  protected called(token: Token): Said {
    const name = token.text;
    const given = this.given();
    const own = this.owns.get(name);
    if (own !== undefined) return this.ownCalled(name, own, given, token);
    if (shapeOf(name) !== null) return this.made(name, given, token);
    const kinds = given.map((one) => one.kind).join(', ');
    const shapes = given.map((one) => shapeOf(one.kind));
    const cannot = (): never => this.wrong(`${name} does not take (${kinds}).`, token);
    if (shapes.some((one) => one === null || one.columns > 0)) return cannot();
    const [first] = given as [Said, ...Said[]];
    const numbers = shapes.every(
      (one) => one?.element === shapes[0]?.element && one?.element !== 'bool',
    );
    const floats = numbers && shapes[0]?.element === 'float';
    if (given.length === 1 && name === 'dFdy') {
      /* Up the screen on WebGL2, whose first row is the lowest, and down it on WebGPU, whose first is the highest. */
      return floats ? said(`(-dpdy(${first.text}))`, first.kind) : cannot();
    }
    const each = given.length === 1 ? eachInWgsl(name) : null;
    if (each !== null) {
      const whole = numbers && (name === 'abs' || name === 'sign');
      return floats || whole ? said(`${each}(${first.text})`, first.kind) : cannot();
    }
    const over = overTakes(name);
    if (over?.length === given.length) return this.over(name, over, given, token) ?? cannot();
    const takes = withTakes(name);
    if (takes !== null) {
      const [wants = '', gives] = takes.split('>');
      const size = shapes[0]?.size ?? 1;
      const right =
        floats &&
        size > 1 &&
        wants.length === given.length &&
        shapes.every(
          (one, i) => one?.size === (wants[i] === 'f' ? 1 : wants[i] === '3' ? 3 : size),
        );
      if (!right) return cannot();
      const called = name === 'faceforward' ? 'faceForward' : name;
      return said(
        `${called}(${given.map((one) => one.text).join(', ')})`,
        gives === 'f' ? 'float' : first.kind,
      );
    }
    return this.wrong(
      /^texture|^texel/.test(name)
        ? `a surface is given no texture: customPicture(uv) reads its material's picture, and customPictureOf(which, uv, layer) any of several.`
        : `there is no function called ${name}, or none that is translated.`,
      token,
    );
  }

  /** One of the functions over several, each number that stands for a vector written as one. */
  private over(name: string, wants: string, given: readonly Said[], token: Token): Said | null {
    const shapes = given.map((one) => shapeOf(one.kind) as Shape);
    const lead = shapes[wants.indexOf('v')] as Shape;
    const whole = lead.element === 'int' || lead.element === 'uint';
    if (lead.element === 'bool' || (whole && !/^(min|max|clamp)$/.test(name))) return null;
    const fits = shapes.every(
      (one, i) =>
        one.element === lead.element &&
        (one.size === lead.size || (wants[i] === '.' && one.size === 1)),
    );
    if (!fits) return null;
    const kind = kindFor(lead.element, lead.size);
    const all = given.map((one) =>
      /* The share of a mix is the one number that WGSL takes for a whole vector. */
      one.kind === kind || name === 'mix' ? one.text : this.made(kind, [one], token).text,
    );
    if (name === 'mod') this.mods.add(lead.size);
    const called = name === 'mod' ? `surfaceMod${lead.size}` : name === 'atan' ? 'atan2' : name;
    return said(`${called}(${all.join(', ')})`, kind);
  }

  private ownCalled(name: string, own: readonly Own[], given: readonly Said[], token: Token): Said {
    const one = own.find(
      ({ takes }) =>
        takes.length === given.length && takes.every(({ kind }, i) => kind === given[i]?.kind),
    );
    if (one === undefined)
      return this.wrong(
        `${name} takes (${own.map(({ takes }) => takes.map(({ kind }) => kind).join(', ')).join(') or (')}), and is given ` +
          `(${given.map(({ kind }) => kind).join(', ')}).`,
        token,
      );
    const texts = given.map(({ text, place }, i) => {
      if (one.takes[i]?.written !== true) return text;
      if (place === undefined || place.letters !== '' || place.text !== place.named.text)
        return this.wrong(
          `${name} writes what it is given there, which has to be a variable by itself.`,
          token,
        );
      return (
        this.writes(place.named, token).address ??
        this.wrong(
          `${place.named.name} cannot be handed on to be written: it belongs to no function.`,
          token,
        )
      );
    });
    return said(`${one.text}(${texts.join(', ')})`, one.gives);
  }

  /** Something is written to, if it may be. */
  protected writes(named: Named, token: Token): Named {
    if (named.constant) this.wrong(`${named.name} is a const, and this writes to it.`, token);
    named.written = true;
    return named;
  }

  /** A number, a vector or a matrix made of what it is given. */
  protected made(kind: Kind, given: readonly Said[], token: Token): Said {
    const shape = shapeOf(kind) as Shape;
    const shapes = given.map((one) => shapeOf(one.kind));
    const cannot = (): never =>
      this.wrong(`a ${kind} is not made of (${given.map((one) => one.kind).join(', ')}).`, token);
    if (given.length === 0 || shapes.includes(null)) return cannot();
    const [first] = given as [Said];
    const [from] = shapes as [Shape];
    if (given.length === 1 && first.kind === kind) return { ...first, place: undefined };
    /* Each in the element that is wanted, and one that is already is left as it is. */
    const turned = (one: Said, as: Shape): string => {
      if (as.element === shape.element) return one.text;
      if (shape.element === 'float' && /^\d+$/.test(one.text)) return `${one.text}.0`;
      return `${kindInWgsl(kindFor(shape.element, as.size))}(${one.text})`;
    };
    if (shape.columns > 0) {
      const columns =
        given.length === shape.columns &&
        shapes.every((one) => one?.size === shape.size && one.columns === 0);
      const numbers =
        given.length === shape.columns * shape.size && shapes.every((one) => one?.size === 1);
      if (!columns && !numbers) return cannot();
    } else if (given.length === 1 && from.columns === 0 && from.size >= shape.size) {
      const part =
        from.size === shape.size
          ? first
          : said(
              `${held(first, 3)}.${'xyzw'.slice(0, shape.size)}`,
              kindFor(from.element, shape.size),
            );
      return said(turned(part, shapeOf(part.kind) as Shape), kind);
    } else if (shape.size === 1 || shapes.some((one) => (one as Shape).columns > 0))
      return cannot();
    else if (given.length > 1 || from.size > 1) {
      const many = shapes.reduce((sum, one) => sum + (one as Shape).size, 0);
      if (many !== shape.size) return cannot();
    }
    return said(
      `${kindInWgsl(kind)}(${given.map((one, i) => turned(one, shapes[i] as Shape)).join(', ')})`,
      kind,
    );
  }
}
