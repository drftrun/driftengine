/**
 * What a game really sounds like: its own mix heard as it comes out, and every sound that was begun with how loud it was in it.
 *
 * Told in the page before the game's scripts, it stands between whatever a game connects to the speakers and the speakers, and keeps the
 * samples; and it follows which nodes lead where, so that a sound's way out can be walked with the levels on it. What it gives up is what
 * a filter on that way takes from a sound: a voice through a door counts as loud as it would without one.
 */
export interface Begun {
  readonly at: number;
  readonly seconds: number;
  /** Which recording it is, by what it holds: the same one twice is the same number. */
  readonly which: string;
  /** How loud it is in the mix, as the root of the mean square. */
  readonly loud: number;
}

export const LISTENS = `(() => {
  const heard = { rate: 48000, blocks: [], begun: [] };
  globalThis.__driftengineHeard = heard;
  const ways = new WeakMap();
  const names = new WeakMap();
  const louds = new WeakMap();
  const mixes = new WeakMap();
  const connect = AudioNode.prototype.connect;
  const disconnect = AudioNode.prototype.disconnect;
  const tapOf = (context) => {
    let tap = mixes.get(context);
    if (tap === undefined && typeof context.createScriptProcessor === 'function') {
      tap = context.createGain();
      mixes.set(context, tap);
      const ear = context.createScriptProcessor(4096, 2, 1);
      heard.rate = context.sampleRate;
      ear.onaudioprocess = (event) => {
        const [l, r] = [event.inputBuffer.getChannelData(0), event.inputBuffer.getChannelData(1)];
        const out = new Int16Array(l.length * 2);
        for (let i = 0; i < l.length; i++) { out[i * 2] = Math.max(-32768, Math.min(32767, Math.round(l[i] * 16384))); out[i * 2 + 1] = Math.max(-32768, Math.min(32767, Math.round(r[i] * 16384))); }
        heard.blocks.push(out);
      };
      connect.call(tap, ear);
      connect.call(ear, context.destination);
      connect.call(tap, context.destination);
    }
    return tap;
  };
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioParam) return connect.call(this, to, ...rest);
    if (to === this.context.destination) {
      const tap = tapOf(this.context);
      if (tap !== undefined && tap !== this) { connect.call(this, tap); (ways.get(this) ?? ways.set(this, new Set()).get(this)).add(to); return to; }
    }
    (ways.get(this) ?? ways.set(this, new Set()).get(this)).add(to);
    return connect.call(this, to, ...rest);
  };
  AudioNode.prototype.disconnect = function (...given) { if (given.length === 0) ways.delete(this); else ways.get(this)?.delete(given[0]); try { return disconnect.apply(this, given); } catch (error) { const tap = mixes.get(this.context); if (tap !== undefined) return disconnect.call(this, tap); throw error; } };
  const outOf = (node, seen) => {
    if (node === node.context.destination) return 1;
    if (seen.has(node)) return 0;
    seen.add(node);
    const own = node instanceof GainNode ? Math.abs(node.gain.value) : 1;
    let sum = 0;
    for (const to of ways.get(node) ?? []) sum = Math.max(sum, outOf(to, seen));
    seen.delete(node);
    return own * sum;
  };
  const about = (buffer, from, seconds) => {
    let one = names.get(buffer);
    if (one === undefined) names.set(buffer, one = Object.keys(heard.begun).length + ':' + buffer.duration.toFixed(3));
    const key = one + '@' + from.toFixed(3) + '+' + seconds.toFixed(3);
    let known = louds.get(buffer); if (known === undefined) louds.set(buffer, known = new Map());
    let loud = known.get(key);
    if (loud === undefined) { const x = buffer.getChannelData(0); const [a, b] = [Math.floor(from * buffer.sampleRate), Math.min(x.length, Math.ceil((from + seconds) * buffer.sampleRate))]; const step = Math.max(1, Math.floor((b - a) / 20000)); let sum = 0, n = 0; for (let i = a; i < b; i += step) { sum += x[i] * x[i]; n++; } known.set(key, loud = Math.sqrt(sum / Math.max(1, n))); }
    return { which: key, loud };
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when = 0, from = 0, seconds) {
    const { buffer, context } = this;
    if (buffer !== null && typeof context.createScriptProcessor === 'function' && !(context instanceof OfflineAudioContext)) {
      const long = Math.min(seconds ?? Infinity, buffer.duration - from);
      const { which, loud } = about(buffer, from, long);
      const entry = { at: Math.max(when, context.currentTime), seconds: this.loop ? 1e6 : long / this.playbackRate.value, which, loud: 0 };
      heard.begun.push(entry);
      setTimeout(() => { entry.loud = loud * outOf(this, new Set()); }, 60 + Math.max(0, when - context.currentTime) * 1000);
    }
    return start.apply(this, arguments.length < 3 ? [when, from] : [when, from, seconds]);
  };
})();`;

export interface MixSaid {
  readonly begun: readonly Begun[];
  /** How loud the mix is around each moment, a tenth of a second apart, as the root of the mean square. */
  readonly loudAt: readonly number[];
}

/** Sounds nobody can hear: under the rest of the mix by more than `under` decibels for as long as they last. */
export function buried({ begun, loudAt }: MixSaid, under = 26): Begun[] {
  return begun.filter(({ at, seconds, loud }) => {
    const [from, to] = [
      Math.floor(at * 10),
      Math.min(loudAt.length - 1, Math.ceil((at + seconds) * 10)),
    ];
    if (loud === 0 || to <= from) return loud === 0 && to > from;
    for (let i = from; i <= to; i++) if (loud * 10 ** (under / 20) > loudAt[i]!) return false;
    return true;
  });
}

/** The same recording again with nothing else of its kind between, sooner than an ear forgets. */
export function repeated(
  begun: readonly Begun[],
  within = 1.5,
): { readonly which: string; readonly times: number }[] {
  const last = new Map<string, number>();
  const count = new Map<string, number>();
  for (const { which, at, seconds } of [...begun].sort((a, b) => a.at - b.at)) {
    if (seconds > 1e5) continue;
    const before = last.get(which);
    if (before !== undefined && at - before < within) count.set(which, (count.get(which) ?? 0) + 1);
    last.set(which, at);
  }
  return [...count]
    .map(([which, times]) => ({ which, times }))
    .filter(({ times }) => times > 2)
    .sort((a, b) => b.times - a.times);
}
