/**
 * Does the engine know which of its lit programs an Intel card has too few registers for?
 *
 * `packages/core/src/render/shaders/flat/registers.ts` says so by a sum, and this asks the compiler that decides it: Mesa's, which runs on
 * any machine where the card is stood in for. Programs are made up at random as a scene might have them, compiled, and what each keeps in
 * memory is held against what the sum says. **A missed one is a scatter of bright pixels on somebody's laptop**, and one waited for that
 * keeps nothing is only a little time, so it is the first that fails here.
 *
 * It needs no Intel card and draws nothing. It needs Mesa's Intel driver installed (`libvulkan_intel.so`), and its stand-in for a card
 * built once from Mesa's source of the same version, which takes a minute:
 *
 *     meson setup build mesa-<version> -Dtools=drm-shim,intel -Dvulkan-drivers= -Dgallium-drivers= -Dopengl=false -Dglx=disabled \
 *       -Degl=disabled -Dgbm=disabled -Dllvm=disabled -Dplatforms= -Dgles1=disabled -Dgles2=disabled
 *     ninja -C build src/intel/tools/libintel_noop_drm_shim.so
 *     npx tsx --conditions=drift-source scripts/intel-registers.ts --shim=build/src/intel/tools/libintel_noop_drm_shim.so
 *
 * `--card=skl` is another generation by Mesa's name for it, an Iris Xe (RPL-U) unless told; `--seed=2` other programs, `--count=300` as many, `--busy=0.3` simpler ones, and `--alone` is each thing
 * by itself in place of all those.
 * `--say=kept.json` writes down what each kept, to fit the shares to again.
 * WebGPU's programs only: a browser writes WebGL2's again before a driver sees them.
 */
import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, writeSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';

import { nativeGpu, type DawnInstance } from '../packages/native-host/src/gpu.ts';
import {
  createFlatBindGroupLayout,
  flatPipeline,
  flatVariant,
} from '../packages/core/src/render/backend/webgpu/flatPass.ts';
import { PipelineCache } from '../packages/core/src/render/backend/webgpu/pipelineCache.ts';
import { isLong } from '../packages/core/src/render/shaders/flat/registers.ts';
import {
  leanDraw,
  PART,
  SURFACE_PARTS,
  type FrameLamps,
  type LitSwitch,
} from '../packages/core/src/render/shaders/flat/switches.ts';
import type { ModelKey } from '../packages/core/src/render/surfaceCode.ts';

