---
title: Components and rules
description: Every component, everything a rule can wait for, ask and do, the HUD, the parts of a screen and its theme, and the fields of a world and of the game.
packages: ['@driftengine/game']
---

# Components and rules

Everything a [game made of files](games-as-files.md) can say. The tables are written from the ones the
player itself reads, so they are the whole of it at this version. `formatGuide()` answers the same
as Markdown, for a program or an agent that is about to write a game.

A field that is left out has the value under "Starts as". A component that needs another says so.

## Components

In `components` of a thing, by type.

<!-- generated game-components -->
### Shape (`shape`)

A simple solid with a colour or a picture on it.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `box`, `sphere`, `cylinder`, `capsule`, `cone`, `ramp`, `stairs`, `ring`, `plane` | `"box"` | Which solid. |
| `size` | `[x, y, z]`, from 0.001 (m) | `[1,1,1]` | Width, height and depth in metres. |
| `material` | material | nothing | One of the project’s own. With one, its surface is the material’s, and what it says itself waits until it is taken off. |
| `color` | `#rrggbb` | `"#b8bcc4"` | The colour of the surface, or the tint of its picture. |
| `pattern` | `none`, `planks`, `wood`, `bricks`, `cobbles`, `tiles`, `concrete`, `plaster`, `asphalt`, `plates`, `corrugated`, `grass`, `dirt`, `sand`, `rock`, `cloth`, `check`, `rooftiles`, `windows`, `blocks`, `gravel`, `snow`, `marble`, `leather`, `rust`, `knit`, `rib`, `cables`, `twill` | `"none"` | What it is made of: joints, grain and relief under its own colour. A picture goes over it. |
| `texture` | a path under `assets/` | nothing | A picture laid over the surface. |
| `tiling` | number, 0.01 to 20 | `1` | How many times a picture repeats across a metre. For a pattern 1 is its true size, and 2 half of it. |
| `roughness` | number, 0.02 to 1 | `0.8` | 0 is a mirror, 1 is chalk. |
| `metalness` | number, 0 to 1 | `0` | 0 is paint, wood or cloth, and 1 is bare metal. |
| `finish` | `plain`, `lacquer`, `cloth`, `brushed`, `glass` | `"plain"` | Lacquer is a clear coat over the colour, as on a car. Cloth is bright at its edges, brushed metal stretches its shine, and glass bends what is behind it. |
| `coat` | number, 0 to 1 | `0.8` | Of the lacquer, the sheen or the brushing. |
| `sheen` | `#rrggbb` | `"#ffffff"` | The colour along the edges. |
| `brushing` | number, -90 to 90 (°) | `0` | Turns the direction of the brushing. |
| `frost` | number, 0 to 1 | `0` | How milky the glass is. |
| `bumps` | a path under `assets/` | nothing | A normal map: light and shade of a relief that is not there. |
| `relief` | number, 0 to 4 | `1` | How deep its bumps or the grain of its pattern look. |
| `heights` | a path under `assets/` | nothing | How high each place stands, for Depth: white is the surface and black the deepest. A pattern has heights of its own. |
| `depth` | number, 0 to 0.15 (m) | `0` | How deep its heights go: the surface is looked into, and what stands up hides what is behind it. For joints, treads and gravel, and nothing anybody could trip over. |
| `puddles` | number, 0 to 1 | `0` | How high water stands in that depth: 0 is dry, and 1 is level with the top. |
| `mirror` | number, 0 to 1 | `0` | How much of what it reflects is the game itself, for a flat shape: a polished floor, a wet street, a looking glass. Low roughness is sharp, and metal shows the most. The scene is drawn once more for it. |
| `surfaceMap` | a path under `assets/` | nothing | Shade in red, roughness in green and metal in blue, as model programs save them. |
| `glowMap` | a path under `assets/` | nothing | Where it gives off light, and in what colour, times its Glow. |
| `glow` | number, 0 to 10 | `0` | Light the surface gives off by itself. It has a halo where that outshines what is lit around it: from about 1.2 at night, 3 indoors and 6 in the sun. |
| `opacity` | number, 0 to 1 | `1` | Below 1 it can be seen through. |
| `joints` | `any`, `soft`, `hard` | `"any"` | Anywhere is as it is posed. Kept, its joints go as far as its file says they do, or as a person’s do where its skeleton is one. |
| `shadow` | true or false | `true` | Whether it stands in the way of light. |

### 3D model (`model`)

A model file: glTF, GLB, FBX, OBJ, STL, USDZ, 3MF or .drft.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `file` | a path under `assets/` | nothing | The model to show. |
| `height` | number, 0 to 1000 (m) | `0` | How tall to make it, in metres. 0 keeps the size it was made at. |
| `turn` | number, -180 to 180 (°) | `0` | Turn the model on the spot where it was made facing another way. |
| `tint` | `#rrggbb` | `"#ffffff"` | Multiplied into its colours. White leaves them alone. |
| `wears` | parts | nothing | Another material for a part of it. The others look as the file has them. |
| `animation` | motion | nothing | The clip to play, or one of the motions a person has. Empty picks idle, walk, run and jump as it moves. |
| `clips` | a path under `assets/` | nothing | Another file whose clips it uses where it has none of its own: any person’s, from any tool. |
| `speed` | number, 0 to 5 | `1` | How fast the clip plays. |
| `morphs` | text | nothing | Its morph targets by name and how far each goes, 0 to 1: smile=0.5, blink=1. An animation keying one plays over this. |
| `shadow` | true or false | `true` | Whether it stands in the way of light. |

### Person (`person`)

Somebody, made from numbers: a body, what they wear, and how they move. Stands on their place, as a model does.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `body` | `simple`, `real` | `"simple"` | Simple shapes are light and suit any style. A real body has a measured face, fingers, eyes that blink and strands of hair, for about three times the drawing: a few of them on a phone. |
| `face` | number, 0 to 999 | `1` | Whose it is: each whole number is somebody else, and 0 is the average of everybody. |
| `height` | number, 0.4 to 6 (m) | `1.75` | In metres. |
| `build` | number, 0 to 1 | `0.35` | 0 is thin and 1 is heavy. |
| `muscle` | number, 0 to 1 | `0.4` | 0 is soft and 1 is an athlete. |
| `figure` | number, 0 to 1 | `0.2` | 0 is straight, 1 has a waist, hips and a bust. |
| `shoulders` | number, 0.7 to 1.5 | `1` | How broad. |
| `legs` | number, 0.75 to 1.3 | `1` | How long for the body. |
| `arms` | number, 0.75 to 1.4 | `1` | How long for the body. |
| `head` | number, 0.8 to 2.6 | `1.12` | How large for the body. 1 is life, 2 is a toy. |
| `wears` | parts | nothing | A material for a part of them instead of its colour: a cloth, a print, scales. |
| `skin` | `#rrggbb` | `"#c98d66"` | Its colour. Not only one a person has. |
| `eyes` | `#rrggbb` | `"#4a6f8a"` | Their colour. |
| `hair` | `none`, `buzz`, `short`, `swept`, `curly`, `long`, `ponytail`, `bun`, `crest` | `"short"` | How it is worn. |
| `hairColor` | `#rrggbb` | `"#2b1d14"` | Of the hair, the brows and the beard. |
| `hairFullness` | number, 0.4 to 1.8 | `1` | How much hair there is. |
| `hairLength` | number, 0.5 to 1.5 | `1` | For its cut: half as long, or half as long again. |
| `hairTips` | number, 0 to 1 | `0.25` | How much lighter it is at its ends. |
| `hairSwing` | number, 0 to 1 | `0` | How freely all of their hair swings, short hair as well. At 0 it is as the cut has it: long hair and a ponytail swing, and short hair stays put. |
| `hairDrawn` | `cards`, `strands` | `"cards"` | Hair by hair, each of some sixty thousand is drawn by itself and swings, for the two or three people nearest to the camera. It takes WebGPU and a detail of High or more; everybody else’s, and theirs from a few steps away, is cards. |
| `beard` | true or false | `false` | A short one. |
| `top` | `none`, `vest`, `tshirt`, `shirt`, `jacket`, `coat`, `plates` | `"tshirt"` | What is worn above the waist. |
| `topColor` | `#rrggbb` | `"#3f6ea8"` | Of the cloth. |
| `bottoms` | `trousers`, `loose`, `shorts`, `skirt`, `none` | `"trousers"` | What is worn below it. |
| `bottomsColor` | `#rrggbb` | `"#2d3340"` | Of the cloth. |
| `hangs` | `legs`, `silk`, `shirt`, `drill`, `wool`, `denim`, `raincoat`, `leather` | `"legs"` | What a long coat or a skirt is made of. It hangs, swings and folds then as that cloth does, over their legs and on the floor they fall on, for the few people nearest to the camera. Moved with the legs it is stiff and costs nothing. Not at Low detail. |
| `shoes` | `trainers`, `boots`, `none` | `"trainers"` | What is on the feet. |
| `shoesColor` | `#rrggbb` | `"#e8e6e0"` | Of the upper. |
| `hands` | `bare`, `gloves`, `mitts` | `"bare"` | What is on them. |
| `handsColor` | `#rrggbb` | `"#2b2b30"` | Of the gloves. |
| `headwear` | `none`, `cap`, `hat`, `helmet`, `band` | `"none"` | Worn over the hair. |
| `headwearColor` | `#rrggbb` | `"#8d2f2f"` | Of what is on the head. |
| `accent` | `#rrggbb` | `"#d9b44a"` | The belt, what is under a jacket, and the plates of armour. |
| `clips` | a path under `assets/` | nothing | A file whose clips are used before the ones every person has: anybody’s, from any tool. A clip is found by its name, such as idle, run or jab. |
| `motion` | motion | nothing | What they do, or a clip of the file their motions come from. By itself is standing, walking, running and jumping as they move. |
| `speed` | number, 0 to 4 | `1` | How fast the motion goes. |
| `steady` | true or false | `true` | A foot that stands stays where it is while the rest of them turns or is pushed, and steps when it has to. Only drawn: nothing a rule can measure changes. |
| `weight` | number, 0 to 2 | `1` | How far the head and the limbs are left behind as the body turns, and go on past it as it stops. 0 is none and 2 is somebody worn out. Only drawn. |
| `awake` | number, 0 to 1.5 | `0.7` | How much the head does by itself, and how far it turns to whom it looks at. 0 is still. Only drawn. |
| `breathes` | number, 0 to 2 | `1` | How much they breathe, shift their weight and stir where they stand, sit or lie, and never while they are busy with something. 0 is a statue. Only drawn. |
| `eases` | number, 0 to 1 | `1` | How much they put their weight on one leg where they stand with nothing to do, and after a while on the other. Whoever has won a round does it sooner. 0 is on both feet alike, as a guard stands. Only drawn. |
| `watches` | a thing by id | nothing | What the head turns to. Empty is whoever they fight, or somebody near. |
| `joints` | `any`, `soft`, `hard` | `"any"` | Anywhere is as they are posed. Kept, no movement and no two of them blended bends a knee backwards or turns a chest right round, and somebody who falls falls like a body. An animation lets go of the bones it names as `free`. |
| `solid` | true or false | `false` | Their hands and forearms are kept out of their own body and what they wear, whatever they are animated into. Of two who fight and are both solid, a blow stops at whom it hits. A hand that an animation says `rests` is laid on them whether this is on or not. Takes a second a person to make ready. |
| `shadow` | true or false | `true` | Whether they stand in the way of light. |

### Animator (`animator`)

What a person, or a model with a person’s skeleton, does in each state it is seen in, how one becomes the next, and what its upper body does over that. Its motion, where one is set, comes before all of it.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `stand` | motion | nothing | Empty is the engine’s own. |
| `walk` | motion | nothing | Empty is the engine’s own. |
| `run` | motion | nothing | Empty is the engine’s own. |
| `jump` | motion | nothing | Empty is the engine’s own. |
| `fall` | motion | nothing | Empty is the engine’s own. |
| `bySpeed` | true or false | `true` | Little by little as it goes faster, and not all at once. |
| `upper` | motion | nothing | Over the arms, chest and head, whatever the legs do: a wave while walking. |
| `upperAmount` | number, 0 to 1 | `1` | 0 is none of it. |

### Car (`car`)

