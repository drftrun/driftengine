/** Something that happens while a page is filmed, `at` so many seconds after the first picture that is kept. Places are pixels from the top left. */
export interface FilmMoment {
  readonly at: number;
  /** Hold exactly these keys from here on, by their `KeyboardEvent.code`: an empty list lets go of all. */
  readonly hold?: readonly string[];
  /** Press a key and let go of it, beside whatever is held. */
  readonly tap?: string;
  readonly click?: readonly [x: number, y: number];
  readonly move?: readonly [x: number, y: number];
  readonly down?: readonly [x: number, y: number];
  readonly up?: readonly [x: number, y: number];
  /** Have exactly these fingers on the glass, each in the order of whose it is, or null for one that is not. */
  readonly touch?: readonly ({ readonly x: number; readonly y: number } | null)[];
  /** Done in the page: a function that names nothing outside itself, or its text. */
  readonly run?: string | (() => void);
}

export interface FilmOptions {
  /** The address of the running page. */
  readonly url: string;
  readonly seconds: number;
  /** An `.mp4`. `film.mp4` where absent. */
  readonly out?: string;
  /** Pictures a second: 60 where absent. */
  readonly fps?: number;
  /** 1920 by 1080 where absent. Both even. */
  readonly width?: number;
  readonly height?: number;
  /** True in the page once it can be filmed. Where absent, once there is a canvas and a loop that runs. */
  readonly ready?: string;
  /** How long it may take to be, in milliseconds: a minute where absent. */
  readonly bootMs?: number;
  /** Seconds that are played before the first picture that is kept: 1 where absent. */
  readonly skip?: number;
  readonly script?: readonly FilmMoment[];
  /** Done in the page before every picture, those that are skipped too, with the seconds of the film and the picture's number. */
  readonly each?: string | ((seconds: number, picture: number) => void) | null;
  /** What the page plays, which is what is meant where absent, or nothing of it. */
  readonly sound?: 'page' | 'none';
  /** What answers in the page which keys are held from its first picture on, as text. */
  readonly heldBy?: string | null;
  /** Words over the pictures, white with a shadow, by the seconds of the film. */
  readonly titles?: readonly FilmTitle[];
  /** A file laid under it from the first picture on, in anything the browser decodes. */
  readonly track?: string | null;
  readonly trackGain?: number;
  /** Which canvas, by a selector: the largest where absent. */
  readonly canvas?: string | null;
  /** Film the whole page, with what lies over the canvas. Slower. */
  readonly page?: boolean;
  /** How many times as fine the page is drawn as the film is, each way. */
  readonly scale?: number;
  readonly backend?: 'webgpu' | 'webgl2' | null;
  readonly phone?: boolean;
  /** Bits a second, for the browser's encoder. */
  readonly bitrate?: number;
  /** `auto` where absent: the browser where it can, and ffmpeg where it cannot. */
  readonly encoder?: 'auto' | 'browser' | 'ffmpeg';
  readonly flags?: readonly string[] | null;
  readonly headless?: boolean;
  readonly say?: (line: string) => void;
}

/** Words over a film, in the middle of its width. A line break is one there too. */
export interface FilmTitle {
  readonly text: string;
  /** When they come and how long they stay, in seconds: from the first picture to the last where absent. */
  readonly at?: number;
  readonly for?: number;
  readonly place?: 'high' | 'middle' | 'low';
  /** How tall a letter is, as a share of the picture's shorter side: 0.09 where absent. */
  readonly size?: number;
}

export interface FilmReport {
  /** Where the file is, in full. */
  readonly out: string;
  readonly pictures: number;
  readonly seconds: number;
  readonly fps: number;
  readonly width: number;
  readonly height: number;
  /** How large the canvas was that the pictures were taken from. */
  readonly drawn: readonly [width: number, height: number] | null;
  readonly gpu: string;
  readonly encoder: string;
  readonly sound: 'AAC' | 'Opus' | null;
  /** What the page played that is not in the film, in words. */
  readonly unheard: readonly string[];
  /** What the page said on its console that looks like trouble. */
  readonly complaints: readonly string[];
}

/** Film a page to one file, picture by picture, however long each takes. */
export function film(options: FilmOptions): Promise<FilmReport>;

/** What was made, as lines to read. */
export function formatFilm(report: FilmReport): string[];
