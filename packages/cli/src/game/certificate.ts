/**
 * A certificate for an address at home, signed by itself, so that a phone may use what a browser only gives to a secure page: WebGPU,
 * the gamepad, the clipboard. The phone warns once that nobody vouches for it, which is true.
 *
 * Written out by hand in the form such a thing has, since Node can sign and has nothing that makes one.
 */
import { generateKeyPairSync, randomBytes, sign } from 'node:crypto';

const wrap = (tag: number, ...parts: Uint8Array[]): Buffer => {
  const body = Buffer.concat(parts);
  const long = body.length;
  const head = long < 128 ? [long] : long < 256 ? [0x81, long] : [0x82, long >> 8, long & 255];
  return Buffer.concat([Buffer.from([tag, ...head]), body]);
};
const list = (...parts: Uint8Array[]): Buffer => wrap(0x30, ...parts);
const id = (...bytes: number[]): Buffer => wrap(0x06, Buffer.from(bytes));
const time = (at: Date): Buffer =>
  wrap(0x17, Buffer.from(`${at.toISOString().replace(/[-:T]/g, '').slice(2, 14)}Z`));

/** ECDSA with SHA-256, a common name, other names, and what the key is for. */
const SIGNED = list(id(0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02));
const COMMON = [0x55, 0x04, 0x03];
const OTHERS = [0x55, 0x1d, 0x11];
const BASIC = [0x55, 0x1d, 0x13];

export function certificateFor(addresses: readonly string[]): {
  readonly key: string;
  readonly cert: string;
} {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const name = list(
    wrap(0x31, list(id(...COMMON), wrap(0x0c, Buffer.from('DriftEngine at home')))),
  );
  const from = new Date(Date.now() - 86_400_000);
  const names = list(
    wrap(0x82, Buffer.from('localhost')),
    ...addresses.map((address) => wrap(0x87, Buffer.from(address.split('.').map(Number)))),
  );
  const more = wrap(
    0xa3,
    list(
      list(id(...OTHERS), wrap(0x04, names)),
      list(id(...BASIC), wrap(0x01, Buffer.from([255])), wrap(0x04, list())),
    ),
  );
  const number = randomBytes(12);
  number[0] = (number[0]! & 0x7f) | 0x01;
  const body = list(
    wrap(0xa0, wrap(0x02, Buffer.from([2]))),
    wrap(0x02, number),
    SIGNED,
    name,
    /* As long as a phone takes one for: a little over a year is too long. */
    list(time(from), time(new Date(from.getTime() + 390 * 86_400_000))),
    name,
    publicKey.export({ type: 'spki', format: 'der' }),
    more,
  );
  const signature = sign('sha256', body, privateKey);
  const whole = list(body, SIGNED, wrap(0x03, Buffer.from([0]), signature));
  const lines = whole
    .toString('base64')
    .match(/.{1,64}/g)!
    .join('\n');
  return {
    key: privateKey.export({ type: 'pkcs8', format: 'pem' }) as string,
    cert: `-----BEGIN CERTIFICATE-----\n${lines}\n-----END CERTIFICATE-----\n`,
  };
}
