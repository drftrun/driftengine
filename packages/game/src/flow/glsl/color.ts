/** A colour as somebody picks one, `#rrggbb`, and as a shader works with it: three numbers of light. */

const light = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const picked = (c: number): number => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** `#ff8800` as light, to four places. */
export const lightOf = (color: string): readonly [number, number, number] => {
  const part = (at: number): number =>
    Number(light(parseInt(color.slice(at, at + 2), 16) / 255).toFixed(4));
  return [part(1), part(3), part(5)];
};

/** The words of a colour, `vec3(0.0)` or `vec3(1.0, 0.2, 0.0)`, as `#rrggbb`; null for anything else, and for light brighter than a screen has, which no such colour is. */
export function colorOf(words: string): string | null {
  const inside = /^vec3\(([^()]*)\)$/.exec(words.trim())?.[1];
  const parts = inside?.split(',').map(Number) ?? [];
  if ((parts.length !== 1 && parts.length !== 3) || !parts.every((c) => c >= 0 && c <= 1))
    return null;
  const all = parts.length === 1 ? [parts[0]!, parts[0]!, parts[0]!] : parts;
  return `#${all
    .map((c) =>
      Math.round(picked(c) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
