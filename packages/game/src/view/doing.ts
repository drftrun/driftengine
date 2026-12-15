/**
 * What is being got ready and has not come yet, in words for whoever is waiting.
 *
 * A person is made in a worker, a model is read and unpacked, a picture is decoded: the game goes on meanwhile and the thing
 * is seen when it is there. That is right, and it looks like nothing happened. Whoever shows the view can ask here what it is.
 */
export type During = <T>(what: string, work: Promise<T>) => Promise<T>;

/** A file by the name somebody gave it. */
export const fileOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1);

/** What is on its way, in words: hand it the work and ask it `said`. `changed` is called whenever that is another thing. */
export class Doing {
  private readonly now = new Map<Promise<unknown>, string>();

  constructor(private readonly changed: () => void = () => undefined) {}

  /** Keep it in mind until it is over, well or badly, and hand it back. */
  readonly during: During = (what, work) => {
    this.now.set(work, what);
    this.changed();
    const over = (): void => {
      this.now.delete(work);
      this.changed();
    };
    work.then(over, over);
    return work;
  };

  /** Each thing once, in the order they were begun. */
  get said(): readonly string[] {
    return [...new Set(this.now.values())];
  }
}
