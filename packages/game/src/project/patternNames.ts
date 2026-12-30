/** The surfaces that are made from numbers, by the name a file holds. `@driftengine/assets` draws them, and this names them again: a table of what a file may say is data, and brings no engine with it. */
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
  blocks: 'Stone blocks',
  gravel: 'Gravel',
  snow: 'Snow',
  marble: 'Marble',
  leather: 'Leather',
  rust: 'Rusty metal',
} as const;
/** The name of a surface that is made from numbers. */
export type PatternName = keyof typeof PATTERNS;