A car, made from numbers. Stands on its place. With vehicle beside it it drives, and without it is parked.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `hatch`, `saloon`, `coupe`, `sports`, `muscle`, `offroad`, `pickup`, `van` | `"coupe"` | What sort of car. |
| `color` | `#rrggbb` | `"#c8323a"` | Its colour. |
| `accent` | `#rrggbb` | `"#f2efe6"` | Of its stripes and its wing. |
| `stripes` | true or false | `false` | Over the bonnet, the roof and the boot. |
| `spoiler` | true or false | `false` | At the back. |
| `glass` | `#rrggbb` | `"#0c1218"` | The tint of its windows. |
| `size` | number, 0.05 to 10 | `1` | 1 is life, and 0.1 a toy. |
| `lamps` | true or false | `true` | They light the road after dark. The nearest cars are chosen. |
| `shadow` | true or false | `true` | Whether it stands in the way of light. |

### Boat (`boat`)

A boat, made from numbers: a hull of planks on ribs, its gunwale, seats and floor. Its place is the middle of its keel. It rides the waves of the water under it, and with character it is rowed, and stops where its hull would meet something.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `length` | number, 2 to 40 (m) | `4` | From stern to bow. |
| `beam` | number, 0.8 to 12 (m) | `1.5` | Across, at its widest. |
| `depth` | number, 0.3 to 6 (m) | `0.7` | From the keel to the gunwale, amidships. |
| `color` | `#rrggbb` | `"#2f4a5c"` | Its planks, outside. |
| `trim` | `#rrggbb` | `"#e6e0d4"` | The rail round its top, and the stem. |
| `inside` | `#rrggbb` | `"#8a6a48"` | Its planks inside, the ribs, the seats and the floor. |
| `seats` | number, 0 to 8 | `1` | Across it, spread evenly over its middle seven tenths, a little over half its depth up. An odd number has one amidships. |
| `rowlocks` | true or false | `false` | On the gunwale 30 cm forward of the middle seat, for oars to rest in. |
| `cabin` | true or false | `false` | A cabin over its stern half, with windows. |
| `mast` | `none`, `whole`, `broken` | `"none"` | A third of the way back from the bow. |
| `floats` | true or false | `true` | Rises, falls and tilts with the waves of the water it is on. Off sits on the level. |
| `sits` | number, 0.05 to 0.9 | `0.35` | How much of its depth is under the water when it is rowed: it floats at that, and runs aground where the water is shallower than its keel. |
| `drift` | number, 0 to 100 (m) | `3` | How far the wind and the waves may carry it from where it was put, when nobody rows it: 0 keeps it moored there. |
| `shadow` | true or false | `true` | Whether it stands in the way of light. |

### Floats (`float`)

Floats in the water it stands in, as a boat does: rises and falls with the waves, tilts with them and goes round with the water under it. Left to itself it drifts with the wind, no further than its drift. A loose body floats by its own physics and does not need this.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `drift` | number, 0 to 100 (m) | `0` | How far the wind and the waves may carry it from where it was put: 0 keeps it moored there, going round with the water. |
| `leans` | number, 0 to 1 | `1` | How far it leans with the slope of the water under it: 1 lies along it, as a plank or a barrel does; near 0 stays upright, as a post or a person in a lifebuoy does, heavy below. |

### Picture (`picture`)

A flat picture standing in the world, still or a strip of frames.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `file` | a path under `assets/` | nothing | The picture to show. |
| `height` | number, 0.01 to 200 (m) | `1` | In metres. The width follows the picture. |
| `faces` | true or false | `true` | Turns on its upright axis so it is always seen from the front. |
| `columns` | whole number, 1 to 64 | `1` | Frames across, where the picture is a sheet. |
| `rows` | whole number, 1 to 64 | `1` | Frames down. |
| `first` | whole number, from 0 | `0` | Counted from 0, left to right and then down. |
| `frames` | whole number, from 1 | `1` | How many frames to play from the first. |
| `rate` | number, 0 to 60 | `12` | How fast they play. |
| `glow` | number, 0 to 10 | `0` | Light it gives off by itself, so that it shows in the dark. |

### Label (`label`)

Words over a place in the world, such as a name or a hint.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `text` | text | `"Hello"` | What it says. {score} is replaced by a variable. |
| `size` | number, 6 to 120 (pt) | `18` | In points. |
| `color` | `#rrggbb` | `"#ffffff"` | The colour of the words. |
| `range` | number, 1 to 1000 (m) | `25` | Hidden when the camera is farther than this. |

### Display (`display`)

One of the game’s screens standing in the world: a sign, a terminal to press, or a health bar over a head, as a thing of its own hung from whoever it is about.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `screen` | a screen, by id | nothing | Which one. It does not have to be up: here it always is. |
| `width` | number, 0.02 to 500 (m) | `1.2` | In metres. The height follows what is on it. |
| `faces` | true or false | `true` | Off, it looks the way the thing does. |
| `range` | number, 0.5 to 5000 (m) | `30` | Hidden when the camera is farther than this. |
| `reach` | number, 0 to 1000 (m) | `4` | How near whoever plays has to be to press what is on it. |

### Particles (`particles`)

Fire, smoke, sparks and everything else made of many small things.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `fire`, `smoke`, `sparks`, `dust`, `magic`, `bubbles`, `leaves`, `confetti`, `splash`, `stars` | `"sparks"` | Which look to start from. |
| `color` | `#rrggbb` | `"#ffffff"` | Multiplied into the colours of the kind. White leaves them alone. |
| `amount` | number, 0 to 5 | `1` | How many, against the usual for the kind. |
| `size` | number, 0.1 to 10 | `1` | How large, against the usual for the kind. |
| `spread` | number, 0 to 50 (m) | `0.3` | How wide an area they come from. |
| `running` | true or false | `true` | Off waits for a rule or a burst. |
| `sound` | sound | `"none"` | Goes on while it runs: a fire that crackles, a pipe that hisses. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `soundRange` | number, 0 to 2000 (m) | `18` | How far its sound carries. 0 is everywhere. |

### Captured place (`capture`)

A place photographed into Gaussian splats, as a capture tool writes it: a room, a street, a statue. It shows the light it was taken in.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `file` | a path under `assets/` | nothing | The capture: a .splat, a .ply of splats, or a .sog. |

### Mark (`decal`)

A mark on whatever it points down at: a stain, a scorch, a poster, a painted sign. Turn it to mark a wall.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `picture` | a path under `assets/` | nothing | What is laid on. Without one it is a soft patch of colour. |
| `color` | `#rrggbb` | `"#2a2522"` | A patch without a picture: what it darkens or tints with. |
| `size` | `[x, y, z]`, from 0.01 | `[1,1,0.5]` | Across, along, and how deep it reaches down into what it marks. |
| `opacity` | number, 0 to 1 | `1` | 0 is not there at all. |
| `softness` | number, 0 to 1 | `0.4` | How much of a patch is its fading edge. |

### Cloth (`cloth`)

Cloth it holds and the wind blows: a flag by its pole, a banner or a curtain by its top, a sheet by two corners. It hangs from where the thing is.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `flag`, `banner`, `curtain`, `sheet` | `"flag"` | Held along its side, along its top, along its top and heavy, or by its two top corners. |
| `made` | `any`, `silk`, `shirt`, `drill`, `wool`, `denim`, `raincoat`, `leather` | `"any"` | What it is made of: silk flies in the least wind and folds small, and leather hardly moves. |
| `width` | number, 0.1 to 30 (m) | `1.5` | How wide it is. |
| `height` | number, 0.1 to 30 (m) | `1` | How far it hangs. |
| `color` | `#rrggbb` | `"#c8322b"` | What it is dyed. |
| `catches` | number, 0 to 4 | `1` | How much the wind moves it. 0 hangs still. |

### Room that echoes (`room`)

Sounds heard inside it echo: a cave, a church, a tiled hall. A box round where it stands.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `size` | `[x, y, z]`, from 0.5 | `[10,4,10]` | How wide, high and deep the echoing room is. |
| `echo` | number, 0 to 1 | `0.5` | How much of each sound comes back. Music is not echoed. |
| `length` | number, 0.2 to 8 (s) | `1.8` | How long the echo lasts. |

### Birds (`birds`)

A flock circling over it: gulls over a harbour, crows over a field, swifts over a town.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `count` | whole number, 1 to 200 | `24` | Birds in the flock. |
| `radius` | number, 1 to 500 (m) | `20` | How wide they wheel round it. |
| `height` | number, 0 to 400 (m) | `25` | How high over it they fly. |
| `speed` | number, 0 to 40 (m/s) | `9` | How fast they fly round. |
| `size` | number, 0.1 to 6 (m) | `0.9` | From one wingtip to the other. |
| `color` | `#rrggbb` | `"#24252b"` | Seen against the sky, most birds are dark. |

### Light (`light`)

A lamp: it lights in every direction, or in a cone along its forward arrow.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `point`, `spot`, `panel` | `"point"` | A lamp lights all round, a spot lights a cone, and a panel is a window or a screen that lights what is before it. |
| `color` | `#rrggbb` | `"#ffd9a0"` | The colour of the light. |
| `strength` | number, 0 to 100 | `4` | How bright it is. |
| `range` | number, 0.1 to 200 (m) | `10` | Where its light ends. |
| `width` | number, 0.05 to 60 (m) | `1.5` | Of the panel. |
| `tall` | number, 0.05 to 60 (m) | `1` | Of the panel. |
| `both` | true or false | `false` | Lights behind it as well. |
| `throws` | a path under `assets/` | nothing | A picture the spot throws on what it lights: the bars of a window, leaves, a sign. |
| `profile` | a path under `assets/` | nothing | An .ies file from a lamp maker: how strong the real lamp is in every direction. |
| `angle` | number, 1 to 170 (°) | `45` | How wide the cone is. |
| `softness` | number, 0 to 1 | `0.4` | How gently the cone ends. |
| `beam` | number, 0 to 1 | `0` | How much of the cone shows by itself: a lighthouse, a stage, a torch in the dust. |
| `shadow` | true or false | `false` | Costs more. The nearest few that cast are chosen. |
| `bulb` | number, 0.01 to 3 (m) | `0.08` | A larger one has softer shadows. |
| `shadowFrom` | number, 0.01 to 10 (m) | `0.1` | Nothing nearer than this stands in its way: the lamp itself, its glass, its shade. |
| `flicker` | number, 0 to 1 | `0` | A flame is about 0.3. |
| `night` | true or false | `false` | Off by day, and on as it gets dark. |
| `baked` | true or false | `true` | What it gives to still things is baked with the scene, where the scene has baked light. It goes on lighting whoever moves. One that flickers, moves or is lit only at night never is. |
| `sound` | sound | `"none"` | Goes on: the buzz of a tube, the hiss of a gas lamp. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `soundRange` | number, 0 to 2000 (m) | `10` | How far its sound carries. 0 is everywhere. |

### Sound (`sound`)

A sound that comes from a place, or from everywhere.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `file` | a path under `assets/` | nothing | The sound to play. Empty plays the built-in one below. |
| `built` | `wind`, `water`, `fire`, `hum`, `birds`, `rain`, `coin`, `jump`, `hit`, `boom`, `click`, `win`, `lose`, `laser`, `step` | `"wind"` | A sound the engine makes by itself, with no file. |
| `volume` | number, 0 to 1 | `0.6` | 0 is silent. |
| `loop` | true or false | `true` | Starts again when it ends. |
| `playing` | true or false | `true` | Plays from the start. Off waits for a rule. |
| `range` | number, 0 to 1000 (m) | `20` | Fades to nothing at this distance. 0 is heard everywhere. |
| `pitch` | number, 0.1 to 4 | `1` | 2 is an octave up and twice as fast. |

### Solid body (`body`)

Makes it solid, or makes it fall and roll.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `fixed`, `loose`, `moved`, `zone` | `"fixed"` | How it takes part. A zone only says who is inside. |
| `shape` | `auto`, `box`, `ball`, `capsule`, `mesh` | `"auto"` | What it collides as. Exactly its mesh is for things that stay still. |
| `size` | `[x, y, z]`, from 0.001 (m) | `[1,1,1]` | Width, height and depth. |
| `mass` | number, 0.01 to 100000 (kg) | `10` | How hard it is to push. |
| `friction` | number, 0 to 2 | `0.6` | 0 slides like ice. |
| `bounce` | number, 0 to 1 | `0` | 1 comes back as fast as it arrived. |
| `bumpSound` | sound | `"none"` | As it lands or is run into, louder the harder. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `bumpEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"none"` | Where it is, as it lands hard. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |

### Burns (`matter`)

