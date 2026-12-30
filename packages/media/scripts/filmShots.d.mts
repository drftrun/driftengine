import type { FilmMoment, FilmOptions, FilmReport, FilmTitle } from './film.mjs';

/** Where a shot's camera is, as `ToolView` of `@driftengine/core` has it. */
export interface ShotCamera {
  readonly eye: readonly [x: number, y: number, z: number];
  readonly at: readonly [x: number, y: number, z: number];
  /** How far it sees up and down, in degrees: 50 where absent. */
  readonly fov?: number;
}
export interface FilmShot {
  /** What it is called where it is kept. Its number where absent. */
  readonly name?: string;
  /** How long it is: in beats of the music, or in seconds. One of the two. */
  readonly beats?: number;
  readonly seconds?: number;
  /** One of the game's places and one of its acts, by what `forTools()` calls them. */
  readonly place?: string;
  readonly act?: string;
  /** Where the camera goes through, from rest and to rest. The game's own where absent. */
  readonly camera?: readonly ShotCamera[];
  readonly title?: FilmTitle | readonly FilmTitle[];
  readonly script?: readonly FilmMoment[];
  /** An address of its own, as it is seen from the list's. */
  readonly url?: string;
  readonly ready?: string;
  readonly skip?: number;
}
export interface ShotList {
  readonly url: string;
  readonly out?: string;
  readonly fps?: number;
  readonly size?: string;
  /** The same trailer in several sizes, each by the name its file ends with. */
  readonly sizes?: Readonly<Record<string, string>>;
  readonly music?: {
    readonly file: string;
    readonly bpm?: number;
    /** Where its first beat is, in seconds. */
    readonly begins?: number;
    readonly gain?: number;
    /** How long it takes to go out at the end, in seconds: 1 where absent. */
    readonly fade?: number;
  };
  /** What the game sounds like, too: `page` where there is no music, and `none` where there is. */
  readonly sound?: 'page' | 'none';
  readonly ready?: string;
  readonly skip?: number;
  readonly shots: readonly FilmShot[];
}

/** Film every shot of a list that is not filmed yet, and join them. Answers the files that were made. */
export function filmShots(
  list: ShotList,
  how: {
    readonly film: (options: FilmOptions) => Promise<FilmReport>;
    readonly folder?: string;
    /** Film all of them, also those that are as they were. */
    readonly again?: boolean;
    readonly say?: (line: string) => void;
  },
): Promise<string[]>;