const argOf = (name: string, fallback: string): string =>
  process.argv.find((entry) => entry.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const count = Number(argOf('count', '300'));
const seed = Number(argOf('seed', '1'));
/** How much each has on, of what it is unless told: a third of it is what most games draw with. */
const busy = Number(argOf('busy', '1'));

/** What a scene has on by itself, no surface asking. */
const SCENE: readonly LitSwitch[] = [
  'GLASS_SHADOWS',
  'CLUSTERED_LIGHTS',
  'LIGHT_FIXTURES',
  'DRIFT_LIGHT',
  'PHYSICAL_SPECULAR',
  'REFLECTION_MAPS',
  'MOVING_SUN',
  'BASE_DECALS',
  'WEATHER',
];
const MODELS: readonly ModelKey[] = ['skin', 'hair', 'eye', 'anisotropic', 'lightmap', 'finish'];
const LAMPS: readonly FrameLamps[] = ['all', 'all', 'bare', 'none'];
/** All a mesh can carry, which is what takes the most. */
const CARRIES = Object.fromEntries(
  [
    'uvs',
    'tangents',
    'specular',
    'layers',
    'emissiveColor',
    'roughness',
    'grain',
    'relief',
    'channel',
  ].map((name) => [name, true]),
);

interface Program {
  readonly scene: readonly LitSwitch[];
  readonly parts: number;
  readonly lamps: FrameLamps;
  readonly model: ModelKey | null;
}

/** Each thing by itself, under each kind of lamps: what most draws of most games are. */
const eachAlone = (): Program[] =>
  (['all', 'bare', 'none'] as const).flatMap((lamps) => [
    { scene: [], parts: 0, model: null, lamps },
    ...SCENE.map((name) => ({ scene: [name], parts: 0, model: null, lamps })),
    ...SURFACE_PARTS.map((part) => ({ scene: [], parts: PART[part], model: null, lamps })),
    ...MODELS.map((model) => ({ scene: [], parts: 0, model, lamps })),
  ]);

/** The same ones for a seed, wherever they are asked for. */
function programs(): Program[] {
  if (process.argv.includes('--alone')) return eachAlone();
  let state = seed * 7919 + 13;
  const chance = (): number => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return (state >>> 8) / 0x7fffff;
  };
  /* Each once: a simple one comes up again and again, and a driver makes it once. */
  const drawn = new Map<string, Program>();
  for (let tries = 0; drawn.size < count && tries < count * 50; tries += 1) {
    const one: Program = {
      scene: SCENE.filter(() => chance() < 0.14 * busy),
      parts: SURFACE_PARTS.reduce(
        (bits, part) => (chance() < 0.07 * busy ? bits | PART[part] : bits),
        0,
      ),
      model: chance() < 0.5 ? null : (MODELS[Math.floor(chance() * MODELS.length)] ?? null),
      lamps: LAMPS[Math.floor(chance() * LAMPS.length)] ?? 'all',
    };
    drawn.set(JSON.stringify(one), one);
  }
  return [...drawn.values()];
}

/** Compiles every `of`th from `first`, saying which before each, where the driver then says what it made of it. */
async function compile(first: number, of: number): Promise<void> {
  const { dawn } = await import('../packages/native-host/src/dawn.ts');
  Object.assign(globalThis, (dawn as unknown as { globals: object }).globals);
  const adapter = await nativeGpu(dawn.create([]) as unknown as DawnInstance).requestAdapter();
  if (adapter?.info.vendor !== 'intel') throw new Error('no Intel card is stood in for');
  const { maxSampledTexturesPerShaderStage, maxSamplersPerShaderStage } = adapter.limits;
  const device = await adapter.requestDevice({
    requiredLimits: { maxSampledTexturesPerShaderStage, maxSamplersPerShaderStage },
  });
  const variant = flatVariant({
    directionalShadows: true,
    environmentProbe: true,
    nightEmissive: true,
    pointShadows: true,
  });
  const layout = createFlatBindGroupLayout(device, variant);
  for (const [k, { scene, parts, lamps, model }] of programs().entries()) {
    if (k % of !== first) continue;
    const cache = new PipelineCache(device, 'rgba16float');
    for (const name of scene) cache.litSwitches[name] = true;
    for (const part of SURFACE_PARTS)
      if ((parts & PART[part]) !== 0 && part in cache.litSwitches)
        cache.litSwitches[part as LitSwitch] = true;
    writeSync(2, `@@ ${k}\n`);
    // prettier-ignore
    flatPipeline(cache, device, layout, variant, 'lit', CARRIES, false, false, false, true, 0, false, 'none', false, false, false,
      false, model, 'whole', false, false, leanDraw(parts, lamps));
    await cache.ready({ leanShaders: true });
  }
}

