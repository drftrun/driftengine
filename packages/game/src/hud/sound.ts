/**
 * What a game sounds like: files from the project and a small set the engine makes by itself, near and far.
 *
 * The built-in ones are made from noise and tones when the first is asked for, so a game with no sound files is not
 * silent and is not larger. A browser lets a page be heard after a press, so nothing starts before `wake`.
 */
import { SOUND_SPEED, lastStrike, strikePlace, strikeTime } from '../view/lightning.ts';
import {
  ambienceBuffer,
  audioContextConstructor,
  claimPlaybackSession,
  distanceGain,
  fireLoopBuffer,
  metalBuffer,
  noiseBuffer,
  stereoPan,
  toneBuffer,
  waterLoopBuffer,
  windLoopBuffer,
  impulseResponse,
} from '@driftengine/audio';
import type { Camera } from '@driftengine/core';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Car } from '../runtime/vehicle.ts';
import type { AssetSource } from '../view/images.ts';
import { Music, musicFor } from './music.ts';
import type { MusicScreen } from './music.ts';
import { isTune } from '../project/soundNames.ts';
import { TUNE_RATE, tuneInPieces } from './tunes.ts';

type Maker = (ctx: BaseAudioContext) => AudioBuffer;

/** Several buffers over one another, each starting a little later. */
function laid(
  ctx: BaseAudioContext,
  parts: readonly (readonly [AudioBuffer, number, number])[],
): AudioBuffer {
  const length = Math.max(
    ...parts.map(([one, at]) => one.length + Math.round(at * ctx.sampleRate)),
  );
  const out = ctx.createBuffer(1, length, ctx.sampleRate);
  const into = out.getChannelData(0);
  for (const [one, at, gain] of parts) {
    const from = one.getChannelData(0);
    const start = Math.round(at * ctx.sampleRate);
    for (let i = 0; i < from.length; i += 1)
      into[start + i] = (into[start + i] as number) + (from[i] as number) * gain;
  }
  return out;
}

