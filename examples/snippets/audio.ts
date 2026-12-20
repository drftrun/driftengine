/**
 * The parts of sound the courtyard does not show: a voice and the mouth it moves, a song with a beginning, a mix rendered offline, the beats of a track, a
 * loop placed the cheap way, a space heard from outside it, a soundfield, and slots from a folder.
 *
 * A snippet, typechecked with the examples and quoted by the manual's sound chapter.
 */
import {
  AudioGraph,
  RenderedPulse,
  TapTempo,
  analyseTrack,
  audioCandidateUrls,
  beatGrid,
  createAmbisonicSoundfield,
  distanceGain,
  fetchAudioManifest,
  silentBuffer,
  stereoPan,
} from '@driftengine/audio';
import type {
  AmbientLoop,
  AudioListenerGraph,
  BeatMap,
  ReverbZone,
  SoundHandle,
  SoundRegistry,
  SpatialSource,
} from '@driftengine/audio';

// #region offline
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
// #endregion

// #region voice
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
// #endregion

// #region song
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
// #endregion

// #region beats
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
// #endregion

// #region cheap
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
// #endregion

// #region inside
/**
 * A voice inside the crypt carries the crypt's tail even to a listener outside it, which a
 * listener-based zone alone cannot do. One gain node, since the zone's convolver already exists.
 */
export function listenInto(voice: SpatialSource, crypt: ReverbZone): void {
  voice.attachZone(crypt);
}
// #endregion

// #region field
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
// #endregion

// #region manifest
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
// #endregion
