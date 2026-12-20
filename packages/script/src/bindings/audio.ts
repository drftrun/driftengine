/**
 * `drift/audio` — what this engine lets a script do to sound.
 *
 * **Fifteen capabilities: a slot, two ways to play it and three things to do with what is playing, the two cheap
 * positional helpers, three dials on the mix, where the song is, and the kick it is making.** The first five are the
 * original binding. This
 * header read "playback, placement, the mix, and the rhythm the music is doing" until 2026-08-27,
 * and three of those four were not here then — no mix verb, no rhythm verb, no HRTF-panned source,
 * no listener and no reverb zone. The sentence was written from *Track G's* deliverables
 * rather than from the list beneath it, which is the same failure `drift/physics` had one file
 * over, and the same one the first `drift/camera` binding had: a comment describing what a
 * subsystem ought to expose rather than what this array does.
 *
 * It is still the right first binding and still the thing that shows what a binding *is* — registry
 * entries describing capabilities the engine already has, plus a map of implementations the host
 * supplies at link time. **No new engine code.**
 *
 * **The mix is bound as dials, by name.** `duck`, `fade` and `recall` move a bus or a snapshot the
 * host already made, named by the string it was made under, and `pulse` reads a kick detector the
 * host already runs. None of them hands a script an object, so none of them raises the question of
 * who disposes it; a name nothing answers to is a `false`, never a silent success. The same rule
 * `drift/render` follows: a dial is bound, and anything built from a table waits for a design.
 *
 * **`Playing` is the one object a script is handed, and it raises no such question**: a sound plays to its end and is
 * gone whoever holds it, so a script keeps one to cut it off or to move a mouth by it and forgets it when it likes.
 * Absent where nothing was played. Where the stems go round (`AudioGraph.setStemLoop`) is the host's, with the files.
 *
 * **What is missing, and why it is not guessed at here.** `AudioListenerGraph`, `SpatialSource` and
 * `ReverbZone` are stateful objects with lifetimes, and a script-side surface for them is a design
 * about handles and ownership rather than a table entry — who disposes a source, what happens to
 * its probe slot, whether a zone outlives the script that made it. `docs/CAPABILITIES.md` §4
 * records it. Taking that badly would put a leak in front of every script author, which is worse
 * than a surface they can see is absent.
 *
 * Three constraints this surface inherits, none of them negotiable:
 *
 * - **`audio.write` is outside the determinism boundary.** `ARCHITECTURE.md` places audio there, so
 *   a `@deterministic` function may not call any of it. A simulation decides *that* a door opened
 *   and emits an event; something outside the fixed step decides what it sounds like. The compiler
 *   is only making a line that already exists visible.
 * - **`audio.play` in a `@hot` function is a diagnostic**, for the reason the engine's own rules
 *   forbid allocation there.
 * - **A sound slot may be absent, so `sound` returns an option.** The registry probes several
 *   format candidates per slot and the file often is not there. A script that ignores that plays
 *   silence and reports success, which is the failure the language's no-implicit-null rule exists
 *   to prevent — and this is the first place in the engine where that rule earns its keep.
 */
import { distanceGain, stereoPan } from '@driftengine/audio';
import type { AudioGraph, KickDetector, SoundHandle, SoundRegistry } from '@driftengine/audio';
import { type CapabilityDefinition, type OpaqueType, defineCapability } from 'driftscript';

export const AUDIO_MODULE = 'drift/audio';

/**
 * A decoded sound, held by a script and passed back to the engine.
 *
 * Opaque on purpose: it is an `AudioBuffer`, and a script that could read its fields would be a
 * script depending on a representation the engine cannot then change. The design calls these safe
 * handles, and this is one.
 */
export const AUDIO_TYPES: readonly OpaqueType[] = [
  {
    module: AUDIO_MODULE,
    name: 'Sound',
    doc: 'A decoded sound, resolved from a slot. Held and passed back; never read into.',
  },
  {
    module: AUDIO_MODULE,
    name: 'Playing',
    doc: 'A sound that is playing, held to stop it or to ask how loud it is. Letting go of it stops nothing.',
  },
];

