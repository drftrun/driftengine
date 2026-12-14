import { expect, it } from 'vitest';
import { createProject } from './create.ts';
import { validate } from './validate.ts';
import { compareVersions, isVersion, nextVersion } from './version.ts';

it('a version is three numbers, and is counted by them and not by its letters', () => {
  expect(['1.0.0', '0.12.3', '10.2.30'].every(isVersion)).toBe(true);
  expect(['1.0', 'v1.0.0', '1.0.0-beta', '', '1..0'].some(isVersion)).toBe(false);
  /* As words 1.10.0 comes before 1.9.0. */
  expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0);
  expect(compareVersions('1.9.9', '2.0.0')).toBeLessThan(0);
  expect(compareVersions('1.2.3', '1.2.3')).toBe(0);
  expect(nextVersion('1.4.9')).toBe('1.4.10');
});

it('a game whose version is not one is told, and a new game starts at 1.0.0', () => {
  const project = createProject('Boats');
  expect(project.game.version).toBe('1.0.0');
  expect(validate(project)).toEqual([]);
  project.game.version = 'the second one';
  expect(validate(project).map((one) => one.path.join('.'))).toEqual(['game.version']);
});
