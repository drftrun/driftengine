/** Opus packets put into an Ogg file, as RFC 7845 has it: what every player and every browser opens. */
const CRC = Uint32Array.from({ length: 256 }, (_, i) => {
  let r = i << 24;
  for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
  return r >>> 0;
});

export interface OpusStream {
  readonly packets: readonly Uint8Array[];
  /** Samples a packet lasts, at 48,000 a second whatever was put in. */
  readonly each: number;
  readonly channels: number;
  /** Samples at the start that are the encoder's own and are not to be heard. */
  readonly skip: number;
  /** How many samples there are to hear. */
  readonly length: number;
  readonly tags?: readonly string[];
}

export function oggOf({
  packets,
  each,
  channels,
  skip,
  length,
  tags = [],
}: OpusStream): Uint8Array {
  const pages: Uint8Array[] = [];
  /* The same file for the same sounds: a number that says which stream it is has no need to be another each time. */
  const serial = 0x44524654;
  const page = (parts: readonly Uint8Array[], granule: number, flags: number): void => {
    const lacing: number[] = [];
    for (const { length: long } of parts) {
      for (let left = long; left >= 255; left -= 255) lacing.push(255);
      lacing.push(long % 255);
    }
    const body = parts.reduce((sum, one) => sum + one.length, 0);
    const out = new Uint8Array(27 + lacing.length + body);
    const view = new DataView(out.buffer);
    out.set([0x4f, 0x67, 0x67, 0x53, 0, flags]);
    view.setUint32(6, granule >>> 0, true);
    view.setUint32(10, Math.floor(granule / 2 ** 32), true);
    view.setUint32(14, serial, true);
    view.setUint32(18, pages.length, true);
    out[26] = lacing.length;
    out.set(lacing, 27);
    let at = 27 + lacing.length;
    for (const one of parts) {
      out.set(one, at);
      at += one.length;
    }
    let crc = 0;
    for (const byte of out) crc = ((crc << 8) ^ CRC[((crc >>> 24) ^ byte) & 255]!) >>> 0;
    view.setUint32(22, crc, true);
    pages.push(out);
  };
  const text = new TextEncoder();
  const head = new Uint8Array(19);
  head.set(text.encode('OpusHead'));
  head.set([1, channels], 8);
  new DataView(head.buffer).setUint16(10, skip, true);
  new DataView(head.buffer).setUint32(12, 48000, true);
  page([head], 0, 2);
  const said = ['driftengine', ...tags].map((one) => text.encode(one));
  const comment = new Uint8Array(
    8 + 4 + said[0]!.length + 4 + said.slice(1).reduce((sum, one) => sum + 4 + one.length, 0),
  );
  const view = new DataView(comment.buffer);
  comment.set(text.encode('OpusTags'));
  let at = 8;
  const put = (one: Uint8Array): void => {
    view.setUint32(at, one.length, true);
    comment.set(one, at + 4);
    at += 4 + one.length;
  };
  put(said[0]!);
  view.setUint32(at, said.length - 1, true);
  at += 4;
  said.slice(1).forEach(put);
  page([comment], 0, 0);
  let [held, lacings, done] = [[] as Uint8Array[], 0, 0];
  const end = skip + length;
  packets.forEach((packet, i) => {
    const need = Math.floor(packet.length / 255) + 1;
    if (held.length > 0 && (lacings + need > 255 || held.length >= 50)) {
      page(held, done * each, 0);
      [held, lacings] = [[], 0];
    }
    held.push(packet);
    lacings += need;
    done = i + 1;
  });
  /* The last page says where the sound ends, and what the encoder filled its last packet with is not heard. */
  page(held, Math.min(done * each, end), 4);
  const out = new Uint8Array(pages.reduce((sum, one) => sum + one.length, 0));
  pages.reduce((from, one) => (out.set(one, from), from + one.length), 0);
  return out;
}
