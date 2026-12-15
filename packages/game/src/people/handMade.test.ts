import { createPose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import { fromFiles, toFiles } from '../project/files.ts';
import { shaped } from '../project/shape.ts';
import type { AnimationData } from '../project/types.ts';
import { validate } from '../project/validate.ts';
import { renamePart } from '../edit/operations.ts';
import { applyEdits } from '../edit/edits.ts';
import { momentIn, morphAt, morphsSaid, noTurns, poseBones, turnsAt } from './handMade.ts';

const s = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const c = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

const wave: AnimationData = {
  name: 'Wave',
  length: 2,
  loop: true,
  skeleton: 'person',
  bones: {
    head: {
      turn: [
        { at: 0, value: [0, 0, 0], ease: 'in' },
        { at: 1, value: [0, 90, 0] },
        { at: 1.5, value: [0, 90, 0] },
      ],
    },
    neck: {
      turn: [
        { at: 0, value: [0, 0, 0] },
        { at: 1, value: [0, 90, 0] },
      ],
    },
    hips: {
      move: [
        { at: 0, value: [0, 0, 0] },
        { at: 1, value: [0, 1, 0] },
      ],
    },
  },
};

describe('an animation made by hand', () => {
  it('TURNS A BONE THE SHORT WAY BETWEEN TWO KEYS, eased as the first of them says', () => {
    const turns = noTurns(4);
    const move: [number, number, number] = [0, 0, 0];
    turnsAt(wave, 0.5, ['neck', 'head', 'spine', 'hips'], turns, move);
    /* Half of 90 degrees about y is 45, half of which is the angle in the quaternion; eased in, half the time is a quarter. */
    const [neck, head, spine] = turns;
    expect(neck?.map((v) => Number(v.toFixed(6)))).toEqual([
      0,
      Number(s(22.5).toFixed(6)),
      0,
      Number(c(22.5).toFixed(6)),
    ]);
    expect(head?.[1]).toBeCloseTo(s(11.25), 5);
    expect(head?.[3]).toBeCloseTo(c(11.25), 5);
    expect(spine).toEqual([0, 0, 0, 1]);
    expect(move).toEqual([0, 0.5, 0]);
  });

  it('GOES ROUND AGAIN WHERE IT LOOPS AND HOLDS ITS END WHERE IT DOES NOT', () => {
    expect(momentIn(wave, 2.5)).toBeCloseTo(0.5, 9);
    expect(momentIn({ ...wave, loop: false }, 3)).toBe(2);
    const turns = noTurns(1);
    turnsAt({ ...wave, loop: false }, 7, ['head'], turns, [0, 0, 0]);
    expect(turns[0]?.[1]).toBeCloseTo(s(45), 5);
  });

  it('TURNS A MODEL’S BONE FROM HOW IT WAS BOUND, and leaves the others as they rest', () => {
    const rest = createPose(2);
    /* The first bone rests turned 90 degrees about x; a key turns it 90 about y on top of that, from its own frame. */
    rest.rotation.set([s(45), 0, 0, c(45)], 0);
    rest.translation.set([0, 1, 0, 0, 0.5, 0]);
    const out = createPose(2);
    poseBones(
      {
        name: 'Turn',
        length: 1,
        skeleton: 'assets/robot.glb',
        bones: { arm: { turn: [{ at: 0, value: [0, 90, 0] }] } },
      },
      0,
      ['arm', 'hand'],
      rest,
      out,
    );
    /* (sin45, 0, 0, cos45) times (0, sin45, 0, cos45) is (1/2, 1/2, 1/2, 1/2). */
    expect([...out.rotation.subarray(0, 4)].map((v) => Number(v.toFixed(6)))).toEqual([
      0.5, 0.5, 0.5, 0.5,
    ]);
    expect([...out.rotation.subarray(4, 8)]).toEqual([0, 0, 0, 1]);
    expect([...out.translation]).toEqual([0, 1, 0, 0, 0.5, 0]);
  });

  it('IS A FILE OF THE GAME: read back as written, refused where it is not one, and its mistakes said', () => {
    const project = createProject('Hands');
    project.animations['wave'] = wave;
    project.animations['odd'] = {
      name: 'Odd',
      length: 1,
      skeleton: 'person',
      bones: { tail: { turn: [{ at: 3, value: [0, 0, 0] }] } },
    };
    const files = toFiles(project);
    expect(JSON.parse(files.get('animations/wave.json') ?? '')).toEqual(wave);
    const back = fromFiles(
      [...files.keys()],
      (path) => files.get(path) ?? '',
      () => 0,
    );
    expect(back.project.animations['wave']).toEqual(wave);
    const refused = shaped({
      ...project,
      animations: {
        bad: { ...wave, bones: { head: { turn: [{ at: 0, value: [0, 0, 0], ease: 'fast' }] } } },
      },
    });
    expect('why' in refused ? refused.why : '').toMatch(
      /animations\.bad\.bones\.head\.turn\.0\.ease/,
    );
    const said = validate(project).map((one) => one.message);
    expect(said).toContain('A person has no bone called tail, so its keys do nothing.');
    expect(said).toContain('A key of tail at 3 s is outside the 1 s it lasts.');
  });

  it('IS FOLLOWED BY WHOEVER DOES IT when it is called something else', () => {
    const project = createProject('Hands');
    project.animations['wave'] = wave;
    const main = project.scenes['main'];
    if (main === undefined) throw new Error('no scene');
    main.entities['who'] = { name: 'Who', components: { person: { motion: 'wave' } } };
    const made = renamePart(project, 'animations', 'wave', 'Big wave');
    if (made === null) throw new Error('not renamed');
    const after = applyEdits(project, made.edits).project;
    expect(Object.keys(after.animations)).toEqual(['big-wave']);
    expect(after.scenes['main']?.entities['who']?.components?.['person']?.['motion']).toBe(
      'big-wave',
    );
  });
});

describe('a game kept before animations and shaders were', () => {
  it('IS PLAYED AS ONE WITH NONE OF THEM, and not refused', async () => {
    const { completeProject } = await import('../project/create.ts');
    const { Play } = await import('../runtime/play.ts');
    const { animations: _a, shaders: _s, ...old } = createProject('Old');
    const kept = old as unknown as ReturnType<typeof createProject>;
    expect(completeProject(kept).animations).toEqual({});
    expect(completeProject(kept).shaders).toEqual({});
    const play = new Play({ project: kept, scene: 'main' });
    play.step({
      sticks: {},
      held: new Set(),
      pressed: new Set(),
      look: [0, 0],
      clicked: [],
      said: [],
    });
    expect(play.project.animations).toEqual({});
  });
});

describe('an animation made from a motion', () => {
  it('IS THE MOTION AS KEYS: read at any moment it turns each bone as the motion is drawn', async () => {
    const { animationOfMotion } = await import('./handMade.ts');
    const { MOTIONS, sampleMotion } = await import('./motions.ts');
    const { CHANNELS, applyRow, createPlaced } = await import('./posture.ts');
    const { JOINTS, makeRig } = await import('./rig.ts');
    const made = animationOfMotion('walk', 'My walk');
    if (made === null) throw new Error('no walk');
    expect([made.length, made.loop]).toEqual([MOTIONS.walk.seconds, true]);
    const row = new Float32Array(CHANNELS);
    const t = MOTIONS.walk.seconds * 0.37;
    sampleMotion(MOTIONS.walk, t, row);
    /* As it is drawn: the feet kept on the ground, which bends the legs. */
    const drawn = createPlaced(createPose(JOINTS.length));
    applyRow(
      makeRig({ height: 1.75, shoulders: 1, hips: 1, legs: 1, arms: 1, head: 1 }),
      row,
      drawn,
    );
    const theirs = JOINTS.map((_, j) => [...drawn.pose.rotation.subarray(j * 4, j * 4 + 4)]);
    const ours = noTurns(JOINTS.length);
    turnsAt(made, t, JOINTS, ours, [0, 0, 0]);
    for (const bone of ['leftUpperLeg', 'rightLowerLeg', 'leftUpperArm', 'spine']) {
      const j = (JOINTS as readonly string[]).indexOf(bone);
      const [a, b] = [theirs[j] as number[], ours[j] as number[]];
      const dot = Math.abs(a.reduce((sum, v, k) => sum + v * (b[k] as number), 0));
      /* Within two degrees: keys every fifteenth of a second, eased between, against a motion's own curve. */
      expect(2 * Math.acos(Math.min(1, dot)) * (180 / Math.PI)).toBeLessThan(2);
    }
    /* A bone that never turns keeps two keys and no more. */
    expect(made.bones['leftToe']?.turn?.length).toBeLessThanOrEqual(
      made.bones['leftUpperLeg']?.turn?.length ?? 0,
    );
  });
});

describe('the messages of an animation', () => {
  it('ARE SAID BY WHOEVER DOES IT, ONCE EACH TIME ROUND, kept in time by the run', async () => {
    const { Play } = await import('../runtime/play.ts');
    const { NO_INPUT } = await import('../runtime/input.ts');
    const project = createProject('Steps');
    project.game.variables['steps'] = 0;
    project.animations['tap'] = {
      name: 'Tap',
      length: 1,
      loop: true,
      skeleton: 'person',
      bones: {},
      events: [{ at: 0.5, message: 'step' }],
    };
    const main = project.scenes['main'];
    if (main === undefined) throw new Error('no scene');
    main.entities['who'] = { name: 'Who', components: { person: { motion: 'tap' } } };
    main.rules = [
      {
        when: { type: 'message', message: 'step' },
        do: [{ type: 'add', variable: 'steps', amount: 1 }],
      },
    ];
    const play = new Play({ project, scene: 'main' });
    for (let i = 0; i < 120; i += 1) play.step(NO_INPUT);
    /* Two seconds: past half a second twice. */
    expect(play.variables.get('steps')).toBe(2);
  });
});

describe('the shapes of a model', () => {
  it('ARE KEYED BY NAME, kept in its file, and eased between two keys', () => {
    const project = createProject('Faces');
    const smile: AnimationData = {
      name: 'Smile',
      length: 2,
      skeleton: 'assets/face.glb',
      bones: {},
      morphs: {
        smile: [
          { at: 0, value: 0, ease: 'both' },
          { at: 2, value: 1 },
        ],
      },
    };
    project.animations['smile'] = smile;
    const files = toFiles(project);
    const back = fromFiles(
      [...files.keys()],
      (path) => files.get(path) ?? '',
      () => 0,
    );
    expect(back.project.animations['smile']).toEqual(smile);
    const keys = smile.morphs?.['smile'] ?? [];
    /* Eased in and out: a quarter of the way along is less than a quarter, the middle is half. */
    expect(morphAt(keys, 0.5)).toBeLessThan(0.25);
    expect(morphAt(keys, 1)).toBeCloseTo(0.5, 6);
    expect(morphAt(keys, 5), 'and held past its end').toBe(1);
    const refused = shaped({
      ...project,
      animations: { bad: { ...smile, morphs: { smile: [{ at: 0, value: 'wide' as never }] } } },
    });
    expect('why' in refused ? refused.why : '').toMatch(/animations\.bad\.morphs\.smile\.0\.value/);
  });

  it('are read from a model’s field by name, and what is not a number is left out', () => {
    const said = morphsSaid('smile=0.5; blink = 1, frown=much');
    expect([...said]).toEqual([
      ['smile', 0.5],
      ['blink', 1],
    ]);
  });
});
