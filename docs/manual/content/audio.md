---
title: Sound and music
description: A mix of buses and snapshots, sounds by name, music whose kick drives lights, sounds placed among rooms and walls, and scripts that play it all.
packages: ['@driftengine/audio']
covers: ['Audio']
plain: ['AnalyserNode']
---

# Sound and music

`@driftengine/audio` is the engine's sound: a mix built as a tree of buses, sounds addressed by
name, layered music with live kick detection, sounds placed in the world with rooms and walls
between them, and synthesis, so a game is never silent while its files are missing. It is 10.4 KB
gzipped on top of core, and a build that never places a sound in the world does not carry the
panner.

The example is a courtyard at dusk, and the camera is the listener. A bell strikes on a clock a
DriftScript file keeps, and the music ducks under it. A cart rolls past behind a house, muffled
while the house is in the way, its pitch falling as it goes by. Stand in the crypt and its reverb
takes over, while the lanterns keep time with the kick. Every sound in it is synthesised, so it
loads no audio file. Click the page to hear it: a browser starts sound only after a gesture.

<!-- run: audio -->

## A graph and a gesture

```ts sample=audio/main.ts#graph
/* The graph: one music stem into a mix of buses. A browser that will give no audio at all still
   gets a graph, on a context that never plays, so the page and its script run the same. */
const graph =
  (await AudioGraph.create({ stemCount: 1 })) ??
  (await AudioGraph.create({ stemCount: 1, context: new OfflineAudioContext(2, 1, 48000) }));
if (graph === null) throw new Error('no audio graph, even offline');
const mix = graph.console;

/* Every sound is a named slot: its files are tried first and its synth stands in when none loads.
   This page lists no files, so all five are made here. */
const sounds = graph.registry;
sounds.register('bell', { urls: [], synth: (context) => metalBuffer(context, 5, 155, 0.9) });
sounds.register('wheels', { urls: [], synth: (context) => noiseBuffer(context, 3, 0, () => 0.05) });
sounds.register('fire', { urls: [], synth: (context) => fireLoopBuffer(context) });
sounds.register('wind', { urls: [], synth: (context) => windLoopBuffer(context) });
sounds.register('beat', { urls: [], synth: beatBuffer });
await sounds.load(graph.context);
const slot = (name: string): AudioBuffer => {
  const buffer = sounds.get(name);
  if (buffer === undefined) throw new Error(`the ${name} slot did not build`);
  return buffer;
};
graph.loadStem(0, slot('beat'));
graph.setStemGain(0, 0.8);
```

`AudioGraph.create(options)` builds the graph, and returns null only when the browser has no audio
at all. A context made before the person has clicked or pressed a key is suspended, which is not a
failure: nothing is lost, its clock waits, and `wake()` on the first gesture starts it. `audible`
says whether it is producing sound. On an iPhone the graph also claims the playback session, so a
phone with its ringer switched off still plays the game; an application building its own context
calls `claimPlaybackSession()` and `audioContextConstructor()` for the same reason.

```ts sample=audio/main.ts#gesture
/* A context only plays after a gesture on the page, so the first click or key wakes it and starts
   the music and the loops. Started before one, each would only add a warning to the console. */
let started = false;
const listen = (): void => {
  graph.wake();
  if (started) return;
  started = true;
  graph.start();
  gusts.start();
  fire.start();
  cart.start();
};
addEventListener('pointerdown', listen);
addEventListener('keydown', listen);
```

## Sounds by name

A sound is a slot, registered with the files it may be and a synthesised stand-in, then loaded
once. The files are tried in order and the first that decodes wins. A slot nothing loads gets its
synth, and `resolved` says which each slot got, so a game is audible from its first day and a file
dropped into the folder replaces the stand-in with no change to the code. `audioCandidateUrls(name)`
lists a name in every format in `AUDIO_FORMATS`, Opus first, so a sound can arrive in whatever it
was saved as.

