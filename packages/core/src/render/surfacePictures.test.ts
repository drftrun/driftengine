import { describe, expect, it } from 'vitest';
import { surfaceCode } from './surfaceCode.ts';
import { customModel, finishModel, packModel } from './surfaceModel.ts';
import { boundMapsOf, isPicture, noBoundMaps } from './surfacePictures.ts';

const [a, b, c, d, own] = ['a', 'b', 'c', 'd', 'own'];
const code = surfaceCode({ glsl: 'void surfaceCode() {}', wgsl: 'fn surfaceCode() {}' });
const model = customModel(code);

describe('boundMapsOf', () => {
  it('IS THE MATERIAL’S OWN MAPS WHERE NO CODE ASKS FOR PICTURES', () => {
    const maps = { normal: b, orm: c, emissive: d, modelMap: a };
    const bound = { model: a, normal: b, orm: c, emissive: d, pictures: 1 };
    expect(boundMapsOf({ ...maps, model }, noBoundMaps())).toEqual(bound);
    /* A model that is not code has no use for a list, and keeps its maps. */
    const listed = { ...maps, model: finishModel(), pictures: [own, own, own, own] };
    expect(boundMapsOf(listed, noBoundMaps())).toEqual(bound);
    expect(boundMapsOf(null, { ...bound })).toEqual(noBoundMaps());
  });

  it('gives each picture a slot, and leaves a map standing where none is listed', () => {
    const bound = boundMapsOf({ model, normal: own, pictures: [a, null, c] }, noBoundMaps());
    expect(bound).toEqual({ model: a, normal: own, orm: c, emissive: null, pictures: 5 });
    expect([1, 2, 3].map((bit) => isPicture(bound, bit as 1 | 2 | 3))).toEqual([
      false,
      true,
      false,
    ]);
    /* The first is the model's map under another name, so either says it. */
    const mapped = boundMapsOf({ model, modelMap: a, pictures: [null, b] }, noBoundMaps());
    expect(mapped).toEqual({ model: a, normal: b, orm: null, emissive: null, pictures: 3 });
  });

  it('refuses a fifth in words, and says where more of one size go', () => {
    expect(() => boundMapsOf({ model, pictures: [a, b, c, d, own] }, noBoundMaps())).toThrow(
      /4 pictures at most, not 5.*createSurfaceTextureArray/,
    );
  });

  it('tells the code which it has in the lane that says a map is bound', () => {
    const out = new Float32Array(8);
    const { pictures } = boundMapsOf({ model, pictures: [null, b, null, d] }, noBoundMaps());
    packModel(model, pictures, out);
    expect(out[7]).toBe(10);
    /* Every other model is told only whether there is one, as it was. */
    packModel(finishModel(), 1, out);
    expect(out[7]).toBe(9);
  });
});
