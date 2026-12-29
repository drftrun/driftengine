---
title: Ragdolls and cloth
description: Ragdolls built from a skeleton's joints and driven toward an animated pose, and cloth that hangs, blows, drapes and pushes what it lands on.
packages: ['@driftengine/physics', '@driftengine/core']
---

# Ragdolls and cloth

A ragdoll turns a skeleton into bodies and joints, so a character can fall, be knocked about, or
stagger and try to stand. Cloth is a sheet of particles held together by constraints, for a flag, a
cape or a tablecloth. Both live in the physics world and collide with its bodies.

The example shoves a figure down a flight of stairs every six seconds, flies a flag in a gusting
wind, and drops a sheet over a crate. Choose what the figure does after each shove: go limp,
stagger, or hold its pose.

<!-- run: ragdoll -->

## A ragdoll from a skeleton

```ts sample=ragdoll/main.ts#skeleton
/** A standing figure as joints: where each is, and which joint it hangs from. */
const JOINTS: [number, number, number, number][] = [
  [-1, 0, 1.0, 0], // hips
  [0, 0, 1.3, 0], // spine
  [1, 0, 1.55, 0], // chest
  [2, 0, 1.72, 0], // neck
  [3, 0, 1.95, 0], // head
  [2, 0.2, 1.6, 0], // left shoulder
  [5, 0.45, 1.6, 0], // left elbow
  [6, 0.7, 1.6, 0], // left hand
  [2, -0.2, 1.6, 0], // right shoulder
  [8, -0.45, 1.6, 0], // right elbow
  [9, -0.7, 1.6, 0], // right hand
  [0, 0.1, 0.95, 0], // left hip
  [11, 0.1, 0.5, 0], // left knee
  [12, 0.1, 0.06, 0], // left foot
  [0, -0.1, 0.95, 0], // right hip
  [14, -0.1, 0.5, 0], // right knee
  [15, -0.1, 0.06, 0], // right foot
];
const parents = JOINTS.map(([parent]) => parent);

/** The standing pose as world matrices, sixteen floats a joint, placed on the platform. */
function standing(x: number, y: number, z: number): Float32Array {
  const matrices = new Float32Array(JOINTS.length * 16);
  JOINTS.forEach(([, jx, jy, jz], j) => {
    matrices.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x + jx, y + jy, z + jz, 1], j * 16);
  });
  return matrices;
}

/** The same pose as each joint relative to its parent, which is what `drive` steers toward. */
const pose = {
  translation: new Float32Array(JOINTS.length * 3),
  rotation: new Float32Array(JOINTS.length * 4),
  scale: new Float32Array(JOINTS.length * 3).fill(1),
};
JOINTS.forEach(([parent, jx, jy, jz], j) => {
  const [, px, py, pz] = JOINTS[parent] ?? [0, 0, 0, 0];
  pose.translation.set(parent < 0 ? [jx, jy, jz] : [jx - px, jy - py, jz - pz], j * 3);
  pose.rotation[j * 4 + 3] = 1;
});
```

`ragdollFromBones(world, parents, worldMatrices, options)` takes a skeleton as plain data: a parent
index per joint, −1 for a root, and each joint's world matrix, sixteen floats a joint. A skeleton
from `@driftengine/animation` already has both, and neither package imports the other.

```ts sample=ragdoll/main.ts#ragdoll
/** A capsule a bone and a joint between each bone and its parent's, with knees nearly hinges. */
const swing = new Float32Array(JOINTS.length).fill(Math.SQRT1_2);
for (const knee of [12, 13, 15, 16]) swing[knee] = 0.9;
const doll = ragdollFromBones(world, parents, standing(-4, 3, 0), {
  density: 600,
  swingCos: swing,
});

/** Put the doll back on its feet at the top of the stairs and push it toward them. */
function shove(count: number): void {
  doll.sync(world, standing(-4, 3, 0));
  for (const body of doll.bodyOf) {
    if (body < 0) continue;
    world.setVelocity(body, 3.5, 0.5, (hashToUnit(count) - 0.5) * 1.5);
  }
}
```

