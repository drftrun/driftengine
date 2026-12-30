import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { TASKS } from '../tasks/index.ts';
import { namesIn, newsFor, ownFiles, readAll, replaceable } from './adopt.ts';
import { rawModels } from './raw.ts';
import { SIGNS } from './signs.ts';

const FILES: Readonly<Record<string, string>> = {
  'scripts/slides.mjs':
    "import { play } from '@driftengine/core/scripts/play.mjs';\n/* Whether a foot slides while it stands on the ground, at every pose. */\n",
  'scripts/wait.mjs':
    "import { play } from '@driftengine/core/scripts/play.mjs';\n// The longest time without a picture: every hitch, in ms.\n",
  'tools/stage/bake.py':
    '"""The light a room stands in: what the sun gives after its first bounce."""\nimport bpy\nbpy.ops.object.bake(type="DIFFUSE")\n',
  /* It says "slide" and "foot" too, and is a jacket all the same. */
  'tools/body/jacket.py':
    '"""\nA jacket cut for whoever wears it: sleeves, a collar, and folds where the cloth is pressed.\n"""\nimport bpy\n# let the sleeve slide a foot along the joint\n',
  'tools/crate.py':
    '#!/usr/bin/env python3\n# A crate and what stands on the floor beside it, built out of planks: each piece a box.\nimport bpy\nbpy.ops.mesh.primitive_cube_add()\n',
  'src/save.ts':
    "/** The save: progress is kept in the browser. */\nimport { defaultStore } from '@driftengine/core';\nconst version = 3;\ndefaultStore().read('x'); localStorage.length;",
  'src/score.ts':
    '/** Points for whoever has won. */\nexport const points = (seed: number) => seed * 2;',
  'node_modules/x/tools/bake.py': '"""The light of the sun"""\nimport bpy\nbpy.ops.object.bake()',
  'src/save.test.ts': '/** Saves of progress */ localStorage; version;',
};

it('SAYS WHAT OF A PROJECT THE ENGINE DOES, each file once, and nothing of what is not its own', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'adopt-'));
  for (const [name, text] of Object.entries(FILES)) {
    mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    writeFileSync(path.join(root, name), text);
  }
  const found = replaceable(readAll(root, ownFiles(root)));
  const told = Object.fromEntries(
    found.map(({ use, files }) => [use.split(',')[0], files.map(({ file }) => file)]),
  );
  expect(told).toEqual({
    'driftengine watch': ['scripts/slides.mjs'],
    'driftengine measure': ['scripts/wait.mjs'],
    'driftengine light': ['tools/stage/bake.py'],
    'the clothes of driftengine person': ['tools/body/jacket.py'],
    'driftengine model': ['tools/crate.py'],
    SaveSlots: ['src/save.ts'],
  });
  mkdirSync(path.join(root, 'public/models'), { recursive: true });
  for (const name of ['boat.glb', 'gull.glb', 'gull.drft'])
    writeFileSync(path.join(root, 'public/models', name), '12345');
  expect(rawModels(root)).toEqual({ files: ['public/models/boat.glb'], bytes: 5 });
});

it('OF A CHANGELOG ONLY WHAT THIS GAME USES, after the version it had and up to the one it has', () => {
  const entry = (text: string) => ({ kind: 'fixed', text, short: `${text.slice(0, 12)}…` });
  const changelog = [
    {
      version: '4.10.0',
      entries: [
        entry('`solveTwoBone` bends'),
        entry('`WaterSurface` is wet'),
        entry('The word pose is no name'),
      ],
    },
    { version: '4.9.0', entries: [entry('`renderer.drawInstanced(mesh)` draws')] },
    { version: '4.2.0', entries: [entry('`solveTwoBone` came')] },
    { version: '4.11.0', entries: [entry('`solveTwoBone` to come')] },
  ];
  const names = namesIn([
    "import { solveTwoBone, type Pose } from '@driftengine/animation';\nrenderer.drawInstanced(a);",
    'const WaterSurface = 1; // no import of the engine',
  ]);
  expect(
    newsFor(changelog, names, '4.2.0', '4.10.0').map(({ version, names: of }) => [version, ...of]),
  ).toEqual([
    ['4.10.0', 'solveTwoBone'],
    ['4.9.0', 'drawInstanced'],
  ]);
});

it('EVERY COMMAND IT NAMES IS THERE', () => {
  const tasks = new Set(TASKS.map(({ name }) => name));
  for (const { use, compare } of SIGNS)
    for (const [, name = ''] of `${use} ${compare}`.matchAll(/driftengine ([a-z][a-z-]*)/g))
      expect(tasks, `${use} | ${compare}`).toContain(name);
});

it('KNOWS WHAT GAMES WRITE FOR THEMSELVES, by what each file says and does, and leaves alone one that only has the words', () => {
  const files: Readonly<Record<string, string>> = {
    'src/talk/subtitles.ts':
      '/** Subtitles: who speaks and what they say, a line at a time, for as long as its voice. */\nexport const wrap = (line: string, speaker: string) => line.split(" ");\nconst duration = 3;',
    'src/audio/songs.ts':
      '/** The music: one song fades out while the next fades in, and loops where the tune begins. */\nconst gain = context.createGain(); gain.gain.linearRampToValueAtTime(0, 2); new Audio(url);',
    'src/ui/pauseMenu.ts':
      '/** The pause menu: resume, settings with sliders, keys to rebind, and the credits. */\nlet focused = 0; if (key === "ArrowDown") focused += 1;',
    'src/ui/buttonPrompts.ts':
      '/** Which button to show for an action: a key, or the glyph of the pad somebody holds. */\nconst glyph = pad.id.includes("Xbox") ? "A" : "Cross"; navigator.getGamepads();',
    'src/world/bulletHoles.ts':
      '/** Decals: bullet holes, scorch marks and footprints, a pool of so many. */\nrenderer.drawDecal(mesh, model); const oldest = pool[0];',
    'src/world/chips.ts':
      '/** Debris: shells and chips of stone that fall, bounce and lie. */\nconst gravity = 9.8; velocity.y -= gravity * dt; if (y < floor) velocity.y *= -0.4;',
    'src/graphics/autoQuality.ts':
      '/** Quality that goes down when the frame rate does, and up again: presets low, medium, high. */\nrenderer.setQuality(PRESETS[level]); const fps = 1 / average;',
    'src/world/lift.ts':
      '/** Lifts and sliding doors: they carry who stands on them and stop when somebody is in the way. */\nworld.setPosition(body, x, y, z); if (rider) rider.y += dy;',
    /* The words, and not the thing. */
    'src/rules/shop.ts':
      '/** What the shop sells: a song, a menu for the evening, a lift home. */\nexport const prices = { song: 3 };',
    'src/world/town.ts':
      '/** The town: its doors, its lamps and who lives there. */\nexport const houses = 12;',
  };
  const found = replaceable(Object.entries(files).map(([file, text]) => ({ file, text })));
  const told = Object.fromEntries(
    found.flatMap(({ use, files: own }) => own.map(({ file }) => [file, use.split(/[ ,]/)[0]])),
  );
  expect(told).toEqual({
    'src/talk/subtitles.ts': 'Dialogue',
    'src/audio/songs.ts': 'Music',
    'src/ui/pauseMenu.ts': 'Menu',
    'src/ui/buttonPrompts.ts': 'PromptFinder',
    'src/world/bulletHoles.ts': 'Marks',
    'src/world/chips.ts': 'Debris',
    'src/graphics/autoQuality.ts': 'AutoLevel',
    'src/world/lift.ts': 'DrivenPart',
  });
});
