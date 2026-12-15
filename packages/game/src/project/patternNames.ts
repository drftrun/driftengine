/** The surfaces that are made from numbers, by the name a file holds. How each is drawn is in `view/patterns.ts`. */
export const PATTERNS = {
  planks: 'Planks',
  wood: 'Wood',
  bricks: 'Bricks',
  cobbles: 'Cobbles',
  tiles: 'Tiles',
  concrete: 'Concrete',
  plaster: 'Plaster',
  asphalt: 'Asphalt',
  plates: 'Metal plates',
  corrugated: 'Corrugated metal',
  grass: 'Grass',
  dirt: 'Dirt',
  sand: 'Sand',
  rock: 'Rock',
  cloth: 'Cloth',
  check: 'Checks',
  rooftiles: 'Roof tiles',
  windows: 'Windows',
} as const;
/** The name of a surface that is made from numbers. */
export type PatternName = keyof typeof PATTERNS;
