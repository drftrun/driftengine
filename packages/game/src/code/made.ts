/** A game's code as one module, which the player can be handed. */
export interface CodeBundle {
  /** An ES module whose default export is given the packages below and answers what `code/main.ts` exports. */
  readonly code: string;
  /** The packages it imports, `@driftengine/core` among them. */
  readonly needs: readonly string[];
  /** From its lines back to the files they were written in, as a source map. */
  readonly map?: string;
}