A bone is a joint and its parent. Each bone becomes a capsule standing along the bone, and each
joint between two bones a cone-twist joint anchored at the end they share. Bones hanging from a
joint that has no bone of its own, such as the spine and thighs under a root at the hips, are
jointed to one another at the head they share. The options:

- `radiusRatio`, a capsule's radius as a fraction of its bone's length (0.22), with `minRadius` as
  a floor, and `minLength`, below which a bone gets no body, which skips a rig's leaf tips.
- `radii`, how thick each bone is in metres, by the joint it ends at as `bodyOf` is. A pelvis is three short
  bones and the widest of anybody, so a doll told only by `radiusRatio` lies with its hips in the floor. And
  `sides`, how much wider than that a bone is to both sides of it, for a chest.
- `tips`, bones for the joints that end in none: `{ joint: head, at: [0, 0.1, 0.03], radius: 0.1 }` is a skull,
  without which a head goes through the floor, since the skeleton's last bone there is the neck. Each is one
  more in `bodyOf`, after the skeleton's own, of which there are `joints`.
- `density`.
- `swingCos` and `twistSin`, the cone each joint may swing in and how far it may twist, as one number
  for every joint or one per joint, indexed as `parents` is. A knee is nearly a hinge and a shoulder
  nearly a ball, so one number for a whole body is wrong somewhere: too loose, and a landing body
  folds a limb through its torso. Write the numbers out, since `Math.cos` may differ by a last digit
  between two engines and a limit is compared every tick.
