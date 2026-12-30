/** What is worse on a machine than on this one: see `devices.mjs`. */
export interface WorseDevice {
  readonly about: string;
  readonly beforeLoad: string;
  prepare?(page: unknown): Promise<unknown>;
}
export const DEVICES: Readonly<Record<string, WorseDevice>>;
export function deviceNamed(name: string): WorseDevice;
