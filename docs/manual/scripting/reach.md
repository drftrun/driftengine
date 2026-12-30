---
title: What a script can reach
description: Every engine module a DriftScript file can import, what the host binds it from, and each function's signature and whether it is deterministic.
packages: ['@driftengine/script']
covers: ['Scripting reach']
---

# What a script can reach

A script reaches the engine only through the modules listed here, and only through the ones the
game's manifest provides. Each function is declared with its signature, its effects and whether it
is deterministic, which is what the compiler checks a call against and what `@deterministic`
depends on. "Bound from arguments" means every function takes what it acts on as an argument the
page passes in; "bound from `services.x`" means the page gives that once, to `bindModule`
([Setting up scripts](setting-up.md#what-a-host-gives)). `std/math` and `std/time` are the
language's own and need no host at all.

The page links each module to the chapters whose examples import it. The language's own reference,
types, records and the rest, is at [script.driftengine.dev](https://script.driftengine.dev/docs).

<!-- generated script-reach -->
26 modules and 480 functions, written from `capabilities.json` by `npm run manual:sync`.

| Module | Functions | Deterministic | Bound from |
|---|---|---|---|
| [`std/math`](#stdmath) | 13 | 13 | the language |
| [`std/time`](#stdtime) | 3 | 3 | the language |
| [`drift/2d`](#drift2d) | 12 | 7 | arguments |
| [`drift/ai`](#driftai) | 9 | 7 | `services.ai` |
| [`drift/animation`](#driftanimation) | 94 | 20 | arguments |
| [`drift/audio`](#driftaudio) | 15 | 3 | `services.audio` |
| [`drift/behavior`](#driftbehavior) | 8 | 4 | `services.behavior` |
| [`drift/camera`](#driftcamera) | 6 | 1 | arguments |
| [`drift/chemistry`](#driftchemistry) | 53 | 53 | `services.chemistry` |
| [`drift/ecs`](#driftecs) | 17 | 11 | `services.entities` |
| [`drift/editor`](#drifteditor) | 43 | 0 | arguments |
| [`drift/events`](#driftevents) | 3 | 3 | arguments |
| [`drift/game`](#driftgame) | 45 | 40 | `services.game` |
| [`drift/input`](#driftinput) | 19 | 0 | arguments |
| [`drift/navigation`](#driftnavigation) | 12 | 12 | `services.navigation` |
| [`drift/network`](#driftnetwork) | 9 | 2 | arguments |
| [`drift/persistence`](#driftpersistence) | 5 | 0 | arguments |
| [`drift/physics`](#driftphysics) | 42 | 32 | arguments |
| [`drift/random`](#driftrandom) | 3 | 3 | arguments |
| [`drift/render`](#driftrender) | 10 | 0 | arguments |
| [`drift/rollback`](#driftrollback) | 6 | 0 | arguments |
| [`drift/scene`](#driftscene) | 11 | 8 | arguments |
| [`drift/terrain`](#driftterrain) | 8 | 8 | arguments |
| [`drift/time`](#drifttime) | 4 | 0 | `services.clocks` |
| [`drift/ui`](#driftui) | 18 | 6 | arguments |
| [`drift/xr`](#driftxr) | 12 | 0 | `services.xr` |

### std/math

Part of the language: every script may import it and no host binds it. Effects: `pure`. Used by [Animation](../simulation/animation.md), [Characters](../simulation/characters.md), [Colour and motion](../rendering/colour-and-motion.md), [Entities](../simulation/entities.md), [Fog and weather](../rendering/fog-and-weather.md), [Hello world](../start/hello-world.md), [Input](../interface/input.md), [Large worlds](../worlds/large-worlds.md), [Light in the air](../rendering/light-in-the-air.md), [Navigation](../simulation/navigation.md), [Networking and rollback](../systems/networking.md), [Procedural solids](../worlds/procedural-solids.md), [Queries and colliders](../simulation/queries.md), [Recording and clips](../systems/recording.md), [Saves and preferences](../systems/saves.md), [Sound and music](../content/audio.md), [Sprites and tilemaps](../interface/sprites.md), [Terrain](../worlds/terrain.md), [Vehicles](../simulation/vehicles.md), [Wet surfaces](../rendering/wet-surfaces.md), [XR](../interface/xr.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `abs` | `fn(x: float) -> float` | yes | The magnitude of a number. |
| `min` | `fn(a: float, b: float) -> float` | yes | The smaller of two numbers. |
| `max` | `fn(a: float, b: float) -> float` | yes | The larger of two numbers. |
| `clamp` | `fn(x: float, low: float, high: float) -> float` | yes | A number pinned between two bounds. |
| `lerp` | `fn(a: float, b: float, t: float) -> float` | yes | A value between two others. |
| `floor` | `fn(x: float) -> float` | yes | The largest whole number no greater than this. |
| `ceil` | `fn(x: float) -> float` | yes | The smallest whole number no less than this. |
| `round` | `fn(x: float) -> float` | yes | The nearest whole number, halves rounding up. |
| `sqrt` | `fn(x: float) -> float` | yes | The square root. |
| `sin` | `fn(radians: float) -> float` | yes | The sine of an angle in radians. |
| `cos` | `fn(radians: float) -> float` | yes | The cosine of an angle in radians. |
| `atan2` | `fn(y: float, x: float) -> float` | yes | The angle to a point, in radians. |
| `exp` | `fn(x: float) -> float` | yes | Euler's number raised to this power. |

### std/time

Part of the language: every script may import it and no host binds it. Effects: `pure`.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `seconds` | `fn(duration: float) -> float` | yes | A duration in seconds. |
| `milliseconds` | `fn(duration: float) -> float` | yes | A duration in milliseconds, for formatting. |
| `progress` | `fn(elapsed: float, total: float) -> float` | yes | How far through a duration something is, from 0 to 1. |

### drift/2d

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `scene.read`, `scene.write`. Used by [Sprites and tilemaps](../interface/sprites.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `sprite` | `fn(batch: SpriteBatch, texture: i32, x: f32, y: f32, w: f32, h: f32) -> void` | no | Put one quad in the batch, covering the whole of a texture. |
| `tinted` | `fn(batch: SpriteBatch, texture: i32, x: f32, y: f32, w: f32, h: f32, r: f32, g: f32, b: f32, a: f32) -> void` | no | The same, multiplied by a colour picked for the screen: sRGB, 0 to 1, decoded to linear as a tint on a node is, with alpha kept as given. |
| `frame` | `fn(batch: SpriteBatch, sheet: SpriteSheet, frame: i32, x: f32, y: f32, w: f32, h: f32) -> void` | no | Put one frame of a sheet in the batch. |
| `named` | `fn(sheet: SpriteSheet, name: String) -> i32` | yes | The index a name has in a sheet, or -1. |
| `frames` | `fn(sheet: SpriteSheet) -> i32` | yes | How many frames the sheet was cut into. |
| `tilemap` | `fn(batch: SpriteBatch, map: Tilemap, sheet: SpriteSheet, x: f32, y: f32, w: f32, h: f32) -> i32` | no | Draw the tiles a view rectangle can see, and answer how many that was. |
| `tile` | `fn(map: Tilemap, column: i32, row: i32) -> i32` | yes | The frame in a cell, or -1 for an empty one — including for a cell outside the map, which answers empty rather than another row. |
| `setTile` | `fn(map: Tilemap, column: i32, row: i32, tile: i32) -> void` | no | Put a frame in a cell. |
| `columns` | `fn(map: Tilemap) -> i32` | yes | How wide the map is, in cells. |
| `rows` | `fn(map: Tilemap) -> i32` | yes | How tall the map is, in cells. |
| `count` | `fn(batch: SpriteBatch) -> i32` | yes | How many quads are in the batch this frame. |
| `dropped` | `fn(batch: SpriteBatch) -> i32` | yes | How many quads did not fit this frame. |

### drift/ai

Bound when the host passes `services.ai` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `ai`, `navigation.read`, `navigation.write`, `network.read`, `pure`. Used by [Agents and behaviour](../simulation/agents.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `agent` | `fn(id: String) -> Agent?` | yes | Resolve an agent by the id the consumer registered it under. |
| `wake` | `fn(agent: Agent, reason: String, priority: i32) -> void` | no | Tell an agent something happened. |
| `consider` | `fn(agent: Agent) -> void` | no | Ask an agent to think, at ordinary priority. |
| `intentId` | `fn(agent: Agent) -> String` | yes | What the agent is doing now. |
| `degraded` | `fn(agent: Agent) -> bool` | yes | Whether the agent is over budget and running on its policy floor alone. |
| `reachable` | `fn(agent: Agent, x: float, y: float, z: float) -> bool` | yes | Whether a route exists from where this agent is to a point, without writing one. |
| `navigate` | `fn(agent: Agent, x: float, y: float, z: float) -> bool` | yes | Route this agent to a point. |
| `path` | `fn(agent: Agent) -> NavPath?` | yes | The route object this agent follows, for `drift/navigation` to read or steer along. |
| `deciding` | `fn(agent: Agent) -> bool` | yes | Whether this peer decides this agent’s model intents. |

### drift/animation

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `animation.write`, `physics.read`, `physics.write`, `pure`, `scene.write`. Used by [Animation](../simulation/animation.md).

`Limb`: `LeftHand`, `RightHand`, `LeftFoot`, `RightFoot`. What of somebody is sent somewhere.

`Side`: `Left`, `Right`. Their left or their right, of a hand, a foot or a leg.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `pose` | `fn(jointCount: u32) -> Pose` | yes | A new pose at rest. |
| `toRest` | `fn(pose: Pose, jointCount: u32) -> void` | no | Return a pose to rest without allocating another, which is what a state machine does on re-entry. |
| `copyPose` | `fn(from: Pose, into: Pose) -> void` | no | Write one pose over another. |
| `sample` | `fn(clip: Clip, at: f32, into: Pose) -> void` | no | Sample a clip at a time. |
| `blend` | `fn(a: Pose, b: Pose, amount: f32, into: Pose) -> void` | no | Blend two poses into a third, clamped at the ends. |
| `blendSet` | `fn(tree: Blend, parameter: String, value: f32) -> void` | no | Set one of a tree's parameters. |
| `blendAt` | `fn(tree: Blend, at: f32, into: Pose) -> void` | no | Evaluate a whole tree into a pose. |
| `reach` | `fn(skeleton: Skeleton, pose: Pose, root: u32, mid: u32, tip: u32, targetX: f32, targetY: f32, targetZ: f32, poleX: f32, poleY: f32, poleZ: f32) -> bool` | no | Bend a two-bone chain so its tip reaches a target. |
| `reel` | `fn(pictures: u32, jointCount: u32) -> Reel` | yes | Room for the last poses of one body, to show them again. |
| `record` | `fn(reel: Reel, at: f32, pose: Pose) -> void` | no | Keep a pose as it was drawn at a moment, over the oldest one. |
| `showAgain` | `fn(reel: Reel, at: f32, into: Pose) -> bool` | no | The pose at a moment, between the two that were kept either side of it. |
| `reelFrom` | `fn(reel: Reel) -> f32` | yes | The first moment there is a pose of. |
| `reelTo` | `fn(reel: Reel) -> f32` | yes | The last moment there is a pose of. |
| `motion` | `fn() -> Motion` | yes | A new root displacement, at zero. |
| `rootMotion` | `fn(clip: Clip, joint: u32, from: f32, to: f32, into: Motion) -> void` | no | How far the root travelled between two times, in its own frame at `from`. |
| `stripRoot` | `fn(clip: Clip, joint: u32, pose: Pose) -> void` | no | Pin a sampled pose's root to the clip's value at time zero, so the displacement `rootMotion` handed you is not also in the pose. |
| `motionX` | `fn(motion: Motion) -> f32` | yes | The displacement along the root's own x axis at the earlier time. |
| `motionY` | `fn(motion: Motion) -> f32` | yes | The displacement along the root's own y axis at the earlier time. |
| `motionZ` | `fn(motion: Motion) -> f32` | yes | The displacement along the root's own z axis at the earlier time. |
| `motionTurnX` | `fn(motion: Motion) -> f32` | yes | The x part of the rotation the root turned through, as a quaternion. |
| `motionTurnY` | `fn(motion: Motion) -> f32` | yes | The y part of the rotation the root turned through, as a quaternion. |
| `motionTurnZ` | `fn(motion: Motion) -> f32` | yes | The z part of the rotation the root turned through, as a quaternion. |
| `motionTurnW` | `fn(motion: Motion) -> f32` | yes | The w part of the rotation the root turned through, as a quaternion. |
| `steadyFeet` | `fn(feet: Feet, pose: Pose, x: f32, y: f32, z: f32, heading: f32, dt: f32, on: bool, told: Pose, left: f32) -> bool` | no | Hold the feet of a pose where they stand while the body goes over them, and have them step when it has gone too far. |
| `beginFeet` | `fn(feet: Feet) -> void` | no | Say that another movement begins with the next `steadyFeet`, so that the feet go over to it by their place and are not dragged. |
| `limbWeight` | `fn(weight: Weight, pose: Pose, x: f32, y: f32, z: f32, heading: f32, dt: f32, amount: f32, loose: f32, firm: u32) -> bool` | no | Leave the head and the limbs of a pose behind as its body turns, and bring them on past it as it stops. |
| `awakeHead` | `fn(head: Head, pose: Pose, x: f32, y: f32, z: f32, heading: f32, dt: f32, awake: f32, follows: f32, toX: f32, toY: f32, toZ: f32) -> bool` | no | Give a head small looks of its own, as much as `awake` says, and turn it towards a place as much as `follows` says: 0 looks at nothing. |
| `easyStance` | `fn(stance: Stance, pose: Pose, dt: f32, amount: f32, pace: f32) -> bool` | no | Have a body that stands with nothing to do put its weight on one leg, and after a while on the other. |
| `quietBody` | `fn(quiet: Quiet, pose: Pose, dt: f32, amount: f32, worn: f32, stands: bool, firm: u32) -> bool` | no | Have a body breathe, shift its weight and stir over a pose, wherever the pose has nothing for it to do. |
| `holdJoints` | `fn(limits: Limits, pose: Pose) -> u32` | no | Bring every joint of a pose that is past its end back to it. |
| `bodyPose` | `fn(body: Body) -> Pose` | yes | The pose a body is animated by: write it every frame, before `bodyShow`. |
| `bodyReach` | `fn(body: Body, limb: String, x: f32, y: f32, z: f32, weight: f32) -> void` | no | Have a limb reach for a place in the world in the next `bodyShow`, and in that one alone. |
| `bodyRest` | `fn(body: Body, limb: String, on: String, weight: f32) -> void` | no | Lay a hand on them in the next `bodyShow`, and in that one alone. |
| `bodyShow` | `fn(body: Body, x: f32, y: f32, z: f32, heading: f32, dt: f32) -> void` | no | Put a body in the pose that was written, with its limbs reaching, its joints held, its hands kept out of it, and whatever is loose as it lies. |
| `bodyBefore` | `fn(body: Body, world: PhysicsWorld, dt: f32) -> void` | no | What a body does in the world before it is stepped. |
| `bodyAfter` | `fn(body: Body, world: PhysicsWorld) -> void` | no | Have any joint that bore more than it bears give, after the world was stepped. |
| `bodyFall` | `fn(body: Body, world: PhysicsWorld, pushX: f32, pushY: f32, pushZ: f32, strength: f32) -> void` | no | Let go of all of a body: it falls the way it was going, and is pushed as fast as that in metres a second. |
| `bodyLoosen` | `fn(body: Body, world: PhysicsWorld, joint: String, strength: f32) -> void` | no | Let go of one joint and all that hangs from it: an arm that hangs from somebody who walks on. |
| `bodyRise` | `fn(body: Body, seconds: f32) -> void` | no | Take back everything of a body that is loose, over so many seconds, from how it lies into what it is animated by. |
| `bodyState` | `fn(body: Body) -> String` | yes | Whether a body is `up`, has something `hanging`, is `down`, or is `rising`. |
| `bodyLies` | `fn(body: Body, head: String) -> bool` | no | Find out how a body lies, for `bodyLiesX`, `bodyLiesZ` and `bodyLiesFacing` to say. |
| `bodyLiesX` | `fn(body: Body) -> f32` | yes | Where the hips of a body were when `bodyLies` looked, along x. |
| `bodyLiesZ` | `fn(body: Body) -> f32` | yes | Where the hips of a body were when `bodyLies` looked, along z. |
| `bodyLiesFacing` | `fn(body: Body) -> f32` | yes | Which way a body will face once it is up, by how it lay when `bodyLies` looked, in radians to its left. |
| `person` | `fn(skeleton: Skeleton, parts: PersonParts, rest: Pose, skin: PersonSkin, seed: u32) -> PersonBody` | no | Make somebody, once, and keep them. |
| `personPose` | `fn(person: PersonBody) -> Pose` | no | The pose somebody is animated by: write all of it every frame, before `personShow`. |
| `personShown` | `fn(person: PersonBody) -> Pose` | no | The pose somebody was drawn in last, after everything that is done to it: for `watchSee`, `record` or something of your own. |
| `personBody` | `fn(person: PersonBody) -> Body` | no | The body in somebody, for `bodyFall`, `bodyLoosen`, `bodyRise`, `bodyState` and the rest. |
| `personShow` | `fn(person: PersonBody, x: f32, y: f32, z: f32, heading: f32, dt: f32, stands: bool, ground: GroundAt) -> void` | no | Everything between the pose that was written and the picture, once a frame. |
| `personLooksAt` | `fn(person: PersonBody, x: f32, y: f32, z: f32, minds: f32) -> void` | no | What somebody looks at in the next `personShow`, and in that one alone. |
| `personNow` | `fn(person: PersonBody, idles: f32, breathes: f32, worn: f32, loose: f32, firm: u32) -> void` | no | What is so of somebody in the next `personShow`, and in that one alone: 0, 1, 0, 0 and 0 where nothing is said. |
| `personWind` | `fn(person: PersonBody, x: f32, y: f32, z: f32) -> void` | no | The wind on what hangs from somebody in the next `personShow`, in metres a second. |
| `personBegins` | `fn(person: PersonBody, seconds: f32) -> void` | no | What is written into their pose from now on is another movement, and the one before goes on into it for so many seconds: 0.15 for most, 0.06 for somebody who is struck, 0.2 for somebody who falls. |
| `personPlaced` | `fn(person: PersonBody) -> void` | no | Somebody was put somewhere else, or is seen for the first time in a while. |
| `personReach` | `fn(person: PersonBody, limb: Limb, x: f32, y: f32, z: f32, weight: f32) -> void` | no | Have the wrist or the ankle of somebody be at a place in the world, in the next `personShow` and in that one alone. |
| `personPalm` | `fn(person: PersonBody, hand: Side, x: f32, y: f32, z: f32, palmX: f32, palmY: f32, palmZ: f32, fingersX: f32, fingersY: f32, fingersZ: f32, thick: f32, weight: f32) -> void` | no | Lay a palm on something in the next `personShow`, and in that one alone. |
| `personFrees` | `fn(person: PersonBody, hand: Side, onThigh: bool, weight: f32) -> void` | no | An arm that is left over has nothing to do in the next `personShow`, and in that one alone: it hangs, or with `onThigh` its palm lies on their thigh where that is near level. |
| `personHolds` | `fn(person: PersonBody, hand: Side, pinch: Pinch, weight: f32) -> void` | no | Have a hand hold a thin thing in the next `personShow`, and in that one alone, where the movement has that hand. |
| `personReads` | `fn(person: PersonBody, hand: Side, pinch: Pinch, x: f32, y: f32, z: f32, weight: f32) -> void` | no | Have somebody read a thin thing they hold at a place in the world, turned to their own eyes, in the next `personShow` and in that one alone. |
| `personReadsWithBoth` | `fn(person: PersonBody, hand: Side, pinch: Pinch, x: f32, y: f32, z: f32, other: Pinch, right: f32, up: f32, weight: f32) -> void` | no | The same with their other hand on it as well, so far to the right and up on it from where the first one has it, as they see it. |
| `personShowsTo` | `fn(person: PersonBody, hand: Side, pinch: Pinch, x: f32, y: f32, z: f32, toX: f32, toY: f32, toZ: f32, weight: f32) -> void` | no | Have somebody hold a thin thing up at a place for whoever is at another to read, from the side of the fingers, in the next `personShow` and in that one alone. |
| `personThing` | `fn(person: PersonBody, hand: Side, node: Node) -> void` | no | Put a node where the thing in a hand is as they were drawn last: its middle where it is pinched, x to its right, y up and z out of its front. |
| `personHit` | `fn(person: PersonBody, x: f32, y: f32, z: f32, byX: f32, byY: f32, byZ: f32) -> void` | no | Strike somebody at a place in the world, by something that goes that way and is as heavy as that is long: 1 nearly fells anybody, 0.3 is a slap. |
| `personLand` | `fn(person: PersonBody, speed: f32) -> void` | no | Somebody comes down on their feet, so fast, in metres a second. |
| `personShortOf` | `fn(person: PersonBody, hand: Side) -> f32` | no | How far a hand that was sent somewhere is from there, in metres: 0 where it has it. |
| `flatGround` | `fn(height: f32) -> GroundAt` | yes | Ground that is as high everywhere. |
| `terrainGround` | `fn(terrain: Terrain) -> GroundAt` | yes | The ground of a terrain, and none where it ends. |
| `worldGround` | `fn(world: PhysicsWorld, mask: i32) -> GroundAt` | yes | The ground of a physics world: the first body under a place, of the layers in `mask`. |
| `limitsOf` | `fn(skeleton: Skeleton, parts: PersonParts, rest: Pose) -> Limits` | no | How far the joints of a person go, eased toward their ends. |
| `uneven` | `fn(skeleton: Skeleton, parts: PersonParts, rest: Pose) -> UnevenGround` | no | What lays the feet of one body on the ground, for a body that is no `PersonBody`: that has one. |
| `layOnGround` | `fn(uneven: UnevenGround, pose: Pose, x: f32, y: f32, z: f32, heading: f32, dt: f32, on: bool, ground: GroundAt, limits: Limits) -> bool` | no | Lay a pose on the ground as it is, after everything else that is done to it: feet up or down to what is under them, soles on a slope, hips down for the lower foot. |
| `unevenPlaced` | `fn(uneven: UnevenGround) -> void` | no | The body was put somewhere else, and stands on what is there at once. |
| `feetMove` | `fn(feet: Feet, side: Side, x: f32, z: f32) -> void` | no | Something of yours took a foot so far over the ground, and it is there from now on: a belt it stands on, ice, somebody who shoves it. |
| `atEdge` | `fn(skeleton: Skeleton, parts: PersonParts, rest: Pose, limits: Limits) -> OnEdge` | no | What has somebody hang from an edge and get up on to it. |
| `edgeAt` | `fn(edge: OnEdge, x: f32, y: f32, z: f32, outX: f32, outZ: f32) -> void` | no | Say where the edge is, before the rest and whenever it is another one: a place on it, and which way is out of the wall toward who hangs there. |
| `edgeHang` | `fn(edge: OnEdge, pose: Pose, x: f32, y: f32, z: f32, heading: f32, dt: f32, weight: f32, hasWall: bool) -> void` | no | Have them hang from the edge, hand over hand as the body is moved along it, and leave the skeleton as they are drawn. |
| `edgeBegin` | `fn(edge: OnEdge, x: f32, y: f32, z: f32, heading: f32) -> void` | no | They begin to get up, from how the skeleton was drawn last. |
| `edgeClimb` | `fn(edge: OnEdge, pose: Pose, x: f32, y: f32, z: f32, heading: f32, done: f32) -> void` | no | Have them get up on to the edge, so much of it done, 0 to 1, and leave the skeleton as they are drawn. |
| `edgeForget` | `fn(edge: OnEdge) -> void` | no | They take hold anew the next time they hang. |
| `edgeLead` | `fn(edge: OnEdge, side: Side) -> void` | no | Which leg goes up first. |
| `edgeHangs` | `fn(edge: OnEdge) -> f32` | no | How far under the edge the feet of somebody who hangs there are, in metres: put the body there. |
| `edgeClear` | `fn(edge: OnEdge) -> f32` | no | How far from the wall somebody is who hangs there, in metres. |
| `edgeStands` | `fn(edge: OnEdge) -> f32` | no | How far in over the edge somebody stands once they are up, in metres. |
| `pinch` | `fn(skeleton: Skeleton, parts: PersonParts, rest: Pose, side: Side, thick: f32, flesh: f32) -> Pinch` | no | Find how a hand holds a thing so thick, in metres: 0.0007 is a card. |
| `fit` | `fn(clip: Clip, touch: BodyTouch, parts: PersonParts, rest: Pose, limits: Limits) -> Clip` | no | Put a movement on a body it was not made on, so that no arm is in a hip and no joint of one past where it goes. |
| `fitKeeping` | `fn(clip: Clip, touch: BodyTouch, parts: PersonParts, rest: Pose, limits: Limits, joint: u32, from: f32, to: f32, ends: f32) -> Clip` | no | As `fit`, and one joint stays exactly where the movement has it from one second to another: a hand that lands on something, by its wrist. |
| `carryCollars` | `fn(clip: Clip, skeleton: Skeleton, parts: PersonParts, rest: Pose, share: f32) -> Clip` | no | Have an arm that is lifted take its collar bone along, as anybody’s does: about a third of the way, `share` 0.33. |
| `figureWatch` | `fn(skeleton: Skeleton, parts: PersonParts, rest: Pose, ground: GroundAt, limits: Limits) -> FigureWatch` | no | What watches somebody as they are drawn: a hand that is somewhere else in the next picture, a foot that slides, a joint past where it goes. |
| `watchTold` | `fn(watch: FigureWatch, told: Pose) -> void` | no | The pose they were given before anything was done to it, for the next `watchSee` alone: a sudden turn that is in there is the movement’s own. |
| `watchSee` | `fn(watch: FigureWatch, pose: Pose, x: f32, y: f32, z: f32, heading: f32, dt: f32, stands: bool, isCut: bool) -> void` | no | One picture more of them, as they are drawn: `personShown`. |
| `watchFound` | `fn(watch: FigureWatch) -> u32` | no | Look through what was seen so far, and answer how many things were wrong. |
| `watchSays` | `fn(watch: FigureWatch, index: u32) -> String` | no | One of the things the last `watchFound` or `watchClip` found, the worst first, as a sentence with the joint and the second. |
| `watchClear` | `fn(watch: FigureWatch) -> void` | no | Nothing was seen yet. |
| `watchClip` | `fn(watch: FigureWatch, clip: Clip, rest: Pose, stands: bool) -> u32` | no | Watch a clip by itself from its beginning to its end, and answer how many things are wrong with it. |

### drift/audio

Bound when the host passes `services.audio` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `audio.write`, `nondeterministic`, `pure`. Used by [Sound and music](../content/audio.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `sound` | `fn(slot: String) -> Sound?` | yes | Resolve a sound slot. |
| `play` | `fn(sound: Sound, gain: f32) -> Playing?` | no | Play a resolved sound through the mix, and keep what it answers where something will stop it or ask about it. |
| `playPanned` | `fn(sound: Sound, gain: f32, pan: f32) -> Playing?` | no | Play a resolved sound at a stereo position, -1 left to 1 right. |
| `stop` | `fn(playing: Playing, seconds: f32) -> void` | no | Take a sound that is playing away over seconds, 0 for at once. |
| `over` | `fn(playing: Playing) -> bool` | no | Whether nothing more will be heard of a sound: it came to its end, or it was stopped and has gone. |
| `loudness` | `fn(playing: Playing) -> f32` | no | How loud a sound is now, 0 to 1, the loudest there is of it: how far open a mouth that says it is. |
| `distanceGain` | `fn(distance: f32, radius: f32) -> f32` | yes | How loud something is at a distance, falling off to nothing at the radius. |
| `stereoPan` | `fn(dx: f32, dz: f32, yaw: f32) -> f32` | yes | Where something sits in the stereo field, relative to a listener facing yaw. |
| `duck` | `fn(bus: String, factor: f32, seconds: f32) -> bool` | no | Take a bus down to factor of its fader over seconds, 1 to bring it back, leaving the fader where the player set it. |
| `fade` | `fn(bus: String, level: f32, seconds: f32) -> bool` | no | Move a bus's fader to level over seconds. |
| `recall` | `fn(snapshot: String, seconds: f32) -> bool` | no | Crossfade every level, mute and send to a snapshot the host captured, over seconds. |
| `songTime` | `fn() -> f32` | no | Where the music is now, in seconds of the song, right across its loop. |
| `pulse` | `fn() -> f32` | no | How hard the music is kicking, 0 to 1, spiking on each kick and falling back. |
| `kicks` | `fn() -> u32` | no | How many kicks the music has had. |
| `kickStrength` | `fn() -> f32` | no | How sure the last kick was and how loud, 0 to 1, for a game that acts on the sure ones alone. |

### drift/behavior

Bound when the host passes `services.behavior` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `behavior.read`, `behavior.write`. Used by [Agents and behaviour](../simulation/agents.md).

`TreeStatus`: `Failure`, `Success`, `Running`. What a behaviour tree answered: it failed, it finished, or it is still going.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `tick` | `fn(behavior: Behavior) -> TreeStatus` | no | Advance the routine one tick, and answer whether it failed, finished or is still going. |
| `step` | `fn(behavior: Behavior) -> TreeStatus` | no | Advance one tick even while paused, which is what a step button is. |
| `restart` | `fn(behavior: Behavior) -> void` | no | Forget where the routine had got to, so the next tick starts it from the top. |
| `setPaused` | `fn(behavior: Behavior, paused: bool) -> void` | no | Hold this one agent while the world carries on. |
| `paused` | `fn(behavior: Behavior) -> bool` | yes | Whether it is being held. |
| `status` | `fn(behavior: Behavior) -> TreeStatus` | yes | What the last tick answered, without ticking again. |
| `doing` | `fn(behavior: Behavior, node: String) -> bool` | yes | Whether the agent is currently inside a node of this name — the routine's own answer, not a copy of it. |
| `depth` | `fn(behavior: Behavior) -> i32` | yes | How deep in the tree the last tick reached. |

### drift/camera

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `scene.read`, `scene.write`. Used by [Cameras and cinematics](../interface/cameras.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `snap` | `fn(camera: Camera) -> void` | no | Jump the camera to where it is heading, skipping the ease. |
| `shotAge` | `fn(camera: Camera) -> f32` | yes | Seconds since the current shot began. |
| `keeper` | `fn(margin: f32, ease: f32) -> Keeper` | no | What keeps a place in the picture. |
| `keep` | `fn(keeper: Keeper, camera: Camera, x: f32, y: f32, z: f32, radius: f32, aspect: f32, dt: f32) -> void` | no | Turn the camera by the least that has a place in the picture, once a picture, after the shot has placed it and before the page works out its matrices. |
| `reframe` | `fn(keeper: Keeper) -> void` | no | The shot was cut: the next picture is framed at once, where a place that jumps is otherwise eased to. |
| `outside` | `fn(camera: Camera, margin: f32, x: f32, y: f32, z: f32, radius: f32) -> f32` | no | How far past the margin a place is, as a share of the picture as it was last drawn: 0 inside it, and without end where it is behind the camera. |

### drift/chemistry

Bound when the host passes `services.chemistry` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `chemistry.read`, `chemistry.write`. Used by [Chemistry](../simulation/chemistry.md).

`MatterPhase`: `Solid`, `Liquid`, `Gas`, `Mixed`. What a parcel is made of now. Mixed is a real answer: wet wood is a solid and a liquid at once.

`ChemistryEvent`: `Ignited`, `Extinguished`, `SmoulderStart`, `SmoulderEnd`, `Consumed`, `Charred`, `StructuralFail`, `Frozen`, `Melted`, `Boiled`, `Condensed`, `Sublimed`, `Corroded`, `Calcined`, `Dissolved`, `Denatured`, `Browned`, `Caramelised`, `Fermented`, `Decayed`, `Exploded`. What happened to a parcel this tick: it caught, went out, melted, boiled and the rest.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `substance` | `fn(chem: Chemistry, id: String) -> Substance` | yes | A registered material by id, such as `oak`. |
| `species` | `fn(chem: Chemistry, id: String) -> Species` | yes | A registered species by id, such as `O2`. |
| `parcelCount` | `fn(chem: Chemistry) -> i32` | yes | How many parcel handles have ever been issued, live or not. |
| `parcelAt` | `fn(chem: Chemistry, index: i32) -> i32` | yes | The handle at an index, for iteration. |
| `alive` | `fn(chem: Chemistry, parcel: i32) -> bool` | yes | Whether a parcel still exists. |
| `substanceOf` | `fn(chem: Chemistry, parcel: i32) -> Substance` | yes | What material a parcel is made of. |
| `temperature` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | K, averaged over the whole parcel. |
| `surfaceTemperature` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | K at the outermost shell — the one that decides whether it catches. |
| `coreTemperature` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | K at the innermost shell — the one that decides whether it is cooked. |
| `mass` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | How much of it there is, in kilograms. |
| `speciesMass` | `fn(chem: Chemistry, parcel: i32, species: Species) -> f32` | yes | kg of one species held anywhere in this parcel. |
| `moisture` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | kg of water per kg of dry matter — the dry basis, which is how moisture content is quoted. |
| `charFraction` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | Share of the parcel that is now carbon, 0 to 1. |
| `charDepth` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | Metres of char measured inward from the surface. |
| `wetness` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | kg of liquid water on the surface, per square metre of it. |
| `wettable` | `fn(chem: Chemistry, parcel: i32) -> bool` | yes | Whether this material can hold liquid water, which is what `wet` asks. |
| `phase` | `fn(chem: Chemistry, parcel: i32) -> MatterPhase` | yes | Whether the parcel is solid, liquid, gas or mixed. |
| `burning` | `fn(chem: Chemistry, parcel: i32) -> bool` | yes | Whether a flame stands over it. |
| `smouldering` | `fn(chem: Chemistry, parcel: i32) -> bool` | yes | Whether it is glowing with no flame. |
| `heatRelease` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | kW the reactions released last tick. |
| `ignitionProgress` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | How close to catching, 0 to 1: the least satisfied of the five criteria. |
| `structuralIntegrity` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | How much is still load-bearing, 1 down to 0, as char eats the thickness. |
| `massFlux` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | kg/(m²·s) of gas leaving the surface — the smoke. |
| `fuelFlux` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | The combustible share of that, which is what ignition is measured against. |
| `positionX` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | Where the consumer said this parcel is. |
| `positionY` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | Where the consumer said this parcel is. |
| `positionZ` | `fn(chem: Chemistry, parcel: i32) -> f32` | yes | Where the consumer said this parcel is. |
| `ambientTemperature` | `fn(chem: Chemistry, x: f32, y: f32, z: f32) -> f32` | yes | K of the air at a point. |
| `oxygenFraction` | `fn(chem: Chemistry, x: f32, y: f32, z: f32) -> f32` | yes | Volume fraction of oxygen. |
| `humidity` | `fn(chem: Chemistry, x: f32, y: f32, z: f32) -> f32` | yes | Relative humidity, 0 to 1. |
| `pressure` | `fn(chem: Chemistry, x: f32, y: f32, z: f32) -> f32` | yes | Pascals. |
| `concentration` | `fn(chem: Chemistry, species: Species, x: f32, y: f32, z: f32) -> f32` | yes | Parts per million by volume. |
| `smokeDensity` | `fn(chem: Chemistry, x: f32, y: f32, z: f32) -> f32` | yes | Extinction coefficient, 1/m: what to attenuate a light along a ray by. |
| `visibility` | `fn(chem: Chemistry, x: f32, y: f32, z: f32) -> f32` | yes | How far you can see, metres. |
| `place` | `fn(chem: Chemistry, substance: Substance, kilograms: f32, area: f32, x: f32, y: f32, z: f32) -> i32` | yes | Put a new parcel in the world. |
| `destroy` | `fn(chem: Chemistry, parcel: i32) -> void` | yes | Remove a parcel. |
| `move` | `fn(chem: Chemistry, parcel: i32, x: f32, y: f32, z: f32) -> void` | yes | Where it is. |
| `addHeat` | `fn(chem: Chemistry, parcel: i32, joules: f32) -> void` | yes | Joules into the surface shell, which is what a flux from outside does. |
| `addHeatDeep` | `fn(chem: Chemistry, parcel: i32, shell: i32, joules: f32) -> void` | yes | Joules into a named shell. |
| `setTemperature` | `fn(chem: Chemistry, parcel: i32, kelvin: f32) -> void` | yes | Set every shell to a temperature. |
| `wet` | `fn(chem: Chemistry, parcel: i32, kilograms: f32) -> void` | yes | Pour water on it: real liquid water into the surface shell, where boiling will find it. |
| `dry` | `fn(chem: Chemistry, parcel: i32, kilograms: f32) -> void` | yes | Take surface water away: a cloth, a hot dry pan, or wind. |
| `ignite` | `fn(chem: Chemistry, parcel: i32) -> void` | yes | Supply a pilot for one tick. |
| `douse` | `fn(chem: Chemistry, parcel: i32) -> void` | yes | Remove the pilot and the flame. |
| `addSpecies` | `fn(chem: Chemistry, parcel: i32, species: Species, kilograms: f32) -> void` | yes | Salt the water, oil the pan, poison the well. |
| `mix` | `fn(chem: Chemistry, from: i32, into: i32) -> void` | yes | Pour one parcel into another; the first is consumed. |
| `release` | `fn(chem: Chemistry, species: Species, kilograms: f32, x: f32, y: f32, z: f32) -> void` | yes | A gas release into the air: a leak, a vent, an extinguisher. |
| `addAirHeat` | `fn(chem: Chemistry, joules: f32, x: f32, y: f32, z: f32) -> void` | yes | Joules into a cell of air, which is what a heater does and what a fire does to the room. |
| `eventCount` | `fn(chem: Chemistry) -> i32` | yes | Events this tick. |
| `eventKind` | `fn(chem: Chemistry, index: i32) -> ChemistryEvent` | yes | What happened in one of this tick’s events. |
| `eventParcel` | `fn(chem: Chemistry, index: i32) -> i32` | yes | Which parcel it happened to. |
| `eventSpecies` | `fn(chem: Chemistry, index: i32) -> i32` | yes | Which species, or -1 where the kind does not name one. |
| `eventValue` | `fn(chem: Chemistry, index: i32) -> f32` | yes | The kind's own quantity. |

### drift/ecs

Bound when the host passes `services.entities` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `ecs.read`, `ecs.write`. Used by [Entities](../simulation/entities.md), [Saves and preferences](../systems/saves.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `create` | `fn(world: World) -> Entity` | no | A fresh entity with nothing on it. |
| `destroy` | `fn(world: World, entity: Entity) -> bool` | no | Remove an entity and every component it had. |
| `alive` | `fn(world: World, entity: Entity) -> bool` | yes | Whether this handle still names a live entity. |
| `has` | `fn(world: World, entity: Entity, component: String) -> bool` | yes | Whether an entity carries a component. |
| `attach` | `fn(world: World, entity: Entity, component: String) -> void` | no | Give an entity a component, every field at the zero for its type. |
| `detach` | `fn(world: World, entity: Entity, component: String) -> bool` | no | Take a component away. |
| `read` | `fn(world: World, entity: Entity, component: String, field: String) -> f64` | yes | One numeric field. |
| `write` | `fn(world: World, entity: Entity, component: String, field: String, value: f64) -> void` | no | Set one numeric field. |
| `count` | `fn(world: World, component: String) -> u32` | yes | How many entities carry a component. |
| `at` | `fn(world: World, component: String, index: u32) -> Entity` | yes | The nth entity carrying a component. |
| `findNearest` | `fn(world: World, component: String, fieldX: String, fieldY: String, fieldZ: String, x: float, y: float, z: float, radius: float) -> bool` | yes | Whether any entity carrying a component has position fields putting it within a radius, and the search `nearest` then reads. |
| `nearest` | `fn(world: World) -> Entity` | yes | The entity the last `findNearest` on this world found. |
| `instantiate` | `fn(world: World, prefab: String) -> Entity` | no | Make an entity from a prefab, with every component it names. |
| `query` | `fn(world: World, a: String, b: String, c: String, d: String) -> Cursor` | yes | Open a walk over everything carrying these components. |
| `without` | `fn(cursor: Cursor, component: String) -> void` | yes | Narrow an open walk to entities that do **not** carry a component. |
| `next` | `fn(cursor: Cursor) -> Entity` | yes | The next entity, or a **negative** number when the walk is done — which also gives the cursor back. |
| `view` | `fn(world: World, component: String, forWriting: bool) -> View` | yes | A component’s live columns. |

### drift/editor

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `editor`.

`GizmoMode`: `Translate`, `Rotate`, `Scale`. Which tool a gizmo is: it moves, turns or scales.

`GizmoSpace`: `World`, `Local`. Which axes a gizmo’s handles point along: the world’s or the object’s own.

`GizmoHandle`: `None`, `TranslateX`, `TranslateY`, `TranslateZ`, `TranslateYZ`, `TranslateZX`, `TranslateXY`, `RotateX`, `RotateY`, `RotateZ`, `ScaleX`, `ScaleY`, `ScaleZ`, `ScaleUniform`. Which handle the pointer is over, or `None`.

`EditorMode`: `Edit`, `Play`, `Paused`. Whether the editor is editing, playing the world, or paused part way through playing it.

`FieldKind`: `Number`, `Integer`, `Boolean`, `Text`, `Entity`, `Enum`. How an inspector field is shown, taken from the type it was declared with.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `translateMode` | `fn(gizmo: Gizmo) -> void` | no | Make this an arrow gizmo, which moves what it is on. |
| `rotateMode` | `fn(gizmo: Gizmo) -> void` | no | Make this a ring gizmo, which turns what it is on. |
| `scaleMode` | `fn(gizmo: Gizmo) -> void` | no | Make this a scale gizmo. |
| `gizmoMode` | `fn(gizmo: Gizmo) -> GizmoMode` | no | Which of the three the gizmo is: translate, rotate or scale. |
| `worldSpace` | `fn(gizmo: Gizmo) -> void` | no | Point the handles along the world axes. |
| `localSpace` | `fn(gizmo: Gizmo) -> void` | no | Point the handles along the object’s own axes. |
| `space` | `fn(gizmo: Gizmo) -> GizmoSpace` | no | Which the handles are pointing along: the world or the object. |
| `size` | `fn(gizmo: Gizmo) -> f32` | no | How big the gizmo is in metres. |
| `setSize` | `fn(gizmo: Gizmo, metres: f32) -> void` | no | Set how big the gizmo is in metres. |
| `hovered` | `fn(gizmo: Gizmo) -> GizmoHandle` | no | What the pointer is over: `None`, or a handle such as `TranslateX`, `TranslateYZ`, `RotateY` or `ScaleUniform`. |
| `dragging` | `fn(gizmo: Gizmo) -> bool` | no | Whether a drag is running. |
| `dragAngle` | `fn(gizmo: Gizmo) -> f32` | no | How far a rotation drag has turned, in radians, signed and past a full turn if it went that far. |
| `positionX` | `fn(gizmo: Gizmo) -> f32` | no | Where the thing being edited is, along x. |
| `positionY` | `fn(gizmo: Gizmo) -> f32` | no | The same, along y. |
| `positionZ` | `fn(gizmo: Gizmo) -> f32` | no | The same, along z. |
| `setPosition` | `fn(gizmo: Gizmo, x: f32, y: f32, z: f32) -> void` | no | Put the gizmo, and the transform it is editing, somewhere. |
| `scaleX` | `fn(gizmo: Gizmo) -> f32` | no | How much the thing being edited is scaled, along x. |
| `scaleY` | `fn(gizmo: Gizmo) -> f32` | no | The same, along y. |
| `scaleZ` | `fn(gizmo: Gizmo) -> f32` | no | The same, along z. |
| `rotationX` | `fn(gizmo: Gizmo) -> f32` | no | The orientation being edited, as a quaternion: x. |
| `rotationY` | `fn(gizmo: Gizmo) -> f32` | no | The same: y. |
| `rotationZ` | `fn(gizmo: Gizmo) -> f32` | no | The same: z. |
| `rotationW` | `fn(gizmo: Gizmo) -> f32` | no | The same: w. |
| `mode` | `fn(editor: Editor) -> EditorMode` | no | What the editor is doing: editing, playing or paused. |
| `playing` | `fn(editor: Editor) -> bool` | no | Whether the world is advancing. |
| `play` | `fn(editor: Editor) -> bool` | no | Start playing, taking a snapshot of the world first so `stop` can put it back. |
| `pause` | `fn(editor: Editor) -> void` | no | Hold the world where it is. |
| `step` | `fn(editor: Editor) -> void` | no | Advance exactly one fixed tick, then hold. |
| `stop` | `fn(editor: Editor) -> bool` | no | Leave play and put the world back as it was. |
| `rowCount` | `fn(editor: Editor) -> i32` | no | How many rows the tree showed at its last rebuild. |
| `rebuildTree` | `fn(editor: Editor, root: Node) -> void` | no | Walk a node and everything under it into rows, honouring which branches are collapsed. |
| `rowName` | `fn(editor: Editor, row: i32) -> String` | no | What the node on a row is called, or "" for a row that does not exist. |
| `rowDepth` | `fn(editor: Editor, row: i32) -> i32` | no | How deep a row sits, with the root at zero. |
| `rowExpanded` | `fn(editor: Editor, row: i32) -> bool` | no | Whether a row is showing its children. |
| `toggleRow` | `fn(editor: Editor, row: i32) -> void` | no | Open a closed row or close an open one. |
| `selectRow` | `fn(editor: Editor, row: i32) -> void` | no | Select the node on a row, which points the gizmo at it. |
| `selectedRow` | `fn(editor: Editor) -> i32` | no | Which row is selected, or minus one. |
| `fieldCount` | `fn(editor: Editor) -> i32` | no | How many fields the inspector is showing. |
| `fieldLabel` | `fn(editor: Editor, field: i32) -> String` | no | A field’s name as it was declared, or "" for a field that does not exist. |
| `fieldGroup` | `fn(editor: Editor, field: i32) -> String` | no | What a field belongs to: a component’s name, or "transform" for a node. |
| `fieldKind` | `fn(editor: Editor, field: i32) -> FieldKind` | no | How to show a field: a number, an integer, a boolean, text, an entity or an enum. |
| `fieldNumber` | `fn(editor: Editor, field: i32) -> f32` | no | A field’s value as a number. |
| `setFieldNumber` | `fn(editor: Editor, field: i32, value: f32) -> bool` | no | Write a number into a field. |

### drift/events

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `pure`.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `push` | `fn(queue: Queue, id: String, priority: f32, holdFor: f32) -> void` | yes | Queue a message by identity. |
| `current` | `fn(queue: Queue) -> String?` | yes | The id of the message showing now, if any. |
| `clear` | `fn(queue: Queue) -> void` | yes | Drop everything queued. |

### drift/game

Bound when the host passes `services.game` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `audio.write`, `ecs.read`, `ecs.write`, `input.read`.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `find` | `fn(id: String) -> Entity?` | yes | The thing with an id, the one its file calls it by. |
| `first` | `fn(tag: String) -> Entity?` | yes | The first thing with a tag that can be seen. |
| `count` | `fn(tag: String) -> i32` | yes | How many things there are with a tag. |
| `has` | `fn(thing: Entity, tag: String) -> bool` | yes | Whether a thing has a tag. |
| `addTag` | `fn(thing: Entity, tag: String) -> void` | yes | Put a tag on a thing. |
| `dropTag` | `fn(thing: Entity, tag: String) -> void` | yes | Take a tag off a thing. |
| `make` | `fn(prefab: String, x: f32, y: f32, z: f32) -> Entity?` | yes | Make a copy of a prefab, standing at a place the way it stands on its own grid. |
| `remove` | `fn(thing: Entity) -> void` | yes | Take a thing out of the game at the end of this step, with what hangs from it. |
| `show` | `fn(thing: Entity) -> void` | yes | Show a hidden thing, which is solid again as well. |
| `hide` | `fn(thing: Entity) -> void` | yes | Hide a thing. |
| `moveTo` | `fn(thing: Entity, x: f32, y: f32, z: f32) -> void` | yes | Put a thing somewhere at once, at rest. |
| `push` | `fn(thing: Entity, x: f32, y: f32, z: f32) -> void` | yes | Add to the speed of a loose thing or a character, in metres a second. |
| `hurt` | `fn(thing: Entity, amount: f32) -> void` | yes | Take health from a thing that has some. |
| `touching` | `fn(thing: Entity, tag: String) -> bool` | yes | Whether a thing touches anything with a tag now. |
| `setting` | `fn(thing: Entity, property: String) -> f32` | yes | A number a component holds, named as the editor names it: `light.strength`. |
| `change` | `fn(thing: Entity, property: String, value: f32) -> void` | yes | Change a number a component holds: `game.change(lamp, "light.strength", 0)`. |
| `number` | `fn(variable: String) -> f32` | yes | A variable of the game as a number. |
| `setNumber` | `fn(variable: String, value: f32) -> void` | yes | Put a number in a variable of the game. |
| `word` | `fn(variable: String) -> String` | yes | A variable of the game as words. |
| `version` | `fn() -> String` | yes | The version of the game, as `1.4.0`. |
| `setWord` | `fn(variable: String, value: String) -> void` | yes | Put words in a variable of the game. |
| `send` | `fn(message: String) -> void` | yes | Send a message that rules and scripts can wait for. |
| `heard` | `fn(message: String) -> bool` | yes | Whether a message was sent in the last step. |
| `pressed` | `fn(action: String) -> bool` | no | Whether an input went down in this step. |
| `held` | `fn(action: String) -> bool` | no | Whether an input is down. |
| `stickX` | `fn(action: String) -> f32` | no | How far a stick is to the right, from -1 to 1. |
| `stickY` | `fn(action: String) -> f32` | no | How far a stick is up, from -1 to 1. |
| `chance` | `fn() -> f32` | yes | The next number from 0 to 1. |
| `seconds` | `fn() -> f32` | yes | How long this scene has been played. |
| `sound` | `fn(name: String, volume: f32) -> void` | no | Play a sound: a file under `assets/`, or a built-in one such as `coin`, `hit` or `win`. |
| `burst` | `fn(kind: String, x: f32, y: f32, z: f32) -> void` | yes | A burst of particles at a place: `sparks`, `smoke`, `confetti`, `stars`. |
| `say` | `fn(words: String, seconds: f32) -> void` | yes | Show words at the bottom of the screen. |
| `showScreen` | `fn(name: String) -> void` | yes | Show one of the game’s screens, or something of this scene’s, by its id. |
| `hideScreen` | `fn(name: String) -> void` | yes | Hide one of them. |
| `screenShown` | `fn(name: String) -> bool` | yes | Whether one of them is shown. |
| `shake` | `fn(strength: f32, seconds: f32) -> void` | yes | Shake the camera. |
| `replay` | `fn(seconds: f32, speed: f32) -> void` | yes | Show the last seconds again, from what was drawn. |
| `play` | `fn(timeline: String) -> void` | yes | Play a timeline from its start. |
| `win` | `fn(words: String) -> void` | yes | End the game, won, with words on the screen. |
| `lose` | `fn(words: String) -> void` | yes | End the game, lost, with words on the screen. |
| `goTo` | `fn(scene: String) -> void` | yes | Go to another scene. |
| `came` | `fn(which: i32) -> void` | yes | Put in by the editor while a script is watched as nodes; one that is written has no use for it. |
| `seen` | `fn(which: i32, value: f32) -> f32` | yes | Put in by the editor while a script is watched as nodes; one that is written has no use for it. |
| `seenText` | `fn(which: i32, value: String) -> String` | yes | Put in by the editor while a script is watched as nodes; one that is written has no use for it. |
| `seenFlag` | `fn(which: i32, value: bool) -> bool` | yes | Put in by the editor while a script is watched as nodes; one that is written has no use for it. |

### drift/input

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `host`, `input.read`. Used by [Characters](../simulation/characters.md), [Input](../interface/input.md), [Sprites and tilemaps](../interface/sprites.md), [Vehicles](../simulation/vehicles.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `down` | `fn(actions: Actions, action: String) -> bool` | no | Whether an action is held. |
| `pressed` | `fn(actions: Actions, action: String) -> bool` | no | Whether an action went down this frame. |
| `axisX` | `fn(actions: Actions, action: String) -> f32` | no | A directional action's horizontal component, shortened to the rim with the vertical one so a keyboard diagonal is not faster than a straight line. |
| `axisY` | `fn(actions: Actions, action: String) -> f32` | no | A directional action's vertical component, shortened to the rim with the horizontal one. |
| `rawAxisX` | `fn(actions: Actions, action: String) -> f32` | no | An action's horizontal axis on its own, not shortened against the vertical one. |
| `rawAxisY` | `fn(actions: Actions, action: String) -> f32` | no | An action's vertical axis on its own, not shortened against the horizontal one. |
| `canRumble` | `fn(actions: Actions) -> bool` | no | Whether the pad these actions read has motors this browser can drive. |
| `rumble` | `fn(actions: Actions, durationMs: f32, strong: f32, weak: f32) -> bool` | no | Rumble for a duration in milliseconds, at two magnitudes in [0, 1]: `strong` is the low-frequency motor and `weak` the high-frequency one. |
| `stopRumble` | `fn(actions: Actions) -> bool` | no | Stop whatever that pad is playing. |
| `touchX` | `fn(touch: Touch) -> f32` | no | The touch stick's horizontal, -1 to 1, 0 while no thumb is on it. |
| `touchY` | `fn(touch: Touch) -> f32` | no | The touch stick's vertical, -1 to 1, up negative as a gamepad stick's is. |
| `touchHeld` | `fn(touch: Touch) -> bool` | no | Whether a thumb is held still on the action side of the screen: the held form of the primary. |
| `touchTap` | `fn(touch: Touch) -> bool` | no | Whether the action side was tapped since this was last asked. |
| `touchSlide` | `fn(touch: Touch) -> bool` | no | Whether a downward flick on the action side is being held: the secondary, a slide or a crouch. |
| `buttonHeld` | `fn(buttons: Buttons, button: i32) -> bool` | no | Whether a touch button is held, by any finger. |
| `buttonPressed` | `fn(buttons: Buttons, button: i32) -> bool` | no | Whether a touch button went down since this was last asked, however briefly. |
| `buttonsX` | `fn(buttons: Buttons) -> f32` | no | The floating stick's horizontal, -1 to 1, 0 while no thumb is on it. |
| `buttonsY` | `fn(buttons: Buttons) -> f32` | no | The floating stick's vertical, -1 to 1, down positive as the screen's is. |
| `buttonsTouched` | `fn(buttons: Buttons) -> bool` | no | Whether the screen has been touched at all: when to begin drawing the buttons. |

### drift/navigation

Bound when the host passes `services.navigation` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `navigation.read`, `navigation.write`. Used by [Navigation](../simulation/navigation.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `nearest` | `fn(graph: NavGraph, x: float, y: float, z: float) -> i32` | yes | The node nearest a place, or -1 where the graph has none. |
| `nearestWithin` | `fn(graph: NavGraph, x: float, y: float, z: float, maxDistance: float) -> i32` | yes | The nearest node within a distance, or -1. |
| `route` | `fn(path: NavPath, graph: NavGraph, fromX: float, fromY: float, fromZ: float, toX: float, toY: float, toZ: float) -> bool` | yes | Path from one place to another, storing the route. |
| `routeBetween` | `fn(path: NavPath, graph: NavGraph, from: i32, to: i32) -> bool` | yes | The same, between two nodes you already have. |
| `path` | `fn(agent: Entity) -> NavPath` | yes | The route this agent is following, kept by the host between steps. |
| `clear` | `fn(path: NavPath) -> void` | yes | Forget the route. |
| `following` | `fn(path: NavPath) -> bool` | yes | Whether there is a route to follow. |
| `steerX` | `fn(path: NavPath, x: float, y: float, z: float) -> float` | yes | Where a walker at this place should aim, along x. |
| `steerY` | `fn(path: NavPath, x: float, y: float, z: float) -> float` | yes | The same aim point, along y. |
| `steerZ` | `fn(path: NavPath, x: float, y: float, z: float) -> float` | yes | The same aim point, along z. |
| `remaining` | `fn(path: NavPath, x: float, y: float, z: float) -> float` | yes | How far is left, following the path rather than as the crow flies. |
| `arrived` | `fn(path: NavPath, x: float, y: float, z: float) -> bool` | yes | Whether the walker is there. |

### drift/network

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `network.read`, `network.write`, `nondeterministic`.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `self` | `fn(session: Session) -> i32` | yes | Which participant this peer is. |
| `authority` | `fn(session: Session) -> bool` | yes | Whether this peer’s world is the authoritative one. |
| `participants` | `fn(session: Session) -> i32` | no | How many participants the session holds. |
| `confirmed` | `fn(session: Session) -> i32` | no | The highest tick every participant’s input has arrived for, or -1. |
| `halted` | `fn(session: Session) -> bool` | no | Whether the session has stopped, because an input arrived too late to apply or two peers computed different worlds. |
| `haltReason` | `fn(session: Session) -> String` | no | Why it halted, as a sentence, or an empty string. |
| `slots` | `fn(session: Session) -> i32` | no | How many replicated scalars each participant has. |
| `replicated` | `fn(session: Session, participant: i32, slot: i32) -> f32` | no | Read a participant’s published scalar. |
| `replicate` | `fn(session: Session, slot: i32, value: f32) -> void` | no | Publish a value in one of this peer’s slots. |

### drift/persistence

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `persistence.read`, `persistence.write`. Used by [Saves and preferences](../systems/saves.md).

`SaveStatus`: `Idle`, `Pending`, `Saving`, `Failed`. Whether a store’s writes have landed: idle, waiting to send, sending, or failed.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `read` | `fn(store: Store, key: String) -> String?` | no | What is stored under a key. |
| `write` | `fn(store: Store, key: String, value: String) -> void` | no | Store a value under a key. |
| `remove` | `fn(store: Store, key: String) -> void` | no | Forget a key. |
| `saveStatus` | `fn(store: Store) -> SaveStatus` | no | Whether writes have landed: idle, pending, saving or failed. |
| `pendingSaves` | `fn(store: Store) -> u32` | no | How many keys are waiting to reach the backend. |

### drift/physics

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `physics.read`, `physics.write`. Used by [Queries and colliders](../simulation/queries.md), [Rigid bodies](../simulation/rigid-bodies.md).

`ContactKind`: `Enter`, `Stay`, `Exit`. Whether two bodies began touching this step, are still touching, or have parted.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `colliderCount` | `fn(colliders: Colliders) -> u32` | yes | How many colliders a set holds. |
| `colliderCapacity` | `fn(colliders: Colliders) -> u32` | yes | How many slots the set has allocated, live or not. |
| `colliderBytes` | `fn(colliders: Colliders) -> u32` | yes | What the set costs in memory, in bytes. |
| `beginColliderGroup` | `fn(colliders: Colliders) -> void` | no | Open a group. |
| `addColliderBox` | `fn(colliders: Colliders, cx: f32, cy: f32, cz: f32, hx: f32, hy: f32, hz: f32) -> void` | no | A box in the open group, by centre and half-extents — the same numbers a mesh builder takes, so nothing is authored twice. |
| `endColliderGroup` | `fn(colliders: Colliders) -> u32` | no | Put the open group into the set and return the handle that drops it again. |
| `removeColliderGroup` | `fn(colliders: Colliders, group: u32) -> void` | no | Drop a group and everything in it. |
| `anyWithin` | `fn(colliders: Colliders, x: f32, y: f32, z: f32, radius: f32) -> bool` | yes | Whether any collider overlaps the *box* around a sphere. |
| `nearestWithin` | `fn(colliders: Colliders, x: f32, y: f32, z: f32, radius: f32) -> bool` | yes | Find the closest collider within a radius and record it. |
| `nearCollider` | `fn(colliders: Colliders) -> i32` | yes | The collider the last `nearestWithin` on this set found, or −1. |
| `nearX` | `fn(colliders: Colliders) -> f32` | yes | The closest point on that collider’s bounds, along x — the point on the wall rather than the wall’s centre. |
| `nearY` | `fn(colliders: Colliders) -> f32` | yes | The closest point on that collider’s bounds, along y. |
| `nearZ` | `fn(colliders: Colliders) -> f32` | yes | The closest point on that collider’s bounds, along z. |
| `nearDistance` | `fn(colliders: Colliders) -> f32` | yes | How far that collider’s bounds are, in metres. |
| `bodyCount` | `fn(world: PhysicsWorld) -> i32` | yes | How many bodies the world holds. |
| `bodyX` | `fn(world: PhysicsWorld, body: i32) -> f32` | yes | A body's world position along x. |
| `bodyY` | `fn(world: PhysicsWorld, body: i32) -> f32` | yes | A body's world position along y. |
| `bodyZ` | `fn(world: PhysicsWorld, body: i32) -> f32` | yes | A body's world position along z. |
| `bodyVelX` | `fn(world: PhysicsWorld, body: i32) -> f32` | yes | A body's velocity along x, in metres per second. |
| `bodyVelY` | `fn(world: PhysicsWorld, body: i32) -> f32` | yes | A body's velocity along y, in metres per second. |
| `bodyVelZ` | `fn(world: PhysicsWorld, body: i32) -> f32` | yes | A body's velocity along z, in metres per second. |
| `bodyMass` | `fn(world: PhysicsWorld, body: i32) -> f32` | yes | A body's mass in kilograms, or zero where it has none because it is static or kinematic. |
| `sleeping` | `fn(world: PhysicsWorld, body: i32) -> bool` | yes | Whether a body has been still long enough to stop being solved. |
| `raycast` | `fn(world: PhysicsWorld, x: f32, y: f32, z: f32, dx: f32, dy: f32, dz: f32, maxDistance: f32, mask: i32) -> bool` | yes | Cast a ray and record what it hit. |
| `hitBody` | `fn(world: PhysicsWorld) -> i32` | yes | The body the last `raycast` on this world found, or −1. |
| `hitX` | `fn(world: PhysicsWorld) -> f32` | yes | Where the last raycast struck, along x. |
| `hitY` | `fn(world: PhysicsWorld) -> f32` | yes | Where the last raycast struck, along y. |
| `hitZ` | `fn(world: PhysicsWorld) -> f32` | yes | Where the last raycast struck, along z. |
| `hitNormalX` | `fn(world: PhysicsWorld) -> f32` | yes | The surface normal the last raycast struck, along x. |
| `hitNormalY` | `fn(world: PhysicsWorld) -> f32` | yes | The surface normal the last raycast struck, along y. |
| `hitNormalZ` | `fn(world: PhysicsWorld) -> f32` | yes | The surface normal the last raycast struck, along z. |
| `hitFraction` | `fn(world: PhysicsWorld) -> f32` | yes | How far along the ray the last hit was, from 0 to 1. |
| `contactCount` | `fn(world: PhysicsWorld) -> i32` | yes | How many contact events the last step produced. |
| `contactKind` | `fn(world: PhysicsWorld, index: i32) -> ContactKind` | yes | An event's kind: the two bodies began touching, are still touching, or have parted. |
| `contactA` | `fn(world: PhysicsWorld, index: i32) -> i32` | yes | The lower-indexed body of a contact event. |
| `contactB` | `fn(world: PhysicsWorld, index: i32) -> i32` | yes | The higher-indexed body of a contact event. |
| `applyImpulse` | `fn(world: PhysicsWorld, body: i32, px: f32, py: f32, pz: f32, atX: f32, atY: f32, atZ: f32) -> void` | no | Apply an impulse at a world point. |
| `applyForce` | `fn(world: PhysicsWorld, body: i32, fx: f32, fy: f32, fz: f32, dt: f32, atX: f32, atY: f32, atZ: f32) -> void` | no | A force applied for one step, which is an impulse of force times dt. |
| `setVelocity` | `fn(world: PhysicsWorld, body: i32, vx: f32, vy: f32, vz: f32) -> void` | no | Set a body's velocity outright, waking its island. |
| `setPosition` | `fn(world: PhysicsWorld, body: i32, x: f32, y: f32, z: f32) -> void` | no | Move a body outright. |
| `wake` | `fn(world: PhysicsWorld, body: i32) -> void` | no | Wake a body and everything sharing its island, because a sleeping neighbour would settle it again. |
| `setGravity` | `fn(world: PhysicsWorld, x: f32, y: f32, z: f32) -> void` | no | The world's gravity, in metres per second squared. |

### drift/random

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `pure`. Used by [Entities](../simulation/entities.md), [Fog and weather](../rendering/fog-and-weather.md), [Large worlds](../worlds/large-worlds.md), [Navigation](../simulation/navigation.md), [Rigid bodies](../simulation/rigid-bodies.md), [Saves and preferences](../systems/saves.md), [Wet surfaces](../rendering/wet-surfaces.md), [Worlds from a kit](../worlds/worlds-from-a-kit.md), [Writable textures](../worlds/writable-textures.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `unit` | `fn(seed: u32) -> f32` | yes | A value from 0 to 1 for a seed. |
| `range` | `fn(seed: u32, low: f32, high: f32) -> f32` | yes | A value between two bounds for a seed. |
| `index` | `fn(seed: u32, count: u32) -> u32` | yes | An index into a collection of `count` items. |

### drift/render

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `scene.write`. Used by [Colour and motion](../rendering/colour-and-motion.md), [Light in the air](../rendering/light-in-the-air.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `bloom` | `fn(renderer: Renderer, scale: f32) -> void` | no | How much of the frame's bloom ceiling to take, 0 to 1. |
| `bloomAbove` | `fn(renderer: Renderer, scale: f32, threshold: f32) -> void` | no | How much of the bloom ceiling to take, 0 to 1, and how bright a pixel must be before it blooms, in scene units, above 0. |
| `exposure` | `fn(renderer: Renderer, stops: f32) -> void` | no | How far this frame is scaled into the tone curve, above 0. |
| `filmic` | `fn(renderer: Renderer, slope: f32, toe: f32, shoulder: f32, blackClip: f32, whiteClip: f32) -> void` | no | The `filmic` output transform's curve, held until changed: the straight segment's slope through mid grey, how much of the curve the toe and the shoulder take (0 to 1), and how far black and white clip past their ends (0 to 1). |
| `motionBlur` | `fn(renderer: Renderer, scale: f32) -> void` | no | How much of the camera motion blur ceiling this frame takes, 0 to 1. |
| `speedBlur` | `fn(renderer: Renderer, strength: f32) -> void` | no | How much speed blur the frame resolves with, 0 to 1. |
| `focus` | `fn(renderer: Renderer, distance: f32, range: f32, scale: f32) -> void` | no | Where this frame's lens is focused and how deep the sharp zone is, in metres, and how much of the depth-of-field ceiling to take, 0 to 1. |
| `occlusionFade` | `fn(renderer: Renderer, distance: f32, radius: f32) -> void` | no | Where ambient occlusion fades out with distance: whole up to `distance` metres from the eye and gone `radius` metres past it, so far scenery and a distant sky are not shaded in rings that follow the depth buffer. |
| `medium` | `fn(renderer: Renderer, density: f32, albedo: f32, anisotropy: f32, maxDistance: f32) -> void` | no | How thick the air is: a medium filling the whole frustum, rather than a beam inside a hull. |
| `veil` | `fn(renderer: Renderer, red: f32, green: f32, blue: f32, alpha: f32) -> void` | no | Composite a flat colour over the finished frame, for a cut dipping to white or to black. |

### drift/rollback

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `nondeterministic`.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `tick` | `fn(rewind: Rewind) -> i32` | no | The last tick that was stepped, or -1 before the first. |
| `isReplaying` | `fn(rewind: Rewind) -> bool` | no | Whether this tick is being re-run to correct a mispredicted one. |
| `depth` | `fn(rewind: Rewind) -> i32` | no | How many ticks back a rewind can reach. |
| `earliest` | `fn(rewind: Rewind) -> i32` | no | The oldest tick still retained, or -1. |
| `replays` | `fn(rewind: Rewind) -> i32` | no | How many rewinds have happened. |
| `replayedTicks` | `fn(rewind: Rewind) -> i32` | no | How many ticks those rewinds re-ran in total. |

### drift/scene

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `scene.read`, `scene.write`.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `positionX` | `fn(node: Node) -> f32` | yes | A node's local x. |
| `positionY` | `fn(node: Node) -> f32` | yes | A node's local y. |
| `positionZ` | `fn(node: Node) -> f32` | yes | A node's local z. |
| `setPosition` | `fn(node: Node, x: f32, y: f32, z: f32) -> void` | no | Move a node, marking it and its subtree for a world update. |
| `setScale` | `fn(node: Node, x: f32, y: f32, z: f32) -> void` | no | Scale a node. |
| `setRotation` | `fn(node: Node, x: f32, y: f32, z: f32, radians: f32) -> void` | no | Rotate a node about an axis. |
| `windDirectionX` | `fn(wind: Wind) -> f32` | yes | The prevailing wind's x, normalised; zero when there is no wind to have a direction. |
| `windDirectionZ` | `fn(wind: Wind) -> f32` | yes | The prevailing wind's z, normalised; zero when there is no wind to have a direction. |
| `windSpeed` | `fn(wind: Wind) -> f32` | yes | How hard it is blowing, metres a second, never negative. |
| `windGust` | `fn(wind: Wind) -> f32` | yes | The gust alone, -1 to 1, for a behaviour that wants the deviation and not the total. |
| `distance` | `fn(a: Node, b: Node) -> f32` | yes | The distance between two nodes, in local space. |

### drift/terrain

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `physics.read`. Used by [Terrain](../worlds/terrain.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `heightAt` | `fn(terrain: Terrain, x: float, z: float) -> float` | yes | How high the ground is at a place, in metres. |
| `normalX` | `fn(terrain: Terrain, x: float, z: float) -> float` | yes | Which way the ground faces at a place, along x. |
| `normalY` | `fn(terrain: Terrain, x: float, z: float) -> float` | yes | The same, along y. |
| `normalZ` | `fn(terrain: Terrain, x: float, z: float) -> float` | yes | The same, along z. |
| `slopeAt` | `fn(terrain: Terrain, x: float, z: float) -> float` | yes | How steep the ground is at a place, in radians from flat. |
| `covers` | `fn(terrain: Terrain, x: float, z: float) -> bool` | yes | Whether a place is over the field at all. |
| `extentX` | `fn(terrain: Terrain) -> f32` | yes | How far the field reaches along x, in metres. |
| `extentZ` | `fn(terrain: Terrain) -> f32` | yes | How far the field reaches along z, in metres. |

### drift/time

Bound when the host passes `services.clocks` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `clock.read`.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `fixedDelta` | `fn() -> f32` | no | The fixed simulation step, in seconds. |
| `frameDelta` | `fn() -> f32` | no | Seconds since the previous rendered frame, after clamping. |
| `wallDelta` | `fn() -> f32` | no | Seconds of real time since the previous frame, unclamped. |
| `elapsed` | `fn() -> f32` | no | Seconds since the loop started. |

### drift/ui

Bound always: what each function acts on arrives as an argument the host passes in. Effects: `input.read`, `scene.read`, `scene.write`. Used by [Interfaces](../interface/interface.md).

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `layout` | `fn(tree: UiTree, x: f32, y: f32, w: f32, h: f32) -> void` | no | Lay the tree out into a box. |
| `draw` | `fn(tree: UiTree, batch: SpriteBatch, white: i32) -> i32` | no | Put the tree in a batch and answer how many quads that was. |
| `has` | `fn(tree: UiTree, name: String) -> bool` | yes | Whether the tree holds a node of this name. |
| `left` | `fn(tree: UiTree, name: String) -> f32` | yes | Where a node ended up, along x. |
| `top` | `fn(tree: UiTree, name: String) -> f32` | yes | The same, along y. |
| `width` | `fn(tree: UiTree, name: String) -> f32` | yes | How wide a node ended up. |
| `height` | `fn(tree: UiTree, name: String) -> f32` | yes | How tall a node ended up. |
| `visible` | `fn(tree: UiTree, name: String) -> bool` | yes | Whether a node is shown. |
| `show` | `fn(tree: UiTree, name: String, visible: bool) -> void` | no | Show or hide a node and everything under it. |
| `setText` | `fn(tree: UiTree, name: String, text: String) -> void` | no | Change what a node says. |
| `tint` | `fn(tree: UiTree, name: String, r: f32, g: f32, b: f32, a: f32) -> void` | no | Change a node's background colour, given as picked for the screen: sRGB, 0 to 1, decoded here to the linear light the renderer draws, as a theme's hex token is. |
| `hovered` | `fn(tree: UiTree, name: String) -> bool` | no | Whether the pointer is over a node. |
| `pressed` | `fn(tree: UiTree, name: String) -> bool` | no | Whether the pointer went down on a node and has not come up. |
| `focused` | `fn(tree: UiTree, name: String) -> bool` | no | Whether a node has the keyboard. |
| `point` | `fn(tree: UiTree, x: f32, y: f32, down: bool) -> bool` | no | Route the pointer, and answer whether this call activated anything. |
| `activated` | `fn(tree: UiTree, name: String) -> bool` | no | Whether the last `point` activated this node. |
| `key` | `fn(tree: UiTree, key: String, shift: bool) -> bool` | no | Route a key, and answer whether it activated what has focus. |
| `focus` | `fn(tree: UiTree, name: String) -> void` | no | Give a node the keyboard. |

### drift/xr

Bound when the host passes `services.xr` to `bindModule`; without it, an import of this module is refused at bind with a sentence saying so. Effects: `input.read`, `scene.read`. Used by [XR](../interface/xr.md).

`Hand`: `Left`, `Right`, `None`. Which hand: left, right, or the input source with no side.

`HandJoint`: `Wrist`, `ThumbMetacarpal`, `ThumbPhalanxProximal`, `ThumbPhalanxDistal`, `ThumbTip`, `IndexFingerMetacarpal`, `IndexFingerPhalanxProximal`, `IndexFingerPhalanxIntermediate`, `IndexFingerPhalanxDistal`, `IndexFingerTip`, `MiddleFingerMetacarpal`, `MiddleFingerPhalanxProximal`, `MiddleFingerPhalanxIntermediate`, `MiddleFingerPhalanxDistal`, `MiddleFingerTip`, `RingFingerMetacarpal`, `RingFingerPhalanxProximal`, `RingFingerPhalanxIntermediate`, `RingFingerPhalanxDistal`, `RingFingerTip`, `PinkyFingerMetacarpal`, `PinkyFingerPhalanxProximal`, `PinkyFingerPhalanxIntermediate`, `PinkyFingerPhalanxDistal`, `PinkyFingerTip`. One of the twenty-five joints WebXR tracks on a hand, from the wrist to each fingertip.

| Function | Signature | Deterministic | What it does |
|---|---|---|---|
| `presenting` | `fn() -> bool` | no | Whether a session is running. |
| `supported` | `fn() -> bool` | no | Whether this device could present at all. |
| `headX` | `fn() -> f32` | no | Where the viewer’s head is, in metres. |
| `headY` | `fn() -> f32` | no | Where the viewer’s head is, in metres. |
| `headZ` | `fn() -> f32` | no | Where the viewer’s head is, in metres. |
| `trigger` | `fn(hand: Hand) -> f32` | no | How far a hand’s trigger is pulled, 0 to 1. |
| `squeeze` | `fn(hand: Hand) -> f32` | no | How far a hand’s grip is squeezed, 0 to 1. |
| `holding` | `fn(hand: Hand) -> bool` | no | Whether a hand is tracked this frame. |
| `jointX` | `fn(hand: Hand, joint: HandJoint) -> f32` | no | Where a hand joint is, in metres. |
| `jointY` | `fn(hand: Hand, joint: HandJoint) -> f32` | no | Where a hand joint is, in metres. |
| `jointZ` | `fn(hand: Hand, joint: HandJoint) -> f32` | no | Where a hand joint is, in metres. |
| `pinching` | `fn(hand: Hand) -> bool` | no | Whether a hand’s thumb and index tips are close enough to count as a pinch. |
<!-- end generated -->