- `limits`, how far each joint goes in degrees, the same data a pose is kept to, in place of the two
  numbers above: a knee is then a hinge, and a shoulder reaches farther ahead than behind. See
  [A character's body](bodies.md#how-far-joints-go). Where the body is built in another pose than the
  one its limits are told from, `rest` says that one.
- `selfCollision`, on by default: bones collide with the rest of their own doll, except bones that
  share an end, which overlap there by construction. Off is cheaper and lets a foot reach inside a
  ribcage, so keep it for a crowd nobody looks at closely.
- `layer` and `mask`.

The `Ragdoll` it returns has `bodyOf`, the body each joint's bone is or −1, and `boneCount`.

### Driving it

- `sync(world, worldMatrices)` puts every body back on its bone and clears its velocity. A ragdoll
  is built once, so between reactions its bodies sit where the last one left them; a reaction
  starts with `sync`, from the pose the character is in now.
- `drive(world, pose, weight)` steers the bodies toward an animated pose: 1 tracks it, 0 goes limp,
  and between is a hit reaction, a body knocked off its pose that tries to return. The weight may be
  one a joint, for an arm that hangs from somebody who still tries to stand. The pose is
  anything with `translation`, `rotation` and `scale` per joint, relative to its parent, which an
  animation `Pose` is.
- `carry(world, worldMatrices, dt, loose)` has an animation move the bones, all of them but those
  that are `loose`, and `release(world)` lets them go at the speed they were carried, so a body that
  is felled in a run goes on along it. `away(world)` takes the doll out of the way until it is needed.
- `writePose(out)` writes the ragdoll's shape back into a pose, so the skinned character is drawn
  where the bodies are. Each joint is turned by the bone that starts at it, the one a skinned limb
  follows: the forearm's body turns the elbow. Each joint is placed along its own bone as that bone's
  body holds it, so where a joint has several bones below it, the hips over a spine and two thighs,
  every branch is drawn on its own body and not swung by the first one's turn. A bone shorter than
  `minLength`, such as a collar sitting on the chest joint, gets no body and is transparent: what
  hangs below it is jointed to the bone above it, and does not collide with the bones it meets
  there. A root's rotation is
  written in the frame of the node placed at `rootX`, `rootY` and `rootZ`, so that node carries no
  rotation of its own.

`CharacterBody` does all of this for a character that walks, is hit, falls and gets up, and
`DollStates` has joints of it break or come off: see [A character's body](bodies.md).

## Cloth

```ts sample=ragdoll/main.ts#cloth
/** A flag twenty cells by twelve, hanging from a pole: the cells along the pole are pinned. */
const FLAG_COLUMNS = 20;
const FLAG_ROWS = 12;
const flagGrid = makeClothGrid(FLAG_COLUMNS, FLAG_ROWS, 0.08);
for (let i = 0; i < flagGrid.positions.length; i += 3) {
  /* Turned to hang: columns run out from the pole along +z, rows run down. */
  const along = flagGrid.positions[i] ?? 0;
  const down = flagGrid.positions[i + 2] ?? 0;
  flagGrid.positions.set([5, 4.5 - down, along - 0.8], i);
}
const flagCloth = new ClothBody(flagGrid.positions, flagGrid.links, flagGrid.bendLinks, {
  damping: 0.05,
});
for (let row = 0; row < FLAG_ROWS; row += 1) flagCloth.pin(row * FLAG_COLUMNS);

/** A sheet dropped over a crate, handing it back the momentum it loses on it. */
const crates = [
  world.addBody({
    type: BODY_DYNAMIC,
    shape: boxShape(0.5, 0.5, 0.5),
    x: 3,
    y: 0.5,
    z: 3.2,
    density: 40,
  }),
];
const SHEET = 18;
let sheet = dropSheet();
function dropSheet(): ClothBody {
  const grid = makeClothGrid(SHEET, SHEET, 0.12);
  for (let i = 0; i < grid.positions.length; i += 3) {
    grid.positions[i] = (grid.positions[i] ?? 0) + 2;
    grid.positions[i + 1] = 2.5;
    grid.positions[i + 2] = (grid.positions[i + 2] ?? 0) + 2.2;
  }
  return new ClothBody(grid.positions, grid.links, grid.bendLinks, {
    /* Cloth contacts carry no friction, so air and floor alike are this damping: enough that a
       sheet settles where it lands and falls the way a sheet falls. */
    damping: 2,
    coupling: 1,
    particleMass: 0.2,
    selfDistance: 0.1,
    thickness: 0.05,
  });
}
```

`makeClothGrid(columns, rows, spacing)` builds a grid of particles in the XZ plane with its
`links`, stretch and shear constraints, and `bendLinks`, constraints that skip a particle and so
resist folding. `new ClothBody(positions, links, bendLinks, options)` makes cloth of them, and
`step(world, dt)` advances it after the world, colliding its particles with the world's bodies;
pass `null` for cloth in empty space. It meets everything but sensors, or what a `filter` in its options
admits. `pin(index)` holds a particle where it is, as the flag's
edge is held to its pole, and `pin(index, false)` lets it go.

The cloth is solved by XPBD, so its stiffness is a compliance and means the same at any iteration
count:

- `stretchCompliance` and `bendCompliance`, metres of give a newton; zero is inextensible.
- `iterations`, solver passes a tick (8).
- `damping`, how much velocity it loses a second. Its contacts carry no friction, so damping is
  what stops a sheet sliding across a floor; the example's sheet uses 2.
- `thickness`, how far a particle is held off a surface.
- `gravityX`, `gravityY` and `gravityZ`.
- `coupling`, from 0 to 1, how much of the momentum a particle loses against a body is handed back
  to that body, at the contact, so a sheet landing on one end of a plank tips it; and
  `particleMass`, in kilograms, which the coupling measures that momentum in (50 grams).
- `selfDistance`, in metres, how close two particles not joined by a link may come, so a sheet
  does not pass through itself. A little under the grid spacing is the place to start.

`position`, `velocity` and `invMass` are the particles' state, `count` their number. The example's
wind is a velocity added to every free particle each tick.

Bending resists bowing, not orientation, so cloth will not hold itself out like a cantilever.

### Drawing it

A cloth's particles change every frame, so the mesh drawing it is created with `{ dynamic: true }`
and rewritten with `updateMesh(mesh, positions, normals)`, which reuses the buffer instead of
allocating one a frame. The example computes normals from each particle's neighbours, and draws
both sides of every triangle.

## Cloth on a character

A cape, a skirt or the tails of a coat is cloth that also follows a skeleton: most of it moves with
the body, some of it swings free, and none of it may pass through the legs. That is a skinned cloth,
and it is two things a model carries for each garment: a coarse simulation, and the finer mesh drawn,
each of whose vertices is told which simulation triangle to follow.

The simulation is a `SkinnedClothSetup` from `@driftengine/physics`: particles in the bind pose and
their inverse masses, 0 for one that follows its skinning exactly; up to eight bone influences a
particle with the inverse binds; stretch and bending constraints, each with a compliance in metres
per newton, the inverse of a stiffness; tethers to fixed particles; limits that keep a particle
within a sphere of its skinned place, or behind or in front of one; what it collides with; and
parameters, every one with a default. `validateClothSetup`
refuses a malformed set-up by name. A garment with variations has a set-up for each.

`substeps` is how finely a step is solved, and the finer, the less the cloth stretches. The body goes on over the substeps as the
cloth does, its limbs and its skin and what is held, so a kick pushes a coat as fast as the leg goes and not faster the more of
them there are. They cost what they are: four take twice as long as two. A net with wider meshes needs fewer, and folds less
where it is pressed: six or seven centimetres with two substeps do for a sweater that is seen from across a room.

The mesh is an ordinary skinned mesh with a `ClothBindingData`: for every vertex, the triangle it
follows, where on it, how far off it along its normal, and how much, from 0 for skinned to 1 for
cloth. `renderer.createClothBinding(mesh, data)` checks it against the mesh. A vertex is lit and set off by
the net round it and not by its one triangle: each particle turns by its neighbours, and a vertex by its
three particles, so a coarse net draws as a smooth sheet. Triangles are joined where they name the same
particles, so two particles at one place, as along a seam, are an edge in the light. The vertices of the drawn mesh are
the other way about: two of them in one place, as along a seam of its picture, must be given the same
binding, or they part where the net bends and a hairline shows. `bindToSheet` gives them the same.
`renderer.prepareMesh(mesh, material, { cloth: true })` has its pipelines ready before it is first drawn so.

`createSkinnedCloth(renderer, setup)`, from `@driftengine/core`, builds the solver. On WebGPU it runs
on the device, and under WebGL2 the CPU solver it is checked against runs instead; `runsOn` says
which. Once a frame, before the draws:

```ts sample=garment/main.ts#step
advanceWindField(wind, profile, time, dt, 1);
cloth.setWind(wind.velocityX, 0, wind.velocityZ);
cloth.step(globals, model, dt);
```

`step` takes the joints' global matrices, not the palette, because a collider sits on a joint's own
frame. It advances in whole fixed steps, and what is drawn goes with the body to the pose of this
picture, whatever the rate of pictures: what is held to the body is on it, and what lies on the floor
lies there. Whoever steps a `SkinnedCloth` with `step()` in a loop of their own, and draws the body
between two steps, has the cloth between them as well. A jump past the set-up's teleport distance or angle resets the cloth by itself; a cut in a
cinematic is `reset()`. The wind is the scene's one wind, sampled once and handed over.

A reset puts the cloth where its skin is worn, which is rarely how it hangs. `settleSteps` are steps it runs
on top of its own time to fall into place, shared out over the first four pictures, or as many as
`settleOver` says, so a heavy garment does not hold one picture up. Reset it as often as is convenient
before it is drawn: it settles once.

The joints have to agree with the inverse binds: at rest, each joint's global times its inverse bind is
the identity. Where a rig was turned on its way in and its inverse binds were not, every limit is turned
with it and a coat stands out behind like a tail.

### What a garment is made of

A solver wants a mass for every particle, a compliance for every constraint and a damping. `clothSheet`
makes all of them out of where a garment lies and what it is: a grid of points from its seam to its hem, and
a material in units that can be weighed and measured. `CLOTHS` has silk, shirt cotton, drill, wool, denim, a
raincoat and leather, and a `ClothMaterial` of your own says its `weight` in kilos a square metre, its
`stiffness` in newtons a metre, which is how large its folds are, its `thickness`, how much of a `swing` is
left after a second, and its `friction`.

```ts sample=snippets/cloth.ts#coat
/** The skirt of a coat, out of where it lies on somebody as they were modelled, row by row from its seam to its hem. */
export function coatSkirt(
  grid: ClothGrid,
  body: LimbMesh,
  coat: LimbMesh,
  inverseBind: Float32Array,
  hips: number,
  legs: readonly [
    left: readonly [thigh: number, knee: number],
    right: readonly [thigh: number, knee: number],
  ],
): SkinnedClothSetup {
  const sheet = clothSheet(grid, CLOTHS.raincoat);
  /* What of them each point goes with: its seam as the coat it is laid in, its front with the thighs, its back with the hips. */
  const worn = wornSheet(sheet, {
    inverseBind,
    hips,
    thighs: [legs[0][0], legs[1][0]],
    garment: coat,
  });
  /* The legs as thick as they are in what they have on, and no thicker at the hip than the coat leaves room for. */
  const over = {
    positions: sheet.positions.slice(grid.across * 3),
    gap: sheet.limits.thickness[0] ?? 0,
  };
  const limbs = legs.map(([from, to]) => ({ from, to, isHalved: true }));
  return clothFitted({
    ...sheet,
    ...worn,
    colliders: [...limbColliders(body, inverseBind, limbs, over), clothFloor()],
  });
}
```

- `wornSheet(sheet, who)` ties it to whoever wears it. Its front goes with their thighs, its sides with them by
  more than half and the middle of its back with their hips, so somebody who sits down has it over their lap.
  A back stop behind each point keeps their trunk out, and below the trunk it lets go. `garment` is the mesh the
  sheet is laid in: its seam is held by the joints that hold the garment there, or the two come apart above it
  whenever a leg goes up. It takes the place of a sheet's max distances and has the cloth keep 0.4 of the way
  they go.
- `limbColliders(mesh, inverseBind, limbs)` measures whoever wears it: capsules along their bones, as thick
  as the mesh those bones move, trousers and all. A limb that `isHalved` is measured in its middle as well,
  since a calf is thicker than a line from the knee to the ankle. Each lies where its flesh is and not on
  the bone. One with `isBall` is a seat, which stays on the hips when a leg goes up, and with `across` it is
  one bar from hip to hip. Told what is worn over them, they begin no thicker than it leaves
  room for. Where a turn is shared out along a limb by joints of its own, name those `with` it, or
  the flesh they hold is not measured.
- `clothFitted(setup)` cuts it to them: no thread shorter than it takes to go round what is in it. A tight
  skirt whose threads are not is stretched like a drum before anybody moves, and a leg goes through it.
- `bindToSheet(positions, sheet, weights)` is the `ClothBindingData` of any mesh that lies on the sheet,
  with how much of each of its vertices hangs. Lay the sheet in what is drawn: a vertex farther from it than
  half a triangle is long opens like a fan where the sheet folds, and `createClothBinding` says so. A coat
  modelled as a slab has an inside that far off, whose `offsets` can be drawn in to a few millimetres.

Only the legs are solid here. A seat, a ball or a hand between two points of a coat parts them to its two sides,
and they stay parted, so a trunk is kept out by the back stops and an arm hangs in front.

A skirt that somebody moves in is cut wider at its hem than at its seam. A straight tube goes up to the waist
in a wide stance, since lower down it is not long enough to go round both legs.

### A garment that is closed

A shirt, a sweater or trousers go all round somebody and have sleeves or legs, so they are no grid. `clothNet`
is `clothSheet` for those: it makes a set-up out of triangles, whatever their shape. Take a coarse mesh
of the garment, four to five centimetres from point to point, welded where its pieces are sewn together, its triangles
facing away from whoever wears it. The mesh that is drawn can be as fine as you like and is bound to it with `bindToSheet`.

```ts sample=snippets/cloth.ts#sweater
/** What of a garment out of a modelling program goes with whoever wears it: its points' joints and weights, and what the colliders are. */
export type Worn = Required<
  Pick<SkinnedClothSetup, 'joints' | 'weights' | 'inverseBind' | 'colliders'>
>;

/** A sweater out of its triangles. `pieces` says of each point which piece it is of, and `uvs` where it is in the garment's picture. */
export function sweater(
  net: ClothMesh,
  worn: Worn,
  pieces: Uint8Array,
  uvs: Float32Array,
  isHeld: (point: number) => boolean,
): SkinnedClothSetup {
  /* Held at its neck, over the shoulders and at the cuffs, and otherwise up to twelve centimetres from where the skeleton has it. */
  const wool = clothNet(net, CLOTHS.wool, { isHeld, loose: 0.12, ease: () => 0.02 });
  return {
    ...wool,
    ...worn,
    /* 1 and 3 are the insides of the two sleeves, 2 and 4 the sides of the trunk that they come to. */
    selfCollision: {
      triangles: net.triangles,
      groups: pieces,
      pairs: [
        [1, 2],
        [3, 4],
      ],
    },
    strain: { uvs },
  };
}
```

- `isHeld` names what goes with the skeleton and is not loose at all. A garment hangs from there: a sweater from
  its neck and shoulders, trousers from their waist. Hold a cuff as well, or a sleeve slides off a hand that is lifted.
  Trousers that go with the skeleton to the knee are loose from a hand's breadth under it, and wholly so a little further down:
  a leg that is cloth across its knee is folded there, and comes out in a lump at the inside each time the knee bends.
- `loose` is how far any point may be from where the skeleton has it: one distance, or a function of the point, with less
  for a sleeve than for the body. Near what holds it, it is less.
- `lies` is where the points are on whoever wears it as the skeleton was bound, where that is not how the garment was cut. Cut a
  sleeve with the arm out and bind it with the arm down, or there is no cloth in the armpit for the arm to go up. The mesh says how
  long the cloth is and what it weighs, and `lies.positions` where it starts and which way it faces, or `lies.normals`.
- `ease` is how much nearer to the body than it was modelled a point may come. Say as much as there is air under the
  cloth there: with less, a sleeve that is pressed to the ribs has no room to give way, and with nothing said it is kept out by its colliders
  alone.
- The arms and the trunk are its `colliders`, which `limbColliders` measures as it does the legs under a coat.
- `mayTurn` lets it turn inside out. What is worn close may not, unless you say so.

**No triangle of it turns inside out.** Cloth that is pressed together folds, and its folds cover their own inside. A net with four or five
centimetres from point to point is too coarse for that: a triangle or two turn over where nothing covers them, and stay so. So each keeps a part of
itself facing the way the body under it does. It is the `upright` of the set-up, which a set-up of your own can ask for with its
triangles and its `normals`. Leave it out for a cape or a skirt, which may be thrown right over.

**`selfCollision` keeps pieces of one garment out of each other.** A sleeve meets the side of the trunk in the armpit, and
without being told of each other the two go through and lie in one place. `groups` says which piece each point is of, and
`pairs` which two are kept apart, by `gap`. Name only what can meet: the half of a sleeve that faces the ribs, and the ribs it comes to.
What is nearer than `near` along the cloth is left alone, since beside its own seam cloth folds as it likes. It is a particle against the other piece's
triangles, by the side they face, so what is through already comes out on the side it belongs to, up to `depth`. An arm that is
animated into the trunk itself leaves no room between them, and nothing can lie there.

**`strain` says which way the cloth runs**, by where each particle is in the garment's picture, and the solver then tells how much
it is squeezed along each way. A coarse net has no small folds of its own, and a material can lay them on where it is
squeezed: see `wrinkles` in [Materials](../rendering/materials.md). `SkinnedCloth.strain()` gives both numbers for each
particle to anybody else who wants them.

`examples/sweater/` has all of it on a figure that crosses its arms.

### What a garment is kept out of

Its `colliders` are spheres, tapered capsules, boxes and planes, behind which all is solid. Each rides the
joint it names, and one that names none stands in the world, which is what a floor does. `clothFloor(height)`
is a level one, for a coat on somebody who falls:

```ts sample=snippets/cloth.ts#floor
/** A garment and the floor whoever wears it may come to lie on. It goes last: the last collider has the last word. */
export function overFloor(setup: SkinnedClothSetup, height: number): SkinnedClothSetup {
  return { ...setup, colliders: [...(setup.colliders ?? []), clothFloor(height)] };
}
```

They are applied in their order, after the max distances, so a floor goes after the legs that lie on it.

`friction`, in the set-up's parameters and on a collider that differs, is how hard cloth slides on what it
lies on, and takes it along where that moves: about 0.4 for cloth on cloth, and 0 where nothing is said. It
holds by no more than twice what the cloth weighs, so a hem that is drawn tight round a thigh still comes
down. A collider with `isAside` only pushes to a side: a skirt thrown over a forearm slides off it again.

### What is round whoever wears it

A coat meets walls, crates and other people as well. `obstacles` in the set-up is how many of them there is
room for, and `setObstacles` hands them over in every frame, before the step. `ClothObstacles` finds them:

```ts sample=snippets/cloth.ts#round
/** Somebody else who may be near: what their own clothes are kept out of, and their pose. */
interface Other {
  readonly colliders: readonly ClothCollider[];
  readonly globals: Float32Array;
  readonly model: Float32Array;
}

/** As many as the set-up has `obstacles`. One for each garment, kept from frame to frame. */
const round = new ClothObstacles(10);

/** Once a frame: what is within a stride of the hips, then the step. */
export function stepAmong(
  cloth: SkinnedClothSolver,
  world: PhysicsWorld,
  hips: readonly [number, number, number],
  others: readonly Other[],
  pose: { readonly globals: Float32Array; readonly model: Float32Array },
  dt: number,
): void {
  const [x, y, z] = hips;
  round.gather(world, x, y, z, 1.3);
  others.forEach(({ colliders, globals, model }, i) => {
    /* Each limb is known by a number that no body of the world has, the same in every frame. */
    round.addRig(colliders, globals, model, (1 << 30) + i * 64, x, y, z, 1.3);
  });
  cloth.setObstacles(round.list, round.count);
  cloth.step(pose.globals, pose.model, dt);
}
```

`gather` has what is within reach of a point, the nearest first, as what it is: a box, a ball, a capsule, a
post. A mesh, a hull and a disc are felt for along lines out from that point, and there is a slab turned as
each is where a line meets it, so cloth is kept off a wall it is beside and not off a corner no line met. It
takes a `QueryFilter`, for whoever has a body in that world themselves. `addRig` adds somebody else by what
their own clothes are kept out of, and who has no `PhysicsWorld` begins a frame with `clear()` in place of
`gather`. Each has an `id`, by which it is known from frame to frame: that is how
friction knows that a cart went on with the hem that lies on it. Two garments go through each other.

A garment that ended over somebody's shoulders may stay there. `setMaxDistanceScale(scale)` says while it
runs how far from its skinned place it may be, as a share of its max distances: taken from 1 to nearly 0 and
back over half a second once they stand again, it comes home, whatever held it.

Every whole step `dt` holds is run, so a slow frame hands the next one more steps to take and can
make it slower in turn. A caller handing the cloth each frame's time sets `maxSteps` in the set-up's
parameters, two to four, and the time past them is dropped rather than owed: the cloth then runs
slower than the clock for as long as the frames do. Unset, `advance(1)` is a whole second of cloth.

A garment made to hold a shape gravity would undo, such as styled hair pinned at its roots, sets
`pull` in its parameters: a stiffness drawing every free particle back toward where its skinning
puts it, in metres a second squared for each metre away. The limits cannot do this, because a max
distance is a sphere a particle may fall anywhere inside, so hair falls to its edge and hangs. With
a pull it keeps its shape at rest, sitting `9.81 / pull` metres below it under gravity whatever the
step, swings out of it as the body moves and settles back, as fast as `damping` lets it. A value
authored as a share `k` of the offset kept a step, at a step `s`, is `(1 / k - 1) / s²`, and keeps
exactly that share at that step.

A garment held unevenly weighs its pull particle by particle with `pullWeights` in the set-up, one
a particle from 0 to 1: a strap held at its root and hanging free at its tip, a styled fringe held
nearly whole beside a coat that swings free. Each particle keeps `1 / (1 + w · pull · h²)` of its
offset each substep, `h` the substep's length, and sits `9.81 / (w · pull)` metres below its skinned
place at rest. Unset, every particle takes the whole pull. A weight of 0 is no pull at all, a free
particle rather than a pinned one: `inverseMass` is what pins.

Several garments step as one with `createSkinnedClothSet(renderer, setups)`: one compute pass and
one submit a frame for all of them, and a step costs one garment's dispatches however many the set
holds. Each garment is named by its index; pose each, then step the set once:

```ts sample=snippets/cloth.ts#set
/** Every garment of a character in one set, each held to two steps a frame. */
export function wardrobe(renderer: RendererApi, garments: readonly SkinnedClothSetup[]) {
  return createSkinnedClothSet(
    renderer,
    garments.map((setup) => ({ ...setup, parameters: { ...setup.parameters, maxSteps: 2 } })),
  );
}

/** Once a frame, before the draws: each garment's rig, then one step for all of them. */
export function stepWardrobe(
  set: SkinnedClothSet,
  globals: Float32Array,
  model: Float32Array,
  dt: number,
): void {
  for (let g = 0; g < set.particles.length; g += 1) set.setPose(g, globals, model);
  set.step(dt);
}
```

The garments of a set step together, so they share `step`, `substeps`, `iterations` and `maxSteps`,
and a set whose garments disagree on one is refused by name. Everything else is each garment's own,
its settle and blend steps included: a garment reset alone settles while the rest wait for it, in
the pictures `settleOver` says. A
colour of constraints is dispatched over the most any garment has, so a set gains most where its
garments are alike. Measured on a desktop GPU, fifteen capes took 0.79 ms a frame as a set and
8.9 ms as fifteen solvers; `particles[g]` is what `setCloth` draws garment `g` by.

The draw places the mesh's vertices by the cloth in its vertex stage:

```ts sample=garment/main.ts#draw
renderer.setSkinPalette(palette);
renderer.drawMesh(body, model);
if (bound) renderer.setCloth(binding, cloth.particles);
renderer.drawMesh(capeHandle, model);
renderer.setCloth(null);
renderer.setSkinPalette(null);
```

The shadow takes the same binding, through `sink.skinnedMesh(mesh, model, palette, material,
{ binding, particles })`, or the garment casts the shadow of its skinning.
`examples/garment/` builds a cape by hand, and the handbook maps a garment cooked elsewhere onto
these two arrays.
