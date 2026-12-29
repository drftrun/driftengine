import { describe, expect, it } from 'vitest';

import { AwakeFace, FACE } from './awakeFace.ts';
import { Speaking } from './speechMouth.ts';
import type { SpeakingOptions } from './speechMouth.ts';
import { MOUTH, speechTrack } from './speechTrack.ts';
import type { MouthMove, SpeechTrack } from './speechTrack.ts';

const FRAME = 1 / 60;
const RATE = 50;
/** The shapes of a face that has all the engine knows by name, and one that is nobody's. */
const NAMES = [...FACE, 'round', 'bite', 'ears'] as const;
const at = (name: (typeof NAMES)[number]): number => NAMES.indexOf(name);
const of = (name: MouthMove): number => MOUTH.indexOf(name);

type Told = Partial<Record<MouthMove, number>>;
/** A line of so many moments, and what a mouth does in some of them. */
const line = (
  moments: number,
  says: (i: number) => Told,
  more: Partial<SpeechTrack> = {},
): SpeechTrack =>
  speechTrack({
    ...more,
    rate: RATE,
    mouth: Array.from({ length: moments }, (_, i) =>
      MOUTH.map((name) => says(i)[name] ?? 0),
    ).flat(),
  });
/** The five of every picture from `from` to `to` seconds, and what the face shows then over `under`. */
function played(
  track: SpeechTrack | null,
  from: number,
  to: number,
  { frame = FRAME, under = () => Array<number>(NAMES.length).fill(0), ...options }: Playing = {},
): { t: number; mouth: number[]; face: number[] }[] {
  const speaks = new Speaking(NAMES, options);
  return Array.from({ length: Math.round((to - from) / frame) + 1 }, (_, i) => {
    const t = from + i * frame;
    const mouth = [...speaks.step(frame, track, t)];
    const face = under(t);
    speaks.over(face);
    return { t, mouth, face };
  });
}
type Playing = SpeakingOptions & { frame?: number; under?: (t: number) => number[] };
const when = <T extends { t: number }>(rows: readonly T[], t: number): T =>
  rows.reduce((best, row) => (Math.abs(row.t - t) < Math.abs(best.t - t) ? row : best));

