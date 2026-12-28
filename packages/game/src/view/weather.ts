/**
 * What falls from the sky of a scene, and what it leaves on the ground: rain, a storm, snow or hail, beginning and ending
 * over a while, wetting the ground and drying from it, lying and melting.
 *
 * **A change of weather is asked for in a moment and takes its time.** A rule that says `rain` starts a drizzle that grows; one
 * that says `clear` lets it end, and the street dries long after. A scene that begins in the rain is wet already.
 *
 * What it gives up: how far it has got is the picture's own and in no save, so a game loaded in the middle of a change begins
 * at its end.
 */
import { PRECIPITATION as USUAL, Precipitation } from '@driftengine/core';
import type {
  Camera,
  Environment,
  PrecipitationKind,
  PrecipitationLook,
  RendererApi,
  ShadowCasters,
} from '@driftengine/core';

interface Kind {
  readonly kind: PrecipitationKind;
  /** How wet the ground gets, and how dark it is under such a sky. */
  readonly wet: number;
  readonly gloom: number;
  /** How much more of it there is, and how much larger and faster, than what is asked for. */
  readonly more: number;
}

const KINDS: Readonly<Record<string, Kind>> = {
  rain: { kind: 'rain', wet: 0.8, gloom: 0.45, more: 1 },
  storm: { kind: 'rain', wet: 1, gloom: 0.75, more: 1.35 },
  snow: { kind: 'snow', wet: 0, gloom: 0.45, more: 1 },
  hail: { kind: 'hail', wet: 0.5, gloom: 0.6, more: 1 },
};

/** Of the time a change of weather takes: how long what falls takes to begin or end, and the ground to dry, to turn white and to thaw. */
const BEGINS = 0.4;
const DRIES = 3;
const COVERS = 2;
const THAWS = 3;

/** What of the weather lies on somebody or something that goes about: a little of the wet, and no snow. */
export const WEATHER_ON_MOVERS = 0.2;

const unit = (value: number): number => Math.min(1, Math.max(0, value));
const toward = (from: number, to: number, step: number): number =>
  from < to ? Math.min(to, from + step) : Math.max(to, from - step);

export class Weather {
  /** From 0 to 1: how hard it falls now, how wet it is, how much snow lies, and how dark the sky makes it. */
  amount = 0;
  wet = 0;
  lying = 0;
  gloom = 0;
  private puddles = 0;
  private now: Kind | null = null;
  private falling: Precipitation | null = null;
  private readonly look: Partial<PrecipitationLook> & { kind?: PrecipitationKind } = {};
  private told = '';
  private begun: unknown = null;

  /** `share`: how many of the drops there are on this device. See `dropsFor` in `quality.ts`. */
  constructor(
    private readonly renderer: RendererApi,
    public share: number,
  ) {}

  /** Bring it on by a frame. `run` is what is played: another one begins as it is and not as the last left off. */
  update(w: Readonly<Record<string, unknown>>, dt: number, run: unknown): void {
    const asked = KINDS[String(w['weather'])] ?? null;
    const hard = asked === null ? 0 : unit(Number(w['fall']) * asked.more);
    const ground = unit(Number(w['snowGround']));
    const white = asked?.kind === 'snow' ? Math.max(ground, unit(Number(w['gathers']))) : ground;
    const wet = asked === null ? 0 : asked.wet * (0.4 + 0.6 * hard);
    const gloom = asked?.gloom ?? 0;
    this.puddles = unit(Number(w['puddles']));
    if (run !== this.begun) {
      this.begun = run;
      this.now = asked;
      this.amount = hard;
      this.wet = wet;
      this.lying = white;
      this.gloom = gloom;
    }
    const turns = Math.max(Number(w['weatherTurns']), 0.01);
    const step = dt / turns;
    /* One kind ends before another begins, but rain and a storm are one. */
    if (this.amount === 0) this.now = asked;
    const goesOn = this.now?.kind === asked?.kind;
    this.amount = toward(this.amount, goesOn ? hard : 0, step / BEGINS);
    if (goesOn) this.now = asked;
    this.wet = toward(this.wet, wet, wet > this.wet ? step : step / DRIES);
    this.lying = toward(this.lying, white, white > this.lying ? step / COVERS : step / THAWS);
    this.gloom = toward(this.gloom, gloom, step / BEGINS);
    this.tell(w);
  }

  /** What falls, as the scene says it: told again only where a number of it changed. */
  private tell(w: Readonly<Record<string, unknown>>): void {
    const { now, look } = this;
    if (now === null) return;
    const size = Math.max(0.05, Number(w['fallSize']));
    const speed = Math.max(0.05, Number(w['fallSpeed']));
    const splashes = unit(Number(w['splashes']));
    const said = `${now.kind} ${now.more} ${size} ${speed} ${splashes} ${this.share}`;
    if (said === this.told && this.falling !== null) return;
    this.told = said;
    const usual = USUAL[now.kind];
    look.kind = now.kind;
    look.count = Math.round(usual.count * this.share);
    look.sizeM = usual.sizeM * size * (now.more > 1 ? 1.12 : 1);
    look.speedMps = usual.speedMps * speed * (now.more > 1 ? 1.15 : 1);
    look.splashes = usual.splashes * splashes;
    look.splashSizeM = usual.splashSizeM * Math.sqrt(size);
    if (this.falling === null) this.falling = new Precipitation(look);
    else this.falling.set(look);
  }

  /** Let it fall for a frame round the eye, on the scene's one wind. */
  fall(dt: number, eye: ArrayLike<number>, windX: number, windZ: number): void {
    const { falling } = this;
    if (falling === null) {
      /* Snow that lies where nothing falls has roofs to stay out from under all the same. */
      if (this.lying <= 0) return;
      this.falling = new Precipitation({ kind: 'snow' });
    }
    this.falling?.setAmount(this.amount);
    this.falling?.update(dt, eye[0] as number, eye[1] as number, eye[2] as number, windX, windZ);
  }

  /** What the ground is told. */
  ground(env: Environment): void {
    env.wetness = this.wet;
    env.puddles = this.puddles;
    env.rain = this.now?.kind === 'rain' ? this.amount : 0;
    env.snow = this.lying;
  }

  /** What keeps it off, with the shadows and before the frame. */
  shelter(casters: ShadowCasters): void {
    if (this.amount > 0 || this.wet > 0 || this.lying > 0)
      this.falling?.shelter(this.renderer, casters);
  }

  draw(camera: Camera, env: Environment): void {
    if (this.falling !== null && this.amount > 0)
      this.renderer.drawPrecipitation(this.falling, camera, env);
  }
}