What it is made of, by the chemistry of that stuff: laid in a fire it warms, catches when its stuff would, and burns while the fire keeps it hot. Says caught fire, went out and burnt away.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `substance` | `oak`, `pine`, `straw`, `paper`, `cotton`, `leather`, `petrol`, `ethanol` | `"oak"` | Each heats, catches and burns as that stuff does: straw at once, oak slowly and long. |
| `mass` | number, 0.01 to 1000 (kg) | `5` | How much of it there is to burn. |
| `size` | number, 0.05 to 20 (m) | `0.5` | How big it is across, which is how much of it the air and the heat reach. |
| `lit` | true or false | `false` | It burns from the first moment, and lights what is beside it. |
| `burnt` | `gone`, `stays` | `"gone"` | What is left once nothing of it is left to burn. |
| `catchSound` | sound | `"fire"` | As it catches. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |

### Joint (`joint`)

Holds it to another thing, or to where it is: a door on its hinge, a lamp on a cord, a plank of a bridge. It needs a body that falls.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `hinge`, `ball`, `rope`, `weld`, `slider` | `"hinge"` | A hinge turns about one line, a ball every way, a rope keeps no further than its length, a weld holds fast and a slider runs along a line. |
| `to` | a thing by id | nothing | What it is held to. Empty holds it to where it is in the world. |
| `at` | `[x, y, z]` | `[0,0,0]` | The point of it the joint is at, from its middle: the edge of a door. |
| `axis` | `x`, `y`, `z` | `"y"` | The line a hinge turns about or a slider runs along, as it is turned. |
| `lowest` | number, -180 to 180 | `0` | How far it turns or runs one way: degrees for a hinge, metres for a slider. Both 0 is no end. |
| `highest` | number, -180 to 180 | `0` | And the other way. |
| `length` | number, 0 to 100 (m) | `0` | How far a rope lets it go. 0 is as far as it starts. |
| `thickness` | number, 0 to 0.5 (m) | `0.03` | How thick the rope is drawn, from what holds it to the point it holds. 0 draws none. |
| `color` | `#rrggbb` | `"#6b5236"` | Of the rope. |
| `motor` | number, -720 to 720 | `0` | Turns a hinge by itself, degrees a second. 0 is none. |
| `strength` | number, 0 to 10000 | `200` | How hard its motor pushes. |
| `breaks` | number, 0 to 100000 | `0` | How hard a pull breaks it. 0 never. |
| `says` | text | `"broken"` | A message rules can wait for. |

### Character (`character`)

Walks, climbs steps and jumps. A player moves it, or something else does.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `control` | `player`, `none` | `"player"` | Who decides where it goes. |
| `moves` | `camera`, `world`, `side`, `turn` | `"camera"` | What the stick means. |
| `stick` | a button by name | `"move"` | The input that moves it. |
| `jump` | a button by name | `"jump"` | The input that makes it jump. |
| `speed` | number, 0 to 60 (m/s) | `6` | On flat ground. |
| `jumpHeight` | number, 0 to 50 (m) | `1.5` | 0 cannot jump. |
| `airJumps` | whole number, 0 to 10 | `0` | 1 is a double jump. |
| `gravity` | number, 0 to 5 | `1` | Against the scene's own. Higher falls faster. |
| `height` | number, 0.2 to 20 (m) | `1.8` | Of the capsule it collides as. |
| `radius` | number, 0.05 to 10 (m) | `0.35` | Half of it, from the middle out. |
| `push` | number, 0 to 50 | `2` | How hard it shoves loose things. |
| `stays` | true or false | `false` | Never steps to where there is nothing at all below, however far, and is back where it last stood if it ends up there. A pit with a floor is walked into as ever. |
| `turns` | true or false | `true` | Off keeps facing the way it was placed. |
| `faces` | `walk`, `look` | `"walk"` | Somebody who aims faces where the camera looks, and walks sideways and back. |
| `jumpSound` | sound | `"jump"` | As they leave the ground. |
| `landSound` | sound | `"none"` | As they come down, louder from higher. |
| `stepSound` | sound | `"none"` | Each time a foot comes down, walking and running. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `landEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"none"` | Under their feet as they come down. |
| `stepEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"none"` | Under their feet as they run. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |

### Held (`held`)

In somebody’s hand, on their head, their back or their belt. Give it to a thing under a person or a model with a skeleton. Its own place is measured from there, and in a hand its y goes up from the thumb, as a blade does, and its z on from the arm, as a barrel does.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `at` | `right-hand`, `left-hand`, `head`, `back`, `belt`, `joint` | `"right-hand"` | What it goes with. |
| `joint` | text | nothing | The joint’s name in the model’s own file, for a model that is nobody. |
| `arm` | `free`, `ready`, `aim` | `"free"` | How they hold it while they stand, walk and run. |
| `leans` | true or false | `false` | It goes from the hand through one place of whoever holds it, and turns about that: an oar in its rowlock, a pole on an edge. Its y then comes up from there to the hand. |
| `on` | `[x, y, z]` | `[0.6,0.6,0.4]` | Where that is, from the feet of whoever holds it: to their left, up, and ahead. |

### Fighter (`fighter`)

Somebody who fights: faces the other one, walks, steps, crouches, guards by holding back, and has moves. Needs a person or a model on the same thing.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `control` | `player`, `second`, `computer`, `nobody` | `"player"` | The inputs are move, left-punch, right-punch, left-kick and right-kick. A second player has the same with -2 after them. |
| `level` | whole number, 1 to 5 | `2` | 1 lets anybody win and 5 hardly anybody. |
| `moves` | moves | nothing | What they can do. Empty is an all-round set of twenty. |
| `health` | number, 1 to 100000 | `100` | What blows take from. |
| `power` | number, 0 to 20 | `1` | What their blows are multiplied by. |
| `speed` | number, 0 to 4 | `1` | How fast they walk. |
| `team` | text | nothing | Two of one team leave each other alone. Empty is on nobody’s side. |
| `shows` | a variable by name | nothing | A variable for a bar to follow. A match fills health1 and health2 by itself. |
| `opens` | motion | nothing | What they do while it is counted in. Empty is the engine’s own. |
| `wins` | motion | nothing | What they do once a round is theirs. Empty is the engine’s own. |
| `knockedOut` | `made`, `limp` | `"made"` | The blow that ends a round. Limp, no two of them are alike, and they lie as they landed. It is for the picture alone: where they are for the fight is the same. |
| `swingSound` | sound | `"swing"` | As one is thrown, whether or not it lands. |
| `hitSound` | sound | `"punch"` | On whoever is hit. |
| `heavySound` | sound | `"slam"` | On whoever is hit hard, or thrown. |
| `guardSound` | sound | `"guard"` | As they stop a blow. |
| `fallSound` | sound | `"thud"` | As they land on their back. |
| `jumpSound` | sound | `"jump"` | As they leave the ground. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `hitEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"sparks"` | Where it lands. |
| `guardEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"sparks"` | Where it is stopped. |
| `fallEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"dust"` | Under them. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |
| `shake` | number, 0 to 4 | `1` | How hard their blows do. 0 leaves it still. |
| `walk` | number, 0 to 20 (m/s) | `1.9` | Towards the other one, before Speed. |
| `back` | number, 0 to 20 (m/s) | `1.55` | Away, and to the side. |
| `jump` | number, 0 to 40 (m/s) | `5.4` | How hard they leave the ground. |
| `weight` | number, 0.5 to 100 (m/s²) | `15` | How fast they come down: 9.8 is the Earth. |
| `kept` | whole number, 0 to 600 (1/60 s) | `9` | For whoever cannot move yet, before it is forgotten. |
| `strings` | whole number, 0 to 600 (1/60 s) | `22` | For the next press of a string, while a move is made. |
| `apart` | whole number, 0 to 600 (1/60 s) | `14` | How far apart two of them may be, as in down, then forward. |
| `together` | whole number, 0 to 600 (1/60 s) | `4` | How far apart two buttons may be and still be pressed together. |
| `tap` | whole number, 0 to 600 (1/60 s) | `7` | A way held for no longer than this was tapped, not held. |

### Match (`match`)

Rounds between two fighters: a count, a clock, the fall, and who wins. Fills the variables health1, health2, wins1, wins2, name1, name2, combo1, combo2, round, clock and announce, for bars and words to show.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `first` | a thing by id | nothing | Who is on the left. Empty is the player. |
| `second` | a thing by id | nothing | Who is on the right. Empty is the other fighter. |
| `rounds` | whole number, 1 to 20 | `2` | As many as decide it. |
| `time` | number, 0 to 999 (s) | `60` | For a round. 0 has no end. |
| `opening` | number, 0 to 30 (s) | `2.2` | Before anybody may move. |
| `arena` | number, 0 to 500 (m) | `8` | How far from here anybody can get. 0 is as far as they like. |
| `atEnd` | `over`, `again`, `rules` | `"over"` | What happens when somebody has enough rounds. |
| `fallen` | whole number, 0 to 600 (1/60 s) | `130` | Before who won is said. |
| `result` | whole number, 0 to 600 (1/60 s) | `170` | Is said for this long before the next round. |
| `told` | whole number, 0 to 600 (1/60 s) | `70` | Stays on the screen after it ends. |
| `wordRound` | text | `"Round {n}"` | Written to announce. {n} is the round. |
| `wordFight` | text | `"Fight!"` | As the round starts. |
| `wordFall` | text | `"K.O."` | When somebody has no health left. |
| `wordTime` | text | `"Time"` | When the clock runs out. |
| `wordPerfect` | text | `"Perfect"` | When the winner lost no health. |
| `wordWins` | text | `"{name} wins"` | {name} is the winner’s. |
| `wordDraw` | text | `"Draw"` | Both fell, or the same health. |
| `wordHits` | text | `"{n} hits"` | Written to combo1 and combo2. |
| `bellSound` | sound | `"bell"` | As each round starts. |
| `endSound` | sound | `"none"` | When somebody has fallen, or the clock has run out. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |

### Vehicle (`vehicle`)

A car: four wheels on springs under a body.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `control` | `player`, `second`, `rival`, `none` | `"player"` | Who drives. A second player’s inputs are the same with -2 after them. |
| `stick` | a button by name | `"move"` | Up and down for the pedals, left and right for the wheel. |
| `brake` | a button by name | `"jump"` | The input that brakes hard. |
| `size` | `[x, y, z]`, from 0.2 (m) | `[1.8,0.8,4]` | Width, height and length of the body. Beside `car`, the car’s own. |
| `mass` | number, 50 to 50000 (kg) | `1200` | A small car is about 1200. |
| `speed` | number, 1 to 150 (m/s) | `35` | Where the engine stops pulling. |
| `power` | number, 0.1 to 10 | `1` | How hard it pulls, against an ordinary car. |
| `grip` | number, 0.1 to 3 | `1` | Below 1 the tail slides. |
| `steer` | number, 5 to 60 (°) | `32` | How far the front wheels turn. |
| `assist` | number, 0 to 1 | `0.6` | 0 leaves it to the tyres. 1 goes where it points and slides only when the handbrake says so. |
| `boost` | number, 0 to 4 | `0` | A push for a few seconds that fills again, sooner while it slides. 0 has none. |
| `boosts` | a button by name | `"fire"` | The input that uses it. |
| `skill` | number, 0 to 1 | `0.6` | How much of its tyres a rival uses, and how late it brakes. |
| `shows` | a variable by name | nothing | A variable for the screen, in kilometres an hour. |
| `boostShows` | a variable by name | nothing | A variable for a bar, from 0 to 100. |
| `wheels` | `#rrggbb` | `"#20242c"` | The colour of the tyres it draws.  |
| `engineSound` | sound | `"engine"` | Goes on while it runs, higher as it goes faster. |
| `tyreSound` | sound | `"skid"` | Goes on while it slides. |
| `boostSound` | sound | `"none"` | As the push begins. |
| `bumpSound` | sound | `"hit"` | As it runs into something, louder the faster. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `slideEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"dust"` | Behind its wheels. |
| `boostEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"fire"` | Behind it. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |

### Race (`race`)

A race along a road for every vehicle that is driven: the grid, the count, laps and places. Fills the variables lap, laps, place, racers, time, lapTime, bestLap and announce, for words to show.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `road` | a thing by id | nothing | Which one. Empty is the nearest. |
| `laps` | whole number, 1 to 100 | `3` | On a road that comes back round. Any other is driven once, from end to end. |
| `count` | number, 0 to 30 (s) | `3` | Before anybody may go. |
| `starts` | `last`, `first` | `"last"` | Where on the grid. |
| `catchUp` | number, 0 to 1 | `0.4` | Rivals go a little harder behind the player and a little easier in front. 0 is honest. |
| `atEnd` | `over`, `rules` | `"over"` | What happens once the player is over the line. |
| `wins` | whole number, 1 to 100 | `1` | The last place that counts as winning. |
| `wordGo` | text | `"Go!"` | Written to announce. |
| `wordLast` | text | `"Last lap"` | As it begins. |
| `wordBack` | text | `"Back to the road"` | After a moment away from it. |
| `wordEnd` | text | `"You came {place}"` | {place} is 1st, 2nd and so on. |
| `countSound` | sound | `"beep"` | At each number before the start. |
| `goSound` | sound | `"go"` | As the cars are let go. |
| `lapSound` | sound | `"none"` | As the player begins another. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |

