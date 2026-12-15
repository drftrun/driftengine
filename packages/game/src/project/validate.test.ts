import { expect, it } from 'vitest';
import { createProject } from './create.ts';
import { validate } from './validate.ts';

it('A KEY THAT IS ON NO KEYBOARD IS SAID, and every one a game starts with is on one', () => {
  const project = createProject('Keys');
  expect(validate(project)).toEqual([]);
  const { input } = project.game;
  input['fire'] = { kind: 'button', keys: ['MouseLeft', 'Mouse0', 'KeyF'], label: 'Fire' };
  input['move'] = { kind: 'stick', up: ['W'], down: ['KeyS', 'Numpad2', 'ArrowDown'] };
  expect(validate(project).map((one) => one.path)).toEqual([
    ['game', 'input', 'move', 'up'],
    ['game', 'input', 'fire', 'keys'],
  ]);
});

it('what each player is said to have has to be a variable, and somebody has to be who they are', () => {
  const project = createProject('Several');
  project.game.online = { players: 4, each: ['kills'] };
  expect(validate(project).map((one) => one.message)).toEqual([
    'Each player has kills, and no variable is called that.',
  ]);
  project.game.variables = { kills: 0 };
  expect(validate(project)).toEqual([]);
  for (const one of Object.values(project.scenes[project.game.start]?.entities ?? {}))
    one.tags = [];
  expect(validate(project).map((one) => one.severity)).toEqual(['error']);
});
