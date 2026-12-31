---
title: Hair
description: A head of hair drawn as cards or hair by hair out of the same locks, how it swings, what each way costs, and which to pick for whom.
packages: ['@driftengine/hair', '@driftengine/core']
covers: ['Hair']
areas: ['hair']
---

# Hair

Hair is drawn one of two ways, and a game uses both.

- **Cards** are ribbons with a picture of strands on them, drawn as any mesh is, with `hairModel` for how they take light. Every
  browser draws them, and a crowd can wear them.
- **Strands** are hairs: some sixty thousand on a head, each drawn by itself, lit by itself and shaded by the ones over it. They
  take WebGPU, and are for whoever is seen near by.

`@driftengine/hair` grows the second out of the same lines the first are laid along, so one cut is both. A person walks up as cards
and talks as strands.

```sh
npm install @driftengine/hair
```

## Which one, and for whom

|                               | Cards                           | Strands                                                  |
| ----------------------------- | ------------------------------- | -------------------------------------------------------- |
| Runs on                       | WebGL2 and WebGPU               | WebGPU                                                   |
| A head filling a 1440p screen | 0.5 to 1.8 ms of a desktop card | 0.7 to 1.8 ms, 0.3 to 0.6 of it before the frame         |
| Across a room                 | next to nothing                 | a third of a millisecond before the frame, for the light |
| Seen from a hand away         | ribbons, if you look for them   | hairs                                                    |
| How many at once              | a crowd                         | the nearest two or three                                 |

Those were measured on a Radeon RX 9070 XT with six lamps and four samples a pixel. Strands cost about what good cards do near by
and more than they do far off, so give them to the two or three people nearest to the camera and leave the rest as they are. On a
weaker card set `hair.most` lower: 0.5 draws half the hairs, each wider, so a head stays as covered.

`hairRefusal(renderer.backend)` says in words why there are no strands here, or null where there are.

## Locks

A cut is a few hundred locks, and a lock is a line from its root to its tip.

```ts sample=hair/main.ts#locks
/** Places along each lock, and how many there are. */
const STEPS = 14;
const LOCKS = 620;

/**
 * A shoulder-length cut. Every lock takes root on the skull, leaves it the way the skin faces, parts at the middle and falls,
 * kept outside the skull on its way down.
 */
function cut(): HairLocks {
  const line = new Float32Array(LOCKS * STEPS * 3);
  const out = new Float32Array(LOCKS * STEPS * 3);
  const wide = new Float32Array(LOCKS * 2);
  let lock = 0;
  for (let i = 0; lock < LOCKS; i++) {
    /* Even over a ball, and none on the face or under the ears. */
    const y = 1 - (i + 0.5) / 720;
    const turn = i * 2.399963;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const from = [Math.cos(turn) * r, y, Math.sin(turn) * r] as const;
    if (y < -0.35) throw new Error('hair: fewer places to take root than locks');
    if (from[2] > 0.3 && y < 0.62) continue;
    const at = [from[0] * SKULL[0], y * SKULL[1], from[2] * SKULL[2]];
    const way: [number, number, number] = [
      from[0] + (from[0] < 0 ? -0.5 : 0.5),
      y * 0.6,
      from[2] * 0.6,
    ];
    const long = 0.3 + 0.05 * Math.sin(i * 1.7);
    for (let s = 0; s < STEPS; s++) {
      const o = (lock * STEPS + s) * 3;
      /* Out of the skull it is in, by as much as it is in it, and a few millimetres over. */
      const inside = Math.hypot(at[0]! / SKULL[0], at[1]! / SKULL[1], at[2]! / SKULL[2]);
      const over = 1 + Math.min(1, s / 3) * (0.05 + 0.1 * ((i * 0.618) % 1));
      if (inside < over) for (let c = 0; c < 3; c++) at[c] = (at[c]! / inside) * over;
      for (let c = 0; c < 3; c++) line[o + c] = MIDDLE[c]! + at[c]!;
      const l = Math.hypot(at[0]!, at[1]! * 0.3, at[2]!) || 1;
      out.set([at[0]! / l, (at[1]! * 0.3) / l, at[2]! / l], o);
      way[1] -= 0.5;
      const w = Math.hypot(...way);
      for (let c = 0; c < 3; c++) at[c] = at[c]! + (way[c]! / w) * (long / (STEPS - 1));
      way[0] *= 0.72;
      way[2] *= 0.72;
    }
    wide.set([0.014, 0.007], lock * 2);
    lock++;
  }
  return { steps: STEPS, line, out, wide };
}
const locks = cut();
```