const BUILT: Readonly<Record<string, Maker>> = {
  coin: (c) =>
    laid(c, [
      [toneBuffer(c, 0.09, 988, 988, 2), 0, 0.5],
      [toneBuffer(c, 0.34, 1319, 1319, 4), 0.07, 0.5],
    ]),
  jump: (c) => toneBuffer(c, 0.2, 260, 620, 3),
  hit: (c) =>
    laid(c, [
      [noiseBuffer(c, 0.16, 9, (t) => 1 - t * 0.6), 0, 0.7],
      [toneBuffer(c, 0.2, 160, 60, 5), 0, 0.8],
    ]),
  thunder: (c) =>
    laid(c, [
      [noiseBuffer(c, 4.2, 0.75, (t) => 0.1 - t * 0.015), 0, 1],
      [toneBuffer(c, 2.8, 48, 26, 1.6), 0.08, 0.7],
    ]),
  boom: (c) =>
    laid(c, [
      [noiseBuffer(c, 1.3, 3.2, (t) => 0.5 - t * 0.4), 0, 0.9],
      [toneBuffer(c, 0.9, 90, 28, 3), 0, 1],
    ]),
  click: (c) => toneBuffer(c, 0.045, 1500, 900, 5),
  win: (c) =>
    laid(
      c,
      [523, 659, 784, 1047].map(
        (hz, i) => [toneBuffer(c, i === 3 ? 0.7 : 0.22, hz, hz, 3), i * 0.13, 0.42] as const,
      ),
    ),
  lose: (c) =>
    laid(
      c,
      [392, 330, 262].map(
        (hz, i) =>
          [toneBuffer(c, i === 2 ? 0.8 : 0.3, hz, hz * 0.94, 2.6), i * 0.22, 0.45] as const,
      ),
    ),
  laser: (c) => toneBuffer(c, 0.17, 1500, 240, 3.5),
  /* A crack with no note in it, and the room it was fired in after it. */
  shot: (c) =>
    laid(c, [
      [noiseBuffer(c, 0.03, 8, () => 1), 0, 1],
      [noiseBuffer(c, 0.5, 8, (t) => 0.62 - t * 0.55), 0.004, 0.75],
      [toneBuffer(c, 0.12, 190, 48, 6), 0, 0.9],
    ]),
  splash: (c) =>
    laid(c, [
      [noiseBuffer(c, 0.5, 5, (t) => 0.75 - t * 0.55), 0, 0.7],
      [toneBuffer(c, 0.16, 340, 120, 6), 0.02, 0.35],
      [noiseBuffer(c, 0.7, 4, (t) => 0.95 - t * 0.3), 0.12, 0.22],
    ]),
  /* Rubber that grips and lets go some hundreds of times a second, never quite evenly. */
  skid: (c) => {
    const out = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const into = out.getChannelData(0);
    for (let i = 0; i < into.length; i += 1) {
      const t = i / into.length;
      const waver = 5 * Math.sin(t * Math.PI * 2 * 7) + 3 * Math.sin(t * Math.PI * 2 * 19);
      const cry =
        Math.sin(t * Math.PI * 2 * 880 + waver) * 0.5 +
        Math.sin(t * Math.PI * 2 * 1230 - waver * 1.3) * 0.3 +
        Math.sin(t * Math.PI * 2 * 1790 + waver * 2) * 0.16;
      into[i] = cry * (0.7 + 0.3 * Math.sin(t * Math.PI * 2 * 23)) * 0.4;
    }
    return out;
  },
  step: (c) => noiseBuffer(c, 0.07, 10, (t) => 0.4 - t * 0.3),
  swing: (c) => noiseBuffer(c, 0.17, 7, (t) => 0.2 + Math.sin(t * Math.PI) * 0.45),
  punch: (c) =>
    laid(c, [
      [noiseBuffer(c, 0.09, 14, (t) => 0.95 - t * 0.5), 0, 0.8],
      [toneBuffer(c, 0.16, 210, 70, 6), 0, 0.9],
    ]),
  slam: (c) =>
    laid(c, [
      [noiseBuffer(c, 0.2, 9, (t) => 0.8 - t * 0.6), 0, 0.9],
      [toneBuffer(c, 0.34, 130, 42, 4.5), 0, 1],
      [noiseBuffer(c, 0.05, 20, () => 1), 0, 0.5],
    ]),
  guard: (c) =>
    laid(c, [
      [noiseBuffer(c, 0.08, 16, (t) => 0.5 - t * 0.3), 0, 0.6],
      [toneBuffer(c, 0.1, 330, 190, 6), 0, 0.5],
    ]),
  thud: (c) =>
    laid(c, [
      [noiseBuffer(c, 0.22, 8, (t) => 0.28 - t * 0.2), 0, 0.9],
      [toneBuffer(c, 0.24, 85, 38, 5), 0, 1],
    ]),
  beep: (c) => toneBuffer(c, 0.16, 440, 440, 2),
  go: (c) => toneBuffer(c, 0.6, 880, 880, 2.4),
  engine: (c) => {
    /* One turn of it, eight times over and joined to itself: four beats, each a thump with an edge, none quite the same. */
    const seconds = 0.8;
    const out = c.createBuffer(1, Math.round(seconds * c.sampleRate), c.sampleRate);
    const into = out.getChannelData(0);
    for (let i = 0; i < into.length; i += 1) {
      const t = i / into.length;
      const turn = t * 16;
      const beat = turn * 4;
      const k = beat - Math.floor(beat);
      const which = Math.floor(beat) % 4;
      const thump =
        Math.sin(k * Math.PI * 2) * Math.exp(-k * 3.2) * ([1, 0.82, 0.94, 0.76][which] as number);
      const body =
        Math.sin(turn * Math.PI * 4) * 0.35 +
        Math.sin(turn * Math.PI * 8 + 0.4) * 0.22 +
        Math.sin(turn * Math.PI * 12 + 1) * 0.12;
      const edge = Math.sin(turn * Math.PI * 34) * 0.05 + Math.sin(turn * Math.PI * 58 + 2) * 0.035;
      into[i] = Math.tanh((thump * 0.8 + body + edge) * 1.3) * 0.5;
    }
    return out;
  },
  bell: (c) =>
    laid(c, [
      [metalBuffer(c, 1.3, 660, 2.6), 0, 0.6],
      [toneBuffer(c, 1.1, 660, 655, 3), 0, 0.35],
    ]),
  hum: (c) =>
    laid(c, [
      [toneBuffer(c, 2, 55, 55, 0), 0, 0.4],
      [toneBuffer(c, 2, 110, 110, 0), 0, 0.2],
    ]),
  metal: (c) => metalBuffer(c, 0.8, 520, 4),
  wind: (c) => windLoopBuffer(c, 6),
  water: (c) => waterLoopBuffer(c, 6),
  fire: (c) => fireLoopBuffer(c, 5),
  rain: (c) =>
    ambienceBuffer(c, {
      seconds: 5,
      colour: 0.75,
      transientRate: 60,
      transientDecay: 0.01,
      gain: 0.5,
    }),
  birds: (c) =>
    laid(
      c,
      Array.from(
        { length: 14 },
        (_, i) =>
          [
            toneBuffer(c, 0.11, 2300 + ((i * 577) % 1500), 3100 - ((i * 331) % 900), 3),
            ((i * 137) % 60) / 10,
            0.12,
          ] as const,
      ),
    ),
};

