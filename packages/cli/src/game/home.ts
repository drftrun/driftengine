/** This machine's addresses on the network at home, which is where a phone and another computer find it. */
import { networkInterfaces } from 'node:os';
import { Refusal } from '../task.ts';

/** What containers and virtual machines put there leads nowhere from outside. */
const INSIDE = /^(lo|docker|podman|virbr|veth|br-)/;
const PRIVATE = /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/;

export function atHome(): { readonly own: string; readonly addresses: readonly string[] } {
  const addresses = Object.entries(networkInterfaces())
    .filter(([name]) => !INSIDE.test(name))
    .flatMap(([, list]) => list ?? [])
    .filter(
      ({ family, internal, address }) => family === 'IPv4' && !internal && PRIVATE.test(address),
    )
    .map(({ address }) => address);
  const own = addresses.find((one) => one.startsWith('192.168.')) ?? addresses[0];
  if (own === undefined)
    throw new Refusal('This machine is on no network at home', {
      fix: 'Join the network the other device is on',
    });
  return { own, addresses };
}
