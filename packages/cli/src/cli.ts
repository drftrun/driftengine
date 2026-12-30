/** `driftengine <task>`: the command itself, which is `runCommand` with the terminal at the other end. */
import { runCommand } from './run.ts';

export async function main(words: readonly string[]): Promise<void> {
  /* Whoever reads it had enough, as `| head` has: that is the end of it and no fault. */
  process.stdout.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EPIPE') process.exit(0);
    throw error;
  });
  process.exitCode = await runCommand(words, {
    out: (line) => void process.stdout.write(`${line}\n`),
    err: (line) => void process.stderr.write(`${line}\n`),
  });
}