A slot registered **without** a `synth` is required: a score that has to be the file or nothing.
When none of its files loads, `load` still settles every other slot, then rejects with an error
naming each missing required slot and the files it tried, and `unbuilt` lists it.

The stand-ins are ordinary functions of a context: `noiseBuffer` and `toneBuffer`, `metalBuffer`
for a struck bar, `fireLoopBuffer`, `waterLoopBuffer` and `windLoopBuffer`, `ambienceBuffer`,
`driftScrapeBuffer` and `silentBuffer`. A folder whose contents are not known in advance announces
them in a manifest written at build time:

```ts sample=snippets/audio.ts#manifest
/**
 * A folder of sounds announcing itself: a manifest written at build time names them, and each
 * becomes a slot that tries every format it might have been saved in, silent if none loads.
 */
export async function registerFolder(sounds: SoundRegistry): Promise<string[]> {
  const names = await fetchAudioManifest('/audio/manifest.json');
  for (const name of names) {
    sounds.register(name, { urls: audioCandidateUrls(name), synth: silentBuffer });
  }
  return names;
}
```

## The mix

```ts sample=audio/main.ts#mix
/* The yard's own sounds on a bus of their own, under the effects, so the crypt can turn them down. */
const yard = mix.bus('yard', { parent: graph.layout.effects });
/* Two mixes the script recalls by name: the yard as it is, and the crypt, where the music and the
   yard are far away. */
mix.snapshot('yard');
graph.layout.music.setLevel(0.35);
yard.setLevel(0.4);
mix.snapshot('crypt');
graph.layout.music.setLevel(1);
yard.setLevel(1);
/* The wind, on a bus made after both snapshots: a recall leaves alone a bus it never saw, so the
   weather belongs to the script's `fade` and to nothing else. */
const wind = mix.bus('wind', { parent: graph.layout.effects, level: 0 });
const gusts = graph.context.createBufferSource();
gusts.buffer = slot('wind');
gusts.loop = true;
gusts.connect(wind.input);
```

The mix is a tree of buses on a `MixConsole`, `graph.console`. The graph's own layout,
`graph.layout`, is a `music` bus and an `effects` bus into a master filter, with two reverbs and a
delay fed from the music; `mix.bus(name, options)` adds one of your own under any parent. Each bus
has a fader, `setLevel` and `fadeLevel`, which is the player's setting, and a duck over it,
`duck(factor, seconds)`, which is the game's: a duck comes back to wherever the fader is, including
a level the player changed in the meantime. A bus can be muted, soloed, sent to a return with
`send`, and given inserts. `liftInsert`, `slamInsert` and `masterFilterInsert` are the ones the
layout uses; `convolverInsert` and `delayInsert` build returns, and `impulseResponse` the room a
convolver plays.

`snapshot(name)` captures every fader, mute and send, and `recall(name, seconds)` crossfades back to
it. Insert parameters are left out, because something per frame usually writes them. A bus made
after a snapshot was taken is untouched by its recall, which is why the example's wind has a bus
made afterwards: the crypt's snapshot turns the yard down and leaves the weather to the script.

`createLoop(buffer)` starts a looping bed through the effects, and `play(buffer, gain, pan)` plays a
one-shot. `cutoffForSpeed` gives the master filter's cutoff for a speed, so the sound opens up as
something goes faster.

## Music in layers

Music is a set of stems played in lockstep: `loadStem(index, buffer)`, `setStemGain` to bring layers
in and out, `start`, `hold` and `release`, and `setPlaybackRate`, with the transport kept where the
tape actually is. `restart(fromSec)` starts every stem again from a point in the track, locked
together, for music held to a clock of the game's own, such as a frame counter that resumes after a
skip; it returns how long until that point is heard.