/** What goes on for as long as a thing does something: the field that says what it is, and when it is heard. */
const LASTING: readonly {
  readonly type: string;
  readonly loud: number;
  readonly on: (thing: Thing) => boolean;
}[] = [
  { type: 'particles', loud: 0.5, on: (one) => one.on('particles', 'running') },
  { type: 'water', loud: 0.5, on: () => true },
  { type: 'light', loud: 0.3, on: (one) => one.number('light', 'strength') > 0 },
  { type: 'motion', loud: 0.4, on: (one) => one.on('motion', 'running') },
  { type: 'scatter', loud: 0.4, on: () => true },
];

interface Voice {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly pan: StereoPannerNode;
  readonly key: string;
}

/** Plays what a run asks to be heard, and what goes on by itself, from where the camera is. */
export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  /** Everything that lasts and can be heard, by whose it is and which of their sounds. */
  private readonly voices = new Map<string, Voice>();
  /** What was begun, by the same name: one that ends by itself is not begun again until it was let go. */
  private readonly begun = new Map<string, string>();
  private readonly wanted = new Set<string>();
  /** Kept from scene to scene: the same piece in the next one goes on as it is. */
  private readonly music = new Music((piece) =>
    this.buffer(piece.startsWith('assets/') ? piece : null, piece),
  );
  private readonly ear = [0, 0, 0];
  private yaw = 0;
  muted = false;

  constructor(
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
  ) {}

  /**
   * Start making sound, once the page has been touched: a browser allows none before, and says so in its console.
   * Called at the start of a game and at every press, so one that began by itself is heard from the first of them.
   */
  wake(): void {
    if (this.ctx === null && navigator.userActivation?.hasBeenActive === false) return;
    if (this.ctx !== null) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Context = audioContextConstructor();
    if (Context === undefined) return;
    claimPlaybackSession();
    this.ctx = new Context();
    this.out = this.ctx.createGain();
    this.out.gain.value = this.muted ? 0 : 1;
    this.out.connect(this.ctx.destination);
    /* What is played goes through a bus of its own, with a room's echo sent from it; the music goes past both. */
    this.sounds = this.ctx.createGain();
    this.sounds.connect(this.out);
    this.echo = this.ctx.createConvolver();
    this.wet = this.ctx.createGain();
    this.wet.gain.value = 0;
    this.sounds.connect(this.echo).connect(this.wet).connect(this.out);
  }

  /** What is heard, as a stream a recording can take: everything the game plays, at the loudness it plays it. Null where it is silent. */
  capture(): MediaStream | null {
    /* Only a mix that plays: a stalled one's track never carries a sample, and a recorder waiting on it keeps half a
       second of picture. A page nobody has pressed yet has not started its sound. */
    if (this.ctx === null || this.out === null || this.ctx.state !== 'running') return null;
    this.captured ??= this.ctx.createMediaStreamDestination();
    this.out.connect(this.captured);
    return this.captured.stream;
  }

  private captured: MediaStreamAudioDestinationNode | null = null;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.out !== null && this.ctx !== null)
      this.out.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.03);
  }

  private buffer(file: string | null, built: string): Promise<AudioBuffer | null> {
    const key = file ?? `*${built}`;
    const known = this.buffers.get(key);
    if (known !== undefined) return known;
    const made = this.read(file, built);
    this.buffers.set(key, made);
    return made;
  }

  private async read(file: string | null, built: string): Promise<AudioBuffer | null> {
    const { ctx } = this;
    if (ctx === null) return null;
    if (file === null && isTune(built)) {
      const made = await tuneInPieces(built, () => new Promise((done) => setTimeout(done)));
      const buffer = ctx.createBuffer(1, made.length, TUNE_RATE);
      buffer.copyToChannel(made, 0);
      return buffer;
    }
    if (file === null) return (BUILT[built] ?? (BUILT['click'] as Maker))(ctx);
    try {
      const blob = await this.source.read(file);
      if (blob === null) throw new Error('it is not in the project');
      return await ctx.decodeAudioData(await blob.arrayBuffer());
    } catch (error) {
      this.report(
        `${file} cannot be heard: ${error instanceof Error ? error.message : String(error)}.`,
      );
      return null;
    }
  }

  /** How loud and how far to a side something at a place is, from where the camera is. */
  private heard(
    at: readonly [number, number, number] | null,
    range: number,
  ): readonly [number, number] {
    if (at === null || range <= 0) return [1, 0];
    const dx = at[0] - (this.ear[0] as number);
    const dy = at[1] - (this.ear[1] as number);
    const dz = at[2] - (this.ear[2] as number);
    return [
      distanceGain(Math.sqrt(dx * dx + dy * dy + dz * dz), range),
      stereoPan(dx, dz, this.yaw),
    ];
  }

  private voice(
    buffer: AudioBuffer,
    loop: boolean,
    gain: number,
    pan: number,
    key: string,
    pitch = 1,
  ): Voice | null {
    const { ctx, out } = this;
    if (ctx === null || out === null) return null;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = pitch;
    const volume = ctx.createGain();
    volume.gain.value = gain;
    const side = ctx.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    source
      .connect(volume)
      .connect(side)
      .connect(this.sounds ?? out);
    source.start();
    return { source, gain: volume, pan: side, key };
  }

  /** One piece by itself, for whoever chooses one, or none. */
  piece(name: string | null): void {
    if (this.ctx === null || this.out === null) return;
    const wish =
      name === null ? null : { piece: name, intro: '', volume: 0.5, fade: 0.3, loops: true };
    this.music.want(this.ctx, this.out, wish);
  }

  once(
    file: string | null,
    built: string,
    volume: number,
    at: readonly [number, number, number] | null,
    pitch = 1,
    /** Whose voice it is. They have one mouth, so what they were saying stops. */
    mouth = '',
  ): void {
    if (this.ctx === null) return;
    if (mouth !== '') {
      this.stop(this.mouths.get(mouth));
      this.mouths.delete(mouth);
      this.speaking.set(mouth, (this.speaking.get(mouth) ?? 0) + 1);
    }
    const turn = this.speaking.get(mouth);
    const [near, pan] = this.heard(at, 45);
    if (near * volume < 0.004) return;
    void this.buffer(file, built).then((buffer) => {
      /* Whoever said something else while this was being read has gone on. */
      if (buffer === null || (mouth !== '' && this.speaking.get(mouth) !== turn)) return;
      const made = this.voice(buffer, false, volume * near, pan, '', pitch);
      if (mouth !== '' && made !== null) this.mouths.set(mouth, made);
    });
  }

  /** What each voice said last, and how many things it has said. */
  private readonly mouths = new Map<string, Voice>();
  private readonly speaking = new Map<string, number>();

  /** Bring every sound that lasts up to this frame: the ones that should play do, at the loudness they have here. */
  update(play: Play, camera: Camera, screen: MusicScreen = 'game', seconds = -1): void {
    const { ctx } = this;
    if (ctx === null) return;
    this.thunder(play, seconds);
    for (let i = 0; i < 3; i += 1) this.ear[i] = camera.position[i] as number;
    this.yaw = camera.yaw;

    if (this.out !== null)
      this.music.want(ctx, this.out, musicFor(play.world, play.project.game.settings, screen));

    this.wanted.clear();
    for (const thing of play.having('sound')) {
      if (!thing.shown || !thing.on('sound', 'playing')) continue;
      const asset = thing.components.get('sound')?.['file'];
      const [near, pan] = this.heard(play.place(thing), thing.number('sound', 'range'));
      this.keep(`${thing.id}|sound`, {
        said: typeof asset === 'string' ? asset : thing.text('sound', 'built'),
        gain: thing.number('sound', 'volume') * near,
        pan,
        pitch: thing.number('sound', 'pitch'),
        loop: thing.on('sound', 'loop'),
      });
    }
    for (const { type, loud, on } of LASTING)
      for (const thing of play.having(type)) {
        const said = thing.text(type, 'sound');
        if (said === 'none' || said === '' || !thing.shown || !on(thing)) continue;
        const [near, pan] = this.heard(
          type === 'water' ? this.shore(thing) : play.place(thing),
          thing.number(type, 'soundRange'),
        );
        const gain = loud * thing.number(type, 'loud') * near;
        this.keep(`${thing.id}|${type}`, { said, gain, pan, pitch: 1, loop: true });
      }
    this.rooms(play);
    const air = Number(play.world['airVolume']);
    const still = { pan: 0, pitch: 1, loop: true };
    const weather = play.world['weather'];
    /* Snow falls without a sound, and nobody who left the rain's there meant it for snow. */
    const isStill = weather === 'snow' && play.world['weatherSound'] === 'rain';
    if (weather !== 'clear' && !isStill)
      this.keep('|weather', {
        said: String(play.world['weatherSound']),
        /* As loud as it falls hard, and a drizzle is heard as well. */
        gain: air * (0.4 + 0.6 * Math.min(1, Number(play.world['fall']))),
        ...still,
      });
    const blows = Math.min(1, Number(play.world['wind']) / 1.2);
    if (blows > 0)
      this.keep('|wind', { said: String(play.world['windSound']), gain: air * blows, ...still });
    this.engines(play);
    for (const [key, voice] of this.voices) {
      if (this.wanted.has(key)) continue;
      this.stop(voice);
      this.voices.delete(key);
    }
    for (const key of this.begun.keys()) if (!this.wanted.has(key)) this.begun.delete(key);
  }

  private sounds: GainNode | null = null;
  private echo: ConvolverNode | null = null;
  private wet: GainNode | null = null;
  /** How long the echo it rings with lasts now, which is what its impulse was made for. */
  private ringing = 0;

  /**
   * The echo of the room whoever listens is in: the strongest of those round them, faded in over a metre of its edge, and
   * none outside every one. The echo is made again only when how long it rings changes, because making one is a second
   * of noise worked out sample by sample.
   */
  private rooms(play: Play): void {
    const { ctx, echo, wet } = this;
    if (ctx === null || echo === null || wet === null) return;
    let most = 0;
    let lasts = 0;
    const [x, y, z] = this.ear as [number, number, number];
    for (const room of play.having('room')) {
      if (!room.shown) continue;
      const size = room.components.get('room')?.['size'] as unknown as
        readonly [number, number, number] | undefined;
      const [w, h, d] = size ?? [10, 4, 10];
      /* How far outside its box the ear is, and 0 inside. */
      const out = Math.hypot(
        Math.max(0, Math.abs(x - room.x) - w / 2),
        Math.max(0, Math.abs(y - room.y) - h / 2),
        Math.max(0, Math.abs(z - room.z) - d / 2),
      );
      const amount = room.number('room', 'echo') * Math.max(0, 1 - out);
      if (amount > most) {
        most = amount;
        lasts = room.number('room', 'length');
      }
    }
    if (most > 0 && Math.abs(lasts - this.ringing) > 0.05) {
      this.ringing = lasts;
      let seed = 7;
      echo.buffer = impulseResponse(ctx, lasts, 2.2, () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      });
    }
    wet.gain.setTargetAtTime(most, ctx.currentTime, 0.15);
  }

  /** The last strike whose thunder was heard. */
  private thundered = -1;

  /**
   * A storm's thunder, by the clock its lightning is drawn by: each strike heard once, as long after its flash as it is far
   * away, and quieter the further. A clock that went back, as a scene begun again, is followed back.
   */
  private thunder(play: Play, seconds: number): void {
    const often = play.world['weather'] === 'storm' ? Number(play.world['lightning']) : 0;
    const last = lastStrike(seconds, often);
    if (last < this.thundered) this.thundered = last;
    for (let n = Math.max(this.thundered + 1, last - 1); n <= last; n += 1) {
      const { distance } = strikePlace(n);
      if (seconds < strikeTime(n, often) + distance / SOUND_SPEED) continue;
      this.thundered = n;
      const said = String(play.world['thunderSound']);
      if (said === 'none') continue;
      const own = said.startsWith('assets/');
      this.once(
        own ? said : null,
        own ? '' : said,
        Number(play.world['airVolume']) * (60 / distance) * 1.6,
        null,
      );
    }
  }

  /** The nearest there is of a lake to whoever listens: one hears the shore and not its middle. */
  private shore(lake: Thing): readonly [number, number, number] {
    const half = lake.number('water', 'size') / 2;
    const [x, , z] = this.ear as [number, number, number];
    if (half === 0) return [x, lake.y, z];
    return [
      Math.max(lake.x - half, Math.min(lake.x + half, x)),
      lake.y,
      Math.max(lake.z - half, Math.min(lake.z + half, z)),
    ];
  }

  /** A sound that should be going on this frame, at the loudness and from the side it has now. */
  private keep(
    key: string,
    now: {
      readonly said: string;
      readonly gain: number;
      readonly pan: number;
      readonly pitch: number;
      readonly loop: boolean;
    },
  ): void {
    const { ctx } = this;
    const { said, gain, pan, pitch, loop } = now;
    if (ctx === null || said === 'none' || said === '') return;
    this.wanted.add(key);
    const voice = this.voices.get(key);
    if (voice !== undefined && voice.key === said) {
      voice.gain.gain.setTargetAtTime(gain, ctx.currentTime, 0.07);
      voice.pan.pan.setTargetAtTime(pan, ctx.currentTime, 0.07);
      voice.source.playbackRate.setTargetAtTime(pitch, ctx.currentTime, 0.07);
      return;
    }
    if (this.begun.get(key) === said) return;
    this.begun.set(key, said);
    if (voice !== undefined) {
      this.stop(voice);
      this.voices.delete(key);
    }
    const own = said.startsWith('assets/');
    void this.buffer(own ? said : null, own ? '' : said).then((buffer) => {
      if (buffer === null || this.begun.get(key) !== said) return;
      const made = this.voice(buffer, loop, gain, pan, said, pitch);
      if (made !== null) this.voices.set(key, made);
    });
  }

  /**
   * Every car's engine, its note by how fast it goes in the gear it would be in, and its tyres while they slide. The
   * nearest few are heard: a grid of twenty engines is a noise and not twenty cars.
   */
  private engines(play: Play): void {
    const near = play
      .having('vehicle')
      .filter((one) => one.shown && one.memory.has('car'))
      .map((thing) => ({
        thing,
        far: Math.hypot(thing.x - (this.ear[0] as number), thing.z - (this.ear[2] as number)),
      }))
      .sort((a, b) => a.far - b.far);
    for (const { thing } of near.slice(0, 5)) {
      const car = thing.memory.get('car') as Car;
      const speed = Math.abs(car.speed);
      const top = Math.max(10, thing.number('vehicle', 'speed'));
      /* Five gears: the note climbs through each and drops into the next. */
      const gear = Math.min(4, Math.floor((speed / top) * 5));
      const within = Math.min(1.1, (speed / top) * 5 - gear);
      const pitch =
        0.62 + within * (gear === 0 ? 1.05 : 0.75) + gear * 0.09 + car.pedals.throttle * 0.06;
      const [loud, pan] = this.heard(play.place(thing), 55);
      const own = loud * thing.number('vehicle', 'loud');
      this.keep(`${thing.id}|engine`, {
        said: thing.text('vehicle', 'engineSound'),
        gain: own * (0.1 + 0.16 * car.pedals.throttle + (car.boosting ? 0.1 : 0)),
        pan,
        pitch,
        loop: true,
      });
      if (car.slide > 0.2)
        this.keep(`${thing.id}|tyres`, {
          said: thing.text('vehicle', 'tyreSound'),
          gain: own * Math.min(0.2, (car.slide - 0.2) * 0.3),
          pan,
          pitch: 0.9 + Math.min(0.25, car.slide * 0.2),
          loop: true,
        });
    }
  }

  private stop(voice: Voice | null | undefined): void {
    if (voice === null || voice === undefined || this.ctx === null) return;
    voice.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    voice.source.stop(this.ctx.currentTime + 0.25);
  }

  /** Everything that lasts, stopped: the scene it belonged to is over. Music is not, for the next one may want the same. */
  silence(): void {
    for (const voice of this.voices.values()) this.stop(voice);
    for (const voice of this.mouths.values()) this.stop(voice);
    this.voices.clear();
    this.mouths.clear();
    this.speaking.clear();
    this.begun.clear();
  }

  setPaused(paused: boolean): void {
    if (this.ctx === null) return;
    if (paused) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  dispose(): void {
    this.silence();
    if (this.ctx !== null) this.music.stop(this.ctx);
    void this.ctx?.close();
    this.ctx = null;
  }
}
