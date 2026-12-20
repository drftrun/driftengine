/** A theme and a part's own fields, as the numbers and the light it is drawn with. */
import type { GlyphFace } from '@driftengine/ui2d/interface';
import { FAMILIES } from '../hud/faces.ts';
import { nodeKind, valueOf } from '../project/screenTable.ts';
import type { ComponentData, FieldValue, ScreenNode } from '../project/types.ts';
import { linearColor } from '../runtime/math.ts';

export type Ink = Float32Array;

/** A colour as a person picked it, in light. */
export function inkOf(hex: FieldValue | undefined, usual = '#ffffff'): Ink {
  const out: [number, number, number] = [0, 0, 0];
  linearColor(typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex) ? hex : usual, out);
  return Float32Array.of(out[0], out[1], out[2], 1);
}

const shown = (c: number): number => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const light = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** The same colour so much lighter, or darker below 0, as the eye has it: mixed as it is shown and not as it is light. */
export function lighter(ink: Ink, by: number): Ink {
  const out = Float32Array.from(ink);
  for (let i = 0; i < 3; i += 1) {
    const c = shown(ink[i] as number);
    out[i] = light(by >= 0 ? c + (1 - c) * by : c * (1 + by));
  }
  return out;
}

/** What a part is drawn with, its own fields over the theme's. */
export class Style {
  constructor(
    readonly theme: Readonly<ComponentData>,
    private readonly node: ScreenNode,
    /** The family of a font file of the game, or the plain one until it is read. */
    private readonly familyOf: (file: string) => string | null,
  ) {}

  get(name: string): FieldValue {
    const field = nodeKind(this.node.type)?.fields.find((one) => one.name === name);
    return field === undefined ? null : valueOf(field, this.node, this.theme);
  }

  number(name: string): number {
    const value = this.get(name);
    return typeof value === 'number' ? value : 0;
  }

  word(name: string): string {
    const value = this.get(name);
    return typeof value === 'string' ? value : '';
  }

  on(name: string): boolean {
    return this.get(name) === true;
  }

  ink(name: string): Ink {
    return inkOf(this.get(name));
  }

  themed(name: string): number {
    const value = this.theme[name];
    return typeof value === 'number' ? value : 0;
  }

  face(weight: number): GlyphFace {
    return faceOf(this.theme['face'], this.theme['font'], weight, this.familyOf);
  }
}

export function faceOf(
  face: FieldValue | undefined,
  font: FieldValue | undefined,
  weight: number,
  familyOf: (file: string) => string | null,
): GlyphFace {
  const own = face === 'own' && typeof font === 'string' ? familyOf(font) : null;
  return { family: own ?? FAMILIES[String(face)] ?? (FAMILIES['plain'] as string), weight };
}