`line` is where each place of each lock is and `out` which way is out of the head there, both in the head's own space, in metres.
`wide` is how wide a lock is at its root and at its tip. Two more are optional: `share`, how much of the hair each lock has beside
the others, and `free`, how freely each place swings. Left out, a lock of a few centimetres stands and one of twenty hangs.

Three things make a head of hair look full, and none of them is more hairs:

- **Roots all over the scalp, to its very edge.** A gap of a centimetre between two roots is a bare patch.
- **No lock inside the head.** One that dips two millimetres under the skin is hair nobody sees. Lift every place out of the skin of
  whoever wears the cut, since heads differ.
- **Dark skin under it.** Paint the scalp about a third as light as the hair, up to where the first of it grows and no farther.

## Hair by hair

```ts sample=hair/main.ts#strands
/* Hair by hair, where there is WebGPU to grow it. Elsewhere there are the cards, and nothing of this is made. */
const refused = hairRefusal(renderer.backend);
const hair =
  refused === null ? new Hair(locks, { look: { color: colors[name], ...light(name) } }) : null;
const pass = hair === null ? -1 : renderer.registerPass(hair.pass);
let ready = false;
void hair?.ready.then(() => {
  ready = true;
});
```

`ready` resolves once its shaders are compiled, which happens away from the frame. Draw the cards until then. In each frame, move it
and tell it who looks before `beginFrame`, and draw it after everything solid:

```ts sample=hair/main.ts#frame
/* Before the frame: where the hair is now, and what the eye sees of it. */
const air = [wind.velocityX, 0, wind.velocityZ];
if (hair !== null) hair.move(head, dt, solids, air);
else motion.step(head, dt, solids, air);
if (isStrands) hair.see(camera, env, canvas.height);
else if (swinging.move(motion, cards))
  renderer.updateMesh(cardsHandle, cards.positions, cards.normals);
if (motion.hasMoved) {
  moveShell(shellData, locks, motion, undefined, shellBounds);
  renderer.updateMesh(shell, shellData.positions, shellData.normals, shellBounds);
}
```

```ts sample=hair/main.ts#draw
/* And in it, after everything solid: the hairs, or the cards of the same cut. */
if (isStrands) renderer.drawPass(pass);
else {
  renderer.setMaterial(strandsOfCards);
  renderer.drawMesh(cardsHandle, head);
  renderer.setMaterial(null);
}
```

`look` can be written to at any time: `color` is what a single hair is coloured, in linear light, and `tips` how much lighter the
ends are. Light hair scatters light from hair to hair, so raise `scatter` with it: 0.12 for black, 0.7 for blond.

## How it swings

`hair.move` takes where the head is, how much time has gone, what hair is kept out of, and the wind. Solids are seven numbers each:
two ends of a line and how thick it is about it. A skull, a neck and a pair of shoulders are three of them.

Every lock is a chain with the pull of its own shape on it: hard where it is stiff, soft where it is free. A head that jumps more
than 35 cm between two steps was put somewhere, and the hair is put there with it. After a cut to another shot, call `hair.reset()`.

**Only what swings costs anything.** A shoulder-length cut of 600 locks takes about a millisecond of the processor a frame, a ponytail
a sixth of that, and hair a few centimetres long nothing, since it stays on the head. Where short hair is to move as well, say so:

```ts sample=snippets/hair.ts#swing
/** A crop that moves as its wearer does, and not only stands there. */
export function crop(locks: HairLocks): Hair {
  return new Hair(locks, { motion: { swing: 0.5 } });
}
```

`swing` is how freely every tip swings at the least, from 0 to 1.

What springs and what slows it are numbers of `motion` as well. `loose`, 25 where absent, is how hard what hangs is drawn back to
its shape: a loose head wants that, and a ponytail fans out by it and stays fanned after a turn. With `loose: 64` and `drag: 5.5` it
has fallen together again in a third of a second. Hair that lies on a head goes with it and hangs by little: a `free` of about 0.15 at
its tips is enough to see it move. What is under some 4 cm should not swing at all, or a crop waves like grass, and where `free`
is left out it does not.

### A cut of thousands

A few hundred locks are ropes, seen near by, and wider ones are fluff. Hair that stands a close look is combed into wisps, every
ribbon of its cards a lock of its own, and that is five or ten thousand to a head. Working each of them out takes ten milliseconds,
for wisps that lie a millimetre from one another. `guides` is how many are:

```ts sample=snippets/hair.ts#guides
/** Thousands of wisps, of which a few hundred are worked out. The rest go after these, and only these cast a shadow. */
export function fullHead(renderer: RendererApi, wisps: HairLocks) {
  const hair = new Hair(wisps, { motion: { guides: 400 } });
  const { motion } = hair;
  const shade = hairShell(wisps, [0, 0, 0], motion.guides);
  const caster = renderer.createMesh(shade, { dynamic: true });
  const box = createBounds();
  return {
    hair,
    caster,
    /** In each frame, before it begins. */
    step(head: Float32Array, dtSec: number, solids: HairSolids): void {
      hair.move(head, dtSec, solids);
      if (!motion.hasMoved) return;
      moveShell(shade, wisps, motion, motion.guides, box);
      /* In shadow maps alone, which ask for no normals; and where it is was found on the way. */
      renderer.updateMesh(caster, shade.positions, undefined, box);
    },
  };
}
```

The guides are spread over the cut by how its locks lie, and each other lock goes after the three it lies nearest to, so what falls
to one side of a parting stays with that side and no gap opens between two guides. A head of 3,760 wisps that swing takes 1.9 ms
with 400 guides where it took 7, and a tip is one to three millimetres from where it would be by itself, in a swing of one to five
centimetres. Choosing them takes about a tenth of a second for a cut that large, once, as the hair is made. What it gives up is a wisp
that is kept out of a shoulder by itself: it goes past by as much as it lies beside its guides.

## Cards that swing the same

Cards can hang from a skeleton's joints, as most do. `HairCards` moves them by the locks, so that both ways of drawing somebody
swing alike:

```ts sample=snippets/hair.ts#cards
/** Cards that go where the locks go. `dynamic`, because their places are handed over again whenever they moved. */
export function swingingCards(renderer: RendererApi, locks: HairLocks, mesh: MeshData) {
  const cards = renderer.createMesh(mesh, { dynamic: true });
  const swinging = new HairCards(locks, mesh);
  return {
    cards,
    /** In each frame, before it begins. */
    step(motion: HairMotion, head: Float32Array, dtSec: number, solids: HairSolids): void {
      motion.step(head, dtSec, solids);
      if (swinging.move(motion, mesh)) renderer.updateMesh(cards, mesh.positions, mesh.normals);
    },
  };
}
```

Thirty thousand corners are some four tenths of a millisecond. Which way a strand runs stays as it was modelled, since a dynamic mesh
takes no tangents.

Lay the scalp itself, a third of a millimetre out and in the colour of the hair, under the cards and into the same mesh. Cards lean
apart at a parting, and what is seen between them is then hair.

## Cards that have an inside

A card lit by itself is as light as the one under it, and a head of them is flat. `withHairDepth` counts how much hair lies over each
point, once, when the cards are made: what is inside is darker, warmer and has no sheen, as with strands. A frame pays nothing for it.

```ts sample=snippets/hair.ts#depth
/** Cards that are darker where other hair lies over them, whoever made them. */
export function headOfCards(renderer: RendererApi, cards: MeshData) {
  return renderer.createMesh(withHairDepth(cards), { label: 'hair' });
}
```

It is for cards of any making. Their normals have to say which way is out of the hair, which is how `hairModel` wants them as well.
Forty thousand points take some fifty milliseconds. `keeps` is how much of the light a card keeps, 0.5 where absent, less for a thin
picture; `least` is what is left at the very inside. The engine's own people have it already.

## Its shadow

Strands do not cast into a shadow map by themselves: some millions of triangles in every lamp's map is no way to darken a neck.
`hairShell(locks)` is a mesh for that, one ribbon a lock, and `moveShell` moves it with the hair. Draw it where the casters are
drawn, for cards as well, and nowhere else.

What shades the hair is its own: how much of it lies before each place, toward the sun, toward each of the three strongest lamps and
toward the sky.

## In a game made of files

A real person's hair is cards until you say otherwise: set **Hair is drawn** to hair by hair (`"hairDrawn": "strands"`) and whoever
comes within three metres of the camera has theirs grown over the cards in a third of a second. It takes WebGPU and a detail of High
or more; everywhere else they keep the cards, and nothing has to be done about it. **Swing** (`hairSwing`) lets short hair move too,
drawn either way. See [people](../games/people-fights-and-races.md).

## What goes wrong

- **Nothing is drawn.** `ready` has not resolved, `see` was not called before the frame, or `drawPass` was called outside it.
- **It stands out from the head like a brush.** `out` points along the locks rather than out of the head.
- **It is grey.** `color` was picked on a screen and handed over as it is. It is linear light: `srgbColor` turns one into the other.
- **It flickers across the head.** A solid is larger than the head it stands for, so the hair is pushed out and drawn back. Make it
  a few millimetres smaller.