const define = (
  name: string,
  params: readonly { name: string; type: string }[],
  returns: string,
  effects: CapabilityDefinition['effects'],
  deterministic: boolean,
  doc: string,
  implementation: string,
): CapabilityDefinition =>
  defineCapability({
    module: AUDIO_MODULE,
    name,
    signature: `fn(${params.map((p) => `${p.name}: ${p.type}`).join(', ')}) -> ${returns}`,
    params: [...params],
    returns,
    effects,
    deterministic,
    doc,
    implementation,
  });

export const AUDIO_CAPABILITIES: readonly CapabilityDefinition[] = [
  define(
    'sound',
    [{ name: 'slot', type: 'String' }],
    /*
     * `Sound?`, and the `?` is the whole point.
     *
     * The registry resolves a slot by probing format candidates, and a missing file is ordinary
     * rather than exceptional. Returning a bare `Sound` would make every script that forgot to
     * check play silence and report success.
     */
    'Sound?',
    ['pure'],
    true,
    'Resolve a sound slot. Absent when nothing was registered or nothing decoded.',
    'SoundRegistry.get',
  ),
  define(
    'play',
    [
      { name: 'sound', type: 'Sound' },
      { name: 'gain', type: 'f32' },
    ],
    'Playing?',
    ['audio.write'],
    false,
    'Play a resolved sound through the mix, and keep what it answers where something will stop it or ask ' +
      'about it. Absent when nothing was played, as at a gain of 0.',
    'AudioGraph.play',
  ),
  define(
    'playPanned',
    [
      { name: 'sound', type: 'Sound' },
      { name: 'gain', type: 'f32' },
      { name: 'pan', type: 'f32' },
    ],
    'Playing?',
    ['audio.write'],
    false,
    'Play a resolved sound at a stereo position, -1 left to 1 right. Answers as `play` does.',
    'AudioGraph.play',
  ),
  define(
    'stop',
    [
      { name: 'playing', type: 'Playing' },
      { name: 'seconds', type: 'f32' },
    ],
    'void',
    ['audio.write'],
    false,
    'Take a sound that is playing away over seconds, 0 for at once. One that is going already goes ' +
      'sooner, never later.',
    'SoundHandle.stop',
  ),
  define(
    'over',
    [{ name: 'playing', type: 'Playing' }],
    'bool',
    /* The speakers' clock and not the simulation's, as `pulse` is. */
    ['nondeterministic'],
    false,
    'Whether nothing more will be heard of a sound: it came to its end, or it was stopped and has gone.',
    'SoundHandle.over',
  ),
  define(
    'loudness',
    [{ name: 'playing', type: 'Playing' }],
    'f32',
    ['nondeterministic'],
    false,
    'How loud a sound is now, 0 to 1, the loudest there is of it: how far open a mouth that says it is.',
    'SoundHandle.loudness',
  ),
  define(
    'distanceGain',
    [
      { name: 'distance', type: 'f32' },
      { name: 'radius', type: 'f32' },
    ],
    'f32',
    /*
     * `pure`, and therefore callable from a `@deterministic` function.
     *
     * It is arithmetic over two numbers — the cheap positional function, not the HRTF path. That a
     * capability in an otherwise effectful module is deterministic is the reason effects are
     * declared per capability rather than per module.
     */
    ['pure'],
    true,
    'How loud something is at a distance, falling off to nothing at the radius.',
    'audio.distanceGain',
  ),
  define(
    'stereoPan',
    [
      { name: 'dx', type: 'f32' },
      { name: 'dz', type: 'f32' },
      { name: 'yaw', type: 'f32' },
    ],
    'f32',
    ['pure'],
    true,
    'Where something sits in the stereo field, relative to a listener facing yaw.',
    'audio.stereoPan',
  ),
  define(
    'duck',
    [
      { name: 'bus', type: 'String' },
      { name: 'factor', type: 'f32' },
      { name: 'seconds', type: 'f32' },
    ],
    'bool',
    ['audio.write'],
    false,
    'Take a bus down to factor of its fader over seconds, 1 to bring it back, leaving the fader ' +
      'where the player set it. False when the mix has no bus of that name.',
    'MixBus.duck',
  ),
  define(
    'fade',
    [
      { name: 'bus', type: 'String' },
      { name: 'level', type: 'f32' },
      { name: 'seconds', type: 'f32' },
    ],
    'bool',
    ['audio.write'],
    false,
    "Move a bus's fader to level over seconds. For a bus the game made: the music and effects " +
      "faders are the player's, and duck is how a script goes over them. False when the mix has " +
      'no bus of that name.',
    'MixBus.fadeLevel',
  ),
  define(
    'recall',
    [
      { name: 'snapshot', type: 'String' },
      { name: 'seconds', type: 'f32' },
    ],
    'bool',
    ['audio.write'],
    false,
    'Crossfade every level, mute and send to a snapshot the host captured, over seconds. False ' +
      'when nothing was captured under that name.',
    'MixConsole.recall',
  ),
  define(
    'songTime',
    [],
    'f32',
    ['nondeterministic'],
    false,
    'Where the music is now, in seconds of the song, right across its loop. 0 before it is started.',
    'AudioGraph.songSec',
  ),
  define(
    'pulse',
    [],
    'f32',
    /*
     * Read from the music as it plays, so a replay hears whatever the speakers did: outside the
     * determinism boundary for the same reason playing a sound is.
     */
    ['nondeterministic'],
    false,
    'How hard the music is kicking, 0 to 1, spiking on each kick and falling back. 0 when the ' +
      'host runs no kick detector.',
    'KickDetector.pulse',
  ),
  define(
    'kicks',
    [],
    'u32',
    ['nondeterministic'],
    false,
    'How many kicks the music has had. One more than last tick is a kick heard in this one. 0 when ' +
      'the host runs no kick detector.',
    'KickDetector.hits',
  ),
  define(
    'kickStrength',
    [],
    'f32',
    ['nondeterministic'],
    false,
    'How sure the last kick was and how loud, 0 to 1, for a game that acts on the sure ones alone. 0 ' +
      'when the host runs no kick detector.',
    'KickDetector.strength',
  ),
];

