import path from 'node:path';
import { existsSync } from 'node:fs';
import { buildOf } from '../game/shots.ts';
import { onStage } from '../game/stage.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const tryout = defineTask({
  name: 'tryout',
  about: 'The game played to its end thousands of times with nobody watching',
  takes: '',
  examples: [
    'driftengine tryout --bot scripts/bot.ts --rounds 1000',
    'driftengine tryout --bot scripts/bot.ts --rounds 1 --seed 412 --tell',
  ],
  notes: [
    'The game tells its round with forTools({ …, round: { reset, step, state, outcome } }). A bot is a file that says what to do:',
    '  export default (state, step, random) => ({ x: Math.sign(state.goal.x - state.x), jump: state.isBlocked })',
    'It sees what a player goes by, and the same seed plays the same round.',
  ],
  options: {
    bot: {
      kind: 'text',
      about: 'The file that plays: its default export is asked before every step',
    },
    rounds: { kind: 'number', least: 1, about: 'How many rounds: 200 where left out' },
    longest: {
      kind: 'number',
      least: 1,
      about: 'Seconds of play after which a round counts as stuck: 300 where left out',
    },
    wins: {
      kind: 'number',
      least: 0,
      most: 100,
      about:
        'The least share of rounds that has to come out as won, in percent: it ends with 1 below that',
    },
    tell: { kind: 'flag', about: 'Say how each round came out' },
    ...STAGE_OPTIONS,
  },
  async run({ options, root }) {
    const { bot, rounds = 200, longest = 300, wins, tell = false, seed = 1 } = options;
    if (bot === undefined)
      throw new Refusal('Who is to play?', {
        fix: 'Name a file with --bot scripts/bot.ts, whose default export answers what to do',
      });
    const file = path.resolve(root, bot);
    if (!existsSync(file)) throw new Refusal(`${bot} is not there`);
    const build = buildOf(root);
    const all = await onStage(stageOf(options, root), async (stage) => {
      stage.needs('round', 'round it could play', 'round: { reset, step, state, outcome }');
      const at = JSON.stringify(`/@fs/${file}`);
      const out: Round[] = [];
      /* A stretch at a time, so that each answer comes in good time. */
      for (let from = 0; from < rounds;) {
        const many = Math.min(rounds - from, 25);
        out.push(
          ...((await stage.page.eval(
            `(${PLAY})(${at}, ${seed + from}, ${many}, ${Math.round(longest * 60)})`,
          )) as Round[]),
        );
        from += many;
        if (rounds > 100 && from % 100 === 0) say(`  ${from} of ${rounds}`);
      }
      return out;
    });
    const outcomes: Record<string, number> = {};
    for (const { outcome } of all) outcomes[outcome] = (outcomes[outcome] ?? 0) + 1;
    if (tell)
      for (const { seed: one, outcome, seconds } of all)
        say(`  seed ${one}: ${outcome} after ${seconds.toFixed(1)} s`);
    const middle = [...all].sort((a, b) => a.seconds - b.seconds)[Math.floor(all.length / 2)]!
      .seconds;
    say(
      `${rounds} rounds of ${build}: ${Object.entries(outcomes)
        .sort((a, b) => b[1] - a[1])
        .map(([name, many]) => `${name} ${((many / rounds) * 100).toFixed(1)}%`)
        .join(', ')}. Half of them were over within ${middle.toFixed(1)} s of play`,
    );
    const stuck = all.filter(({ outcome }) => outcome === 'stuck');
    for (const { seed: one, state } of stuck.slice(0, 5))
      warn(`stuck with seed ${one}: ${JSON.stringify(state).slice(0, 300)}`);
    const broken = all.filter(({ outcome }) => outcome === 'threw');
    for (const { seed: one, state } of broken.slice(0, 5))
      warn(`seed ${one} threw: ${String(state)}`);
    const won = ((outcomes.won ?? 0) / rounds) * 100;
    if (wins !== undefined && won < wins)
      warn(`won ${won.toFixed(1)}%, and at least ${wins}% were asked for`);
    return {
      ok: stuck.length === 0 && broken.length === 0 && (wins === undefined || won >= wins),
      build,
      rounds,
      outcomes,
      seconds: middle,
      stuck: stuck.map(({ seed: one }) => one),
    };
  },
});

interface Round {
  readonly seed: number;
  readonly outcome: string;
  readonly seconds: number;
  readonly state: unknown;
}

/** Runs in the page: so many rounds, one after the other. */
const PLAY = `async (file, seed, rounds, longest) => {
  const { default: bot } = await import(file);
  if (typeof bot !== 'function') throw new Error('the bot has no default export that can be asked');
  const { round } = globalThis.__driftengineGame;
  const out = [];
  for (let r = 0; r < rounds; r++) {
    let state = (seed + r) >>> 0;
    const random = () => { state = (state + 0x6d2b79f5) >>> 0; let t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let step = 0;
    let outcome = null;
    let last = null;
    try {
      round.reset(seed + r);
      for (; step < longest && (outcome = round.outcome()) === null; step++) round.step(bot(round.state(), step, random));
      if (outcome === null) { outcome = 'stuck'; last = round.state(); }
    } catch (error) { outcome = 'threw'; last = String(error && error.stack || error).split('\\n').slice(0, 3).join(' '); }
    out.push({ seed: seed + r, outcome, seconds: step / 60, state: last === null ? null : JSON.parse(JSON.stringify(last)) });
    if (r % 5 === 4) await new Promise((done) => setTimeout(done, 0));
  }
  return out;
}`;
