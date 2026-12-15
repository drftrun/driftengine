import { describe, expect, it } from 'vitest';
import { COMPONENTS } from '../project/componentTable.ts';
import { createProject } from '../project/create.ts';
import { SOUNDS, isSound } from '../project/soundNames.ts';
import type { ComponentData, EntityData, ProjectData } from '../project/types.ts';
import type { Cue } from '../runtime/cues.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { InputFrame } from '../runtime/input.ts';
import { Play, STEP } from '../runtime/play.ts';
import { Foley } from './foley.ts';

function field(things: Readonly<Record<string, EntityData>>): ProjectData {
  const project = createProject('Heard');
  const scene = project.scenes[project.game.start];
  if (scene === undefined) throw new Error('a project has a scene');
  scene.world = { ground: true };
  scene.entities = things;
  return project;
}
const one = (
  position: [number, number, number],
  components: Record<string, ComponentData>,
  tags: string[] = [],
): EntityData => ({ name: 'One', position, tags, components });

/** Everything that was asked for: by the run, and by what is read from how things move. */
function heard(project: ProjectData, steps: number, input: InputFrame = NO_INPUT): string[] {
  const play = new Play({ project, scene: project.game.start, scripts: null });
  const out: string[] = [];
  const add = (cue: Cue): void => {
    if (cue.kind === 'sound') out.push(cue.file ?? cue.built);
    if (cue.kind === 'burst') out.push(`(${cue.look} ${cue.color ?? ''})`.replace(' )', ')'));
  };
  const foley = new Foley(add);
  for (let i = 0; i < steps; i += 1) {
    /* What is pressed is pressed once everybody stands. */
    play.step(i === 10 ? input : { ...input, pressed: new Set() });
    play.takeCues().forEach(add);
    foley.step(play, STEP);
  }
  return out;
}
const walking: InputFrame = { ...NO_INPUT, sticks: { move: [0, 1] } };
const count = (all: readonly string[], name: string): number =>
  all.filter((each) => each === name).length;

describe('what things are heard to do', () => {
  const walker = (more: ComponentData): ProjectData =>
    field({ me: one([0, 0, 0], { person: {}, character: { speed: 2, ...more } }, ['player']) });

  it('A FOOT IS HEARD FOR EACH STEP, AS MANY AS THE GROUND IS LONG, and by whatever file was chosen', () => {
    /* Two metres a second for four seconds is eight metres, at 0.71 of one a step, and a little less on the way to speed. */
    const steps = count(
      heard(walker({ stepSound: 'assets/boot.ogg' }), 240, walking),
      'assets/boot.ogg',
    );
    expect(steps).toBeGreaterThanOrEqual(10);
    expect(steps).toBeLessThanOrEqual(11);
    expect(heard(walker({ stepSound: 'step' }), 120)).toEqual([]);
    expect(heard(walker({}), 120, walking)).toEqual([]);
  });

  it('jumping and landing are two sounds of whoever does it, and either can be none', () => {
    /* Held: a tap is a hop, and too low to be heard coming down. */
    const jump: InputFrame = { ...NO_INPUT, held: new Set(['jump']), pressed: new Set(['jump']) };
    const said = { landSound: 'thud', landEffect: 'dust', effectColor: '#ff0000' };
    expect(heard(walker(said), 90, jump)).toEqual(['jump', 'thud', '(dust #ff0000)']);
    expect(heard(walker({ ...said, jumpSound: 'none', landEffect: 'none' }), 90, jump)).toEqual([
      'thud',
    ]);
    expect(heard(walker({ ...said, loud: 0 }), 90, jump)).toEqual(['(dust #ff0000)']);
  });

  it('a crate is heard as it lands and into a lake, once, and not while it lies there', () => {
    const crate = (y: number, bumpSound: string): EntityData =>
      one([0, y, 0], { shape: {}, body: { kind: 'loose', bumpSound } });
    const landed = heard(field({ crate: crate(6, 'boom') }), 240);
    expect(landed[0]).toBe('boom');
    expect(landed.length).toBeLessThan(6);
    const lake = one([0, 4, 0], {
      water: { size: 20, splashSound: 'assets/plop.wav', splashEffect: 'none' },
    });
    const fell = heard(field({ crate: crate(5.2, 'none'), lake }), 1200);
    /* Once as it falls in and perhaps as it falls back, and no more however long it bobs there. */
    expect(count(fell, 'assets/plop.wav')).toBeGreaterThan(0);
    expect(count(fell, 'assets/plop.wav')).toBeLessThan(3);
  });
});

describe('what makes a noise', () => {
  it('EVERY SOUND A COMPONENT HAS IS ONE THAT EXISTS, and every one of them can be turned off', () => {
    const all = COMPONENTS.flatMap((kind) =>
      kind.fields.filter((each) => each.kind === 'sound').map((each) => [kind, each] as const),
    );
    expect(all.length).toBeGreaterThan(25);
    for (const [kind, each] of all) {
      expect([kind.type, each.name, isSound(String(each.default))]).toEqual([
        kind.type,
        each.name,
        true,
      ]);
      expect([kind.type, kind.fields.some((other) => other.name === 'loud')]).toEqual([
        kind.type,
        true,
      ]);
    }
    expect(isSound('toString')).toBe(false);
    expect(Object.keys(SOUNDS)).not.toContain('none');
  });

  it('a hurt, a shot and a coin are heard as the thing they happen to says', () => {
    const range = (more: ComponentData): ProjectData =>
      field({
        gun: one([0, 0, 3], {
          launcher: {
            control: 'near',
            target: 'me',
            range: 20,
            sound: 'none',
            every: 9,
            speed: 20,
          },
        }),
        me: one([0, 0, 6], { shape: {}, body: {}, health: { hurtBy: 'shot', safe: 0, ...more } }, [
          'me',
        ]),
      });
    const usual = heard(range({}), 60);
    expect(usual).toContain('hit');
    expect(usual).toContain('(sparks #ffffff)');
    const own = heard(range({ hurtSound: 'assets/ow.ogg', hurtEffect: 'magic' }), 60);
    expect(own).not.toContain('hit');
    expect(own).toContain('assets/ow.ogg');
    expect(own).toContain('(magic #ffffff)');
  });
});