```ts sample=snippets/audio.ts#song
/** A bar of four beats at 120 a minute, in seconds. */
const BAR = (60 / 120) * 4;

/** A song in layers: four bars played once, and then thirty-two that go round, whatever the files have after them. */
export function startSong(graph: AudioGraph, layers: readonly AudioBuffer[]): void {
  layers.forEach((layer, i) => graph.loadStem(i, layer));
  graph.setStemLoop(4 * BAR, 36 * BAR);
  graph.setStemGain(0, 1);
  graph.start();
}

/** Which bar of it is heard now, for a light that changes with the music. */
export function barOf(graph: AudioGraph): number {
  return Math.floor(graph.songSec / BAR);
}
```

`setStemLoop(startSec, endSec)` says where the song goes round. What comes before the first is played
once, as a beginning, and nothing after the second is heard, which is also how to lose the margin an
encoder leaves at the end of a file. There is one loop for all the stems, so every layer turns at the
same sample. Give it before `start` or `restart`.

A second song of another length can share the graph: `setStemLoop(1, 7, [2, 3])` gives stems 2 and 3 a
loop of their own. They are left out of the first song's loop and of `songSec`, which go on being the
first song's.

`songSec` is where the song is now, in its own seconds: past the beginning, round the loop, at
whatever speed it has been played, and where it stopped while it's held.

## A sound that is playing

`play` answers a `SoundHandle`, or null where nothing was played. Most sounds are fired and
forgotten, and can be: the handle needs no disposing of. Keep it for a sound that something else cuts
off, or that moves something.

```ts sample=snippets/audio.ts#voice
/**
 * One mouth has one voice. A line that matters more cuts off the one being said, and any other is not said. How far the mouth is open is how loud the line is at that moment.
 */
export class Speaker {
  private saying: SoundHandle | null = null;
  private weight = 0;

  constructor(private readonly graph: AudioGraph) {}

  say(line: AudioBuffer, weight: number): void {
    if (this.saying !== null && !this.saying.over) {
      if (weight <= this.weight) return;
      this.saying.stop(0.05);
    }
    this.saying = this.graph.play(line);
    this.weight = weight;
  }

  /** From 0, shut, to 1. Read once a frame. */
  get mouth(): number {
    return (this.saying?.loudness ?? 0) ** 0.7;
  }
}
```

- `stop(overSec)` takes it away over so many seconds. With no argument it goes at once, which is
  eight thousandths of a second, since less is a click.
- `over` is whether nothing more will be heard of it.
- `startedAt` is when it began, on the audio context's clock.
- `loudness` is how loud it is now, from 0 to 1. 1 is its own loudest moment, so a line recorded quietly
  opens a mouth as far as a loud one. It's read off the recording, which is worked through the first
  time anybody asks. Call `loudnessAt(buffer, 0)` as you load it and the first frame of a voice
  doesn't do that work.

A source placed in the world answers the same four, so a voice through the mix and one across the
room are handled alike. With `doppler` on, `over` and `loudness` go by the recording's own speed.

## Where a sound is

There are two ways to place a sound, at very different prices. The cheap one is arithmetic:
`distanceGain(distance, radius)` and `stereoPan(dx, dz, yaw)`, applied to a loop or a one-shot. It
is right for anything diffuse, a fire, a shoreline, rain on a roof, where how near and which side
is all a player reads.

```ts sample=snippets/audio.ts#cheap
/**
 * A fire heard the cheap way: a loop through the effects, louder as you near it and on its side
 * of your head. Right for anything diffuse, where how close and which way is all a player reads.
 */
export function hearFire(
  loop: AmbientLoop,
  fire: readonly [number, number],
  ears: readonly [number, number],
  yaw: number,
): void {
  const dx = fire[0] - ears[0];
  const dz = fire[1] - ears[1];
  loop.setGain(distanceGain(Math.hypot(dx, dz), 25));
  loop.setPan(stereoPan(dx, dz, yaw));
}
```

The other is a listener and sources placed in the world:

```ts sample=audio/main.ts#place
/* The ears, and the things heard from a place: a room the listener can stand in, the fire, and a
   cart that passes. A placed source is the expensive path, for when the direction is information. */
const listener = createListener(mix);
const crypt = addReverbZone(
  listener,
  'crypt',
  { x: 9.5, y: 1.5, z: -7.5, radius: 2.2, blend: 1.5 },
  { seconds: 3.4, decay: 2.2, wet: 0.85 },
);
const fire = createSpatialSource(listener, slot('fire'), { loop: true, bus: yard, refDistance: 2 });
const cart = createSpatialSource(listener, slot('wheels'), {
  loop: true,
  bus: yard,
  doppler: true,
  refDistance: 4,
});
fire.place(1.5, 0.4, -3, 0);

/* What a line from a sound to the ears can be blocked by: the house, the tower and the crypt's
   walls, as boxes. The listener asks, spread over the sources, and the answer is smoothed. */
const SOLIDS: readonly (readonly number[])[] = [
  [-5, 0, -12.2, 5, 4.4, -9.8],
  [-10.4, 0, -8.4, -7.6, 8, -5.6],
  [7, 0, -10, 12, 3, -9.65],
  [7, 0, -10, 7.35, 3, -5],
  [11.65, 0, -10, 12, 3, -5],
  [7, 0, -5.35, 8.8, 3, -5],
  [10.2, 0, -5.35, 12, 3, -5],
];
const walls: OcclusionProbe = (ax, ay, az, bx, by, bz) => {
  for (const box of SOLIDS) if (crosses(box, ax, ay, az, bx, by, bz)) return 0.85;
  return 0;
};
listener.probe = walls;
```

`createListener(mix)` is the ears, set each frame from the camera with
`set(x, y, z, yaw, pitch, dt)`. Its velocity is derived from its movement, and `warp` moves it
without travelling, for a cut. `createSpatialSource(listener, buffer, options)` is a sound through
an HRTF panner, for when the direction is information: a footstep behind you, a voice through a
doorway. With `doppler` its pitch moves with relative speed, up to `maxDopplerCents`. `place` it
each frame, and `warp` it to jump.

Occlusion is a function you give the listener as its `probe`, answering how blocked the line
between two points is, from 0 to 1. The engine never sees your walls: you close the probe over
whatever you have, a collider set or a tile map. Probes are spread across frames and the answer is
smoothed, and `setOcclusion` states it outright for a source whose answer you already know.

`addReverbZone(listener, name, shape, options)` is a space with its own tail: a sphere, full inside
its radius and fading out over `blend`. The zones the listener stands in decide the reverb of
everything heard there, at most `MAX_OPEN_ZONES` of them, the one being left and the one being
entered. Its convolver is built with the zone, never on entry. A sound inside a space heard from
outside it attaches the zone itself:

```ts sample=snippets/audio.ts#inside
/**
 * A voice inside the crypt carries the crypt's tail even to a listener outside it, which a
 * listener-based zone alone cannot do. One gain node, since the zone's convolver already exists.
 */
export function listenInto(voice: SpatialSource, crypt: ReverbZone): void {
  voice.attachZone(crypt);
}
```

A four-channel ambisonic recording is a whole soundfield, decoded around the listener through six
virtual speakers at one fixed cost however much is in it:

```ts sample=snippets/audio.ts#field
/**
 * A four-channel ambisonic recording, a forest at night, decoded around the listener's head at a
 * fixed cost however many birds are in it. It follows the listener; turning the head turns it.
 */
export function forest(listener: AudioListenerGraph, recording: AudioBuffer): () => void {
  const field = createAmbisonicSoundfield(listener, recording, { loop: true });
  field.setGain(0.6);
  field.start();
  return () => field.follow();
}
```

`encodeFoa`, `foaDecodeGain` and `foaDecodeMatrix` are the arithmetic underneath, for a consumer
encoding its own.

