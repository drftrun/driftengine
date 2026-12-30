/** What every task that opens the game may be told about how it is opened. */
import { DEVICES } from '@driftengine/core/scripts/devices.mjs';
import { Refusal } from '../task.ts';
import type { StageOptions } from './stage.ts';

export const STAGE_OPTIONS = {
  backend: {
    kind: 'choice',
    of: ['webgpu', 'webgl2'],
    about: 'Which of the two draws it: webgpu where left out',
  },
  size: { kind: 'text', about: 'How large the window is, as 1280x720' },
  phone: { kind: 'flag', about: "In a phone's window, with a finger for a pointer" },
  device: {
    kind: 'choice',
    of: Object.keys(DEVICES) as readonly string[],
    about: 'On a worse machine than this one',
  },
  page: { kind: 'text', about: 'The page the game is on, where it is not the first: demo/' },
  url: { kind: 'text', about: 'Where the game runs already, instead of a server of its own' },
  save: { kind: 'text', about: 'Go on from a save: one the game has a name for, or a file' },
  seed: { kind: 'number', about: 'What Math.random begins with: 1 where left out' },
} as const;

export function stageOf(
  options: {
    readonly backend?: string;
    readonly size?: string;
    readonly phone?: boolean;
    readonly device?: string;
    readonly url?: string;
    readonly page?: string;
    readonly save?: string;
    readonly seed?: number;
  },
  root: string,
): StageOptions {
  const { size, backend, phone, device, url, seed, page, save } = options;
  const [, wide, high] = /^(\d+)x(\d+)$/.exec(size ?? '1280x720') ?? [];
  if (wide === undefined || high === undefined)
    throw new Refusal(`${size} is no size`, { fix: 'As --size 1920x1080' });
  return {
    root,
    width: Number(wide),
    height: Number(high),
    ...(backend === undefined ? {} : { backend: backend as 'webgpu' | 'webgl2' }),
    ...(phone === true ? { isPhone: true } : {}),
    ...(device === undefined ? {} : { device }),
    ...(url === undefined ? {} : { url }),
    ...(page === undefined ? {} : { page }),
    ...(save === undefined ? {} : { save }),
    ...(seed === undefined ? {} : { seed }),
  };
}
