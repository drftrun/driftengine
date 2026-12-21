import { expect, test, vi } from 'vitest';
import { StubContext } from './audioHarness.ts';
import { AudioGraph } from './graph.ts';

/*
 * A song that goes round between two places in it, and where it is. The numbers are worked out by hand: a song of twelve
 * seconds whose first two are played once and whose loop is from 2 to 10 comes back to 2 ten seconds after it began.
 */

const stem = (duration: number): AudioBuffer =>
  ({ duration, length: duration * 48_000, sampleRate: 48_000 }) as unknown as AudioBuffer;

async function song(
  ...lengths: number[]
): Promise<{ graph: AudioGraph; context: StubContext; pass: (seconds: number) => number }> {
  const context = new StubContext();
  const graph = await AudioGraph.create({
    stemCount: lengths.length,
    context: context as unknown as BaseAudioContext,
  });
  if (graph === null) throw new Error('the stub context did not build a graph');
  lengths.forEach((one, i) => graph.loadStem(i, stem(one)));
  return {
    graph,
    context,
    pass: (seconds) => {
      context.currentTime += seconds;
      return graph.songSec;
    },
  };
}

test('A SONG IS WHERE ITS LOOP HAS IT, its beginning played once and every turn after it', async () => {
  const { graph, context, pass } = await song(12, 12);
  graph.setStemLoop(2, 10);
  expect(graph.songSec, 'nothing has begun').toBe(0);
  graph.start();
  expect(pass(graph.startsInSec), 'and it waits for the moment it is heard').toBe(0);

  expect(pass(1)).toBeCloseTo(1, 9);
  expect(pass(8.5)).toBeCloseTo(9.5, 9);
  expect(pass(1), 'past the end of the loop and half a second into it again').toBeCloseTo(2.5, 9);
  expect(pass(8 * 400 + 3), 'and as right an hour later').toBeCloseTo(5.5, 6);

  for (const one of context.sources)
    expect([one.loop, one.loopStart, one.loopEnd]).toEqual([true, 2, 10]);
});

test('EVERY LAYER TURNS AT ONE PLACE, the end of the shortest, and says so where that is not what was asked', async () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { graph, context, pass } = await song(12, 9.5, 12);
  graph.setStemLoop(2, 10);
  graph.start();
  graph.restart();
  expect(new Set(context.sources.map((one) => one.loopEnd))).toEqual(new Set([9.5]));
  pass(graph.startsInSec);
  expect(pass(9.75), 'and the place it is said to be is the one that is heard').toBeCloseTo(
    2.25,
    9,
  );
  expect(warned).toHaveBeenCalledTimes(1);
  expect(warned.mock.calls[0]?.[0]).toContain('9.5');
  warned.mockRestore();
});

test('a loop is whole samples, so a turn never lands between two and dulls what follows', async () => {
  const { graph, context } = await song(12);
  graph.setStemLoop(1.00001, 9.99999);
  graph.start();
  const [source] = context.sources;
  expect((source?.loopStart ?? 0) * 48_000).toBeCloseTo(48_000, 6);
  expect((source?.loopEnd ?? 0) * 48_000).toBeCloseTo(480_000, 6);
});

test('it is sought, held and let go inside its loop', async () => {
  const { graph, context, pass } = await song(12, 12);
  graph.setStemLoop(2, 10);
  pass(5);
  graph.restart(11);
  expect(
    context.sources.slice(-2).map((one) => one.offsets[0]),
    'eleven is three seconds into the second turn',
  ).toEqual([3, 3]);
  pass(graph.startsInSec);
  expect(pass(1)).toBeCloseTo(4, 9);

  graph.hold();
  expect(pass(30), 'a song that is held is nowhere else').toBeCloseTo(4, 9);
  graph.release();
  expect(context.sources.at(-1)?.offsets[0]).toBeCloseTo(4, 9);
  pass(graph.startsInSec);
  expect(pass(7)).toBeCloseTo(3, 9);
});