/** How the runtime represents an option. Matches what the compiler generates for `some`/`none`. */
type Option<T> = { readonly tag: 'some'; readonly value: T } | { readonly tag: 'none' };

const some = <T>(value: T): Option<T> => ({ tag: 'some', value });
const none: Option<never> = { tag: 'none' };

/**
 * The implementations, which the host hands to a module's `__bind`.
 *
 * A plain object rather than anything the registry holds — R2: the registry describes and never
 * becomes the call path, so this is a separate thing that happens to have matching keys. The
 * registry's `implementation` strings name these; nothing enforces that mechanically, which is why
 * a test asserts every definition has an implementation here.
 */
export function audioImplementation(
  graph: AudioGraph,
  registry: SoundRegistry,
  kick: KickDetector | null = null,
): Record<string, unknown> {
  const mix = graph.console;
  return {
    sound(slot: string): Option<AudioBuffer> {
      const buffer = registry.get(slot);
      return buffer === undefined ? none : some(buffer);
    },
    play(sound: AudioBuffer, gain: number): Option<SoundHandle> {
      const playing = graph.play(sound, gain);
      return playing === null ? none : some(playing);
    },
    playPanned(sound: AudioBuffer, gain: number, pan: number): Option<SoundHandle> {
      const playing = graph.play(sound, gain, pan);
      return playing === null ? none : some(playing);
    },
    stop(playing: SoundHandle, seconds: number): void {
      playing.stop(seconds);
    },
    over(playing: SoundHandle): boolean {
      return playing.over;
    },
    loudness(playing: SoundHandle): number {
      return Math.fround(playing.loudness);
    },
    songTime(): number {
      return Math.fround(graph.songSec);
    },
    distanceGain,
    stereoPan,
    duck(bus: string, factor: number, seconds: number): boolean {
      const found = mix.find(bus);
      found?.duck(factor, seconds);
      return found !== undefined;
    },
    fade(bus: string, level: number, seconds: number): boolean {
      const found = mix.find(bus);
      found?.fadeLevel(level, seconds);
      return found !== undefined;
    },
    recall(snapshot: string, seconds: number): boolean {
      return mix.recall(snapshot, seconds);
    },
    pulse(): number {
      return kick?.pulse ?? 0;
    },
    kicks(): number {
      return kick?.hits ?? 0;
    },
    kickStrength(): number {
      return kick?.strength ?? 0;
    },
  };
}