### Motion (`motion`)

Moves by itself: turns, bobs, sways or goes along a path.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `spin`, `bob`, `sway`, `path` | `"spin"` | How it moves. |
| `axis` | `[x, y, z]` | `[0,1,0]` | The axis it turns or goes along. |
| `speed` | number, -10000 to 10000 | `90` | Degrees a second for turning, metres a second along a path, and rounds a minute for the others. |
| `amount` | number, 0 to 360 | `0.25` | Metres up and down, or degrees each way. |
| `points` | a list of `[x, y, z]` | `[[0,0,0],[0,0,5]]` | Where it goes, from where it was placed. |
| `ends` | `back`, `around`, `stop` | `"back"` | What it does at the last point. |
| `wait` | number, 0 to 600 (s) | `0` | At each point. |
| `running` | true or false | `true` | Off waits for a rule. |
| `sound` | sound | `"none"` | Goes on: a lift, a fan, a gate on its rail. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `soundRange` | number, 0 to 2000 (m) | `25` | How far its sound carries. 0 is everywhere. |

### Mind (`mind`)

Decides where it goes: wanders, follows, runs away or keeps watch. Walks like a character.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `wander`, `chase`, `flee`, `patrol`, `plan` | `"chase"` | What it wants. |
| `plan` | text | `"flee when hurt\nchase when sees\npatrol"` | A line each, the first that holds is what it does: chase, flee, patrol, wander, home or stand, then perhaps when sees, hurt, near, far or night, joined by and, each perhaps with not. |
| `target` | a tag | `"player"` | The tag of who it follows or fears. |
| `sight` | number, 0 to 1000 (m) | `12` | How far it notices. |
| `walls` | true or false | `true` | It must have a clear line to who it sees. |
| `findsWay` | true or false | `true` | Walks round walls and through doors to where it wants to go, over solid ground. Off walks straight at it. |
| `keep` | number, 0 to 100 (m) | `1.2` | How close it comes. |
| `speed` | number, 0 to 60 (m/s) | `3` | How fast it walks. |
| `area` | number, 0 to 1000 (m) | `8` | Of where it was placed. |
| `points` | a list of `[x, y, z]` | `[[0,0,0],[6,0,0]]` | The places it walks to in turn, from where it was placed. |
| `running` | true or false | `true` | Off waits for a rule. |
| `stepSound` | sound | `"none"` | Each time a foot comes down, walking and running. |
| `seesSound` | sound | `"none"` | The moment it sees who it looks for. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |

### Health (`health`)

A number that falls when it is hurt, and what happens when it runs out.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `amount` | number, 0.1 to 1000000 | `3` | What it starts with. |
| `hurtBy` | a tag | `"danger"` | Touching anything with this tag takes health away. |
| `damage` | number, 0 to 1000000 | `1` | How much a touch takes. |
| `safe` | number, 0 to 60 (s) | `1` | After being hurt, before it can be again. |
| `atZero` | `destroy`, `respawn`, `lose`, `falls`, `nothing` | `"destroy"` | What happens when none is left. |
| `shown` | a variable by name | nothing | A variable kept equal to it, for the screen. |
| `hurtSound` | sound | `"hit"` | Each time some is taken away. |
| `healSound` | sound | `"none"` | When some is given back. |
| `goneSound` | sound | `"none"` | When it runs out. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `hurtEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"none"` | Each time some is taken away. |
| `goneEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"smoke"` | When it runs out. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |
| `shake` | number, 0 to 4 | `0` | How hard, for whoever plays them, as they are hurt. |

### Pickup (`pickup`)

Taken by whoever touches it, and adds to a variable.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `by` | a tag | `"player"` | The tag of who can take it. |
| `adds` | a variable by name | `"score"` | The variable it changes. |
| `amount` | number | `1` | How much it adds. Below 0 takes away. |
| `back` | number, 0 to 3600 (s) | `0` | After this long. 0 never does. |
| `reach` | number, 0.05 to 50 (m) | `0.9` | How near is near enough. |
| `sound` | sound | `"coin"` | What is heard when it is taken. |
| `backSound` | sound | `"none"` | As it is there again. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `effect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"stars"` | What is seen when it is taken. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |

### Spawner (`spawner`)

Makes copies of a prefab, one after another.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `prefab` | a prefab by id | nothing | What to make. |
| `every` | number, 0.02 to 3600 (s) | `2` | Seconds from one to the next. |
| `first` | number, 0 to 3600 (s) | `0` | How long before the first. |
| `alive` | whole number, 0 to 500 | `5` | It waits while this many are left. 0 never waits. |
| `total` | whole number, 0 to 100000 | `0` | It stops after this many. 0 never stops. |
| `area` | `[x, y, z]`, from 0 (m) | `[0,0,0]` | They appear anywhere inside this box around it. |
| `running` | true or false | `true` | Off waits for a rule. |
| `sound` | sound | `"none"` | As it is made. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `effect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"none"` | Where it is made. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |

### Launcher (`launcher`)

Throws a prefab: a ball, an arrow, a bullet.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `prefab` | a prefab by id | nothing | What to throw. Empty throws a small glowing ball. |
| `control` | `player`, `near`, `none` | `"player"` | What sets it off. |
| `action` | a button by name | `"fire"` | The input that fires it. |
| `target` | a tag | `"player"` | The tag of who it fires at. |
| `range` | number, 0 to 1000 (m) | `15` | How near is near. |
| `aim` | `forward`, `camera` | `"forward"` | Which way it goes. |
| `speed` | number, 0 to 500 (m/s) | `20` | How fast it leaves. |
| `every` | number, 0.02 to 60 (s) | `0.25` | Between one and the next. |
| `from` | `[x, y, z]` (m) | `[0,0.5,0.8]` | Where it leaves, from the middle: right, up and forward. |
| `life` | number, 0.05 to 600 (s) | `4` | Before it disappears by itself. |
| `uses` | a variable by name | nothing | A variable that falls by one each time, and at 0 nothing is thrown. |
| `sound` | sound | `"laser"` | What is heard. |
| `emptySound` | sound | `"none"` | When it is fired and has nothing to throw. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `effect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"none"` | Where it leaves: a flash, smoke. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |

### Prefab (`prefab`)

A copy of a prefab. Other components here go over the ones it came with.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `prefab` | a prefab by id | nothing | Which one it is a copy of. |

### Lifetime (`life`)

Disappears by itself after a while, or when it touches something.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `seconds` | number, 0 to 100000 (s) | `5` | 0 waits for ever. |
| `touch` | true or false | `false` | Gone at the first thing it hits. |
| `sound` | sound | `"none"` | As it hits. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `effect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"sparks"` | Where it hits. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |

### Camera (`camera`)

What the player sees through.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `still`, `follow`, `orbit`, `first`, `side`, `top`, `versus` | `"follow"` | How it is held. |
| `target` | a thing by id | nothing | Who it follows. Empty is the first thing tagged player. |
| `distance` | number, 0 to 500 (m) | `8` | How far back. |
| `height` | number, -100 to 500 (m) | `4` | How far up. In first person, how high the eyes are. |
| `aside` | number, -5 to 5 (m) | `0` | Over the shoulder: how far to the right of who it follows, and the left is below 0. |
| `closest` | number, 0.5 to 100 (m) | `3.1` | How near it comes to two who stand together. It goes back as they part. |
| `eyes` | number, 0 to 50 (m) | `1.2` | How high it looks from. |
| `fov` | number, 10 to 130 (°) | `60` | A wider one shows more and looks faster. |
| `smooth` | number, 0.1 to 60 | `6` | How closely it keeps up. Higher is tighter. |
| `behind` | true or false | `false` | Stays behind it as it turns, as for a car. Off keeps looking the way the camera was placed. |
| `walls` | true or false | `true` | Comes closer where something is in the way. |
| `priority` | whole number, -100 to 100 | `0` | The highest one that is shown is the one used. |
| `focus` | `all`, `target`, `distance` | `"all"` | Depth of field: what is nearer or farther than this is blurred, as through a portrait lens. |
| `focusAt` | number, 0.1 to 1000 (m) | `10` | What is sharp. |
| `focusDepth` | number, 0.05 to 500 (m) | `4` | How deep the sharp part is. |
| `focusBlur` | number, 0 to 1 | `0.5` | How soft the rest is. |
| `motionBlur` | number, 0 to 1 | `0` | How far the picture smears as the camera moves. |
| `rush` | number, 0 to 1 | `0` | The edges of the picture streak as what it looks at goes fast. |

### Water (`water`)

A lake or a sea with waves, or a pool of oil or tar. Its height is the surface.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `liquid` | `water`, `oil`, `petrol`, `tar`, `paint`, `mud`, `milk`, `blood`, `acid`, `lava` | `"water"` | How thick it runs, what it mirrors and what it leaves on things. Its colours, clarity, foam and drying are its own until you change them. |
| `size` | number, 0 to 20000 (m) | `60` | How wide it is. 0 goes on for ever. |
| `deep` | `#rrggbb` | `"#0f3b44"` | Where it is deep. |
| `shallow` | `#rrggbb` | `"#3f8f88"` | Near the surface. |
| `caustics` | number, 0 to 4 | `0` | The bright web sunlight makes through its waves, on the floor under it. 0 is none. |
| `floor` | number, 0.1 to 30 (m) | `2` | How far under the surface the floor it lights is. |
| `waves` | number, 0 to 3 (m) | `0.25` | How high they are. |
| `chop` | number, 0 to 3 | `1` | How rough its surface is, against what its wind makes: 0 a mirror whatever the wind, 1 as the wind makes it, 2 a sea in a gale. |
| `clarity` | number, 0 to 1 | `0.25` | How far into it is seen, looking straight down: 0 a sea that hides its floor, 1 clear as glass. |
| `shallows` | number, 0 to 50 (m) | `0.15` | How deep it has to be to have all of its colour. It is clearer where it is shallower: 2 shows the floor a long way out. |
| `murk` | number, 0 to 3 | `0.06` | How thick it is with your head in it: 0.03 is a clear sea, 0.3 a pond where a hand is lost at arm’s length. 0 is as clear as air. |
| `dims` | number, 0 to 1 | `0.04` | How fast the light goes as you go down: 0 not at all, 0.1 is night at thirty metres. |
| `reach` | number, 0 to 1000 (m) | `0` | How far under the surface it ends, for a dry room under a lake. 0 goes all the way. |
| `mirror` | number, 0 to 1 | `0` | How much it mirrors at every angle: 0 as water does, more at a low angle than looking down; 1 a mirror, for a still pool. |
| `edgeFoam` | number, 0 to 2 | `1` | Where its waves run onto things: 0 none, 1 as the waves make it, so hardly any in a still pond, 2 twice that. |
| `wets` | number, 0 to 1 | `1` | How dark and shiny a wall, a hull or a shore is just above it: 0 leaves things dry. |
| `stain` | number, 0 to 1 | `0` | How much of itself it leaves on what it has touched, where water only darkens it: 1 covers it, as paint does. |
| `stainColor` | `#rrggbb` | `"#3f8f88"` | For water with a dye in it, or a paint that dries another colour. Oil, tar and the rest leave their own until you choose one. |
| `dries` | number, 0 to 3600 (s) | `10` | How long what its waves have left stays dark: a wall between two of them, a pool’s sides as it is drained. |
| `swim` | true or false | `true` | Loose things float, and a character is slowed and held up. |
| `sound` | sound | `"none"` | Goes on: waves, a stream, rain on a lake. |
| `splashSound` | sound | `"splash"` | As somebody or something falls into it. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `soundRange` | number, 0 to 2000 (m) | `40` | How far its sound carries. 0 is everywhere. |
| `splashEffect` | `none`, `sparks`, `flash`, `smoke`, `dust`, `fire`, `splash`, `stars`, `magic`, `confetti`, `bubbles`, `leaves` | `"splash"` | Where something falls into it. |
| `effectColor` | `#rrggbb` | `"#ffffff"` | Of its effects. White leaves them as they are. |

### Ground (`terrain`)

