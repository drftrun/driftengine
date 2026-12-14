/** `convertModel` off the page's thread: a large model takes seconds to read, and a page that reads it is frozen. */
import { convertModel } from './convert.ts';
import type { ConvertReply, ConvertRequest } from './convert.ts';

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<ConvertRequest>) => void) | null;
  postMessage(reply: ConvertReply, transfer?: Transferable[]): void;
};

scope.onmessage = (event) => {
  convertModel(event.data).then(
    (drft) => scope.postMessage({ ok: true, drft }, [drft]),
    (error: unknown) =>
      scope.postMessage({
        ok: false,
        reason: error instanceof Error ? error.message : String(error),
      }),
  );
};
