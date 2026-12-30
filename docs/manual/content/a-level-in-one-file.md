---
title: A level in one file
description: What is seen, stood on and walked over in one .drft, with where one starts and its light: made from boxes or a model, and checked for holes.
covers: ['Levels in one file']
packages: ['@driftengine/cli', '@driftengine/assets', '@driftengine/light']
---

# A level in one file

A level is more than what is seen of it. Somebody stands on it, starts somewhere in it and finds the way to
its door, and light falls in it. Kept in five files and a table in the code, those five drift apart the first
time a wall is moved. So all of it goes into the level's own `.drft`, worked out from what is drawn.

## Out of boxes

This is a hall with a pillar, a smaller room behind a doorway, and sand on the floor of both:

```json
{
  "steps": [
    {
      "do": "rooms",
      "rooms": [0, 0, 0, 8, 3.2, 6, 8.4, 0, 2, 12, 2.6, 5],
      "openings": [7.9, 0, 2.6, 8.5, 2.2, 3.8],
      "blocks": [5, 0, 3.4, 5.5, 3.2, 3.9],
      "outside": "none"
    },
    { "do": "loose", "of": "sand" },
    { "do": "spot", "name": "start", "at": [1.5, 0, 4.5], "turn": [0, 120, 0] },
    { "do": "solids" },
    { "do": "walkable" }
  ]
}
```

```sh
npx driftengine model recipes/hall.json -o hall.drft
npx driftengine light hall.drft --lights lights.json -o public/hall.drft
npx driftengine check-level public/hall.drft
```

The three lines take about half a minute. Every room is said as two corners, six numbers, and so is every
opening and everything that stands in a room. The walls come out laid in stone, with courses that go on round
every corner, and `walls`, `floors` and `ceilings` choose what each is laid in. In code the same step is
[`buildLevel`](../rendering/meshes.md), for a game that makes its places as it goes.

![A hall of laid stone with a pillar in the middle, windows on the left with sun on the floor, sand along the walls and a brick room behind a doorway.](pictures/hall.webp)

## Out of your own model

A level that was modelled takes the same steps, without the first:

```json
{
  "from": "town.glb",
  "steps": [
    { "do": "role", "what": "fern*", "as": "none" },
    { "do": "role", "what": "ladder*", "as": "climb" },
    { "do": "solids" },
    { "do": "walkable", "height": 1.8, "radius": 0.3 }
  ]
}
```

- **`role`** says what a part is to whoever walks there: `ground` to stand on, `solid` to bump into, `climb`, or
  `none` for leaves and smoke. Everything is solid unless something is said. A custom property `role` on an object
  in Blender does the same.
- **`solids`** makes what is bumped into out of what is drawn, so the two cannot differ, and keeps it in the file
  together with the tree that searches it, so that a phone has not to build that while the level opens.
- **`walkable`** works out the ground that somebody of a size can walk on, for whoever [finds their own
  way](../simulation/navigation.md). A step no higher than `step` is walked up, a kerb as well.
- **`spot`** gives a place a name. In Blender it is an empty whose name begins with `place` or `spot`, such as
  `place gate`.

## In the game

```ts sample=snippets/level.ts#level
export interface OpenLevel {
  readonly seen: DrftLoader;
  readonly solids: LevelSolids;
  readonly places: ReadonlyMap<string, LevelPlace>;
  readonly ways: NavMeshQuery | null;
}

/** One file, read once: drawn from it, stood on out of it, and the places in it by their names. */
export async function openLevel(renderer: RendererApi, world: PhysicsWorld, url: string) {
  const bytes = await (await fetch(url)).arrayBuffer();
  const file = readDrft(bytes);
  const solids = solidsIn(file.data) ?? levelSolids(file);
  world.addBody({ type: BODY_STATIC, shape: solids.shape });
  const seen = new DrftLoader(renderer, {});
  await seen.consume(new Response(bytes), { fit: 'none' });
  const places = new Map(placesOf(file).map((place) => [place.name, place]));
  const ways = file.navigation === null ? null : new NavMeshQuery(file.navigation);
  return { seen, solids, places, ways } satisfies OpenLevel;
}
```

`solidsIn` takes the solids as they were kept, and `levelSolids` makes them for a file that has none. A
place is asked for by its name:

```ts sample=snippets/level.ts#start
/** Somebody put where the level says that one starts, looking the way it says. */
export function begin({ places }: OpenLevel, player: CharacterController): number {
  const start = places.get('start');
  if (start === undefined) throw new Error('this level has no place called "start"');
  player.teleport(start.at[0], start.at[1] + player.halfHeight + player.radius, start.at[2]);
  return start.yaw;
}
```

And because every triangle of the solids knows which part it came from, a foot can sound like what it is on.
`substance` is what an artist wrote on the material, and the material's own name is there where nobody did:

```ts sample=snippets/level.ts#surface
/** What a foot has come down on, for the sound of it: the triangle that a ray met says which part it is of. */
export function underfoot({ solids }: OpenLevel, triangle: number): string {
  const part = solids.at(triangle);
  return part?.substance ?? part?.material ?? 'stone';
}
```

## Looking it over

`check-level` stands in every place a player can stand, looks all the way round, and says what is wrong with
where it is and where to stand to see it:

```text
hole at 4.19, 1.56, -0.7, seen from 3.47, 1.68, 1.2: nothing is there 159° round and 3° down: the sky comes through
public/hall.drft: 2 wrong and 0 to look at, from 77 places with 109,571 lines of sight in 1.0 s
```

It finds holes, faces that are seen from behind, ground that is drawn higher than what feet stand on, pieces
that float, shadows of nothing, and rooms that were baked under another sun than the place around them. It ends with
1 where something is wrong, so a build can stop there. That hole was a window with nothing behind it: put
something there, or leave the window's part out with `--leave`.

- `--closed` is for a place with a roof, where the sky is a hole as well.
- `--stand places.json` looks from places of yours, and `--also water.json` counts what a game draws that is in no
  file.
- `-o worst.png` has a picture of the worst of them.

A game whose level is made by its own code can have it checked too: write the parts out as triangles, as
`npx driftengine check-level --help` shows.

## Its light

[Baked light](baked-light.md) is the page for `light`. The last thing worth knowing here is the order: bake after
everything that moves a wall, and let your build run `light --check`, which says when a wall was moved since.