## Rhythm

`graph.createKickDetector()` listens to the music bus, never to the game's own sounds, and its
`update(nowMs)` advances it once a frame. `pulse` spikes on each kick and falls back, which is what
a light should follow. `level` is the low end left once the bassline is masked out, which keeps
moving with the kick on a loud master where `energy`, the raw low end, sits at its ceiling. The
bands it listens to are `RHYTHM_BANDS`.

For a game that acts on a kick, `hits` counts them, so one more than last frame is a kick heard in this
one, and `strength` says how sure it was and how loud, 0 to 1. The detector would rather hear one too many
than miss one. Over a dense mix, ask for a least strength.

For music that plays through nodes of your own, make a `KickDetector` and give it `heard`: an
`AnalyserNode` connected straight to the source, with an `fftSize` of 8192, whose samples it listens
to. Without `heard` it still works, from how the spectrum rises, and is later and less often right.

Ahead of time, `analyseTrack(samples, sampleRate)` finds where the kicks are in a whole track: a
`BeatMap` of beats and their strengths, a tempo and how sure it is, and a loudness envelope for
finding drops. It looks ahead, so a cut placed on a beat lands on the transient, within a millisecond
or two, and a track gives the same map every time. It takes about half a second for a song.

Both tell a drum from the bass it is played over, by what was ringing before a hit and what the hit
brought of its own. Measured on music neither was tuned on, `analyseTrack` scores 0.97 of a possible 1
on drum-machine beats from house to rock, and 0.86 on songs led by a distorted 808. The live detector,
which has 25 ms of each hit to judge by, scores 0.88 and 0.70. Dense rolls under a held 808 are what
both miss most. Light a scene with the live one, and cut to the other. Syncopated music can read at twice its tempo, as the example's beat does,
so `beatGrid(bpm, offsetSec, durationSec)` makes a grid from a tempo you know, and `TapTempo` from
one a player tapped.

```ts sample=snippets/audio.ts#beats
/**
 * Where the kicks are in a whole track, found once ahead of time; the same pulse a live detector
 * would give, read at any instant of a rendered clip; and, for music whose tempo is known, a grid.
 */
export function beatsOf(
  track: AudioBuffer,
  bpm: number,
): { map: BeatMap; pulse: RenderedPulse; grid: BeatMap } {
  const map = analyseTrack(track.getChannelData(0), track.sampleRate);
  const pulse = new RenderedPulse(track);
  const grid = beatGrid(bpm, 0, track.duration);
  return { map, pulse, grid };
}

/** Or the player taps along, and the tempo is what they tapped. */
export const tapper = new TapTempo();
export function tapped(nowMs: number): number | null {
  tapper.tap(nowMs);
  return tapper.bpm;
}
```

`RenderedPulse` reads the live detector's pulse out of a finished buffer at any instant, so a clip
rendered offline flashes exactly as the game did.

## Rendering offline

A graph built on an `OfflineAudioContext` renders the mix to a buffer, faster than real time, for a
clip or a test. Offline there is no "now", so `at(seconds)` puts every move that follows at that
instant of the clip:

```ts sample=snippets/audio.ts#offline
/**
 * A mix rendered to a buffer, for a clip: the same graph on an offline context, every move
 * scheduled at the instant it belongs to rather than at a clock that is not running.
 */
export async function renderClip(score: AudioBuffer, seconds: number): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(2, Math.ceil(seconds * 48000), 48000);
  const graph = await AudioGraph.create({
    stemCount: 1,
    context,
    levels: { music: 0.8, effects: 1 },
  });
  if (graph === null) throw new Error('no graph on an offline context');
  graph.loadStem(0, score);
  graph.setStemGain(0, 1);
  graph.at(0);
  graph.start();
  /* Halfway through, the score goes under for two seconds. */
  graph.at(seconds / 2);
  graph.layout.music.duck(0.2, 0.3);
  graph.at(seconds / 2 + 2);
  graph.layout.music.duck(1, 0.5);
  return context.startRendering();
}
```

