import { expect, it } from 'vitest';
import { completeProject, createProject } from '../project/create.ts';
import type { GamePlayerOptions } from '../player.ts';
import type { GameCode } from './contract.ts';
import { openGame } from './page.ts';

/** A page with as much of a document as a program is given. */
function options(code: GameCode, said: string[]): GamePlayerOptions {
  const element = (): object => ({
    style: {},
    append: () => 0,
    after: () => 0,
    focus: () => 0,
    remove: () => 0,
  });
  const canvas = { ...element(), ownerDocument: { createElement: element } };
  return {
    canvas: canvas as unknown as HTMLCanvasElement,
    project: completeProject(createProject('Program')),
    assets: { read: () => Promise.resolve(null) },
    code,
    log: ({ text }) => said.push(text),
  };
}

it('A PROGRAM THAT COULD NOT BEGIN SAYS WHY to whoever opened it, and not only to the console', async () => {
  const said: string[] = [];
  const broken = async (): Promise<never> => {
    throw new Error('this phone has no room for the hall');
  };
  const opened = await openGame(options({ run: broken }, said));
  expect(opened.wrong).toContain('this phone has no room for the hall');
  expect(said).toHaveLength(1);
  const well = await openGame(options({ run: () => undefined }, said));
  expect(well.wrong).toBeNull();
});
