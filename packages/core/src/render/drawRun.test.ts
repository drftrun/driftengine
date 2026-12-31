import { mat4 } from 'gl-matrix';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RUN_WORTH, createRunLead, packRunInstance, runsShare } from './drawRun.ts';
import { INSTANCE_FLOATS, createMeshInstances, packInstances } from './instances.ts';

describe('one draw as an instance', () => {
  it('IS PACKED AS A BATCH PACKS ONE, number for number', () => {
    const model = mat4.fromRotationTranslation(
      mat4.create(),
      [0, 0.6, 0, 0.8],
      [3, -4, 5],
    ) as Float32Array;
    const tint = [0.25, 0.5, 0.75];
    const batch = createMeshInstances(1);
    batch.models.set(model);
    batch.tints.set(tint);
    batch.count = 1;
    const expected = new Float32Array(INSTANCE_FLOATS);
    packInstances(batch, expected);

    const out = new Float32Array(INSTANCE_FLOATS);
    expect(packRunInstance(out, 0, model, tint)).toBe(true);
    expect([...out]).toEqual([...expected]);
    /* And with no tint it is the mesh's own colours. */
    packRunInstance(out, 0, model, null);
    expect([...out.slice(16)]).toEqual([1, 1, 1, 1]);
  });

  it('is refused where the placement is not affine, whose bottom row it would lose', () => {
    const out = createRunLead();
    const projective = mat4.perspective(mat4.create(), 1, 1, 0.1, 10) as Float32Array;
    expect(packRunInstance(out, 0, projective, null)).toBe(false);
    expect(out.length).toBe(RUN_WORTH * INSTANCE_FLOATS);
  });

  it('is not one for a shading model that reads the draw itself', () => {
    expect([null, 'hair', 'anisotropic'].map(runsShare)).toEqual([true, true, true]);
    expect(['eye', 'skin', 'lightmap'].map(runsShare)).toEqual([false, false, false]);
  });
});

/**
 * WebGL2 holds a run's draws back, so anything else asked of the renderer has to make them first. One
 * method that forgets draws the run under the next thing's state, which is a wrong picture with no
 * error and nothing near it to blame.
 */
describe('the draws WebGL2 holds back', () => {
  const source = readFileSync(new URL('./backend/webgl2/renderer.ts', import.meta.url), 'utf8');
  const body = source.slice(source.indexOf('export class WebGL2Renderer'));
  /** What answers a question, touches nothing a draw reads, or is the draw that is held. */
  const QUIET = new Set([
    'drawMesh',
    'visible',
    'occluded',
    'occludedBox',
    'pickAt',
    'registerPickable',
    'updatePickable',
    'unregisterPickable',
    'onContextLost',
    'onContextRestored',
    'onOutOfMemory',
    'onPictureLost',
    'checkPictures',
    'heldBytes',
    'textWidth',
    'snapTextCellSize',
    'compiledSinceReady',
  ]);

  it('ARE MADE BY EVERY PUBLIC METHOD BEFORE IT DOES ANYTHING ELSE', () => {
    /* A method of the class: two spaces in, a name, its parameters, and a body opened by the line
       that closes them. Private ones are reached through a public one, which has made them already. */
    const methods = [
      ...body.matchAll(
        /^ {2}(?!private |constructor|get |set |static |readonly )(?:async )?([a-zA-Z]\w*)(?:<[^>]*>)?\(/gm,
      ),
    ];
    expect(methods.length, 'the methods found, so an empty scan cannot pass').toBeGreaterThan(150);
    const silent: string[] = [];
    for (const method of methods) {
      const name = method[1] ?? '';
      if (QUIET.has(name)) continue;
      const from = method.index;
      /* The body opens on the line that names it, or on the one that closes its parameters, which may be an object taken apart. */
      const opened = /^[^\n]*[^(]\{\n|\n {2}[})][^\n]*\{\n/.exec(body.slice(from));
      const at = from + (opened?.index ?? 0) + (opened?.[0].length ?? 0);
      const first = body.slice(at).split('\n')[0]?.trim();
      /* The light volume releases the meshes and keeps the half-size volumes held, which only it may. */
      const released =
        first === 'this.releaseRun();' ||
        (name === 'drawLightVolume' && first === 'this.releaseRun(true);');
      if (!released) silent.push(`${name}: ${first ?? 'nothing'}`);
    }
    expect(silent).toEqual([]);
  });
});