test('with no loop given it goes round whole, every layer by its own length as before', async () => {
  const { graph, context, pass } = await song(8, 3);
  graph.start();
  expect(context.sources.map((one) => one.loopEnd)).toEqual([0, 0]);
  pass(graph.startsInSec);
  expect(pass(10), 'by the longest, which is the song').toBeCloseTo(2, 9);
  /* Ten seconds are two of the long one and one of the short, however often they are held: the whole count is kept. */
  for (let i = 0; i < 2; i += 1) {
    graph.hold();
    graph.release();
    const [long, short] = context.sources.slice(-2).map((one) => one.offsets[0]);
    expect(long).toBeCloseTo(2, 9);
    expect(short).toBeCloseTo(1, 9);
    pass(graph.startsInSec);
  }
});

/*
 * The rate is brought to its new value with a time constant of 0.08 s, so the song falls short of rate × time by what the
 * change of it took: half the speed less, over 0.08 s, is 0.04 s more of the song than full speed at once would have had.
 */
test('IT COUNTS WHAT WAS PLAYED AT EACH SPEED, the turning of the dial included', async () => {
  const { graph, pass } = await song(100);
  graph.start();
  /* Turned before it is heard, which moves neither where it begins nor when. */
  const lead = graph.startsInSec;
  graph.setPlaybackRate(1);
  expect(graph.startsInSec).toBeCloseTo(lead, 9);
  pass(lead);
  expect(pass(10)).toBeCloseTo(10, 9);
  graph.setPlaybackRate(0.5);
  expect(pass(10)).toBeCloseTo(15.04, 6);
  graph.setPlaybackRate(2);
  expect(pass(10)).toBeCloseTo(15.04 + 20 - 1.5 * 0.08, 6);
});

test('a mix that is being rendered knows where the song is at each instant it is told', async () => {
  const { graph, context } = await song(12);
  graph.setStemLoop(2, 10);
  graph.at(0);
  graph.start();
  graph.at(11);
  expect(graph.songSec).toBeCloseTo(3, 9);
  graph.hold();
  graph.at(13);
  graph.release();
  expect(context.sources.at(-1)?.offsets[0]).toBeCloseTo(3, 9);
  graph.at(14);
  expect(graph.songSec).toBeCloseTo(4, 9);
});

test('a loop that ends before it begins is refused as it is given', async () => {
  const { graph } = await song(12);
  for (const [from, to] of [
    [4, 4],
    [6, 2],
    [-1, 3],
    [Number.NaN, 3],
  ] as const)
    expect(() => graph.setStemLoop(from, to)).toThrow(RangeError);
});

/*
 * Two songs of different lengths in one graph, a consumer's ask: the second song's stems go round a loop of their own, and
 * the first song's loop, its clock and its check of the shortest stem are its own stems' alone. Restarted fourteen seconds
 * in: the first song is four seconds into its second turn of 2 to 10, so at 6; the second is one second into its third turn
 * of 1 to 7, so at 2.
 */
test('TWO SONGS IN ONE GRAPH EACH GO ROUND A LOOP OF THEIR OWN, and the clock is the song with no loop of its own', async () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { graph, context, pass } = await song(12, 12, 8, 8);
  graph.setStemLoop(2, 10);
  graph.setStemLoop(1, 7, [2, 3]);
  graph.start();
  expect(context.sources.map((one) => [one.loopStart, one.loopEnd])).toEqual([
    [2, 10],
    [2, 10],
    [1, 7],
    [1, 7],
  ]);
  expect(
    warned,
    'the second song is shorter than the first song’s loop, and is not its stems',
  ).not.toHaveBeenCalled();
  pass(graph.startsInSec);
  expect(pass(11), 'the first song, one second into its second turn').toBeCloseTo(3, 9);
  graph.restart(14);
  expect(context.sources.slice(-4).map((one) => one.offsets[0])).toEqual([6, 6, 2, 2]);
  expect(() => graph.setStemLoop(1, 7, [4]), 'a stem the graph does not have').toThrow(RangeError);
  warned.mockRestore();
});