Hills to walk on, made from a number.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `size` | number, 10 to 2000 (m) | `120` | How wide it is. |
| `height` | number, 0 to 300 (m) | `8` | From the lowest to the highest. |
| `hills` | number, 4 to 500 (m) | `35` | From one hill to the next. |
| `flat` | number, 0 to 500 (m) | `12` | Level this far from the middle, for a place to start. |
| `seed` | whole number, 0 to 999999 | `1` | Another number makes other hills. |
| `low` | `#rrggbb` | `"#5d7f45"` | Of the valleys. |
| `high` | `#rrggbb` | `"#8d8a78"` | Of the tops. |
| `steep` | `#rrggbb` | `"#6f675c"` | Where it is too steep to grow. |
| `pattern` | `none`, `planks`, `wood`, `bricks`, `cobbles`, `tiles`, `concrete`, `plaster`, `asphalt`, `plates`, `corrugated`, `grass`, `dirt`, `sand`, `rock`, `cloth`, `check`, `rooftiles`, `windows`, `blocks`, `gravel`, `snow`, `marble`, `leather`, `rust`, `knit`, `rib`, `cables`, `twill` | `"grass"` | What it looks like from near. |

### Road (`road`)

A road through points. The ground under it is made level, it leans into its bends, and nothing grows on it. Races are run along it.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `points` | a list of `[x, y, z]` | `[[0,0,0],[0,0,60],[14,1,96],[52,3,102],[74,3,74],[60,2,44],[72,1,12],[66,0,-30],[30,0,-44],[6,0,-30]]` | Places it goes through, from where it stands. A dozen make a circuit. |
| `loop` | true or false | `false` | The last place is joined to the first. |
| `width` | number, 1 to 80 (m) | `9` | Of what is driven on. A lane is about 3.5. |
| `bank` | number, 0 to 2 | `0.4` | How far it leans into a bend. 0 is flat, and 1 is a race track. |
| `marks` | `none`, `dashes`, `middle`, `lanes` | `"dashes"` | What is painted on it. |
| `start` | true or false | `false` | Squares across its beginning. |
| `edge` | `none`, `kerbs`, `pavement` | `"kerbs"` | What its edges are. |
| `kerbColor` | `#rrggbb` | `"#c8343a"` | Beside the white. |
| `barriers` | `none`, `rails`, `walls` | `"none"` | What keeps a car on it. |
| `lamps` | number, 0 to 500 (m) | `0` | Metres from one to the next, lit at night. 0 has none. |
| `lampColor` | `#rrggbb` | `"#ffc98a"` | Of their light. |
| `grip` | number, 0 to 3 | `1` | Below 1 it is wet, and below 0.4 it is ice. |
| `color` | `#rrggbb` | `"#4a4b50"` | Of its surface. |
| `pattern` | `none`, `planks`, `wood`, `bricks`, `cobbles`, `tiles`, `concrete`, `plaster`, `asphalt`, `plates`, `corrugated`, `grass`, `dirt`, `sand`, `rock`, `cloth`, `check`, `rooftiles`, `windows`, `blocks`, `gravel`, `snow`, `marble`, `leather`, `rust`, `knit`, `rib`, `cables`, `twill` | `"asphalt"` | What it is made of. |

### Street (`buildings`)

Buildings along a road, both sides of it, with windows that are lit at night. Solid.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `road` | a thing by id | nothing | Which one. Empty is the nearest. |
| `style` | `city`, `town`, `works` | `"city"` | How large they are and how close together. |
| `height` | number, 3 to 400 (m) | `24` | Of an ordinary one. They differ. |
| `back` | number, 0 to 200 (m) | `1` | From the pavement, or the edge of the road, to their fronts. |
| `rows` | whole number, 1 to 5 | `2` | One behind another, each taller than the last. |
| `lit` | number, 0 to 5 | `1` | How bright they are after dark. |
| `seed` | whole number, 0 to 999999 | `1` | Another number makes another street. |

### Scatter (`scatter`)

Many copies strewn over the ground: grass, trees, stones.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `grass`, `trees`, `pines`, `stones`, `flowers` | `"grass"` | What to strew. |
| `count` | whole number, 1 to 100000 | `2000` | Grass takes thousands, trees take dozens. |
| `area` | number, 1 to 2000 (m) | `40` | How wide the area is, around it. |
| `clear` | number, 0 to 1000 (m) | `0` | Nothing grows this near the middle. |
| `size` | number, 0.1 to 20 | `1` | Against the usual for the kind. |
| `color` | `#rrggbb` | `"#ffffff"` | Multiplied into its colours. White leaves them alone. |
| `solid` | true or false | `true` | Trees and stones stop who walks into them. |
| `seed` | whole number, 0 to 999999 | `1` | Another number strews them another way. |
| `sound` | sound | `"none"` | Goes on: birds in the trees, crickets in the grass. |
| `loud` | number, 0 to 3 | `1` | Of its sounds. 0 is silent. |
| `soundRange` | number, 0 to 2000 (m) | `60` | How far its sound carries. 0 is everywhere. |

### Timeline player (`timeline`)

Plays a timeline: a door, a cutscene, a lift.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `timeline` | a timeline by id | nothing | Which one. |
| `playing` | true or false | `true` | Off waits for a rule. |
<!-- end generated -->

## Rules

A rule is `{ "when": {...}, "if": [...], "do": [...], "once": false }`. Each part has a `type` and
the fields of that type. Where a field names a thing, `self` is the thing the rule belongs to and
`other` is whoever set it off.

### When

<!-- generated game-when -->
| Type | What it is | Fields |
|---|---|---|
| `start` | The scene starts. Once, before the first step. | none |
| `touch` | Something touches it. The moment two things meet. | `who`, `by` |
| `leave` | Something leaves it. The moment they part. | `who`, `by` |
| `press` | A button is pressed. A key, a pad button or a button on the screen. | `action` |
| `near` | A button is pressed near it. For doors, people and switches. | `who`, `action`, `by`, `reach`, `hint` |
| `click` | It is clicked or tapped. With the mouse, or a finger. | `who` |
| `every` | Every few seconds. Again and again. | `seconds` |
| `after` | After a while. Once, counted from the start of the scene. | `seconds` |
| `variable` | A variable reaches a value. The moment it becomes true. | `variable`, `is`, `value` |
| `none` | None are left. The moment the last thing with a tag is gone. | `tag` |
| `hurt` | It is hurt. Each time its health falls. | `who` |
| `beaten` | Its health runs out. Whatever it does then, go or come back. The other is who did it. | `who` |
| `join` | Somebody joins. In a game played by several. The other is their player. | none |
| `quit` | Somebody leaves. In a game played by several. The other is who was their player. | none |
| `fight` | Something in a fight. A blow, a guard, a fall, a round: heard from a fighter. | `who`, `what` |
| `race` | Something in a race. Heard from whoever is in it. | `who`, `what` |
| `gone` | It is gone. When it is destroyed, taken or runs out of health. | `who` |
| `message` | A message is sent. From a rule, a button on the screen, a timeline or a script. | `message` |
| `ended` | A timeline ends. When it reaches its last moment. | `timeline` |
<!-- end generated -->

### If

Every one has to be true. `"not": true` on one turns it round.

<!-- generated game-if -->
| Type | What it is | Fields |
|---|---|---|
| `variable` | A variable. Compares a variable with a value. | `variable`, `is`, `value` |
| `count` | How many there are. Counts the things with a tag. | `tag`, `is`, `value` |
| `distance` | How far apart. Measures between two things. | `a`, `b`, `metres` |
| `held` | A button is held. True while it is down. | `action` |
| `shown` | It is there. Not gone and not hidden. | `who` |
| `chance` | By chance. The same for everybody who plays the same way. | `percent` |
| `hour` | The time of day. With a real sky. From 20 to 6 is the night. | `from`, `to` |
<!-- end generated -->

### Do

In order, each once the one before it is done.

<!-- generated game-do -->
| Type | What it is | Fields |
|---|---|---|
| `set` | Set a variable. Puts a value in a variable. | `variable`, `value` |
| `add` | Add to a variable. Below 0 takes away. | `variable`, `amount` |
| `destroy` | Remove it. It is gone for good, and everything that hangs from it. | `who` |
| `make` | Make a copy. Makes a prefab somewhere. | `prefab`, `at`, `offset` |
| `move` | Put it somewhere. At once, with no travelling. | `who`, `to`, `place` |
| `home` | Make this where it comes back to. A checkpoint: after a fall, or when its health runs out, it starts from here. | `who`, `at` |
| `glide` | Move it smoothly. For doors and lifts. | `who`, `by`, `seconds` |
| `push` | Push it. Loose things and characters. | `who`, `speed` |
| `show` | Show or hide it. A hidden thing is not solid either. | `who`, `how` |
| `change` | Change a setting. Any setting of any component, such as light.strength or motion.running. | `who`, `property`, `value` |
| `tag` | Change a tag. Tags decide who a rule is about. | `who`, `tag`, `how` |
| `damage` | Hurt or heal it. Below 0 heals. | `who`, `amount` |
| `sound` | Play a sound. Once, from where the rule is. | `file`, `built`, `volume`, `pitch`, `alone` |
| `music` | Change the music. For the rest of the scene, or until it is changed again. | `music`, `volume`, `seconds` |
| `burst` | Burst of particles. A puff, sparks or confetti, once. | `kind`, `at`, `amount`, `color` |
| `play` | Play a timeline. A cutscene, a door or a lift. | `timeline`, `how` |
| `camera` | Change the camera. Until another one is chosen. | `camera` |
| `shake` | Shake the camera. For a hit or an explosion. | `strength`, `seconds` |
| `rumble` | Rumble. The pad shakes in the hands of whoever plays, or the phone does: a hit, a landing, an engine. | `strong`, `weak`, `seconds` |
| `slow` | Slow time down. For a moment worth seeing: a last blow, a near miss. | `speed`, `seconds` |
| `replay` | Show the last seconds again. A goal, a knockout, a near miss: what was on the screen, shown again. The game waits for it and goes on from where it was, and what follows it in the rule is seen after it. Any button skips it. Where several play nobody is made to wait, so it is not shown. | `seconds`, `speed`, `way`, `camera` |
| `world` | Change the world. The hour, the haze, the weather, the brightness. | `property`, `value`, `seconds` |
| `look` | Change the look. The sky, the light, the air and the picture, all together. | `look`, `seconds` |
| `say` | Say something. Words at the bottom of the screen, as in a story. | `text`, `who`, `seconds` |
| `screen` | Show or hide on the screen. One of the game’s screens, or words, a bar, a button or a picture of this scene. | `item`, `how` |
| `wait` | Wait. What follows it happens later. | `seconds` |
| `send` | Send a message. Every rule and script waiting for it hears it. | `message` |
| `stages` | Let them choose a stage. The screen with every scene that can be chosen. Where several play, whoever runs the room chooses. | none |
| `scene` | Go to a scene. Variables are kept. | `scene`, `reset` |
| `win` | Win. Stops the game and says so. | `text`, `next`, `sound` |
| `lose` | Lose. Stops the game and says so. | `text`, `sound` |
| `save` | Save. Keeps the saved variables for the next time: on the device, and on DriftEngine Studio on the account of whoever is signed in. | none |
<!-- end generated -->

## On the screen

In `hud` of a scene, by a name of your own: what is read at a glance. A page lays it over the picture, or the engine draws
it into the picture where `hud` in the game's settings is `engine`.

<!-- generated game-screen -->
### Words (`text`)

A line or a paragraph. {score} is replaced by a variable.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `text` | text | `"Score {score}"` | What it says. |
| `size` | number, 6 to 300 (pt) | `24` | In points. |
| `color` | `#rrggbb` | `"#ffffff"` | Of the words. |
| `face` | `plain`, `round`, `narrow`, `typed`, `book`, `own` | `"plain"` | The kind of letters. |
| `font` | a path under `assets/` | nothing | A font file of the game: TTF, OTF, WOFF or WOFF2. |
| `bold` | true or false | `true` | Thicker letters. |
| `panel` | true or false | `false` | A dark plate behind it. |
| `at` | `top-left`, `top`, `top-right`, `left`, `middle`, `right`, `bottom-left`, `bottom`, `bottom-right` | `"top-left"` | The part of the screen it is held to. |
| `x` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `y` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `shown` | true or false | `true` | Off waits for a rule to show it. |

### Bar (`bar`)

