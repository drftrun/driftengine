/** What the guide tells an agent to write, checked by the compiler against the engine's own source, and run. */
import { readFileSync, readdirSync } from 'node:fs';
import {
  DRAWN_CODE,
  FIRST_CODE,
  PAGE_CODE,
  Play,
  SCREEN_CODE,
  bundleCode,
  createProject,
  hostFor,
  loadCode,
  useOwnKinds,
  NO_INPUT,
} from '@driftengine/game';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';
import { ENGINE } from './engine.ts';
import { CodeService } from './service.ts';

const ROOT = new URL('../../../../', import.meta.url).pathname;
const walk = (folder: string, prefix = ''): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((one) =>
    one.isDirectory()
      ? walk(`${folder}/${one.name}`, `${prefix}${one.name}/`)
      : [`${prefix}${one.name}`],
  );

/** The engine as its source, which is what the declarations are made of. */
function engine(): Record<string, string> {
  const files: Record<string, string> = {};
  const lib = `${ROOT}editor/node_modules/typescript/lib`;
  for (const path of readdirSync(lib))
    if (/^lib\..*\.d\.ts$/.test(path))
      files[`/lib/${path}`] = readFileSync(`${lib}/${path}`, 'utf8');
  for (const name of readdirSync(`${ROOT}packages`)) {
    const at = `${ROOT}packages/${name}`;
    for (const path of walk(`${at}/src`))
      if (path.endsWith('.ts') && !path.endsWith('.test.ts'))
        files[`/node_modules/@driftengine/${name}/${path}`] = readFileSync(
          `${at}/src/${path}`,
          'utf8',
        );
    files[`/node_modules/@driftengine/${name}/package.json`] = JSON.stringify({
      name: `@driftengine/${name}`,
      exports: { '.': { types: './index.ts' }, './player': { types: './playerEntry.ts' } },
    });
  }
  const matrix = `${ROOT}node_modules/gl-matrix/index.d.ts`;
  files['/node_modules/gl-matrix/index.d.ts'] = readFileSync(matrix, 'utf8');
  files['/node_modules/gl-matrix/package.json'] = '{ "name": "gl-matrix", "types": "index.d.ts" }';
  return files;
}

/** Every call the guide names in its words and shows in no example. */
const SAID = `import { defineCode } from '@driftengine/game';
export default defineCode({
  scene: (play) => ({
    enter: (thing) => thing.remember('mine', () => ({ met: 0 })),
    leave: (thing) => void thing.tags.has('enemy'),
    hear: (event) => void (event.type === 'message' && event.message === 'opened'),
    before: () => undefined,
    after: () => undefined,
    end: () => undefined,
    step: () => {
      const [door, player] = [play.find('door'), play.firstTagged('player')];
      const [right, up] = play.input.sticks['move'] ?? [0, 0];
      if (door === undefined || player === undefined || !play.input.held.has('jump')) return;
      play.teleport(player, right, up + play.input.look[0], player.z);
      play.make('coin', 0, 0, 0, play.chance() * 360);
      if (play.input.pressed.has('use')) play.destroy(door);
      play.setHidden(door, true);
      play.write(door, 'light.strength', Number(play.read(door, 'light.strength')) + 1);
      play.setWorld('hour', 20);
      play.setVariable('score', play.number('score') + play.variables.size + play.tagged('enemy').length);
      const other = play.solids.ownerOf(player.body);
      play.rules.emit({ type: 'message', message: 'opened', who: other ?? door });
      play.cue({ kind: 'sound', file: null, built: 'click', volume: 0.5, at: null });
      play.cue({ kind: 'burst', look: 'sparks', amount: 10, at: [0, 1, 0] });
      play.cue({ kind: 'shake', strength: 0.2, seconds: 0.2 });
      play.cue({ kind: 'say', text: 'Hello', who: '', seconds: 2 });
      play.end(true, 'You made it', null);
      void [play.solids.world.gravityY, player.text('person', 'hair'), player.on('body', 'moves'), player.triple('shape', 'size')];
    },
  }),
  view: ({ view, canvas, assets, renderer }) => ({
    update: () => {
      view.camera.position[1] = 3;
      [view.camera.yaw, view.camera.pitch, view.camera.fovYDeg] = [0, 0, canvas.width > 800 ? 60 : 75];
      void assets.read('assets/map.bin');
    },
    draw: (eye) => void eye.yaw,
    blended: () => void renderer.backend,
    over: () => undefined,
  }),
});
`;

describe('the guide to a game’s own code', () => {
  let service: CodeService;
  beforeAll(() => {
    service = new CodeService(engine());
  }, 60_000);

  it.each([
    ['the first file', FIRST_CODE],
    ['what draws', DRAWN_CODE],
    ['a screen of its own', SCREEN_CODE],
    ['a page of its own', PAGE_CODE],
    ['every call it names', SAID],
  ])(
    'SHOWS %s AS THE ENGINE IS NOW',
    (_, code) => {
      service.update({ 'code/main.ts': code });
      expect(service.problems().map((one) => `${one.line}:${one.column} ${one.message}`)).toEqual(
        [],
      );
    },
    60_000,
  );

  it('starts from a component that moves what has it', async () => {
    const { bundle } = bundleCode(ts, { 'code/main.ts': FIRST_CODE });
    if (bundle === null) throw new Error('it was not made');
    const code = await loadCode(bundle, ENGINE);
    useOwnKinds(code.components ?? []);
    const project = createProject('Bobbing');
    const scene = project.scenes[project.game.start];
    if (scene === undefined) throw new Error('there is no scene');
    scene.entities = {
      buoy: { name: 'Buoy', position: [0, 3, 0], components: { shape: {}, bob: {} } },
    };
    const said: string[] = [];
    const play = new Play({
      project,
      scene: project.game.start,
      scripts: hostFor({ scripts: [], code, say: (text) => said.push(text) }),
    });
    for (let i = 0; i < 30; i += 1) play.step(NO_INPUT);
    expect(said).toEqual([]);
    expect(play.find('buoy')?.y).toBeCloseTo(3.5, 3);
    useOwnKinds([]);
  });

  it('answers what the engine has by name and by a few words', () => {
    service.update({ 'code/main.ts': FIRST_CODE });
    expect(service.lookUp('MeshBuilder')).toMatch(/class MeshBuilder[\s\S]*addBox/);
    expect(service.lookUp('MeshBuilder')).not.toMatch(/private/);
    expect(service.lookUp('RendererApi')).toMatch(/\n {2}drawMesh: /);
    expect(service.lookUp('RendererApi.registerPass')).toMatch(/registerPass\(/);
    expect(service.lookUp('navmesh path')).toMatch(/@driftengine\/nav/);
    expect(service.lookUp('zzqq')).toMatch(/Nothing exported/);
  });
});