Sounds placed in the world, and the listener among them, are heard where they were at each instant.
A whole game can be filmed this way: see [Recording and clips](../systems/recording.md#filming-a-game).

`levels` starts the faders where a player had them, and `random` seeds the noise the reverbs are
made of, so two renders agree sample for sample. `captureStream()` taps the live mix for a
`MediaRecorder` instead, which aligns its tracks by when they arrive and so cannot be frame-exact.

## From DriftScript

`drift/audio` gives a script fifteen capabilities. `sound(slot)` answers a `Sound?`, absent when the
slot holds nothing, so a script cannot play silence and believe it played; `play` and `playPanned`
play it and answer a `Playing?`, which `stop`, `over` and `loudness` take. `distanceGain` and `stereoPan` are the cheap arithmetic, and deterministic, so a
`@deterministic` function can use them. `duck`, `fade` and `recall` turn the mix by the names the
host gave its buses and snapshots, and answer `false` when nothing has that name. `songTime` is
where the music is. `pulse`, `kicks` and `kickStrength` read the host's kick detector, and are `0`
without one. The courtyard's bell:

```drs sample=audio/courtyard.drs#toll
// The bell strikes on its own clock and is heard the cheap way: louder the nearer you stand, and
// on the side it is on. The music steps aside for it and comes back as the ring dies away.
fn toll(yard: mut Courtyard, ears: Ears) {
    if yard.next > yard.clock + yard.every {
        yard.next = yard.clock + yard.every
    }
    if yard.returns >= 0 && yard.clock >= yard.returns {
        audio.duck("music", 1, 2.5)
        yard.returns = -1
    }
    if yard.clock < yard.next {
        return
    }
    yard.next = yard.clock + yard.every
    yard.since = 0
    yard.strikes += 1
    let dx = BELL_X - ears.x
    let dz = BELL_Z - ears.z
    let near = audio.distanceGain(math.sqrt(dx * dx + dz * dz), 80m)
    if let clang = audio.sound("bell") {
        audio.playPanned(clang, near, audio.stereoPan(dx, dz, ears.yaw))
    }
    audio.duck("music", 0.3, 0.12)
    yard.returns = yard.clock + 2.5
}
```

Sound is outside the [determinism](../concepts/determinism.md) boundary: playing one, moving the mix
or reading the kick is an effect a `@deterministic` function may not have. A simulation decides
that a door opened, and something outside the fixed step decides what it sounds like. The host
binds the module with its graph, its registry and, when it runs one, its kick detector:

```ts sample=audio/main.ts#script
/* The script, bound to the mix and the sounds, and to the kick detector listening to the music. */
const kick = graph.createKickDetector();
const script = hostScript(courtyardScript, {
  audio: { graph, registry: sounds, ...(kick === null ? {} : { kick }) },
});
interface Courtyard {
  every: number;
  next: number;
  since: number;
  strikes: number;
  clock: number;
  windy: boolean;
  glow: number;
}
interface Ears {
  x: number;
  z: number;
  yaw: number;
  indoors: boolean;
}
const court = exported<() => Courtyard>(script, 'createCourtyard')();
const ears = exported<() => Ears>(script, 'createEars')();
type Tick = (yard: Courtyard, ears: Ears, dt: number) => void;
if (import.meta.hot) {
  import.meta.hot.accept('./courtyard.drs', (next) => {
    if (next !== undefined) {
      patchModule(script, next as Record<string, unknown>, { Courtyard: [court], Ears: [ears] });
    }
  });
}
```

The listener, placed sources and reverb zones cannot be scripted yet. Each is an object with a
lifetime, and handing one to a script is a design about who disposes of it. A script works out
where and how loud a sound should be, as the courtyard's does for its bell, and the page places it.
