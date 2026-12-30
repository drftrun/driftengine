/** Samples as a .wav of sixteen bits, which anything opens. */
export function wavOf(channels: readonly Float32Array[], rate: number): Uint8Array {
  const length = channels[0]?.length ?? 0;
  const out = new Uint8Array(44 + length * channels.length * 2);
  const view = new DataView(out.buffer);
  const put = (at: number, text: string): void => out.set(new TextEncoder().encode(text), at);
  put(0, 'RIFF');
  view.setUint32(4, out.length - 8, true);
  put(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels.length, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * channels.length * 2, true);
  view.setUint16(32, channels.length * 2, true);
  view.setUint16(34, 16, true);
  put(36, 'data');
  view.setUint32(40, out.length - 44, true);
  for (let i = 0; i < length; i++)
    channels.forEach((one, c) =>
      view.setInt16(
        44 + (i * channels.length + c) * 2,
        Math.max(-32768, Math.min(32767, Math.round(one[i]! * 32767))),
        true,
      ),
    );
  return out;
}

/** The channels of a plain .wav and how many samples a second it has, or null for one that is packed or is none: Chrome opens those. */
export function readWav(
  bytes: Uint8Array,
): { readonly channels: Float32Array[]; readonly rate: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const word = (at: number): string => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (bytes.length < 44 || word(0) !== 'RIFF' || word(8) !== 'WAVE') return null;
  let [kind, count, rate, bits] = [0, 0, 0, 0];
  for (let at = 12; at + 8 <= bytes.length;) {
    const size = view.getUint32(at + 4, true);
    if (word(at) === 'fmt ') {
      kind = view.getUint16(at + 8, true);
      count = view.getUint16(at + 10, true);
      rate = view.getUint32(at + 12, true);
      bits = view.getUint16(at + 22, true);
      /* One that says more of itself says at the end what it is after all. */
      if (kind === 0xfffe && size >= 26) kind = view.getUint16(at + 32, true);
    } else if (word(at) === 'data') {
      const isFloat = kind === 3 && bits === 32;
      if (count === 0 || !(isFloat || (kind === 1 && [16, 24, 32].includes(bits)))) return null;
      const each = (bits / 8) * count;
      const length = Math.floor(Math.min(size, bytes.length - at - 8) / each);
      const channels = Array.from({ length: count }, () => new Float32Array(length));
      for (let i = 0; i < length; i += 1)
        for (let c = 0; c < count; c += 1) {
          const from = at + 8 + i * each + (c * bits) / 8;
          channels[c]![i] = isFloat
            ? view.getFloat32(from, true)
            : bits === 16
              ? view.getInt16(from, true) / 32768
              : bits === 24
                ? ((view.getUint16(from, true) | (view.getInt8(from + 2) << 16)) as number) /
                  8388608
                : view.getInt32(from, true) / 2147483648;
        }
      return { channels, rate };
    }
    at += 8 + size + (size % 2);
  }
  return null;
}