A bar as long as a variable, such as health.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `value` | a variable by name | `"health"` | The variable it follows. |
| `most` | number, from 0.0001 | `3` | The value that fills it. |
| `width` | whole number, 10 to 2000 (px) | `220` | Of the whole bar. |
| `height` | whole number, 2 to 200 (px) | `16` | Of the bar. |
| `color` | `#rrggbb` | `"#e5484d"` | Of the full part. |
| `label` | text | nothing | Words beside it. |
| `flip` | true or false | `false` | It empties towards the right, as the one of whoever stands there. |
| `trail` | true or false | `false` | What was just lost stays white for a moment. |
| `at` | `top-left`, `top`, `top-right`, `left`, `middle`, `right`, `bottom-left`, `bottom`, `bottom-right` | `"top-left"` | The part of the screen it is held to. |
| `x` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `y` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `shown` | true or false | `true` | Off waits for a rule to show it. |

### Counter (`counter`)

A picture or a sign, and a number beside it.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `value` | a variable by name | `"score"` | The variable it follows. |
| `icon` | a path under `assets/` | nothing | Drawn beside the number. |
| `sign` | text | `"★"` | Drawn where there is no picture. |
| `size` | number, 6 to 300 (pt) | `28` | In points. |
| `color` | `#rrggbb` | `"#ffffff"` | Of the number. |
| `face` | `plain`, `round`, `narrow`, `typed`, `book`, `own` | `"plain"` | The kind of letters. |
| `font` | a path under `assets/` | nothing | A font file of the game: TTF, OTF, WOFF or WOFF2. |
| `at` | `top-left`, `top`, `top-right`, `left`, `middle`, `right`, `bottom-left`, `bottom`, `bottom-right` | `"top-right"` | The part of the screen it is held to. |
| `x` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `y` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `shown` | true or false | `true` | Off waits for a rule to show it. |

### Button (`button`)

Something to press, with a mouse or a finger.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `text` | text | `"Play"` | What it says. |
| `message` | text | `"play"` | The message a rule can wait for. |
| `action` | a button by name | nothing | Or an input it stands for, such as jump. |
| `size` | number, 6 to 200 (pt) | `20` | In points. |
| `color` | `#rrggbb` | `"#f5a524"` | Of the button. |
| `face` | `plain`, `round`, `narrow`, `typed`, `book`, `own` | `"plain"` | The kind of letters. |
| `font` | a path under `assets/` | nothing | A font file of the game: TTF, OTF, WOFF or WOFF2. |
| `at` | `top-left`, `top`, `top-right`, `left`, `middle`, `right`, `bottom-left`, `bottom`, `bottom-right` | `"bottom"` | The part of the screen it is held to. |
| `x` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `y` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `shown` | true or false | `true` | Off waits for a rule to show it. |

### Picture (`picture`)

A picture held to the screen.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `file` | a path under `assets/` | nothing | What to show. |
| `width` | whole number, 1 to 4000 (px) | `160` | On the screen. The height follows. |
| `opacity` | number, 0 to 1 | `1` | Below 1 it can be seen through. |
| `at` | `top-left`, `top`, `top-right`, `left`, `middle`, `right`, `bottom-left`, `bottom`, `bottom-right` | `"middle"` | The part of the screen it is held to. |
| `x` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `y` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `shown` | true or false | `true` | Off waits for a rule to show it. |

### Players (`players`)

Who plays, with a variable beside each, for a game played online.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `value` | a variable by name | `"score"` | The variable beside each name. |
| `least` | true or false | `false` | For a game won by the fewest, as in golf. |
| `title` | text | nothing | Words over the list. |
| `size` | number, 6 to 200 (pt) | `16` | In points. |
| `color` | `#rrggbb` | `"#ffffff"` | Of the letters. |
| `face` | `plain`, `round`, `narrow`, `typed`, `book`, `own` | `"plain"` | The kind of letters. |
| `font` | a path under `assets/` | nothing | A font file of the game: TTF, OTF, WOFF or WOFF2. |
| `panel` | true or false | `true` | A dark plate behind it. |
| `at` | `top-left`, `top`, `top-right`, `left`, `middle`, `right`, `bottom-left`, `bottom`, `bottom-right` | `"top-right"` | The part of the screen it is held to. |
| `x` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `y` | whole number, -4000 to 4000 (px) | `24` | From that edge. |
| `shown` | true or false | `true` | Off waits for a rule to show it. |

### Crosshair (`cross`)

A mark in the middle, for aiming.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `kind` | `dot`, `cross`, `ring` | `"dot"` | What it looks like. |
| `size` | whole number, 2 to 200 (px) | `8` | Across. |
| `color` | `#rrggbb` | `"#ffffff"` | Of the mark. |
| `shown` | true or false | `true` | Off waits for a rule to show it. |
<!-- end generated -->

## Screens of its own

In `screens/<id>.json`: a `name`, a `root` with everything on it, and how it is shown. A
[screen](../studio/screens.md) is drawn by the engine, in the game's own picture.

<!-- generated game-shows -->
| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `holds` | true or false | `false` | The game waits while it is up, and the keys, the pointer and a controller are its own: a menu, a shop. Off, the game goes on under it: the score, the health. |
| `back` | true or false | `true` | Or the button a controller goes back with. |
| `shown` | true or false | `false` | When a scene begins. Off waits for a rule or a script to show it. |
| `scene` | a scene by id | nothing | Left empty, in every scene. |
| `scales` | `some`, `all`, `none` | `"some"` | Its sizes are for a screen of 1280 by 720. Whatever is said here, what would not fit is drawn smaller until it does. |
| `under` | true or false | `true` | Where the game has a shader over the whole picture, it is part of what that shader changes. Off keeps it clean over it. |
<!-- end generated -->

### Parts

Each has a `type`. A column, a row, a panel, a list and a button hold others in `children`. `if` is a list of
what a rule can ask: a part that is pressed can be pressed only while it all holds, and any other is there
only while it does. `do` is a list of what a rule can do, for a button, a switch and a slider.

<!-- generated game-parts -->
### Column (`column`)

What is in it goes down, one under another.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `width` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as high as what is in it, or all there is. |
| `gap` | number, 0 to 2000 (px) | the theme’s `gap` | From one to the next. |
| `padding` | number, 0 to 2000 (px) | `0` | From its edge to what is in it. |
| `align` | `start`, `center`, `end`, `stretch` | `"start"` | Where what is in it stands across the way they go: in a column, left and right. |
| `justify` | `start`, `center`, `end`, `between` | `"start"` | Where what is in it stands along the way they go: in a column, up and down. |

### Row (`row`)

What is in it goes across, one beside another.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `width` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as high as what is in it, or all there is. |
| `gap` | number, 0 to 2000 (px) | the theme’s `gap` | From one to the next. |
| `padding` | number, 0 to 2000 (px) | `0` | From its edge to what is in it. |
| `align` | `start`, `center`, `end`, `stretch` | `"center"` | Where what is in it stands across the way they go: in a column, left and right. |
| `justify` | `start`, `center`, `end`, `between` | `"start"` | Where what is in it stands along the way they go: in a column, up and down. |

### Panel (`panel`)

A plate with things on it. One that grows both ways with a low opacity is the shade behind a menu.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `way` | `down`, `across` | `"down"` | Which way what is in it goes. |
| `width` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as high as what is in it, or all there is. |
| `gap` | number, 0 to 2000 (px) | the theme’s `gap` | From one to the next. |
| `padding` | number, 0 to 2000 (px) | the theme’s `padding` | From its edge to what is in it. |
| `align` | `start`, `center`, `end`, `stretch` | `"stretch"` | Where what is in it stands across the way they go: in a column, left and right. |
| `justify` | `start`, `center`, `end`, `between` | `"start"` | Where what is in it stands along the way they go: in a column, up and down. |
| `color` | `#rrggbb` | the theme’s `plate` | Of the plate. |
| `opacity` | number, 0 to 1 | the theme’s `plateOpacity` | Below 1 what is behind it is seen. |
| `radius` | number, 0 to 400 (px) | the theme’s `radius` | How round. |
| `line` | `#rrggbb` | the theme’s `line` | Round it. |
| `lineWidth` | number, 0 to 40 (px) | the theme’s `lineWidth` | 0 draws none. |
| `lifted` | true or false | `true` | A soft shadow under it. |
| `picture` | a path under `assets/` | nothing | Fills it, behind what is on it. |

### Words (`text`)

A line or a paragraph. {score} is a variable, {jump} the key of an input, and on a thing in the world {health.left} is what that thing has.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `text` | text | `"Words"` | What it says. |
| `style` | `text`, `title`, `small` | `"text"` | Its size and its weight, from the theme. |
| `size` | number, 6 to 400 (pt) | nothing | Left out, as large as its style is. |
| `bold` | true or false | `false` | Thicker letters. A title is already. |
| `color` | `#rrggbb` | the theme’s `ink` | Of the words. |
| `align` | `left`, `middle`, `right` | `"left"` | Which side they keep to. What is read from the right starts at the right. |
| `width` | a number of pixels, `fit` or `grow` | `"fit"` | A number or all there is, and it is broken into lines there. As wide as it is, it stays on one. |
| `edge` | `auto`, `soft`, `none` | `"auto"` | A soft shadow, so that it can be read over the game. |

### Picture (`picture`)

A picture of the game. Say one side, and the other follows.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `file` | a path under `assets/` | nothing | What to show. |
| `width` | a number of pixels, `fit` or `grow` | `160` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as high as what is in it, or all there is. |
| `radius` | number, 0 to 2000 (px) | `0` | How round. |
| `opacity` | number, 0 to 1 | `1` | Below 1 it can be seen through. |
| `color` | `#rrggbb` | `"#ffffff"` | White leaves it as it is. |

### Button (`button`)

Something to press, and what comes of it. Words of its own, or whatever is in it.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `text` | text | `"Press"` | What it says. {score} is replaced by a variable. |
| `look` | `main`, `plain`, `quiet` | `"plain"` | One main button on a screen says what to do next. |
| `picture` | a path under `assets/` | nothing | Before the words. |
| `color` | `#rrggbb` | nothing | Of the button. Left out, its look says. |
| `width` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as high as what is in it, or all there is. |
| `padding` | number, 0 to 400 (px) | `12` | From its edge to its words, and twice as much at the sides. |
| `way` | `down`, `across` | `"across"` | Which way what is in it goes. |
| `sound` | sound | `"click"` | As it is pressed, by whoever presses it. |
| `otherwise` | `grey`, `hide` | `"grey"` | Where something it asks for does not hold. |

### Bar (`bar`)

As full as a variable, such as health. On a thing in the world health.left is what that thing has left, full at health.amount.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `value` | a variable by name | `"health"` | The variable it follows. |
| `most` | a number, text, true or false | `3` | The value that fills it, or the variable that holds it. |
| `width` | a number of pixels, `fit` or `grow` | `220` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `14` | A number of pixels, as high as what is in it, or all there is. |
| `color` | `#rrggbb` | the theme’s `accent` | Of the full part. |
| `back` | `#rrggbb` | the theme’s `button` | Of the empty part. |
| `flip` | true or false | `false` | It empties towards the right. |
| `trail` | true or false | `false` | What was just lost stays white for a moment. |

### Switch (`toggle`)

Turns a variable on and off: sound, hints, night.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `text` | text | `"Sound"` | Before the switch. |
| `variable` | a variable by name | nothing | The variable it turns on and off. |
| `width` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `"fit"` | A number of pixels, as high as what is in it, or all there is. |
| `color` | `#rrggbb` | the theme’s `accent` | While it is on. |
| `sound` | sound | `"click"` | As it is pressed, by whoever presses it. |
| `otherwise` | `grey`, `hide` | `"grey"` | Where something it asks for does not hold. |

### Slider (`slider`)

Sets a variable between two numbers.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `variable` | a variable by name | nothing | The variable it sets. |
| `from` | number | `0` | Its value at the left. |
| `to` | number | `1` | Its value at the right. |
| `step` | number, from 0 | `0.05` | What an arrow moves it by. 0 lets a pointer stop anywhere. |
| `width` | a number of pixels, `fit` or `grow` | `220` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `24` | A number of pixels, as high as what is in it, or all there is. |
| `color` | `#rrggbb` | the theme’s `accent` | Of the part that is set. |
| `sound` | sound | `"none"` | As it is pressed, by whoever presses it. |
| `otherwise` | `grey`, `hide` | `"grey"` | Where something it asks for does not hold. |

### List (`list`)

