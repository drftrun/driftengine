import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { PairFitted, TakeNotes } from '@driftengine/animation';
import { writeDrft } from '@driftengine/drft';
import type { AnimationClip } from '@driftengine/drft';
import { readerFor } from '@driftengine/assets';
import { writeWhole } from '../cache.ts';
import { encoded, sheetOf } from '../game/sheet.ts';
import { EMPTY } from '../model/steps.ts';
import { photographed } from '../model/pictures.ts';
import { type Body, bodyIn } from '../motion/body.ts';
import { ENGINE, type MadeClip, type Wanted, makeClip, recordingIn } from '../motion/make.ts';
import { type WantedPair, fittedPair, pairModel } from '../motion/pair.ts';
import type { Model } from '../model/step.ts';
import { maker } from '../motion/maker.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

/** What a plan says: whom for, and what out of which recording. */
interface Plan {
  readonly body?: string;
  readonly bodies?: Readonly<Record<string, string>>;
  /** Where it goes. `{body}` is whose. */
  readonly out?: string;
  readonly clips?: Readonly<Record<string, Wanted>>;
  /** What two do together, for every two of the bodies or those of `who`. */
  readonly pairs?: Readonly<Record<string, WantedPair>>;
}

const numbers = ({ metres, speed, seconds, loops, seam, footfalls }: TakeNotes): string =>
  [
    `${seconds.toFixed(2)} s`,
    metres < 0.05 ? 'on the spot' : `${metres.toFixed(2)} m at ${speed.toFixed(2)} m/s`,
    loops ? `goes round, ${seam?.toFixed(0)} mm apart before` : 'once',
    `${footfalls.length} footfalls${footfalls.length === 0 ? '' : ` (${footfalls.map(({ side, at }) => `${side[0]} ${at.toFixed(2)}`).join(', ')})`}`,
  ].join(' · ');

/** Legs that were or are in the other one by more than flesh gives, each before and after. */
const legsSaid = (legs: PairFitted['legs']): string => {
  const seen = legs.filter(({ before, after }) => Math.max(before, after) > 0.01);
  return seen.length === 0
    ? ''
    : `; in the other ${seen.map(({ by, leg, before, after }) => `the ${by === 0 ? 'first' : 'second'}'s ${leg} leg ${Math.round(before * 1000)} mm before and ${Math.round(after * 1000)} after`).join(', ')}`;
};

