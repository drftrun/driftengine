---
title: People, fights and races
description: Characters and cars made from numbers, how any character from outside does the same motions, and what makes a versus fighter or a street race out of files.
packages: ['@driftengine/game']
covers: ['Games as files']
---

# People, fights and races

Three kinds of game need a great deal before the first minute is any fun: somebody to look at, a
road, a fair fight. [Games as files](games-as-files.md) have those as components, so a first version
is a few lines, and everything in it can be replaced by an artist's work later without touching the
game.

## People

`person` is somebody made from numbers: height, build, hair, clothes and their colours. There is no
file. Beside `character` or `mind` they walk, run, jump and fall by themselves, and `motion` gives
them something to do.

```json
{ "person": { "height": 1.7, "hair": "ponytail", "top": "jacket", "topColor": "#1f8f7d" }, "character": {} }
```

`"body": "real"` gives them a real body, a measured face that is the one of its number (`"face": 12`), fingers, and hair
(`hairFullness`, `hairLength`, `hairTips`). It is for a few people seen near, and costs about four times the
drawing of a simple one.

Their hair is cards, which every browser draws. `"hairDrawn": "strands"` has it drawn hair by hair while they are within three metres of the
camera, for the three nearest who ask for it, with WebGPU and a detail of High or more; everywhere else they keep the cards, and one
goes over into the other. Long hair and a ponytail swing by themselves. `hairSwing`, from 0 to 1, lets short hair swing as well. [Hair](../rendering/hair.md)
says what each way costs.

### Coats and skirts that hang

A coat and a skirt bend with the legs. `"hangs"` says what cloth they are made of instead, `raincoat`, `wool`, `denim`, `drill`,
`shirt`, `silk` or `leather`, and they hang and swing: over a raised knee, on the floor when somebody lies there, round a crate or a wall
that is solid, and off the legs of whoever stands close.

```json
{ "person": { "body": "real", "top": "coat", "topColor": "#d8d2c4", "hangs": "raincoat" } }
```

The five nearest within some fifteen metres are cloth, two of them where the browser has no WebGPU, and none at a Low detail; everybody
else's bends with the legs. Of a coat worn over a skirt the coat hangs. Two people's coats go through each other. A flag or a curtain
takes the same names in its `made`.

### How far they go

`joints` keeps their joints where joints go, `hard` or `soft`, whatever they are animated into and however two motions are mixed. Left out,
they go anywhere, as they are posed. `"solid": true` keeps their hands and forearms out of their own body and clothes. A model has
`joints` too, for a skeleton that is a person's or a file that says its own limits.

An animation says what is different in it. `free` names bones that go farther in this one, on purpose. `rests` lays a hand on them:

```json
{ "name": "Waiting", "length": 4, "loop": true, "skeleton": "person",
  "rests": [{ "hand": "left", "on": ["hips", "leftUpperLeg", "spine"], "from": 0, "to": 4, "fingers": [-0.4, -0.8, 0.4] }],
  "bones": { "leftUpperArm": { "turn": [{ "at": 0, "value": [50, -20, 0] }] } } }
```

The keys only have to bring the hand near. It is laid down when it is drawn, on whatever body and clothes they have: palm flat, fingers
closed, elbow out. `on` is the bones it may lie on, the one it is meant for first. In the editor, pick a hand in the Animation
panel and choose what it rests on.

Both hands on the other arm at once are arms that are crossed: on the chest, one over the other, each hand in under the other arm. The
one whose `from` is later is on top, or the one that is said last. Bring them together in front of the chest and the rest is done.

