import { DEFAULT_RENDER_QUALITY, resolveRenderQuality } from '@driftengine/core';
import type { RenderQualityOptions } from '@driftengine/core';
import { describe, expect, it } from 'vitest';
import { createProject } from './project/create.ts';
import { PICTURE_FIELDS } from './project/pictureTable.ts';
import type { Field } from './project/fields.ts';
import type { FieldValue } from './project/types.ts';
import {
  EVERYTHING,
  GRADES,
  LEFT_OUT,
  cloudsFor,
  contentsOf,
  detailFrom,
  mirrorsFor,
  nextDetail,
  onBackend,
  qualityFor,
} from './quality.ts';

/** What a maker could set a field to instead of what it is. */
const others = (one: Field): readonly FieldValue[] =>
  one.kind === 'choice'
    ? (one.options ?? []).map((each) => each.value).filter((value) => value !== one.default)
    : one.kind === 'toggle'
      ? [one.default !== true]
      : [one.min ?? 0, one.max ?? 1].filter((value) => value !== one.default);

/** Some settings say something only beside another: the numbers of a curve, where the tone is that curve. */
const beside = (one: Field): Record<string, FieldValue> =>
  one.when === undefined ? {} : { [one.when.field]: one.when.is[0] ?? null };

const asked = (settings: Record<string, FieldValue>, grade: 'low' | 'medium' | 'high' = 'high') =>
  qualityFor(grade, EVERYTHING, settings);

