/** `packModel` off the page's thread. See `smaller.ts`. */
import { packModel } from '@driftengine/assets';

export interface PackRequest {
  readonly name: string;
  readonly bytes: ArrayBuffer;
}
export type PackReply =
  | { readonly ok: true; readonly glb: ArrayBuffer }
  | { readonly ok: false; readonly reason: string };

addEventListener('message', (event: MessageEvent<PackRequest>) => {
  const { name, bytes } = event.data;
  const answer = (reply: PackReply, hand: Transferable[] = []): void =>
    postMessage(reply, { transfer: hand });
  packModel({ name, bytes: new Uint8Array(bytes) }).then(
    ({ glb }) => {
      const { buffer } = glb as Uint8Array<ArrayBuffer>;
      answer({ ok: true, glb: buffer }, [buffer]);
    },
    (error: unknown) =>
      answer({ ok: false, reason: error instanceof Error ? error.message : String(error) }),
  );
});
