/** Colourfulness, contrast and colour cast as the table the renderer grades by, or null where all are as they were. */
import { identityGradeLut } from '@driftengine/core';
import type { ColourGradeLut } from '@driftengine/core';

const SIZE = 17;

/** `warmth` runs from blue at -1 to amber at 1, and `tint` from green to pink. */
export function grade(
  saturation: number,
  contrast: number,
  warmth = 0,
  tint = 0,
): ColourGradeLut | null {
  if (
    Math.abs(saturation - 1) < 0.005 &&
    Math.abs(contrast - 1) < 0.005 &&
    Math.abs(warmth) < 0.005 &&
    Math.abs(tint) < 0.005
  )
    return null;
  /* What one channel gains another gives up, so a warmer picture is no brighter. */
  const gain = [1 + warmth * 0.16 + tint * 0.05, 1 - tint * 0.1, 1 - warmth * 0.2 + tint * 0.05];
  const lut = identityGradeLut(SIZE);
  for (let i = 0; i < lut.data.length; i += 4) {
    const [r, g, b] = [
      (lut.data[i] as number) / 255,
      (lut.data[i + 1] as number) / 255,
      (lut.data[i + 2] as number) / 255,
    ];
    const grey = r * 0.2126 + g * 0.7152 + b * 0.0722;
    [r, g, b].forEach((value, c) => {
      const dyed = (grey + (value - grey) * saturation) * (gain[c] as number);
      /* About a third, where a picture's middle is, so contrast does not also darken or lighten it. */
      lut.data[i + c] = Math.round(Math.max(0, Math.min(1, (dyed - 0.36) * contrast + 0.36)) * 255);
    });
  }
  return lut;
}