/** What each program kept in memory, by the driver's own word. */
async function kept(shim: string): Promise<Map<number, number>> {
  const card = argOf('card', '');
  const workers = Math.max(1, Math.floor(cpus().length / 2));
  const env = {
    ...process.env,
    LD_PRELOAD: shim,
    ...(card === '' ? { INTEL_STUB_GPU_DEVICE_ID: '0xa7a1' } : { INTEL_STUB_GPU_PLATFORM: card }),
    VK_DRIVER_FILES: argOf('driver', '/usr/share/vulkan/icd.d/intel_icd.json'),
    MESA_SHADER_CACHE_DISABLE: 'true',
    INTEL_DEBUG: 'fs',
  };
  const found = new Map<number, number>();
  await Promise.all(
    Array.from({ length: workers }, (_, first) => {
      const own = process.argv.slice(2).filter((entry) => !entry.startsWith('--worker='));
      const args = [...process.execArgv, fileURLToPath(import.meta.url), ...own];
      /* The driver's words and ours down one pipe, or which program it speaks of is lost; and read by something quick, for it
         writes a megabyte and a half for each and Node has the pipe refuse what does not fit. */
      const child = spawn(
        'sh',
        [
          '-c',
          '"$0" "$@" 2>&1 | grep -aE "^@@|spills:fills"',
          process.execPath,
          ...args,
          `--worker=${first}/${workers}`,
        ],
        { env, stdio: ['ignore', 'pipe', 'ignore'] },
      );
      let rest = '';
      let at = -1;
      const read = (chunk: Buffer): void => {
        const lines = (rest + chunk.toString('latin1')).split('\n');
        rest = lines.pop() ?? '';
        for (const line of lines) {
          if (line.startsWith('@@ ')) at = Number(line.slice(3));
          const spills = /^SIMD\d+ shader: .*? (\d+):\d+ spills:fills/.exec(line)?.[1];
          if (spills !== undefined) found.set(at, Math.max(found.get(at) ?? 0, Number(spills)));
        }
      };
      child.stdout.on('data', read);
      return new Promise((done) => child.on('close', done));
    }),
  );
  return found;
}

const worker = argOf('worker', '');
if (worker !== '') {
  const [first, of] = worker.split('/').map(Number) as [number, number];
  await compile(first, of);
  process.exit(0);
}

const shim = argOf('shim', '');
if (!existsSync(shim)) {
  console.error(
    'no stand-in for a card: --shim=<libintel_noop_drm_shim.so>. This file says how it is built.',
  );
  process.exit(2);
}
const found = await kept(shim);
if (found.size < programs().length * 0.95) {
  console.error(`only ${found.size} of ${count} programs were compiled, which says nothing`);
  process.exit(2);
}
/* What each kept, for `--say=<file>`: what the shares in `registers.ts` are fitted to again. */
const say = argOf('say', '');
if (say !== '')
  writeFileSync(
    say,
    JSON.stringify(
      programs().flatMap(({ scene, parts, lamps, model }, k) =>
        found.has(k)
          ? [
              {
                kept: found.get(k),
                lamps,
                model,
                has: [...scene, ...SURFACE_PARTS.filter((part) => (parts & PART[part]) !== 0)],
              },
            ]
          : [],
      ),
    ),
  );
const tally = { caught: 0, missed: 0, alone: 0, forNothing: 0 };
let worst = 0;
for (const [k, { scene, parts, lamps, model }] of programs().entries()) {
  const registers = found.get(k);
  if (registers === undefined) continue;
  const lean = leanDraw(parts, lamps);
  const waits = isLong(lean, model, (name) => scene.includes(name));
  if (registers > 0) tally[waits ? 'caught' : 'missed'] += 1;
  else tally[waits ? 'forNothing' : 'alone'] += 1;
  if (registers === 0 || waits) continue;
  worst = Math.max(worst, registers);
  console.log(`missed, ${registers} kept: ${[...scene, model ?? 'standard'].join(' ')}${lean.key}`);
}
console.log(
  `${tally.caught + tally.missed} keep registers in memory: ${tally.caught} are waited for and ${tally.missed} are not. ` +
    `${tally.alone + tally.forNothing} keep none: ${tally.forNothing} of them are waited for all the same.`,
);
const fails = worst > 4 || tally.missed > (tally.caught + tally.missed) * 0.02;
console.log(
  fails ? 'FAIL  registers.ts has fallen behind the lit stage' : 'PASS  registers.ts knows them',
);
process.exit(fails ? 1 : 0);
