import { afterEach, expect, it, vi } from 'vitest';
import { createProject } from '../project/create.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { Sound } from './sound.ts';

/** As much of a sound device as one sound touches, which writes down what began and what was cut off. */
function device(): { readonly began: string[]; readonly cut: string[] } {
  const [began, cut]: [string[], string[]] = [[], []];
  const param = () => ({ value: 0, setTargetAtTime: () => {} });
  const node = () => ({ gain: param(), pan: param(), buffer: null, connect: (to: unknown) => to });
  class Context {
    currentTime = 0;
    state = 'running';
    destination = node();
    createGain = node;
    createConvolver = node;
    createStereoPanner = node;
    resume = async (): Promise<void> => {};
    decodeAudioData = async (bytes: ArrayBuffer) => ({ name: new TextDecoder().decode(bytes) });
    createBufferSource() {
      let name = '';
      return {
        ...node(),
        playbackRate: param(),
        set buffer(made: { name: string }) {
          name = made.name;
        },
        start: () => began.push(name),
        stop: () => cut.push(name),
      };
    }
  }
  vi.stubGlobal('AudioContext', Context);
  return { began, cut };
}
afterEach(() => vi.unstubAllGlobals());
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 5));

it('SOMEBODY HAS ONE MOUTH: what they say cuts off what they were saying, and nobody else’s', async () => {
  const { began, cut } = device();
  const sound = new Sound({ read: async (path) => new Blob([path]) }, () => {});
  sound.wake();
  const say = (words: string, mouth?: string): void => sound.once(words, '', 1, null, 1, mouth);
  say('hello', 'ana');
  say('who goes', 'ben');
  say('a door');
  await settle();
  say('stop', 'ana');
  await settle();
  expect(began.sort()).toEqual(['a door', 'hello', 'stop', 'who goes']);
  expect(cut).toEqual(['hello']);
  /* Two at once, before either was read: the last is what is said. */
  say('one', 'ben');
  say('two', 'ben');
  await settle();
  expect(began).not.toContain('one');
  expect(began).toContain('two');
});

it('A RULE SAYS WHOSE VOICE IT IS where it plays one at a time, and nothing where it does not', () => {
  const project = createProject('Said');
  const scene = project.scenes[project.game.start];
  if (scene === undefined) throw new Error('a project has a scene');
  const step = (alone: boolean) => [
    { when: { type: 'start' }, do: [{ type: 'sound', file: 'assets/hello.ogg', alone }] },
  ];
  scene.entities = {
    ana: { name: 'Ana', position: [0, 0, 0], rules: step(true) },
    bell: { name: 'Bell', position: [0, 0, 0], rules: step(false) },
  };
  const play = new Play({ project, scene: project.game.start, scripts: null });
  play.step(NO_INPUT);
  const said = play.takeCues().flatMap((cue) => (cue.kind === 'sound' ? [cue.voice] : []));
  expect(said.sort()).toEqual(['ana', undefined]);
});
