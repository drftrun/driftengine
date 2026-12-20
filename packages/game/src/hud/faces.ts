/** The kinds of letters a game can have without a file, as the page's fonts for each: the same for what is HTML and what is not. */
export const FAMILIES: Readonly<Record<string, string>> = {
  plain: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
  round: '"Nunito", "Quicksand", "Arial Rounded MT Bold", system-ui, sans-serif',
  narrow: '"Roboto Condensed", "Arial Narrow", "Barlow Condensed", system-ui, sans-serif',
  typed: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  book: 'Georgia, "Iowan Old Style", "Noto Serif", serif',
};
