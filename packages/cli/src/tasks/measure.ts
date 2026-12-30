import { type Page, onStage } from '../game/stage.ts';
import { buildOf } from '../game/shots.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { MEASURE, MEASURE_FLAGS, inPage, quantile } from '@driftengine/mcp';
import { timePasses } from '../game/passProbe.ts';
import { defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

interface Row {
  readonly place: string;
  readonly quality: string;
  readonly frames: number;
  /** Milliseconds: on average, and what one in twenty is over. */
  readonly between: readonly [number, number];
  readonly making: readonly [number, number];
  readonly gpu: readonly [number, number] | null;
  readonly longest: number;
  readonly memoryMB: number;
  readonly passes: Readonly<Record<string, number>>;
  readonly late: readonly string[];
  readonly out: readonly string[];
}

export const measure = defineTask({
  name: 'measure',
  about: 'What a picture costs: processor, graphics card by pass, memory, late shaders',
  takes: '',
  examples: [
    'driftengine measure',
    'driftengine measure --places all --seconds 4',
    'driftengine measure --places hall gate --levels all --most 16',
  ],
  notes: [
    'It runs as fast as it can, with no screen to wait for. Measure on a machine that does nothing else.',
  ],
  options: {
    places: { kind: 'many', about: 'Where, by name, or all' },
    levels: { kind: 'many', about: 'At which levels of quality the game has told, or all' },
    act: { kind: 'text', about: 'What is done meanwhile' },
    seconds: { kind: 'number', least: 0.5, most: 120, about: 'How long at each: 3 where left out' },
    most: {
      kind: 'number',
      least: 0.1,
      about:
        'Milliseconds between pictures that may not be passed by one in twenty: it ends with 1 where they are',
    },
    ...STAGE_OPTIONS,
  },
  async run({ options, root }) {
    const { seconds = 3, most, act } = options;
    const build = buildOf(root);
    const rows = await onStage(
      {
        ...stageOf(options, root),
        isFree: true,
        flags: MEASURE_FLAGS,
        beforeLoad: `${MEASURE}\n${PASSES}`,
      },
      async (stage) => {
        const { told, page } = stage;
        const wanted = (
          list: readonly string[] | undefined,
          all: readonly string[],
        ): readonly (string | null)[] =>
          list === undefined ? [null] : list.includes('all') ? all : list;
        const out: Row[] = [];
        for (const quality of wanted(options.levels, told.qualities)) {
          if (quality !== null) {
            stage.needs(
              'quality',
              'levels of quality',
              `qualities: ['low', 'high'], quality: (name) => …`,
            );
            await page.eval(
              `(async () => { await __driftengineGame.quality(${JSON.stringify(quality)}); })()`,
            );
          }
          for (const place of wanted(options.places, told.places)) {
            if (place !== null) await stage.put(place);
            const end = act === undefined ? null : await stage.act(act);
            out.push(await row(page, seconds, place ?? 'as it begins', quality ?? 'as it is'));
            await end?.();
          }
        }
        return out;
      },
    );
    say(
      `${build}, ${seconds} s each. Milliseconds: on average, and what one picture in twenty is over`,
    );
    for (const {
      place,
      quality,
      between,
      making,
      gpu,
      longest,
      memoryMB,
      passes,
      late,
      out,
    } of rows) {
      const two = ([a, b]: readonly [number, number]): string =>
        `${a.toFixed(2)} / ${b.toFixed(2)}`;
      say(
        `  ${place}, ${quality}: a picture ${two(between)}, processor ${two(making)}, card ${gpu === null ? 'does not say' : two(gpu)}, longest gap ${longest.toFixed(1)}, ${memoryMB.toFixed(0)} MB`,
      );
      const costs = Object.entries(passes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8);
      if (costs.length > 0)
        say(
          `    card by pass: ${costs.map(([name, ms]) => `${name} ${ms.toFixed(2)}`).join(', ')}`,
        );
      for (const line of late) warn(`    compiled late: ${line}`);
      for (const line of out) warn(`    ${line}`);
    }
    const slow = most === undefined ? [] : rows.filter(({ between }) => between[1] > most);
    if (slow.length > 0) warn(`${slow.length} ${slow.length === 1 ? 'is' : 'are'} over ${most} ms`);
    return { ok: slow.length === 0, build, rows };
  },
});

const PASSES = inPage(timePasses);

async function row(page: Page, seconds: number, place: string, quality: string): Promise<Row> {
  await page.eval(
    `(() => { for (const each of Object.values(globalThis.__driftengineFrames)) each.length = 0; for (const name of Object.keys(globalThis.__driftenginePasses ?? {})) delete globalThis.__driftenginePasses[name]; globalThis.__driftengineLate = globalThis.__driftengineSeen?.compiledSinceReady?.().length ?? 0; })()`,
  );
  await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
  const taken = (await page.eval('globalThis.__driftengineFrames')) as {
    between: number[];
    making: number[];
    gpu: number[];
  };
  const said = (await page.eval(`(() => {
    const renderer = globalThis.__driftengineSeen;
    const frames = Math.max(1, globalThis.__driftengineFrames.between.length);
    const passes = Object.fromEntries(Object.entries(globalThis.__driftenginePasses ?? {}).map(([name, { ms, times }]) => [name, (ms / times) * Math.max(1, Math.round(times / frames))]));
    return {
      passes,
      late: (renderer?.compiledSinceReady?.() ?? []).slice(globalThis.__driftengineLate).map(({ shader, mesh, frame, isWaitedFor }) => shader + (mesh === null ? '' : ' for ' + mesh) + ', ' + frame + ' pictures after it was ready' + (isWaitedFor ? ', and the picture waited for it' : '')),
      out: (renderer?.frameBudget?.lines ?? []).filter(({ dropped }) => dropped > 0).map(({ name, dropped }) => name + ': ' + dropped + ' LEFT OUT'),
    };
  })()`)) as { passes: Record<string, number>; late: string[]; out: string[] };
  const heap = (await page.call('Runtime.getHeapUsage')) as {
    usedSize?: number;
    backingStorageSize?: number;
  };
  const two = (values: readonly number[]): readonly [number, number] => [
    values.reduce((sum, one) => sum + one, 0) / Math.max(1, values.length),
    quantile(values, 0.95),
  ];
  return {
    place,
    quality,
    frames: taken.between.length,
    between: two(taken.between),
    making: two(taken.making),
    gpu: taken.gpu.length === 0 ? null : two(taken.gpu),
    longest: Math.max(0, ...taken.between),
    memoryMB: ((heap.usedSize ?? 0) + (heap.backingStorageSize ?? 0)) / 1048576,
    ...said,
  };
}
