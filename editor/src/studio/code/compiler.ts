/** The compiler as the page asks it: the same questions as `CodeService`, answered from its worker. */
import type { CodeService, OwnProject } from './service.ts';
import type { CodeAnswer, CodeAsk } from './worker.ts';

export type CodeAsks = {
  [K in keyof CodeService]: CodeService[K] extends (...given: infer G) => infer R
    ? (...given: G) => Promise<R>
    : never;
};

/** One for the page. It is started by the first question, and only a game with code asks one. */
export class Compiler implements CodeAsks {
  /** `own` where it is for a project with packages and a configuration of its own, and not for a game of files. */
  constructor(private readonly own?: OwnProject) {}

  private worker: Worker | null = null;
  private serial = 0;
  private readonly waiting = new Map<
    number,
    { readonly yes: (answer: never) => void; readonly no: (error: Error) => void }
  >();

  private ask<T>(ask: CodeAsk['ask'], given: readonly unknown[]): Promise<T> {
    const worker = this.worker ?? this.start();
    this.serial += 1;
    const id = this.serial;
    return new Promise<T>((yes, no) => {
      this.waiting.set(id, { yes, no });
      worker.postMessage({ id, ask, given } satisfies CodeAsk);
    });
  }

  private start(): Worker {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.worker = worker;
    worker.onmessage = ({ data }: MessageEvent<CodeAnswer>) => {
      const one = this.waiting.get(data.id);
      this.waiting.delete(data.id);
      if (data.failed === undefined) one?.yes(data.answer as never);
      else one?.no(new Error(data.failed));
    };
    worker.onerror = (event) => {
      const error = new Error(`The compiler could not be started: ${event.message}`);
      for (const one of this.waiting.values()) one.no(error);
      this.waiting.clear();
    };
    void this.ask('start', [new URL('./code/types.json', document.baseURI).href, this.own]).catch(
      () => undefined,
    );
    return worker;
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
    this.waiting.clear();
  }

  readonly update: CodeAsks['update'] = (...given) => this.ask('update', given);
  readonly bundle: CodeAsks['bundle'] = (...given) => this.ask('bundle', given);
  readonly bundleForPlayers: CodeAsks['bundleForPlayers'] = (...given) =>
    this.ask('bundleForPlayers', given);
  readonly problems: CodeAsks['problems'] = (...given) => this.ask('problems', given);
  readonly complete: CodeAsks['complete'] = (...given) => this.ask('complete', given);
  readonly about: CodeAsks['about'] = (...given) => this.ask('about', given);
  readonly hover: CodeAsks['hover'] = (...given) => this.ask('hover', given);
  readonly calling: CodeAsks['calling'] = (...given) => this.ask('calling', given);
  readonly definition: CodeAsks['definition'] = (...given) => this.ask('definition', given);
  readonly uses: CodeAsks['uses'] = (...given) => this.ask('uses', given);
  readonly moved: CodeAsks['moved'] = (...given) => this.ask('moved', given);
  readonly loose: CodeAsks['loose'] = (...given) => this.ask('loose', given);
  readonly keeping: CodeAsks['keeping'] = (...given) => this.ask('keeping', given);
  readonly lookUp: CodeAsks['lookUp'] = (...given) => this.ask('lookUp', given);
  readonly format: CodeAsks['format'] = (...given) => this.ask('format', given);
}

export const compiler = new Compiler();