Whoever's health falls to nothing with `atZero` set to `falls` goes down as a body does, along the way they were running, and with their joints
kept their knees fold as knees do. All of this in TypeScript is [A character's body](../simulation/bodies.md).

An entity with a person, a model or a car stands on its place: its `position` is the ground under it.

### A character from outside

Put a `model` there instead. A skeleton that is a person's is recognised by the names of its joints,
whichever tool made it, and then **it does everything a made person does, with no clips of its own**:
it walks, sits, throws a punch. How long its bones are stays its own, and its feet are put on the
ground.

Clips go the other way too. `clips` names a second file whose motions are used, and that file can be
of anybody: a walk captured on one character plays on every other. A clip is found by its name, so
one called `idle`, `run` or `jab` takes the place of the motion of that name. A walk that carries its
character across the ground has the travel taken out, because here the game moves them.

## What they hold

Put a thing under them in the tree and give it `held`:

```json
{
  "torch": {
    "name": "Torch",
    "parent": "ana",
    "position": [0, 0.1, 0],
    "components": {
      "held": { "at": "right-hand", "arm": "ready" },
      "shape": { "kind": "cylinder", "size": [0.045, 0.5, 0.045], "color": "#5a3c26" }
    }
  }
}
```

It stays in the hand through every motion, on a made person and on a character from outside alike, and
a light or a flame under it goes along. Its `position` is measured from the hand: +y goes up from the
thumb, as a blade does, and +z on from the arm, as a barrel does. The other places are `left-hand`,
`head`, `back` and `belt`, or `joint` with a name for a model that is nobody.

**It is the picture that has a hand.** A run goes the same with nothing drawn, so to the rules a held
thing is where its holder stands. Give the holder a `launcher` or a zone for what it does to others.

## A fight

Two entities with `fighter`, one with `match`, and a camera of kind `versus`:

```json
{
  "ana": {
    "name": "Ana",
    "position": [-1.2, 0, 0],
    "tags": ["player"],
    "components": { "person": { "top": "vest" }, "fighter": {} }
  },
  "kio": {
    "name": "Kio",
    "position": [1.2, 0, 0],
    "components": { "person": { "build": 0.6 }, "fighter": { "control": "computer", "level": 2 } }
  },
  "match": { "name": "Match", "components": { "match": { "arena": 7 } } },
  "camera": { "name": "Camera", "components": { "camera": { "kind": "versus", "fov": 40 } } }
}
```

The four buttons are `left-punch`, `right-punch`, `left-kick` and `right-kick`, and a game that does
not name them has usual keys for them. Holding back guards, holding down crouches, a tap up steps
into the picture and a longer one leaps. With `"control": "second"` there are two players at one
keyboard, or on two pads.

A fighter with no `moves` has twenty. A style of one's own is a file, `moves/<id>.json`:

```json
{
  "name": "Heron",
  "moves": {
    "palm": {
      "name": "Palm",
      "data": { "input": "left punch", "motion": "jab", "startup": 10, "damage": 6 },
      "next": [{ "move": "beak" }]
    },
    "beak": {
      "name": "Beak",
      "data": { "input": "right punch", "motion": "uppercut", "startup": 15, "does": "launch" }
    }
  }
}
```

Time is in sixtieths of a second, one for each step of the run. **What a move does is decided by its
row and where the two bodies are, and not by where a fist is drawn**, so the same numbers fight the
same whoever is drawn over them. What that gives up is that a fist seen to miss by a hand's breadth
may hit; the studio draws the reach for that reason.

A match writes `health1`, `health2`, `wins1`, `wins2`, `clock`, `round`, `combo1`, `combo2` and
`announce`, for bars and words to show. Without a match, fighters go for the nearest one of another
`team`, which with a following camera is a brawl through a level.

Each fighter may have a way of their own. `opens` is what they do while a round is counted in and `wins` what they do once one is theirs: an animation of the
game, or a motion of the engine's by its name. `"knockedOut": "limp"` has the blow that ends a round knock them down as a body falls, from how they were
hit, so that no two of them are alike. It is for the picture alone, and everything the fight goes by is the same with it, online as well. The Dusk Ring starter does all of it.

## A race

A `road` through points, a `race`, a `vehicle` for the player and others whose `control` is `rival`:

```json
{
  "road": {
    "name": "Circuit",
    "components": {
      "road": {
        "points": [[0, 0, 0], [0, 0, 120], [60, 2, 170], [130, 3, 120], [110, 1, 30], [50, 0, -70]],
        "loop": true,
        "width": 12,
        "start": true,
        "lamps": 28
      }
    }
  },
  "street": { "name": "Street", "components": { "buildings": { "height": 30 } } },
  "me": {
    "name": "Me",
    "tags": ["player"],
    "components": { "car": { "kind": "sports" }, "vehicle": { "speed": 55, "boost": 1 } }
  },
  "bex": {
    "name": "Bex",
    "components": { "car": { "kind": "muscle" }, "vehicle": { "control": "rival", "skill": 0.7 } }
  },
  "race": { "name": "Race", "components": { "race": { "laps": 3 } } }
}
```

The ground under a road is made level by itself, hills and all, and nothing grows on it. `buildings`
is a street of them along the nearest road, with windows that are lit after dark. The race puts
everybody on its grid, counts, follows each of them round, and writes `lap`, `place`, `time` and
`bestLap`. How far somebody has got is what they have driven, so cutting across the grass gains
nothing, and whoever leaves the road for long is put back where they left it.

Rivals drive the same car by the same pedals. `skill` is how much of their tyres they use and how
late they brake, and the race's `catchUp` gives them a little more engine behind the player and a
little less in front; 0 is honest. `assist` on a vehicle is how far it goes where it points, and 0
leaves it to the tyres.

## Prove it

All of it runs with no page, so that a fight can be won and a race finished are tests, the way
[games as files](games-as-files.md#prove-it-can-be-won) shows: `tryOut` with the buttons held, and then
`wins1` or `place` among its variables. With `"control": "computer"` on both fighters, or `"rival"` on
every car, it plays itself, which is how a level or a skill is chosen.
