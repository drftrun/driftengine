# The person real people are made from

These scripts write `packages/game/src/people/real/data.ts`: one body in its shapes (a man's and a woman's, heavier,
stronger, and fourteen ways faces differ), seven haircuts and a beard, and nineteen things to wear, each in three weights.
Nobody needs them to use the engine. They are here so that the file can be made again and changed.

## What they need

- Blender 5, for its bone heat and its rays, and Python 3 with NumPy and SciPy.
- `human_base_meshes_bundle.blend` from Blender's Human Base Meshes 1.4.1 (CC0).
- ICT-FaceKit's light model as one `.npz` (MIT): `at`, `faces`, `corners`, `uv`, `twin` (each point's mirror image),
  `identity` (the hundred ways it differs) and one `x_<name>` for each expression, all in the file's own centimetres.
- The Studio's skeleton as JSON: `names`, `at` and `unit` of `ordinaryRig()` in `packages/game/src/people/rig.ts`.

## In order

```sh
blender -b --factory-startup --python weights.py -- human_base_meshes_bundle.blend bodies.npz
python3 person.py bodies.npz ict.npz rig.json person.npz
python3 shapes.py person.npz
blender -b --factory-startup --python shade.py -- person.npz
blender -b --factory-startup --python grow.py -- person.npz hair.npz
python3 dress.py person.npz clothes.npz
python3 pack.py person.npz hair.npz clothes.npz ../../packages/game/src/people/real/data.ts
```

Give Blender whole paths: it does not start where you are. The same inputs write the same bytes.

| Script        | What it decides                                                                              |
| ------------- | -------------------------------------------------------------------------------------------- |
| `skeleton.py` | Where the sculpt's bones are, and how a place on the man is found on the woman               |
| `weights.py`  | How much each point follows each bone                                                        |
| `person.py`   | Whose face a man and a woman have, how the head is sewn to the body, and how both stand      |
| `shapes.py`   | What heavier and stronger do, and where skin is red, lips, beard and hairline are            |
| `shade.py`    | How open to the light each point is                                                          |
| `grow.py`     | The cuts: each a few hundred locks, kept as lines and made into cards when somebody is drawn |
| `dress.py`    | The wardrobe, cut from the body and folded                                                   |
| `fewer.py`    | The lighter versions, out of the points there are                                            |
| `pack.py`     | The file                                                                                     |

`npm run demo`, then `/game.html?scene=real`, shows what came out: `?look=` takes one look or a list of them as JSON, and
`?fine=0`, `1` and `2` are the three weights.
