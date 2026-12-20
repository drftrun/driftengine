/**
 * How loud a recording is at each moment of itself, from its samples and not from the speakers.
 *
 * **Read off the recording because an analyser costs a node for every voice and answers for the audio that has just been
 * mixed.** This costs nothing until somebody asks, is the same on every machine, and answers as well for a mix that is
 * being rendered to a file, where an analyser has heard nothing yet. What it gives up is what was done to the sound on the
 * way out: a voice behind a wall moves its mouth as it would in the open, which is right for a mouth and wrong for a meter.
 */

/** How many times a second it is kept. A mouth is drawn no more often, and this is sixty numbers for a second of sound. */
const TIMES = 60;

/** Kept by the recording, so every voice saying it reads the one answer, and it goes when the recording does. */
const kept = new WeakMap<AudioBuffer, Float32Array>();

/** The root mean square of each sixtieth of a second, as a share of the loudest. Silence is zeros. */
function worked(buffer: AudioBuffer): Float32Array {
  const { length, numberOfChannels, sampleRate } = buffer;
  const out = new Float32Array(Math.ceil((length / sampleRate) * TIMES));
  for (let channel = 0; channel < numberOfChannels; channel += 1) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < out.length; i += 1) {
      const from = Math.round((i * sampleRate) / TIMES);
      const to = Math.min(length, Math.round(((i + 1) * sampleRate) / TIMES));
      let sum = 0;
      for (let at = from; at < to; at += 1) sum += (samples[at] as number) ** 2;
      out[i] = (out[i] as number) + sum / Math.max(1, to - from);
    }
  }
  let most = 0;
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Math.sqrt(out[i] as number);
    most = Math.max(most, out[i] as number);
  }
  if (most > 0) for (let i = 0; i < out.length; i += 1) out[i] = (out[i] as number) / most;
  return out;
}

/**
 * How loud a recording is `sec` into itself, from 0 to 1, its own loudest sixtieth of a second. 0 outside it.
 *
 * **Against itself and not against full scale**, so a mouth opens as far for a line that was recorded quietly. Multiply by
 * how loud it is played for the loudness in the room.
 *
 * The first question about a recording reads all of it, under half a millisecond for a second of sound: ask once as
 * it is loaded, and nothing is worked out while a game runs.
 */
export function loudnessAt(buffer: AudioBuffer, sec: number): number {
  let all = kept.get(buffer);
  if (all === undefined) {
    all = worked(buffer);
    kept.set(buffer, all);
  }
  if (!(sec >= 0) || sec >= buffer.duration || all.length === 0) return 0;
  /* Each is the middle of its sixtieth. Between two of them it is between the two. */
  const at = Math.max(0, Math.min(all.length - 1, sec * TIMES - 0.5));
  const i = Math.floor(at);
  const here = all[i] as number;
  return here + ((all[i + 1] ?? here) - here) * (at - i);
}
