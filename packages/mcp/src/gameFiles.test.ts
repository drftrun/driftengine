/** A game made of files in a folder, checked and played the way an agent in a terminal would. */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import * as game from '@driftengine/game';
import { gameFileTools } from './gameFiles.ts';
import type { CodeLoader, GameModule } from './gameFiles.ts';
import { Project } from './project.ts';
import { refusalOf } from './protocol.ts';
import type { Tool } from './protocol.ts';

let root: string;
const write = (file: string, text: string): void => {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  writeFileSync(path.join(root, file), text);
};

beforeAll(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), 'mcp-game-')));
  const project = game.createProject('Files');
  const scene = project.scenes['main'];
  if (scene !== undefined)
    scene.entities['coin'] = {
      name: 'Coin',
      position: [0, 0.6, -5],
      components: { shape: {}, pickup: {} },
      rules: [{ when: { type: 'touch' }, do: [{ type: 'win', text: 'Got it' }] }],
    };
  for (const [file, text] of game.toFiles(project)) write(file, text);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

let code: CodeLoader = () => Promise.reject(new Error('this game has no code'));
const tools = (): Tool[] =>
  gameFileTools(
    new Project(root),
    () => Promise.resolve(game as unknown as GameModule),
    (file) => code(file),
  );
/* Asked as a client asks, so that what the server would refuse is refused here. */
const call = async (name: string, input: Record<string, unknown> = {}) => {
  const schema = tools().find((one) => one.name === name)?.inputSchema;
  if (schema !== undefined) expect(refusalOf(input, schema, 'arguments')).toBeNull();
  const said = await tools()
    .find((one) => one.name === name)
    ?.run(input, { signal: new AbortController().signal } as never);
  const [first] = said?.content ?? [];
  return { text: first?.type === 'text' ? first.text : '', failed: said?.isError === true };
};

describe('a game made of files', () => {
  it('has its two tools only where there is one', () => {
    expect(tools().map((one) => one.name)).toEqual(['check_game', 'try_game']);
    expect(gameFileTools(new Project(tmpdir()))).toEqual([]);
  });

  it('IS PLAYED TO ITS END with inputs somebody wrote', async () => {
    const run = await call('try_game', { seconds: 5, inputs: [{ at: 0, for: 5, go_to: 'coin' }] });
    expect(run.text).toContain('WON');
    expect(run.text).toContain('Got it');
    const walked = await call('try_game', {
      seconds: 5,
      inputs: [{ at: 0, for: 5, stick: { move: [0, 1] } }],
    });
    expect(walked.text).toContain('WON');
    const there = await call('try_game', {
      seconds: 5,
      inputs: [{ at: 0, for: 5, go_to: '0,0,-5' }],
    });
    expect(there.text).toContain('WON');
    expect((await call('try_game', { seconds: 1, scene: 'cellar' })).failed).toBe(true);
  });

  it('RUNS THE CODE IT HAS OF ITS OWN, and knows the components that makes', async () => {
    const rises = game.component('rises', { fields: { speed: game.field.number(1) } });
    write('code/main.ts', 'export default {};');
    write(
      'scenes/air.json',
      '{ "entities": { "kite": { "name": "Kite", "components": { "rises": { "speed": 2 } } } } }',
    );
    code = (file) =>
      Promise.resolve(
        game.defineCode({
          components: file === 'code/main.ts' ? [rises] : [],
          scene: (play) => ({
            step: (dt) => {
              for (const one of play.having('rises'))
                play.teleport(one, one.x, one.y + one.number('rises', 'speed') * dt, one.z);
              if (play.tick === 30) throw new Error('the string broke');
            },
          }),
        }) as never,
      );
    expect((await call('check_game')).failed).toBe(false);
    const run = await call('try_game', { scene: 'air', seconds: 2, watch: ['kite'] });
    expect(run.text).toContain('[0, 1, 0]');
    expect(run.text).toContain('scene.step Error: the string broke');
    code = () => Promise.reject(new Error('Unexpected token'));
    const said = await call('check_game');
    expect(said.failed).toBe(true);
    expect(said.text).toContain('code/main.ts Unexpected token');
    for (const file of ['code/main.ts', 'scenes/air.json']) rmSync(path.join(root, file));
  });

  it('SAYS WHAT IS WRONG IN WHICH FILE', async () => {
    expect(await call('check_game')).toEqual({
      text: 'Nothing is wrong that can be seen without playing it.',
      failed: false,
    });
    write('scripts/bad.drs', 'component Bad {\n    speed: nonsense\n}\n');
    write(
      'scenes/two.json',
      '{ "entities": { "a": { "components": { "light": { "strength": "much" } } } } }',
    );
    const said = await call('check_game');
    expect(said.failed).toBe(true);
    expect(said.text).toContain('scripts/bad.drs:2');
    expect(said.text).toContain('scenes/two/entities/a/components/light/strength');
    write('scenes/two.json', '{ "entities": [] }');
    expect((await call('check_game')).text).toContain('scenes.two.entities has to be an object');
  });
});