export const motion = defineTask({
  name: 'motion',
  about: 'Recorded movement (BVH, FBX, GLB) as clips on your own characters',
  takes: '<plan.json | recording>',
  examples: [
    'driftengine motion walk.bvh --on hero.glb -o walk.drft --loop',
    'driftengine motion motion.json --look moves.png',
    'driftengine motion engine --on hero.glb --clip walk,run,sit -o moves.drft',
    'driftengine motion fall.fbx --on hero.drft -o fall.drft --from 1.2 --to 2.6',
  ],
  notes: [
    'engine in place of a recording is the engine’s own movements, 59 of them, which nobody has a right to but you: --clip names some, and without it they all come.',
    'A plan: { "bodies": { "hero": "models/hero.glb" }, "out": "public/motion/{body}.drft", "clips": { "walk": { "recording": "walk.bvh", "loops": "find", "begins": "left" } } }.',
    'Of each clip: recording, clip, from, to, loops (true or "find"), atLeast, begins, mirrored, reversed, speed, travel ("out" or "kept"), turns, facing, rate, fit, gives, lets, except, afoot.',
    'Of two together: "pairs": { "help": { "one": { … }, "two": { … }, "place": [0, 0.6, 180], "holds": [{ "by": 0, "hand": "right", "on": "leftUpperArm", "from": [1, 0, 0] }] } }. Both are drawn out of each other and each hold is on the skin, for every two of the bodies. A blow that has to land is said as "lands": [{ "by": 0, "joint": "rightHand", "at": 0.6 }].',
    'How far each goes at every moment and when its feet come down is written into the file as "takes", for secondsAt() and for the sound of steps.',
    'A clip that no body could do stops it, and so do two with a leg, a hand or an arm in each other. What is meant so is let by with "lets" and "except", which has the joints it is about.',
  ],
  options: {
    out: { kind: 'text', short: 'o', about: 'The .drft with the movements' },
    on: { kind: 'text', about: 'The model that will play it' },
    clip: { kind: 'text', about: 'Which movement of the recording' },
    from: { kind: 'number', least: 0, about: 'Its beginning in the recording, in seconds' },
    to: { kind: 'number', least: 0, about: 'And its end' },
    loop: { kind: 'flag', about: 'Look for where it goes round best, and make it' },
    begins: {
      kind: 'choice',
      of: ['left', 'right'],
      about: 'The foot that comes down as it begins',
    },
    mirrored: { kind: 'flag', about: 'Left for right' },
    kept: { kind: 'flag', about: 'It goes over the ground in the clip itself' },
    only: { kind: 'text', about: 'Of a plan, only these clips: walk,run' },
    look: { kind: 'text', about: 'A .png of every movement, eight moments of each' },
    report: { kind: 'flag', about: 'Say what is wrong and write it all the same' },
  },
  async run({ given, options, root }) {
    const [named] = given;
    if (named === undefined)
      throw new Refusal('Neither a plan nor a recording was named', {
        fix: 'driftengine motion walk.bvh --on hero.glb -o walk.drft',
      });
    if (named !== ENGINE && !existsSync(path.resolve(root, named)))
      throw new Refusal(`There is no ${named}`);
    const {
      out,
      on,
      clip,
      from,
      to,
      loop,
      begins,
      mirrored,
      kept,
      only,
      look,
      report = false,
    } = options;
    let plan: Plan;
    if (named.endsWith('.json'))
      plan = JSON.parse(readFileSync(path.resolve(root, named), 'utf8')) as Plan;
    else if (named === ENGINE) {
      if (on === undefined)
        throw new Refusal('It was not said whom the movements are for', { fix: '--on hero.glb' });
      const { MOTIONS } = await maker();
      const names = clip === undefined ? Object.keys(MOTIONS) : clip.split(',');
      plan = {
        body: on,
        clips: Object.fromEntries(names.map((name) => [name, { recording: ENGINE, clip: name }])),
      };
    } else {
      if (readerFor(path.extname(named)) === undefined && !named.endsWith('.drft'))
        throw new Refusal(`${named} is no recording that is read`, {
          fix: 'BVH, FBX, GLB, or a .drft',
        });
      if (on === undefined)
        throw new Refusal('It was not said whom the movement is for', { fix: '--on hero.glb' });
      const name = clip ?? path.basename(named).replace(/\.[^.]+$/, '');
      plan = {
        body: on,
        clips: {
          [name]: {
            recording: named,
            ...(clip === undefined ? {} : { clip }),
            ...(from === undefined ? {} : { from }),
            ...(to === undefined ? {} : { to }),
            ...(loop === true || begins !== undefined ? { loops: 'find' as const } : {}),
            ...(begins === undefined ? {} : { begins }),
            ...(mirrored === true ? { mirrored } : {}),
            ...(kept === true ? { travel: 'kept' as const } : {}),
          },
        },
      };
    }
    /* What a plan names lies beside it. */
    const beside = named.endsWith('.json') ? path.dirname(named) : '';
    const bodies =
      plan.bodies ??
      (plan.body === undefined
        ? undefined
        : { [path.basename(plan.body).replace(/\.[^.]+$/, '')]: plan.body });
    if (bodies === undefined || Object.keys(bodies).length === 0)
      throw new Refusal(`${named} does not say whom it is for`, {
        fix: '"bodies": { "hero": "models/hero.glb" }',
      });
    const target = out ?? (plan.out === undefined ? undefined : path.join(beside, plan.out));
    if (target === undefined)
      throw new Refusal('It was not said where the movements go', { fix: '-o hero.motion.drft' });
    if (Object.keys(bodies).length > 1 && !target.includes('{body}'))
      throw new Refusal(`${Object.keys(bodies).length} bodies go into one file`, {
        fix: '"out": "motion/{body}.drft"',
      });
    const wanted = Object.entries(plan.clips ?? {}).filter(
      ([name]) => only === undefined || only.split(',').includes(name),
    );
    if (wanted.length === 0 && Object.keys(plan.pairs ?? {}).length === 0)
      throw new Refusal(`No clip of ${named} is called ${only ?? 'anything'}`, {
        fix: `There are ${Object.keys({ ...plan.clips, ...plan.pairs }).join(', ')}`,
      });

    const written: {
      body: string;
      file: string;
      bytes: number;
      clips: { name: string; notes: TakeNotes; wrong: readonly string[]; gave: string | null }[];
    }[] = [];
    let faults = 0;
    const pictures: {
      says: string;
      picture: { rgba: Uint8Array; width: number; height: number };
    }[] = [];
    /** Everybody with what they do, one after another, before anything is written: what two do together goes into both of theirs. */
    const all = new Map<
      string,
      {
        readonly body: Body;
        readonly clips: AnimationClip[];
        readonly told: (typeof written)[number]['clips'];
      }
    >();
    const made = async (who: string, body: Body, name: string, how: Wanted) => {
      const recording = await recordingIn(
        how.recording === ENGINE ? ENGINE : path.join(beside, how.recording),
        root,
      );
      const one = makeClip(name, how, recording, body);
      say(`${who} · ${name}: ${numbers(one.notes)}`);
      for (const line of one.built) say(`  ${line}`);
      if (one.gave !== null) say(`  moved out of the body: ${one.gave}`);
      for (const line of one.wrong) warn(`  ${line}`);
      faults += one.wrong.length;
      return one;
    };
    const keep = (who: string, name: string, clip: AnimationClip, one: MadeClip): void => {
      const own = all.get(who)!;
      own.clips.push({ ...clip, name });
      own.told.push({ name, notes: { ...one.notes, name }, wrong: one.wrong, gave: one.gave });
    };
    for (const [who, file] of Object.entries(bodies)) {
      const body = await bodyIn(path.join(beside, file), root);
      all.set(who, { body, clips: [], told: [] });
      for (const [name, how] of wanted) {
        const one = await made(who, body, name, how);
        keep(who, name, one.clip, one);
      }
    }
    const together: { readonly says: string; readonly model: Model }[] = [];
    for (const [name, pair] of Object.entries(plan.pairs ?? {})) {
      if (only !== undefined && !only.split(',').includes(name)) continue;
      const names = Object.keys(bodies);
      for (const [a, b] of pair.who ?? names.flatMap((x) => names.map((y) => [x, y] as const))) {
        const first = all.get(a);
        const other = bodies[b];
        if (first === undefined || other === undefined)
          throw new Refusal(`${name}: there is no body "${first === undefined ? a : b}"`, {
            fix: `There are ${names.join(', ')}`,
          });
        /* One who does both parts is two people, each with bones of their own. */
        const second = a === b ? await bodyIn(path.join(beside, other), root) : all.get(b)!.body;
        const kept = { travel: 'kept' as const, plants: true, fit: false };
        const [one, two] = [
          await made(a, first.body, `${name}, first`, { ...kept, ...pair.one }),
          await made(b, second, `${name}, second`, { ...kept, ...pair.two }),
        ];
        const { clips, off, legs, before, after, apart, wrong } = fittedPair(
          name,
          pair,
          [first.body, second],
          [one, two],
        );
        say(
          `${a} and ${b} · ${name}: ${Math.round(before * 1000)} mm in each other before, ${Math.round(after * 1000)} after, ${Math.round(apart * 1000)} mm apart for it${off.length === 0 ? '' : `; holds ${off.map((x) => `${Math.round(x * 1000)} mm`).join(', ')} off`}${legsSaid(legs)}`,
        );
        for (const line of wrong) warn(`  ${line}`);
        faults += wrong.length;
        keep(a, `${name}.first.${b}`, clips[0], one);
        keep(b, `${name}.second.${a}`, clips[1], two);
        if (look !== undefined)
          together.push({
            says: `${a} and ${b} ${name}`,
            model: pairModel([first.body, second], clips, pair.place),
          });
      }
    }
    for (const [who, { body, clips, told }] of all) {
      if (look !== undefined && wanted.length > 0) {
        const moments = 8;
        const model = { ...body.model, clips, skins: body.model.skins ?? [] };
        const sides = clips
          .filter(({ name }) => wanted.some(([one]) => one === name))
          .flatMap(({ name, durationSec }) =>
            Array.from({ length: moments }, (_, i) => ({
              how: 'look' as const,
              round: 55,
              up: 8,
              near: 1,
              clip: name,
              time: (durationSec * i) / (moments - 1),
            })),
          );
        const taken = await photographed(model, sides, { root, width: 300, height: 420 });
        taken.forEach((picture, i) =>
          pictures.push({
            says: `${who} ${sides[i]!.clip} ${sides[i]!.time.toFixed(2)}`,
            picture,
          }),
        );
      }
      const takes = Object.fromEntries(told.map(({ name, notes }) => [name, notes]));
      const bytes = writeDrft({
        ...EMPTY,
        skins: [{ joints: body.skin.joints, inverseBind: body.skin.inverseBind }],
        clips,
        data: [{ name: 'takes', values: JSON.stringify(takes) }],
      });
      written.push({
        body: who,
        file: target.replaceAll('{body}', who),
        bytes: bytes.byteLength,
        clips: told,
      });
      if (faults === 0 || report)
        writeWhole(path.resolve(root, target.replaceAll('{body}', who)), new Uint8Array(bytes));
    }
    if (look !== undefined)
      for (const { says, model } of together) {
        const [picture] = await photographed(model, [{ how: 'look', round: 0, up: 8, near: 2.1 }], {
          root,
          width: 1500,
          height: 520,
        });
        const file = look.replace(/(\.[a-z]+)$/i, `-${says.replaceAll(' ', '-')}$1`);
        writeWhole(path.resolve(root, file), await encoded(picture!, file));
        say(`${file}: ${says}`);
      }
    if (look !== undefined && pictures.length > 0) {
      writeWhole(path.resolve(root, look), await encoded(sheetOf(pictures, 8, 200), look));
      say(`${look}: ${pictures.length} pictures`);
    }
    if (faults > 0 && !report)
      throw new Refusal(
        `${faults} ${faults === 1 ? 'thing is' : 'things are'} wrong with these movements, and nothing was written`,
        {
          fix: 'Take another stretch of the recording, let by what is meant with "lets" and "except", or write it all the same with --report',
        },
      );
    for (const { file, bytes, clips } of written)
      say(
        `${file}: ${(bytes / 1024).toFixed(0)} KB, ${clips.length} ${clips.length === 1 ? 'movement' : 'movements'}`,
      );
    return { written, ...(look === undefined ? {} : { picture: look }) };
  },
});
