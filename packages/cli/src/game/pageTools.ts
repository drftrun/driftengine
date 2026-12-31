/**
 * What the tools run in the page, beside the game: watching whoever is in the picture, and finding a joint to look at.
 *
 * It is served to the page by the tools' own server and imports the game's own `@driftengine/animation`, so what watches is what the
 * game was made with. It is given to the page as a module and never to a player.
 */
import type { ToolFigure } from '@driftengine/core';
import { FigureWatch } from '@driftengine/animation';

interface Clock {
  after: ((frame: number, seconds: number) => void) | null;
}
const page = globalThis as unknown as {
  __driftengineClock?: Clock;
  __driftengineGame?: { figures?(): readonly ToolFigure[] };
  __driftenginePage?: typeof tools;
};

let watches = new Map<string, FigureWatch>();
let lets: Record<string, number> = {};
/** From when on whoever says nothing of it is taken to hold still, in seconds of the watch, and how long that has gone on. */
let stillFrom: number | null = null;
let watched = 0;

const figures = (): readonly ToolFigure[] => page.__driftengineGame?.figures?.() ?? [];

function seen(_frame: number, seconds: number): void {
  watched += seconds;
  const isStill = stillFrom !== null && watched >= stillFrom;
  for (const figure of figures()) {
    let watch = watches.get(figure.name);
    if (watch === undefined) {
      const { limits, touch, ground, leaves } = figure;
      watch = new FigureWatch(
        figure.joints as never,
        figure.person as never,
        figure.rest as never,
        {
          ...(limits === undefined ? {} : { limits: limits as never }),
          ...(touch === undefined ? {} : { touch: touch as never }),
          ...(ground === undefined ? {} : { ground: ground as never }),
          ...(leaves === undefined ? {} : { leaves }),
          lets,
        },
      );
      watches.set(figure.name, watch);
    }
    const told = figure.told?.();
    const aims = figure.aims?.();
    watch.see(figure.pose() as never, figure.at(), seconds, {
      stands: figure.stands?.() ?? true,
      isStill: figure.isStill?.() ?? isStill,
      isCut: figure.isCut?.() ?? false,
      ...(told === undefined ? {} : { told: told as never }),
      ...(aims === undefined ? {} : { aims }),
    });
  }
}

/** Where a joint is in the world, by the pose as it is drawn. */
function jointAt(figure: ToolFigure, joint: number): [number, number, number] {
  const { translation: t, rotation: q, scale: s } = figure.pose();
  let [x, y, z] = [0, 0, 0];
  for (let j = joint; j >= 0; j = figure.joints[j]!.parent) {
    const [px, py, pz] = [x * s[j * 3]!, y * s[j * 3 + 1]!, z * s[j * 3 + 2]!];
    const [qx, qy, qz, qw] = [q[j * 4]!, q[j * 4 + 1]!, q[j * 4 + 2]!, q[j * 4 + 3]!];
    const [tx, ty, tz] = [
      2 * (qy * pz - qz * py),
      2 * (qz * px - qx * pz),
      2 * (qx * py - qy * px),
    ];
    x = px + qw * tx + qy * tz - qz * ty + t[j * 3]!;
    y = py + qw * ty + qz * tx - qx * tz + t[j * 3 + 1]!;
    z = pz + qw * tz + qx * ty - qy * tx + t[j * 3 + 2]!;
  }
  const m = figure.at();
  return [
    m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
    m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
    m[2]! * x + m[6]! * y + m[10]! * z + m[14]!,
  ];
}

const tools = {
  /** Begin to watch everybody, letting by what is said, and from when on they hold still where they are to. */
  watch(let_: Record<string, number>, still: number | null = null): void {
    lets = let_;
    stillFrom = still;
    watched = 0;
    watches = new Map();
    if (page.__driftengineClock !== undefined) page.__driftengineClock.after = seen;
  },
  /** From now on they may move again. */
  moves(): void {
    stillFrom = null;
  },
  /** What was found of each, and that somebody was seen at all. */
  found(): {
    name: string;
    pictures: number;
    found: { kind: string; joint: string; much: number; seconds: number; says: string }[];
  }[] {
    if (page.__driftengineClock !== undefined) page.__driftengineClock.after = null;
    return [...watches].map(([name, watch]) => ({
      name,
      pictures: watch.pictures,
      /* A game that has an engine from before `causes` has every joint told by itself. */
      found: (typeof watch.causes === 'function' ? watch.causes() : watch.found()).map(
        ({ kind, name: joint, much, seconds, says }) => ({
          kind,
          joint,
          much,
          seconds,
          says,
        }),
      ),
    }));
  },
  /** Where somebody's joint is, and which way they face, for a picture of it. */
  where(
    who: string | null,
    joint: string | null,
  ): { at: [number, number, number]; faces: [number, number, number]; size: number } {
    const all = figures();
    const figure = who === null ? all[0] : all.find(({ name }) => name === who);
    if (figure === undefined)
      throw new Error(
        `nobody ${who === null ? 'is in the picture' : `is called "${who}"`}. There ${all.length === 1 ? 'is' : 'are'} ${all.map(({ name }) => name).join(', ') || 'none: forTools({ figures })'}`,
      );
    const m = figure.at();
    const faces: [number, number, number] = [m[8]!, m[9]!, m[10]!];
    if (joint === null) {
      const places = figure.joints.map((_, j) => jointAt(figure, j));
      const [low, high] = [
        Math.min(...places.map(([, y]) => y)),
        Math.max(...places.map(([, y]) => y)),
      ];
      return { at: [m[12]!, (low + high) / 2, m[14]!], faces, size: high - low };
    }
    const j = figure.joints.findIndex(({ name }) => name === joint);
    if (j < 0)
      throw new Error(
        `${figure.name} has no joint "${joint}". There are ${figure.joints
          .map(({ name }) => name)
          .slice(0, 80)
          .join(', ')}`,
      );
    return { at: jointAt(figure, j), faces, size: 0.35 };
  },
};
page.__driftenginePage = tools;
export type PageTools = typeof tools;