Keeps its size, and what does not fit in it is scrolled to: with a wheel, a finger, or by going through it with the keys.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `way` | `down`, `across` | `"down"` | Which way what is in it goes. |
| `width` | a number of pixels, `fit` or `grow` | `"grow"` | A number of pixels, as wide as what is in it, or all there is. |
| `height` | a number of pixels, `fit` or `grow` | `240` | A number of pixels, as high as what is in it, or all there is. |
| `gap` | number, 0 to 2000 (px) | the theme’s `gap` | From one to the next. |
| `padding` | number, 0 to 2000 (px) | `0` | From its edge to what is in it. |
| `align` | `start`, `center`, `end`, `stretch` | `"stretch"` | Where what is in it stands across the way they go: in a column, left and right. |

### Space (`spacer`)

Nothing, as large as it is told: pushes what is round it apart.

| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `size` | a number of pixels, `fit` or `grow` | `"grow"` | A number of pixels, or all that is left. |
<!-- end generated -->

### The theme

In `theme` of `game.json` for every screen, and in `theme` of one screen for that one.

<!-- generated game-theme -->
| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `ink` | `#rrggbb` | `"#ffffff"` | The colour of what is written. |
| `accent` | `#rrggbb` | `"#f5a524"` | Main buttons, the full part of a bar, a switch that is on. |
| `onAccent` | `#rrggbb` | `"#14110a"` | What is written on a main button. |
| `plate` | `#rrggbb` | `"#10131a"` | Behind what is on a panel. |
| `plateOpacity` | number, 0 to 1 | `0.94` | Below 1 the game is seen through them. |
| `button` | `#rrggbb` | `"#2a2f3b"` | Those that are not the main one, and the empty part of a bar. |
| `line` | `#rrggbb` | `"#3c4250"` | Round panels and buttons. |
| `lineWidth` | number, 0 to 12 (px) | `1` | 0 draws none. |
| `radius` | number, 0 to 200 (px) | `12` | How round. 0 is square. |
| `gap` | number, 0 to 400 (px) | `10` | In a column or a row. |
| `padding` | number, 0 to 400 (px) | `20` | From its edge to what is in it. |
| `text` | number, 6 to 200 (pt) | `18` | How large they are. |
| `title` | number, 6 to 300 (pt) | `38` | How large they are. |
| `small` | number, 6 to 200 (pt) | `14` | How large they are. |
| `face` | `plain`, `round`, `narrow`, `typed`, `book`, `own` | `"plain"` | The kind of letters. |
| `font` | a path under `assets/` | nothing | A font file of the game: TTF, OTF, WOFF or WOFF2. |
| `hovered` | number, -1 to 1 | `0.1` | How much lighter a button is. Below 0 is darker. |
| `pressed` | number, -1 to 1 | `-0.16` | How much lighter a button is. Below 0 is darker. |
| `focus` | `#rrggbb` | `"#ffffff"` | The line that says where a press will go. |
| `focusWidth` | number, 0 to 12 (px) | `3` | 0 draws none, and then nobody with a controller knows where they are. |
| `disabled` | number, 0 to 1 | `0.4` | How much of it is seen. |
<!-- end generated -->

## The world

In `world` of a scene.

<!-- generated game-world -->
| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `sky` | `day`, `plain`, `picture` | `"day"` | A real sky lights the scene by the hour. Plain colours stay as they are. |
| `hour` | number, 0 to 24 | `15` | The time of day, from 0 to 24. |
| `dayLength` | number, 0 to 86400 (s) | `0` | Seconds for the sun to go round. 0 stops the clock. |
| `north` | number, -180 to 180 (°) | `0` | Turns the path of the sun. |
| `clouds` | number, 0 to 1 | `0.35` | How much of the sky they cover. |
| `stars` | number, 0 to 5 | `1` | How many are seen at night: 1 is a clear sky far from any town, 0 is none. |
| `starLight` | number, 0 to 4 | `1` | Of the stars alone, and not of the moon. |
| `starTwinkle` | number, 0 to 1 | `0.5` | At 0 they stand still, and at 1 each goes out and comes back. |
| `milkyWay` | number, 0 to 2 | `0` | How much of its band is seen: 1 is a night in a desert. |
| `skyPicture` | a path under `assets/` | nothing | The whole sky in one picture, twice as wide as it is high. An .hdr file lights the scene as well as it was. |
| `skyStrength` | number, 0.05 to 10 | `1` | Of the picture, and of the light it gives. |
| `skySun` | true or false | `true` | The sun shines from where the picture is brightest. |
| `top` | `#rrggbb` | `"#5b8fd9"` | The colour straight up. |
| `horizon` | `#rrggbb` | `"#c5d8ee"` | The colour far away, and of the haze. |
| `sun` | number, 0 to 5 | `1` | How strong the sun and the moon are. |
| `sunAt` | `[x, y, z]` | `[0.4,0.8,0.45]` | The direction the light comes from. |
| `sunColor` | `#rrggbb` | `"#fff1dc"` | The colour of the light. |
| `ambient` | number, 0 to 5 | `1` | How bright the shade is. |
| `shadows` | number, 5 to 400 (m) | `45` | How far from the camera the sun casts shadows. Less is sharper. |
| `bakedLight` | a path under `assets/` | nothing | Worked out once and kept in a file: soft shade in corners, and light that goes round them. It costs a game less than lamps do. Whatever moves is lit as ever, and so is a still thing that was changed since. |
| `bakeTexels` | number, 0.5 to 64 (/m) | `8` | Points of light to a metre: 4 for a landscape, 16 for a room. |
| `bakeSun` | true or false | `true` | Light that fell on something and goes on from there. The sun itself stays, with its moving shadows. |
| `bakeSky` | true or false | `true` | Not for a scene whose hour goes by: its sky changes and this would not. |
| `fog` | number, 0 to 1 | `0.15` | How soon the distance fades. |
| `weather` | `clear`, `rain`, `storm`, `snow`, `hail` | `"clear"` | What falls from the sky. Nothing of it falls under a roof. |
| `fall` | number, 0 to 1 | `0.7` | How hard it falls: a drizzle at 0.2, a cloudburst at 1. |
| `fallSize` | number, 0.3 to 4 | `1` | Of the drops, the flakes or the stones. 1 is as they are. |
| `fallSpeed` | number, 0.2 to 3 | `1` | It comes down. 1 is as it does. |
| `splashes` | number, 0 to 1 | `1` | Where it lands, 0 for none. |
| `puddles` | number, 0 to 1 | `0.5` | How much of what is level is under water once it is wet. |
| `gathers` | number, 0 to 1 | `0.85` | How much of the ground it covers in the end. |
| `snowGround` | number, 0 to 1 | `0` | How much of it there is on the ground whatever the weather, as on a clear winter day. |
| `weatherTurns` | number, 0 to 600 (s) | `20` | How long the ground takes to get wet when a rule changes the weather. What falls begins sooner, and drying and thawing take three times as long. |
| `thickness` | number, 0 to 1 | `0` | Haze that the sun and the lamps are seen in: beams through a window, a glow round a lantern. |
| `thicknessGlow` | number, -0.9 to 0.9 | `0.6` | 0 glows alike all round, and near 1 only where you look into the light. |
| `lightning` | number, 0 to 30 | `4` | Strikes a minute, somewhere round whoever looks, each with its thunder. |
| `wind` | number, 0 to 3 | `0.4` | How hard it blows through grass, smoke and waves. |
| `carried` | `none`, `dust`, `sand`, `leaves`, `ash`, `snow` | `"none"` | What it blows past whoever looks, more of it the harder it blows. |
| `weatherSound` | sound | `"rain"` | Goes on while it falls, and as loud as it falls hard. Snow is silent unless another sound is chosen. |
| `windSound` | sound | `"none"` | Goes on, louder the harder it blows. |
| `thunderSound` | sound | `"thunder"` | Heard after each strike, as long after as it is far. |
| `airVolume` | number, 0 to 1 | `0.4` | Of the weather and the wind. |
| `music` | music | `"none"` | Goes round for as long as the scene lasts. |
| `musicIntro` | music | `"none"` | Played once as the scene begins, and the music follows without a gap. |
| `musicVolume` | number, 0 to 1 | `0.5` | 0 is silent. |
| `musicFade` | number, 0 to 30 (s) | `1.5` | From the music before it and to the one after. The same music in the next scene goes on as it is. |
| `musicLoops` | true or false | `true` | Off plays it once. |
| `musicFrom` | number, 0 to 3600 (s) | `0` | Where in the piece each round after the first begins, so that an opening is heard once. |
| `musicTo` | number, 0 to 3600 (s) | `0` | Where a round ends. 0 is the end of the piece. |
| `exposure` | number, 0.1 to 5 | `1` | Of the whole picture. |
| `bloom` | number, 0 to 2 | `0.25` | How far bright things spill over. |
| `glowFrom` | number, 0.1 to 6 | `1` | How bright a thing has to be before it spills over: 1 is brighter than white paint in this light, less takes in paint as well. |
| `vignette` | number, 0 to 1 | `0.15` | How dark the edges are. |
| `saturation` | number, 0 to 2 | `1` | 0 is black and white. |
| `contrast` | number, 0.5 to 1.8 | `1` | How far the light and the dark are apart. |
| `warmth` | number, -1 to 1 | `0` | Blue below 0, amber above. |
| `tint` | number, -1 to 1 | `0` | Green below 0, pink above. |
| `adapt` | number, 0 to 1 | `0` | A dark place opens up after a moment, and a bright one dims. |
| `evenness` | number, 0 to 1 | `0` | Lifts what is in the shade and holds what is in the sun, each where it is. About 0.5 is a photograph. |
| `grain` | number, 0 to 1 | `0` | The speckle of film. |
| `fringe` | number, 0 to 1 | `0` | Edges part into colours toward the corners, as through a cheap lens. |
| `stage` | true or false | `false` | Where two scenes or more can be, a screen asks which one before the game begins. |
| `stagePicture` | a path under `assets/` | nothing | What stands for it on that screen. |
| `stageWords` | text | nothing | Under its name. |
| `gravity` | number, 0 to 100 | `18` | How fast things fall. The Earth's is 9.8, and games are usually quicker. |
| `floor` | number, -10000 to 10000 (m) | `-30` | Whatever falls under this height is gone, and a player starts again. |
| `ground` | true or false | `false` | A plain floor at height 0 that nothing falls through. |
| `groundColor` | `#rrggbb` | `"#6f8f5a"` | Of the endless floor. |
| `groundPattern` | `none`, `planks`, `wood`, `bricks`, `cobbles`, `tiles`, `concrete`, `plaster`, `asphalt`, `plates`, `corrugated`, `grass`, `dirt`, `sand`, `rock`, `cloth`, `check`, `rooftiles`, `windows`, `blocks`, `gravel`, `snow`, `marble`, `leather`, `rust`, `knit`, `rib`, `cables`, `twill` | `"none"` | What it is made of. |
<!-- end generated -->

## The game

In `settings` of `game.json`.

