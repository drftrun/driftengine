/** Somebody came to make or mend a model, and not a game: said on the first page, and done once the window is there. */
let isWanted = false;
export const wantModel = (): void => {
  isWanted = true;
};
export const takeWanted = (): boolean => {
  const was = isWanted;
  isWanted = false;
  return was;
};
