# `@driftengine/hair`

Hair drawn hair by hair, for what is seen near by: some sixty thousand hairs grown on the device out of a few hundred locks, swinging,
and shaded by each other. And cards that swing by the same locks, for everything else.

**23,549 bytes gzipped over core**, measured by `scripts/size-gate.test.mjs` against `scripts/fixtures/size/core-and-hair.ts`.

```ts
import { Hair, hairRefusal } from '@driftengine/hair';

if (hairRefusal(renderer.backend) === null) {
  const hair = new Hair(locks, { look: { color: [0.16, 0.075, 0.035] } });
  const pass = renderer.registerPass(hair.pass);
  await hair.ready; // until then, the cards

  // in each frame, before `beginFrame`
  hair.move(head, dtSec, solids, wind);
  hair.see(camera, env, canvas.height);
  // and in it, after everything solid
  renderer.drawPass(pass);
}
```

## What is in it

- **`Hair`**: a head of hair, hair by hair. It takes WebGPU. Near by it costs about what good cards do; from farther off fewer and
  wider hairs are drawn, and `most` draws fewer still for a weaker card.
- **`HairMotion`**: how locks swing, on the processor, for either way of drawing them. Only the locks that swing are stepped, so a
  short cut costs nothing, and `swing` lets one move that would not. A cut of thousands of wisps has `guides`: a few hundred are worked
  out and the rest go after these.
- **`HairCards`**: a mesh of cards moved by the locks, on either backend.
- **`hairShell`** and **`moveShell`**: what the hair casts its shadow with.
- **`growHairs`** and **`placeOfHair`**: where each hair is, in plain arithmetic, for a tool or a test.

## What it does not do

Hairs do not collide with each other: a head of hair keeps its body because every lock is drawn back to its own shape. A lamp's own
shadow map is not asked whether something stands between it and the hair, only the sun's is. Fog, light from a rectangle and what is
traced or baked reach it only as the ambient light the environment says.

The [guide](https://driftengine.dev/docs/rendering/hair) has the whole of it, and `examples/hair` in the repository is a head drawn
both ways.
