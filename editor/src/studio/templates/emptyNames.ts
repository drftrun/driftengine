/** The ways to begin with no game in it, by name. Apart from what each makes, for a page that only offers them. */
export const EMPTY_NAMES = {
  walk: ['A floor and somebody to walk', 'Seen from behind'],
  first: ['First person', 'A floor, seen through their eyes'],
  top: ['From above', 'A floor, and the camera over it'],
  side: ['From the side', 'A long path, to run and jump along'],
  car: ['A car to drive', 'Open ground, and the camera behind it'],
  nothing: ['Nothing at all', 'A sky, a sun and a camera'],
} as const satisfies Readonly<Record<string, readonly [name: string, about: string]>>;
export type EmptyName = keyof typeof EMPTY_NAMES;
