/**
 * The sounds the engine makes by itself, by the name a file holds, and what a burst of particles can be made of.
 *
 * A field for a sound takes one of these, `none`, or a file under `assets/`: whatever makes a noise in a game can make
 * another, and nothing is heard that nobody can change. How each is made is in `hud/sound.ts`.
 */
export const SOUNDS = {
  coin: 'Coin',
  jump: 'Jump',
  hit: 'Hit',
  boom: 'Explosion',
  click: 'Click',
  win: 'Win',
  lose: 'Lose',
  laser: 'Laser',
  shot: 'Gunshot',
  step: 'Step',
  swing: 'Swing',
  punch: 'Punch',
  slam: 'Heavy blow',
  guard: 'Guarded blow',
  thud: 'Fall',
  splash: 'Splash',
  metal: 'Metal',
  bell: 'Bell',
  beep: 'Beep',
  go: 'Start',
  engine: 'Engine',
  skid: 'Tyres',
  wind: 'Wind',
  water: 'Water',
  fire: 'Fire',
  rain: 'Rain',
  thunder: 'Thunder',
  hum: 'Machine hum',
  birds: 'Birds',
} as const;

/** The music the engine makes by itself, by the scene it suits. How each is made is in `hud/tunes.ts`. */
export const TUNES = {
  calm: 'Calm',
  wonder: 'Wonder',
  night: 'Night',
  tense: 'Tense',
  chase: 'Chase',
  fight: 'Fight',
  arcade: 'Arcade',
} as const;
export type TuneName = keyof typeof TUNES;

/** Whether a name is of a tune the engine makes. */
export const isTune = (name: string): name is TuneName => Object.hasOwn(TUNES, name);

/** Whether a name is of music there is: a tune, none, or a file. */
export const isMusic = (name: string): boolean =>
  name === 'none' || name.startsWith('assets/') || isTune(name);

/** Whether a name is of a sound there is: one of these, none, or a file. */
export const isSound = (name: string): boolean =>
  name === 'none' || name.startsWith('assets/') || Object.hasOwn(SOUNDS, name);

/** What a burst of particles can be made of, where a field asks what is seen as something happens. */
export const EFFECTS = {
  none: 'Nothing',
  sparks: 'Sparks',
  flash: 'Flash of a shot',
  smoke: 'Smoke',
  dust: 'Dust',
  fire: 'Fire',
  splash: 'Water',
  stars: 'Stars',
  magic: 'Magic',
  confetti: 'Confetti',
  bubbles: 'Bubbles',
  leaves: 'Leaves',
} as const;
