/**
 * What a game sounds like: files from the project and a small set the engine makes by itself, near and far.
 *
 * The built-in ones are made from noise and tones when the first is asked for, so a game with no sound files is not
 * silent and is not larger. A browser lets a page be heard after a press, so nothing starts before `wake`.
 */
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
} from '@driftengine/audio';
import type { Camera } from '@driftengine/core';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Car } from '../runtime/vehicle.ts';
import type { AssetSource } from '../view/images.ts';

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

interface Voice {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly pan: StereoPannerNode;
  readonly key: string;
}

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private readonly voices = new Map<Thing, Voice>();
  private music: Voice | null = null;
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
  }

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
  ): Voice | null {
    const { ctx, out } = this;
    if (ctx === null || out === null) return null;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    const volume = ctx.createGain();
    volume.gain.value = gain;
    const side = ctx.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(volume).connect(side).connect(out);
    source.start();
    return { source, gain: volume, pan: side, key };
  }

  once(
    file: string | null,
    built: string,
    volume: number,
    at: readonly [number, number, number] | null,
  ): void {
    if (this.ctx === null) return;
    const [near, pan] = this.heard(at, 45);
    if (near * volume < 0.004) return;
    void this.buffer(file, built).then((buffer) => {
      if (buffer !== null) this.voice(buffer, false, volume * near, pan, '');
    });
  }

  /** Bring every sound that lasts up to this frame: the ones that should play do, at the loudness they have here. */
  update(play: Play, camera: Camera): void {
    const { ctx } = this;
    if (ctx === null) return;
    for (let i = 0; i < 3; i += 1) this.ear[i] = camera.position[i] as number;
    this.yaw = camera.yaw;

    const file = play.world['music'];
    const loudness = Number(play.world['musicVolume']);
    const musicKey = typeof file === 'string' ? file : '';
    if ((this.music?.key ?? '') !== musicKey) {
      this.stop(this.music);
      this.music = null;
      if (musicKey !== '')
        void this.buffer(musicKey, '').then((buffer) => {
          if (buffer !== null && this.music === null && play.world['music'] === musicKey)
            this.music = this.voice(buffer, true, loudness, 0, musicKey);
        });
    } else this.music?.gain.gain.setTargetAtTime(loudness, ctx.currentTime, 0.1);

    for (const thing of play.having('sound')) {
      const on = thing.shown && thing.on('sound', 'playing');
      const asset = thing.components.get('sound')?.['file'];
      const key = typeof asset === 'string' ? asset : `*${thing.text('sound', 'built')}`;
      const voice = this.voices.get(thing);
      if (!on || (voice !== undefined && voice.key !== key)) {
        if (voice !== undefined) {
          this.stop(voice);
          this.voices.delete(thing);
        }
        if (!on) {
          thing.memory.delete('sounding');
          continue;
        }
      }
      const [near, pan] = this.heard(play.place(thing), thing.number('sound', 'range'));
      const gain = thing.number('sound', 'volume') * near;
      const now = this.voices.get(thing);
      if (now !== undefined) {
        now.gain.gain.setTargetAtTime(gain, ctx.currentTime, 0.06);
        now.pan.pan.setTargetAtTime(pan, ctx.currentTime, 0.06);
      } else if (!thing.memory.has('sounding')) {
        thing.memory.set('sounding', true);
        const loop = thing.on('sound', 'loop');
        void this.buffer(
          typeof asset === 'string' ? asset : null,
          thing.text('sound', 'built'),
        ).then((buffer) => {
          if (buffer === null || thing.gone || !thing.memory.has('sounding')) return;
          const made = this.voice(buffer, loop, gain, pan, key);
          if (made !== null) this.voices.set(thing, made);
        });
      }
    }
    this.engines(play);
    for (const [thing, voice] of this.voices) {
      if (!thing.gone) continue;
      this.stop(voice);
      this.voices.delete(thing);
    }
  }

  /**
   * Every car's engine, its note by how fast it goes in the gear it would be in. The nearest few are heard: a grid of
   * twenty engines is a noise and not twenty cars.
   */
  private engines(play: Play): void {
    const { ctx } = this;
    if (ctx === null) return;
    const all = play.having('vehicle').filter((one) => one.shown && one.memory.has('car'));
    const near = all
      .map((thing) => ({
        thing,
        far: Math.hypot(thing.x - (this.ear[0] as number), thing.z - (this.ear[2] as number)),
      }))
      .sort((a, b) => a.far - b.far);
    for (const [i, { thing }] of near.entries()) {
      const voice = this.voices.get(thing);
      if (i > 4) {
        if (voice !== undefined && voice.key === '*engine') {
          this.stop(voice);
          this.voices.delete(thing);
          thing.memory.delete('sounding');
        }
        continue;
      }
      const car = thing.memory.get('car') as Car;
      const speed = Math.abs(car.speed);
      const top = Math.max(10, thing.number('vehicle', 'speed'));
      /* Five gears: the note climbs through each and drops into the next. */
      const gear = Math.min(4, Math.floor((speed / top) * 5));
      const within = Math.min(1.1, (speed / top) * 5 - gear);
      const note =
        0.62 + within * (gear === 0 ? 1.05 : 0.75) + gear * 0.09 + car.pedals.throttle * 0.06;
      const [loud, pan] = this.heard(play.place(thing), 55);
      const gain = loud * (0.1 + 0.16 * car.pedals.throttle + (car.boosting ? 0.1 : 0));
      if (voice !== undefined) {
        voice.source.playbackRate.setTargetAtTime(note, ctx.currentTime, 0.07);
        voice.gain.gain.setTargetAtTime(gain, ctx.currentTime, 0.08);
        voice.pan.pan.setTargetAtTime(pan, ctx.currentTime, 0.08);
      } else if (!thing.memory.has('sounding')) {
        thing.memory.set('sounding', true);
        void this.buffer(null, 'engine').then((buffer) => {
          if (buffer === null || thing.gone || !thing.memory.has('sounding')) return;
          const made = this.voice(buffer, true, gain, pan, '*engine');
          if (made !== null) this.voices.set(thing, made);
        });
      }
    }
  }

  private stop(voice: Voice | null | undefined): void {
    if (voice === null || voice === undefined || this.ctx === null) return;
    voice.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    voice.source.stop(this.ctx.currentTime + 0.25);
  }

  /** Everything that lasts, stopped: the scene it belonged to is over. */
  silence(): void {
    for (const voice of this.voices.values()) this.stop(voice);
    this.voices.clear();
    this.stop(this.music);
    this.music = null;
  }

  setPaused(paused: boolean): void {
    if (this.ctx === null) return;
    if (paused) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  dispose(): void {
    this.silence();
    void this.ctx?.close();
    this.ctx = null;
  }
}
