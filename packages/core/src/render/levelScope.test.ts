import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { GIVEN_BACK_BY, openScope } from './levelScope.ts';

function fake() {
  const said: string[] = [];
  let next = 0;
  const makes = (what: string) => (): { name: string } => ({ name: `${what}${(next += 1)}` });
  const gives =
    (what: string) =>
    (one?: { name: string }): void =>
      void said.push(`${what} ${one?.name ?? ''}`.trim());
  const renderer = {
    exposure: 1,
    createMesh: makes('mesh'),
    createInstanced: makes('batch'),
    createSurfaceTexture: makes('picture'),
    createMeshIncremental: () => ({ mesh: { name: 'slow' }, upload: null }),
    createCaustics: () => null,
    createLightField: () => undefined,
    disposeMesh: gives('mesh'),
    disposeInstanced: gives('batch'),
    disposeSurfaceTexture: gives('picture'),
    disposeLightField: gives('light'),
    drawMesh(this: unknown): boolean {
      return this === renderer;
    },
  };
  return { renderer, said };
}

test('EVERYTHING A LEVEL MADE IS LET GO OF IN ONE CALL, the last first, and nothing of anybody else’s', () => {
  const { renderer, said } = fake();
  renderer.createMesh();
  const level = openScope(renderer);
  const mesh = level.renderer.createMesh();
  level.renderer.createInstanced();
  level.renderer.createMeshIncremental();
  level.renderer.createLightField();
  level.keep(() => said.push('sound'));
  expect(level.count).toBe(5);
  level.renderer.createCaustics();
  expect(level.count).toBe(5);
  level.dispose();
  expect(said).toEqual(['sound', 'light', 'mesh slow', 'batch batch3', `mesh ${mesh.name}`]);
  level.dispose();
  expect([said.length, level.count]).toEqual([5, 0]);
});

test('what was let go of before is not let go of again, by the game or by a loader that is kept', () => {
  const { renderer, said } = fake();
  const level = openScope(renderer);
  const [a, b] = [level.renderer.createMesh(), level.renderer.createMesh()];
  level.renderer.disposeMesh(a as never);
  level.keep({ dispose: () => level.renderer.disposeMesh(b as never) });
  level.dispose();
  expect(said).toEqual(['mesh mesh1', 'mesh mesh2']);
});

test('A PASS AND A THING TO PICK HAVE THE SAME NUMBER and are two things', () => {
  const said: string[] = [];
  const renderer = {
    registerPass: () => 0,
    registerPickable: () => 0,
    unregisterPass: (n: number) => void said.push(`pass ${n}`),
    unregisterPickable: (n: number) => void said.push(`pickable ${n}`),
  };
  const level = openScope(renderer);
  level.renderer.registerPass();
  level.renderer.registerPickable();
  expect(level.count).toBe(2);
  level.renderer.unregisterPass(0);
  level.dispose();
  expect(said).toEqual(['pass 0', 'pickable 0']);
});

test('one that cannot be let go of does not keep the others, and is not kept quiet', () => {
  const { renderer, said } = fake();
  const level = openScope(renderer);
  level.renderer.createMesh();
  level.keep(() => {
    throw new Error('no');
  });
  level.renderer.createSurfaceTexture();
  expect(() => level.dispose()).toThrow('no');
  expect(said).toEqual(['picture picture2', 'mesh mesh1']);
});

test('it is the renderer in everything else: its own `this`, what is read and what is set', () => {
  const { renderer } = fake();
  const { renderer: scoped } = openScope(renderer);
  expect(scoped.drawMesh()).toBe(true);
  scoped.exposure = 2;
  expect([renderer.exposure, scoped.exposure]).toEqual([2, 2]);
});

test('NOTHING A RENDERER CAN MAKE IS MISSING, on either backend', () => {
  for (const backend of ['webgl2', 'webgpu']) {
    const source = readFileSync(
      new URL(`./backend/${backend}/renderer.ts`, import.meta.url),
      'utf8',
    );
    const verbs = [...source.matchAll(/^ {2}(?:async )?((?:create|register)[A-Z]\w*)\(/gm)].map(
      ([, name]) => name as string,
    );
    expect(verbs.length).toBeGreaterThan(20);
    expect(verbs.filter((name) => !(name in GIVEN_BACK_BY))).toEqual([]);
    for (const back of Object.values(GIVEN_BACK_BY))
      expect(source, back).toMatch(new RegExp(`^ {2}${back}\\(`, 'm'));
  }
});
