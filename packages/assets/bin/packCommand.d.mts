/** The command around `packModel`; see `packCommand.mjs`. Answers what a process should exit with. */
export function main(
  args: readonly string[],
  assets: unknown,
  say?: { log(line: string): void; error(line: string): void },
): Promise<number>;