describe('the picture a maker chooses', () => {
  it('EVERY OPTION OF THE RENDERER IS A SETTING OR IS LEFT OUT FOR A REASON, so one the engine gains is noticed', () => {
    const reached = new Set(Object.keys(asked({ pixels: '4M' })));
    const all = Object.keys(DEFAULT_RENDER_QUALITY) as (keyof RenderQualityOptions)[];
    expect(all.filter((name) => !reached.has(name) && LEFT_OUT[name] === undefined)).toEqual([]);
    /* And nothing is excused that is offered, or that is no option any more. */
    expect(
      Object.keys(LEFT_OUT).filter((name) => reached.has(name) || !all.includes(name as never)),
    ).toEqual([]);
    for (const why of Object.values(LEFT_OUT)) expect(why.length).toBeGreaterThan(30);
  });

  it('EVERY SETTING DOES SOMETHING: for each there is another value that asks the renderer for something else', () => {
    /* These are told to the renderer every frame and not when it is made. */
    const told = new Set(['slope', 'toe', 'shoulder', 'blackClip', 'whiteClip']);
    for (const one of PICTURE_FIELDS) {
      if (told.has(one.name) || one.name === 'everywhere') continue;
      const before = resolveRenderQuality(asked(beside(one)));
      const changes = others(one).map((value) =>
        JSON.stringify(resolveRenderQuality(asked({ ...beside(one), [one.name]: value }))),
      );
      expect([one.name, changes.some((after) => after !== JSON.stringify(before))]).toEqual([
        one.name,
        true,
      ]);
    }
  });

  it('whatever is chosen is something the renderer takes', () => {
    for (const grade of ['low', 'medium', 'high'] as const)
      for (const one of PICTURE_FIELDS)
        for (const value of others(one))
          expect(() =>
            resolveRenderQuality(asked({ ...beside(one), [one.name]: value }, grade)),
          ).not.toThrow();
  });

  it('a phone is spared what was chosen at a desk, keeps what was turned off, and gets all of it where that is asked', () => {
    const desk = {
      screenReflections: 'on',
      antialiasing: 'samples',
      sunShadows: 'finest',
      occlusion: 'strong',
    };
    const phone = asked(desk, 'medium');
    expect([
      phone.screenSpaceReflections,
      phone.sceneSamples,
      phone.directionalShadowMapSize,
      phone.ambientOcclusion,
    ]).toEqual([false, 1, 1536, 0]);
    expect(asked({ sunShadows: 'off' }, 'medium').directionalShadows).toBe(false);
    const every = asked({ ...desk, everywhere: true }, 'medium');
    expect([
      every.screenSpaceReflections,
      every.directionalShadowMapSize,
      every.ambientOcclusion,
    ]).toEqual([true, 4096, 0.8]);
  });

  it('WHAT TAKES WORK AWAY IS TAKEN ON A PHONE AS WELL, and what adds to it is not', () => {
    const lighter = asked(
      {
        sunShadows: 'low',
        lampShadows: 'low',
        shadowEdge: 'quick',
        density: '1x',
        pixels: '1M',
        waterMirror: 'half',
        waterDetail: 'low',
        waterEdge: 'off',
        beamDetail: 'low',
        hazeDetail: 'low',
      },
      'medium',
    );
    expect(lighter).toMatchObject({
      directionalShadowMapSize: 1024,
      pointShadowFaceSize: 256,
      shadowFilterTaps: 4,
      maxDevicePixelRatio: 1,
      maxDrawingBufferPixels: 1_000_000,
      waterReflectionScale: 0.5,
      waterResolution: 64,
      waterEdges: 'off',
      lightVolumeSamples: 12,
      globalMediumSteps: 12,
    });
    const heavier = asked(
      {
        density: '3x',
        pixels: 'all',
        waterDetail: 'high',
        waterEdge: 'whole',
        beamDetail: 'high',
        lampShadows: 'high',
      },
      'medium',
    );
    expect(heavier).toMatchObject({
      maxDevicePixelRatio: 1.5,
      maxDrawingBufferPixels: 1_500_000,
      waterResolution: 128,
      waterEdges: 'cheap',
      /* No more than the level's own, however high the maker asked. */
      lightVolumeSamples: 16,
      pointShadowFaceSize: 512,
    });
  });

  it('a phone mirrors the scene in water coarsely and has a tablet’s screen drawn smaller, where a desk does neither', () => {
    expect(asked({}, 'medium')).toMatchObject({
      waterReflections: true,
      waterReflectionScale: 0.5,
      maxDrawingBufferPixels: 1_500_000,
    });
    expect(asked({}, 'high').waterReflectionScale).toBe(1);
    expect(asked({}, 'high').maxDrawingBufferPixels).toBe(
      DEFAULT_RENDER_QUALITY.maxDrawingBufferPixels,
    );
    expect(asked({ waterMirror: 'full', everywhere: true }, 'medium').waterReflectionScale).toBe(1);
  });

  it('A PHONE WALKS THROUGH ITS CLOUDS COARSELY, where that was most of its frame, and all of it is had where that is asked', () => {
    expect(cloudsFor('high')).toEqual({ resolution: 0.5, fineness: 1 });
    expect(cloudsFor('medium')).toEqual({ resolution: 0.25, fineness: 0.25 });
    expect(cloudsFor('low')).toBeNull();
    expect(cloudsFor('medium', { everywhere: true })).toEqual(cloudsFor('high'));
  });

  it('reflections of the picture are had with edges smoothed over frames, which the renderer needs', () => {
    const made = asked({ screenReflections: 'on', antialiasing: 'samples' });
    expect([made.sceneSamples, made.temporalAa]).toEqual([1, true]);
    expect(asked({ screenReflections: 'on', antialiasing: 'none' }).temporalAa).toBe(false);
  });

  it('a renderer is made ready for what a scene has in it, or what a rule gives it later', () => {
    const project = createProject('Lens');
    expect(contentsOf(project)).toMatchObject({ blur: false, focus: false, haze: false });
    const scene = project.scenes['main'];
    if (scene === undefined) throw new Error('A new game has a scene.');
    scene.world = { ...scene.world, thickness: 0.2 };
    scene.rules = [
      { when: { type: 'start' }, do: [{ type: 'set', property: 'camera.motionBlur', value: 0.5 }] },
    ];
    expect(contentsOf(project)).toMatchObject({ blur: true, focus: false, haze: true });
    expect(qualityFor('high', contentsOf(project)).globalMediumSteps).toBe(24);
    expect(qualityFor('high', { ...EVERYTHING, haze: false }).globalMediumSteps).toBe(0);
  });

  it('the choices of a setting are shown in the order they were written, and none is a whole number, which would jump it', () => {
    for (const one of PICTURE_FIELDS) {
      const values = (one.options ?? []).map((each) => each.value);
      const jumps = values.filter((value) => /^\d+$/.test(value));
      expect([one.name, jumps.length === 0 || jumps.length === values.length]).toEqual([
        one.name,
        true,
      ]);
    }
  });
});

