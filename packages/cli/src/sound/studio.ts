/**
 * A sound opened and written by Chrome, which reads every format somebody records in and has the encoder: no program of the machine's own
 * is asked for, and what comes out is the same on each. The samples come here to be measured and cut, and go back to be encoded.
 */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { inPage } from '@driftengine/mcp';
import { gpuFlagsFor } from '@driftengine/core/scripts/look.mjs';
import { launch } from '@driftengine/core/scripts/browser.mjs';
import { connect } from '@driftengine/core/scripts/cdp.mjs';
import { Refusal } from '../task.ts';

export const RATE = 48000;

export interface SoundStudio {
  /** The channels of a file at 48,000 samples a second. */
  decode(bytes: Uint8Array, name: string): Promise<Float32Array[]>;
  /** Opus packets, how long each lasts and what the encoder put before them. */
  encode(
    channels: readonly Float32Array[],
    bitrate: number,
  ): Promise<{ readonly packets: Uint8Array[]; readonly each: number; readonly skip: number }>;
}

export async function withStudio<T>(use: (studio: SoundStudio) => Promise<T>): Promise<T> {
  const held = new Map<string, Uint8Array>();
  let next = 0;
  const server = createServer((request, answer) => {
    const at = (request.url ?? '/').slice(1);
    if (request.method === 'POST') {
      const parts: Buffer[] = [];
      request.on('data', (part: Buffer) => parts.push(part));
      request.on('end', () => {
        held.set(at, new Uint8Array(Buffer.concat(parts)));
        answer.end();
      });
      return;
    }
    const bytes = held.get(at);
    answer.setHeader(
      'content-type',
      bytes === undefined ? 'text/html' : 'application/octet-stream',
    );
    answer.end(
      bytes === undefined
        ? '<!doctype html><title>sound</title>'
        : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length),
    );
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const home = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  const browser = await launch({ flags: gpuFlagsFor() ?? [] });
  try {
    const client = await connect(browser.port, { timeoutMs: 120_000 });
    try {
      const page = await client.page(home, 200, 100);
      const id = (): string => `held${(next += 1)}`;
      return await use({
        decode: async (bytes, name) => {
          const [from, to] = [id(), id()];
          held.set(from, bytes);
          const said = (await page.eval(inPage(decodes, { from, to, rate: RATE }))) as
            { readonly channels: number } | { readonly wrong: string };
          held.delete(from);
          if ('wrong' in said)
            throw new Refusal('It is no sound that can be read', {
              where: name,
              fix: 'A .wav, .flac, .mp3, .ogg, .opus or .m4a',
            });
          const got = held.get(to)!;
          held.delete(to);
          const all = new Float32Array(got.slice().buffer);
          const each = all.length / said.channels;
          return Array.from({ length: said.channels }, (_, c) =>
            all.slice(c * each, (c + 1) * each),
          );
        },
        encode: async (channels, bitrate) => {
          const [from, to] = [id(), id()];
          const all = new Float32Array(channels.reduce((sum, one) => sum + one.length, 0));
          channels.reduce((at, one) => (all.set(one, at), at + one.length), 0);
          held.set(from, new Uint8Array(all.buffer));
          const said = (await page.eval(
            inPage(encodes, { from, to, rate: RATE, channels: channels.length, bitrate }),
          )) as
            | { readonly sizes: number[]; readonly each: number; readonly skip: number }
            | { readonly wrong: string };
          held.delete(from);
          if ('wrong' in said)
            throw new Refusal(`This Chrome writes no Opus: ${said.wrong}`, { fix: 'Update it' });
          const got = held.get(to)!;
          held.delete(to);
          let at = 0;
          return {
            each: said.each,
            skip: said.skip,
            packets: said.sizes.map((size) => got.slice(at, (at += size))),
          };
        },
      });
    } finally {
      client.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

async function decodes({
  from,
  to,
  rate,
}: {
  from: string;
  to: string;
  rate: number;
}): Promise<{ channels: number } | { wrong: string }> {
  try {
    const bytes = await (await fetch(`/${from}`)).arrayBuffer();
    const buffer = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes);
    const channels = Math.min(2, buffer.numberOfChannels);
    const all = new Float32Array(buffer.length * channels);
    for (let c = 0; c < channels; c++) all.set(buffer.getChannelData(c), c * buffer.length);
    await fetch(`/${to}`, { method: 'POST', body: all });
    return { channels };
  } catch (error) {
    return { wrong: String(error) };
  }
}

async function encodes({
  from,
  to,
  rate,
  channels,
  bitrate,
}: {
  from: string;
  to: string;
  rate: number;
  channels: number;
  bitrate: number;
}): Promise<{ sizes: number[]; each: number; skip: number } | { wrong: string }> {
  try {
    const all = new Float32Array(await (await fetch(`/${from}`)).arrayBuffer());
    const length = all.length / channels;
    const parts: Uint8Array[] = [];
    let [skip, wrong] = [312, ''];
    const encoder = new AudioEncoder({
      output: (chunk, about) => {
        const bytes = new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes);
        parts.push(bytes);
        const said = about?.decoderConfig?.description;
        /* What an Opus head says at its tenth byte: how much of the beginning is the encoder's own. */
        if (said !== undefined) {
          const head = ArrayBuffer.isView(said)
            ? new DataView(said.buffer, said.byteOffset, said.byteLength)
            : new DataView(said as ArrayBuffer);
          if (head.byteLength >= 12) skip = head.getUint16(10, true);
        }
      },
      error: (error) => {
        wrong = String(error);
      },
    });
    encoder.configure({
      codec: 'opus',
      sampleRate: rate,
      numberOfChannels: channels,
      bitrate,
      opus: { frameDuration: 20_000, complexity: 10, application: 'audio' },
    } as AudioEncoderConfig);
    const block = rate / 50;
    /* A packet more than there is sound, since what is put in comes out later by what the encoder looks ahead. */
    for (let at = 0; at < length + block; at += block) {
      const data = new Float32Array(block * channels);
      for (let c = 0; c < channels; c++)
        data.set(
          all.subarray(
            c * length + Math.min(at, length),
            c * length + Math.min(at + block, length),
          ),
          c * block,
        );
      encoder.encode(
        new AudioData({
          format: 'f32-planar',
          sampleRate: rate,
          numberOfFrames: block,
          numberOfChannels: channels,
          timestamp: Math.round((at / rate) * 1e6),
          data,
        }),
      );
      if (encoder.encodeQueueSize > 100) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    await encoder.flush();
    encoder.close();
    if (wrong !== '') return { wrong };
    await fetch(`/${to}`, { method: 'POST', body: new Blob(parts as BlobPart[]) });
    return { sizes: parts.map((one) => one.length), each: block, skip };
  } catch (error) {
    return { wrong: String(error) };
  }
}
