/** The compiler in a thread of its own, so that checking a game never holds up the picture of it. */
import { CodeService } from './service.ts';
import type { OwnProject } from './service.ts';

/** One question: a method of the service, with what it is given. */
export interface CodeAsk {
  readonly id: number;
  readonly ask: 'start' | keyof CodeService;
  readonly given: readonly unknown[];
}

export interface CodeAnswer {
  readonly id: number;
  readonly answer?: unknown;
  readonly failed?: string;
}

let service: Promise<CodeService> | undefined;

async function start(address: string, own?: OwnProject): Promise<CodeService> {
  const answer = await fetch(address);
  if (!answer.ok || !(answer.headers.get('content-type') ?? '').includes('json'))
    throw new Error(
      'The studio was built without the engine’s declarations. Run node editor/scripts/types.mjs.',
    );
  return new CodeService((await answer.json()) as Record<string, string>, own);
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<CodeAsk>) => void) | null;
  postMessage(answer: CodeAnswer): void;
};

scope.onmessage = ({ data }) => {
  void (async () => {
    try {
      if (data.ask === 'start') {
        service = start(String(data.given[0]), data.given[1] as OwnProject | undefined);
        await service;
        scope.postMessage({ id: data.id });
        return;
      }
      if (service === undefined) throw new Error('The compiler was asked before it was started.');
      const held = await service;
      const act = held[data.ask] as (...given: readonly unknown[]) => unknown;
      scope.postMessage({ id: data.id, answer: act.apply(held, [...data.given]) });
    } catch (error) {
      scope.postMessage({
        id: data.id,
        failed: error instanceof Error ? error.message : String(error),
      });
    }
  })();
};