describe('the detail a player chooses', () => {
  it('EXTRA HIGH ASKS FOR MORE THAN HIGH, AND NEVER LESS, of everything a grade decides', () => {
    const high = resolveRenderQuality(qualityFor('high', EVERYTHING));
    const extra = resolveRenderQuality(qualityFor('extra', EVERYTHING));
    const more: (keyof typeof high)[] = [
      'directionalShadowMapSize',
      'pointShadowFaceSize',
      'waterResolution',
      'globalMediumSteps',
      'shadowFilterTaps',
      'movingLampShadows',
    ];
    /* Not a beam's samples: sixty-four moved four pixels of a million by one level against High's thirty-two. */
    for (const field of more)
      expect(extra[field] as number, field).toBeGreaterThan(high[field] as number);
    for (const field of Object.keys(high) as (keyof typeof high)[]) {
      if (typeof high[field] === 'number' && !more.includes(field))
        expect(extra[field], field).toBe(high[field]);
    }
    expect(mirrorsFor('extra').most).toBeGreaterThan(mirrorsFor('high').most);
    expect(cloudsFor('extra')).toEqual(cloudsFor('high'));
  });

  it('A BUTTON STEPS THROUGH EVERY CHOICE AND ROUND AGAIN, and what was kept is read back or taken as auto', () => {
    const seen = ['auto'];
    for (let detail = nextDetail('auto'); detail !== 'auto'; detail = nextDetail(detail))
      seen.push(detail);
    expect(seen).toEqual(['auto', 'low', 'medium', 'high', 'extra']);
    expect(detailFrom('medium')).toBe('medium');
    expect(detailFrom(null)).toBe('auto');
    expect(detailFrom('ultra')).toBe('auto');
  });

  /*
   * `setQuality` moves the fields it is given and keeps the rest, so a grade that leaves a field out when it means "the
   * renderer's own" keeps the previous grade's value instead. Medium's pixel cap stayed on at High this way, for the rest
   * of a session that had once stepped down.
   */
  it('A GRADE CHANGED WHILE PLAYING IS THE GRADE A RENDERER IS MADE WITH, from every other grade, on both backends', () => {
    const settings: readonly Record<string, FieldValue>[] = [
      {},
      { pixels: '4M' },
      { sunShadows: 'off', lampShadows: 'off' },
    ];
    for (const backend of ['webgpu', 'webgl2'] as const)
      for (const said of settings)
        for (const from of GRADES)
          for (const to of GRADES) {
            const ask = (grade: (typeof GRADES)[number]) =>
              onBackend(qualityFor(grade, EVERYTHING, said), backend);
            const live = resolveRenderQuality({ ...resolveRenderQuality(ask(from)), ...ask(to) });
            expect(live, `${backend} ${JSON.stringify(said)} ${from} to ${to}`).toEqual(
              resolveRenderQuality(ask(to)),
            );
          }
  });

  it('A GRADE WITH NO MIRRORS ASKS THE RENDERER FOR NONE, so their second drawing of the world goes', () => {
    expect(resolveRenderQuality(qualityFor('low', EVERYTHING)).surfaceMirrors).toBe(false);
    expect(resolveRenderQuality(qualityFor('medium', EVERYTHING)).surfaceMirrors).toBe(true);
  });
});
