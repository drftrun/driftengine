import { expect, it } from 'vitest';

import { createProject } from '../project/create.ts';
import { fromFiles, toFiles } from '../project/files.ts';

it('WHERE THE NODES OF A SCRIPT STAND IS KEPT BESIDE IT, and of a script that is not there it is not', () => {
  const project = createProject('Drawn');
  project.scripts = { 'scripts/house/door.drs': 'component Door {\n    x: f32 = 1\n}\n' };
  const notes = {
    at: { '1/0t.0': [40, 80] as const },
    loose: [{ id: 1, kind: 'value' as const, source: '1 + 2' }],
  };
  project.drawings = {
    'scripts/house/door.drs': notes,
    'scripts/gone.drs': notes,
    'scripts/house/plain.drs': { at: {}, loose: [] },
    'shaders/rim.glsl': notes,
  };
  project.shaders = { 'shaders/rim.glsl': 'void surface(inout Surface s) {}\n' };
  const files = toFiles(project);
  expect([...files.keys()].filter((path) => path.startsWith('scripts/'))).toEqual([
    'scripts/house/door.drs',
    'scripts/house/door.drawing.json',
  ]);
  const { project: read, problems } = fromFiles(
    files.keys(),
    (path) => files.get(path),
    () => 0,
  );
  expect(problems).toEqual([]);
  /* And a shader's beside the shader. */
  expect(files.has('shaders/rim.drawing.json')).toBe(true);
  expect(read.drawings).toEqual({ 'scripts/house/door.drs': notes, 'shaders/rim.glsl': notes });
  expect(read.shaders).toEqual(project.shaders);
  expect(read.scripts).toEqual(project.scripts);
});