describe('a mouth that speaks', () => {
  it('HAS ITS LIPS SHUT WHEN THE TRACK SAYS SO AND NOT BEFORE, out of an open mouth and whatever the face does', () => {
    /* An A, and an M a fifth of a second into it that lasts one moment, said by somebody out of breath who bares their teeth and draws an O. */
    const track = line(30, (i) => (i === 10 ? { shut: 1 } : { open: 0.9, wide: 0.4 }));
    const rows = played(track, -0.2, 0.7, {
      under: () => NAMES.map((name) => ({ jaw: 0.6, bare: 0.7, round: 0.5 })[name as string] ?? 0),
    });
    const { face: met, mouth } = when(rows, 0.2);
    expect(mouth[of('shut')]!).toBeCloseTo(1, 5);
    expect(mouth[of('open')]!).toBeLessThan(1e-5);
    expect(met[at('press')]!).toBeGreaterThan(0.85);
    for (const name of ['jaw', 'bare', 'round', 'bite'] as const)
      expect(met[at(name)]!, name).toBeLessThan(1e-6);
    /* A tenth of a second to either side the mouth is as open as it was. */
    for (const t of [0.1, 0.3]) {
      expect(when(rows, t).face[at('press')]!, `${t}`).toBeLessThan(0.01);
      expect(when(rows, t).face[at('jaw')]!, `${t}`).toBeGreaterThan(0.5);
    }
    /* A picture hardly ever falls on the very moment, and the one nearest to it has them shut all the same. */
    for (const late of [0.002, 0.005, 0.008]) {
      const near = when(played(track, late - 0.2, 0.7), 0.2).face;
      expect(near[at('jaw')]!, `${late}`).toBeLessThan(0.05);
      expect(near[at('press')]!, `${late}`).toBeGreaterThan(0.8);
    }
  });

  it('SETS OUT FOR A SOUND BEFORE IT, IS THERE WITH IT AND IS SLOWER TO LEAVE IT', () => {
    const one = (i: number): Told => (i === 25 ? { round: 1 } : {});
    const round = (t: number, more: Partial<SpeechTrack> = {}, options: Playing = {}): number =>
      when(played(line(60, one, more), 0, 1, { frame: 0.01, ...options }), t).mouth[of('round')]!;
    expect(round(0.5)).toBeCloseTo(1, 5);
    expect(round(0.5 - 0.05)).toBeGreaterThan(0.2);
    expect(round(0.5 + 0.05)).toBeGreaterThan(round(0.5 - 0.05) + 0.1);
    for (const t of [0.5 - 0.1, 0.5 + 0.14]) expect(round(t), `${t}`).toBe(0);
    /* A line whose maker saw to that already says so, over what the mouth was made with. */
    expect(round(0.5 - 0.05, { lead: 0, lag: 0 })).toBe(0);
    expect(round(0.5 - 0.05, { lead: 0 }, { lead: 0.2 })).toBe(0);
    expect(round(0.5 - 0.15, {}, { lead: 0.2 })).toBeGreaterThan(0.1);
    expect(() => new Speaking(NAMES, { lag: 120 })).toThrow('in seconds');
  });

  it('NEVER JUMPS FROM ONE PICTURE TO THE NEXT: from sound to sound, begun in the middle and cut off in it', () => {
    const KINDS: readonly Told[] = [
      { open: 1, wide: 0.5 },
      { shut: 1 },
      { round: 1, open: 0.4 },
      { bite: 1 },
      { shut: 1 },
      { wide: 1 },
    ];
    /* Every sound at once in the next moment, which no tool should write. */
    const harsh = line(150, (i) => KINDS[Math.floor(i / 5) % KINDS.length]!);
    const speaks = new Speaking(NAMES);
    let last = Array<number>(NAMES.length).fill(0);
    let most = 0;
    for (let i = 0; i < 150; i += 1) {
      /* Begun half a second into it, and stopped two seconds after that. */
      speaks.step(FRAME, i < 120 ? harsh : null, 0.5 + i * FRAME);
      const now = Array<number>(NAMES.length).fill(0);
      speaks.over(now);
      const moved = Math.max(...now.map((each, k) => Math.abs(each - last[k]!)));
      if (i >= 120) expect(moved, `cut off, ${i}`).toBeLessThan(0.2);
      most = Math.max(most, moved);
      last = now;
    }
    expect(most).toBeGreaterThan(0.2);
    expect(most).toBeLessThan(0.45);
    expect(Math.max(...last)).toBe(0);
  });

  it('LIES OVER A MOOD AND LEAVES THE REST OF THE FACE TO IT, to the last bit where nothing is said', () => {
    const face = new AwakeFace(5);
    const under = (): number[] => [...face.step(FRAME, { joy: 0.8, keen: 0.4 }), 0, 0, 0.25];
    for (let i = 0; i < 120; i += 1) under();
    const speaks = new Speaking(NAMES);
    const says = line(80, () => ({ open: 0.8, wide: 0.3 }));
    for (let i = 0; i < 60; i += 1) {
      const was = under();
      const now = [...was];
      speaks.step(FRAME, says, i * FRAME);
      speaks.over(now);
      for (const name of ['blink', 'glare', 'brows', 'sorrow', 'smile', 'ears'] as const)
        expect(now[at(name)], name).toBe(was[at(name)]);
      if (i > 10) expect(now[at('jaw')]!).toBeGreaterThan(0.4);
      /* Lips that are pressed together over something are not while they speak. */
      if (i > 10) expect(now[at('press')]!).toBeLessThan(was[at('press')]! * 0.5);
    }
    for (let i = 0; i < 60; i += 1) speaks.step(FRAME, null, 0);
    const [was, now] = [under(), [] as number[]];
    now.push(...was);
    speaks.over(now);
    expect(now).toEqual(was);
  });

  it('GOES BY WHAT A MESH CALLS ITS SHAPES, where a game says which is which', () => {
    const shapes = {
      open: { gape: 0.5 },
      round: { pucker: 1, grin: -1 },
      shut: { seal: 1, pucker: 0 },
    };
    const names = ['grin', null, 'seal', 'pucker', 'gape'];
    const speaks = new Speaking(names, { shapes });
    const shows = (told: Told): number[] => {
      for (let i = 0; i < 30; i += 1)
        speaks.step(
          FRAME,
          line(100, () => told),
          i * FRAME,
        );
      const face = [0.5, 0.5, 0.25, 0, 0.75];
      speaks.over(face);
      return face;
    };
    const near = (got: number[], wanted: number[]): void =>
      wanted.forEach((each, i) => expect(got[i], `${names[i]}`).toBeCloseTo(each, 2));
    near(shows({ round: 1 }), [0, 0.5, 0, 1, 0.75]);
    /* What opens a mouth is taken away by lips that shut without being told, and a shape that keeps them together is left them where it is. */
    near(shows({ shut: 1, round: 1 }), [0, 0.5, 1, 1, 0]);
    near(shows({ open: 1 }), [0.5, 0.5, 0, 0, 0.75]);
    expect(() => new Speaking(['Mouth_A', 'Mouth_O'])).toThrow('Mouth_A, Mouth_O');
  });

  it('IS THE SAME AT ANY NUMBER OF PICTURES A SECOND', () => {
    const track = line(60, (i) => ({
      open: 0.5 + 0.4 * Math.sin(i / 3),
      shut: i % 17 === 0 ? 1 : 0,
    }));
    const [few, many] = [30, 120].map((rate) => played(track, -0.2, 1.1, { frame: 1 / rate }));
    for (const row of few!)
      if (row.t > -0.1)
        row.mouth.forEach((each, k) =>
          expect(each, `${MOUTH[k]} at ${row.t}`).toBeCloseTo(when(many!, row.t).mouth[k]!, 3),
        );
  });
});