<!-- generated game-settings -->
| Field | Holds | Starts as | What it does |
|---|---|---|---|
| `quality` | `auto`, `low`, `medium`, `high` | `"auto"` | How much work a frame is. Chosen for the device is right for almost every game. |
| `screen` | `landscape`, `portrait`, `any` | `"landscape"` | Which way the picture is turned when the game fills the screen of a phone. |
| `pointer` | true or false | `false` | Keeps the mouse in the game, for looking around. Escape gives it back. |
| `pause` | true or false | `true` | Escape stops the game and shows a menu. |
| `touch` | true or false | `true` | Draws a stick and buttons where there is no keyboard. |
| `touchSize` | number, 0.6 to 2 | `1` | 1 is as they are made, 2 twice as large. |
| `touchOpacity` | number, 0.2 to 1 | `0.9` | Below 1 the game is seen through them. |
| `touchSide` | `left`, `right` | `"left"` | The buttons go under the other one. |
| `hud` | `page`, `engine` | `"page"` | The score, the bars, hints and what is said. The page’s is as sharp as the device. The engine’s is part of the picture: in recordings, under a shader over the screen, and where there is no page. |
| `accent` | `#rrggbb` | `"#f5a524"` | The colour of the menus and the bars. |
| `logo` | a path under `assets/` | nothing | Over the first screen in place of the name, which a screen reader still says. |
| `logoWidth` | number, 40 to 1600 (px) | `420` | At most: a narrow screen makes it smaller. |
| `menuFace` | `plain`, `round`, `narrow`, `typed`, `book`, `own` | `"plain"` | The kind of letters. |
| `menuFont` | a path under `assets/` | nothing | A font file of the game: TTF, OTF, WOFF or WOFF2. |
| `menuInk` | `#rrggbb` | `"#ffffff"` | The colour of what the menus say. |
| `menuShade` | `#rrggbb` | `"#07090d"` | What the game is darkened towards behind a menu. |
| `menuDim` | number, 0 to 1 | `0.8` | 0 leaves the game as it is behind a menu, 1 hides it. |
| `menuPicture` | a path under `assets/` | nothing | Over the game and under the menus. |
| `icon` | a path under `assets/` | nothing | A square picture for the installed app and the stores. |
| `cover` | a path under `assets/` | nothing | The picture that stands for the game. |
| `menuMusic` | music | `"none"` | Until the game begins. |
| `winMusic` | music | `"none"` | None leaves the music of the scene. |
| `loseMusic` | music | `"none"` | None leaves the music of the scene. |
| `servers` | text | nothing | Addresses like https://scores.example, one after another. A game published on DriftEngine Studio reaches these and no others, and players see which. Only code of its own can reach any. |
| `menuVolume` | number, 0 to 1 | `0.5` | 0 is silent. |
| `wordPlay` | text | `"Play"` | The button of the first screen. |
| `wordPaused` | text | `"Paused"` | Over the game while it is stopped. |
| `wordCarryOn` | text | `"Carry on"` | Back into the game. |
| `wordStartAgain` | text | `"Start again"` | From the start of the scene. |
| `wordSoundOff` | text | `"Sound off"` | In the pause menu. |
| `wordSoundOn` | text | `"Sound on"` | In the pause menu, once it is off. |
| `wordDetail` | text | `"Detail: {level}"` | In the pause menu: how finely the game is drawn. Pressed, the next. |
| `wordDetailAuto` | text | `"Auto"` | As much as this machine holds, moved while it plays. |
| `wordDetailLow` | text | `"Low"` | The lightest. |
| `wordDetailMedium` | text | `"Medium"` | Between. |
| `wordDetailHigh` | text | `"High"` | A desk’s. |
| `wordDetailExtra` | text | `"Extra high"` | The finest of everything, for a desk with room. |
| `wordGoOn` | text | `"Go on"` | To the next scene, when one is won. |
| `wordAgain` | text | `"Again"` | Beside Go on. |
| `wordPlayAgain` | text | `"Play again"` | When there is no next scene. |
| `wordStages` | text | `"Choose a stage"` | The button, and the title over the stages. |
| `wordVersion` | text | `"Version {version}"` | Under every menu. Empty says nothing. |
| `wordTrouble` | text | `"This game cannot start"` | When something in it is missing. |
| `wordBroken` | text | `"Something in it went wrong. The console says what."` | When it stops by itself. |
| `wordAlone` | text | `"Play alone"` | For a game played by several. |
| `wordInvited` | text | `"You are invited to a room."` | Whoever came by a link reads it. |
| `wordName` | text | `"Your name"` | Over the box for it. |
| `wordMakeRoom` | text | `"Make a room"` | For others to come into. |
| `wordJoin` | text | `"Join"` | Into a room, by its code. |
| `wordCode` | text | `"The code of a room"` | What the box for a code is called by a screen reader. |
| `wordRoomNote` | text | `"In a room your computers talk straight to each other where they can, so each can see the others’ internet address."` | Under the room buttons. |
| `wordQuick` | text | `"Quick match"` | Finds somebody who looks for a game too. |
| `wordRanked` | text | `"Ranked match"` | The same, for a place on the board. |
| `wordLooking` | text | `"Looking for somebody to play with…"` | While nobody is found yet. |
| `wordCrowd` | text | `"{waiting} looking, {playing} playing."` | Under that, with you among them. |
| `wordNobodyHere` | text | `"Nobody else is here just now."` | On the first screen, where somebody can be found to play with. |
| `wordOthersHere` | text | `"{others} more here: {waiting} looking, {playing} playing."` | The same, once somebody else has the game open. The player is in none of the three. |
| `wordStop` | text | `"Stop looking"` | Back to the first screen. |
| `wordFound` | text | `"You play {name}."` | Just before a match begins. |
| `wordLeavesMatch` | text | `"Leaving now loses this match."` | In the menu of a ranked one. |
| `wordAnother` | text | `"Another match"` | After a match, with somebody new. |
| `wordSettling` | text | `"Counting the match…"` | Right after a ranked one. |
| `wordRating` | text | `"Your rating: {before} → {after}"` | Once it is counted. |
| `wordChecking` | text | `"You two do not agree on who won, so others look at it. It counts once they have."` | After a ranked match, seldom. |
| `wordMaking` | text | `"Making a room…"` | While one is made. |
| `wordGoingIn` | text | `"Going in…"` | While one is joined. |
| `wordBegin` | text | `"Begin"` | For whoever starts the game for everybody. |
| `wordReady` | text | `"Begin when everybody is here."` | In a room, to whoever begins. |
| `wordReaching` | text | `"Reaching everybody…"` | While the computers find each other. |
| `wordSend` | text | `"Send somebody the link, or tell them the code."` | In a room with one person. |
| `wordWaitHost` | text | `"Waiting for {name} to begin."` | To everybody else in a room. |
| `wordWaitNext` | text | `"Waiting for {name} to go on."` | At the end, to everybody else. |
| `wordCopy` | text | `"Copy the link"` | Of a room. |
| `wordLeave` | text | `"Leave"` | A room. |
| `wordYou` | text | `"you"` | Beside one’s own name in a room. |
| `wordHere` | text | `"{n} of {most} here."` | Under who is in a room. |
| `wordGoesOn` | text | `"The game goes on"` | The menu of a game that does not stop for it. |
| `wordRoom` | text | `"Room {code}"` | Under that. |
| `wordCame` | text | `"{name} is here"` | When somebody comes in. |
| `wordWent` | text | `"{name} has left"` | When somebody goes. |
| `wordWaiting` | text | `"Waiting for the others…"` | When the others are slow. |
| `antialiasing` | `auto`, `none`, `samples`, `temporal`, `rebuilt` | `"auto"` | How stairs along an edge are smoothed. Samples are the cleanest on a still edge, frames the calmest on fine detail that moves. DriftTR is the fastest at a high resolution; it needs WebGPU, and is Over several frames without. |
| `rebuiltFrom` | number, 1.3 to 2 (×) | `1.5` | Each way. 1.5 draws less than half of the pixels, and 2 a quarter of them. |
| `density` | `auto`, `0.75x`, `1x`, `1.5x`, `2x`, `3x` | `"auto"` | How fine the picture is on a screen with small pixels. One is the fastest, two is as sharp as most screens show. |
| `pixels` | `auto`, `1M`, `2M`, `4M`, `8M`, `all` | `"auto"` | A large window is drawn at this many and shown larger, so its size does not decide how fast the game is. |
| `wideRange` | true or false | `false` | Lights brighter than white, on a display that has them. Needs WebGPU. Other displays show it as they always did. |
| `tone` | `aces`, `agx`, `neutral`, `shoulder`, `filmic`, `srgb` | `"aces"` | How light brighter than the screen can show becomes a colour it can. |
| `slope` | number, 0.2 to 1.5 | `0.88` | How steep the middle is: the contrast. |
| `toe` | number, 0 to 1 | `0.55` | How soon the shadows give way. Higher is darker. |
| `shoulder` | number, 0 to 1 | `0.26` | How soon the highlights are rolled off. |
| `blackClip` | number, 0 to 0.2 | `0` | How much of the dark is cut to black. |
| `whiteClip` | number, 0 to 0.2 | `0.04` | How much of the light is cut to white. |
| `sunShadows` | `auto`, `off`, `low`, `medium`, `high`, `finest` | `"auto"` | How finely the shadows of the sun and the moon are drawn. |
| `lampShadows` | `auto`, `off`, `low`, `medium`, `high` | `"auto"` | For lamps whose own Casts shadows is on. |
| `shadowEdge` | `auto`, `quick`, `soft`, `softest` | `"auto"` | How many times the edge of a shadow is looked at to soften it. |
| `glassShadows` | `auto`, `off`, `half`, `full` | `"auto"` | Whether light through glass takes its colour. |
| `occlusion` | `auto`, `off`, `light`, `medium`, `strong` | `"auto"` | Ambient occlusion: the dark where things meet, which makes them stand on the ground. |
| `occlusionReach` | number, 0.02 to 5 (m) | `0.5` | How large a gap is darkened. |
| `occlusionHalf` | true or false | `false` | Works the dark in corners out in a quarter of the pixels: a third of the time on a large screen, and hardly a pixel changes. |
| `screenReflections` | `auto`, `off`, `on`, `fine` | `"auto"` | Wet streets and polished floors show what stands on them. Edges are then smoothed over several frames, since it cannot be had with samples. |
| `surroundings` | `auto`, `off`, `low`, `medium`, `high` | `"auto"` | What metal and polish show of the sky and of what is around: photographed once, when a scene starts. |
| `surroundingsBlur` | true or false | `true` | A brushed surface shows its surroundings as softly as it would. Takes longer when a scene starts. |
| `waterMirror` | `auto`, `off`, `half`, `full` | `"auto"` | Draws the scene a second time, upside down. |
| `bounced` | `auto`, `off`, `baked`, `on` | `"auto"` | A red wall reddens the floor beside it. Traced, it follows a door that opens and a lamp that moves, and needs WebGPU and a strong graphics card; elsewhere it is done once. |
| `glassInGlass` | true or false | `false` | Draws see-through things right whatever stands before what, where they cross each other. Costs more. |
| `waterDetail` | `auto`, `low`, `medium`, `high` | `"auto"` | How finely the surface of water is cut. |
| `waterEdge` | `auto`, `off`, `quick`, `whole` | `"auto"` | Foam, film and wet where water meets things. Each Water says how much. |
| `underwater` | true or false | `true` | Colours what is far when the camera is under water. |
| `reliefDetail` | `auto`, `off`, `low`, `medium`, `high` | `"auto"` | How closely a surface with Depth is looked into. Fine has the shadows of lamps in it as well as the sun’s, and coarse has none. |
| `hazeDetail` | `auto`, `off`, `low`, `medium`, `high` | `"auto"` | How finely the haze that light shows in is drawn, in a scene that has some. |
| `beamDetail` | `auto`, `low`, `medium`, `high` | `"auto"` | How finely the beam of a spot is drawn. |
| `everywhere` | true or false | `false` | A phone or a tablet keeps what is chosen for it, except where what you chose is lighter. On, it gets every choice above as it is, and draws clouds as a desk does. |
| `spare` | true or false | `true` | Known weak ones get less than was asked for, so the game runs. |
| `effects` | true or false | `true` | Off draws straight to the screen: no bloom, no corners, no grade, no reflections. For the weakest devices. |
| `manyLamps` | `auto`, `off`, `on` | `"auto"` | Beyond some sixteen lamps near each other, all of them light. |
| `lampFade` | `smooth`, `physical` | `"smooth"` | As light does is far brighter near the lamp. |
| `lampsAtOnce` | whole number, 1 to 16 | `16` | The most that light one thing at a time. |
| `panelsAtOnce` | whole number, 1 to 4 | `4` | The most light panels that light one thing at a time. |
| `sunShadowLength` | number, 1 to 10000 (m) | `1000` | A shadow of the sun fades out over this length. |
| `lowSun` | number, 1 to 200 (m) | `60` | How many metres of shadow a metre of height may throw before it fades away. |
| `shadowLayers` | `1`, `2` | `"2"` | Two keep the shadow of a post apart from the shadow of the roof over it. |
| `lampDrift` | number, 0 to 1 (m) | `0.001` | How far a lamp moves before the shadows of what stands still are drawn again. |
| `lampShadowPace` | whole number, 1 to 48 | `2` | How many of the six sides of a lamp are drawn a frame when it comes near. |
| `moverShadowPace` | whole number, 1 to 48 | `12` | The same, for the shadows of what moves. |
| `smokeDetail` | `1`, `2`, `3` | `"3"` | How much detail is in them. |
| `skin` | `plain`, `deep` | `"plain"` | For models whose skin says it is skin. |
| `hidden` | `off`, `low`, `medium`, `high` | `"off"` | Worth it in a town or a house with many rooms. |
| `outside` | true or false | `false` | Worth it with thousands of separate things. A thing the wind bends far may vanish at the edge. |
| `firstUse` | `wait`, `skip` | `"wait"` | A new look is prepared the first time it is seen. Waiting holds the picture still for a moment. |
| `trimmed` | true or false | `true` | Surfaces that need little are drawn with less, prepared while the game runs. A browser may stand still for a moment at each. |
| `drawsAtOnce` | whole number, 256 to 65536 | `4096` | Past this, some are not drawn. |
| `looksAtOnce` | whole number, 128 to 8192 | `1024` | How many times a frame may change surface. Past this, some are not drawn. |
<!-- end generated -->
