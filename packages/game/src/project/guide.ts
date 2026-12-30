/**
 * The format, written out: what an agent, a person in a text editor and the manual read.
 *
 * Made from the tables and from nothing else, so a field that is added is described the day it lands and this can
 * not say one thing while the game does another.
 */
import { PICTURE_GROUPS } from './pictureTable.ts';
import { COMPONENTS } from './componentTable.ts';
import type { Field, Kind } from './fields.ts';
import { HUD } from './hudTable.ts';
import { NODES, SCREEN, THEME } from './screenTable.ts';
import { DOS, IFS, WHENS } from './rulesTable.ts';
import { MOTIONS } from '../people/motions.ts';
import { JOINTS } from '../people/rig.ts';
import { MOVE, NEXT } from './movesTable.ts';
import { ONLINE } from './onlineTable.ts';
import { SETTINGS, WORLD } from './worldTable.ts';

const KINDS: Readonly<Partial<Record<Field['kind'], string>>> = {
  integer: 'whole number',
  toggle: 'true or false',
  color: '"#rrggbb"',
  vector: '[x, y, z]',
  points: '[[x, y, z], ...]',
  longtext: 'text',
  asset: 'path under assets/',
  sound: 'sound',
  music: 'music',
  entity: 'entity id',
  prefab: 'prefab id',
  scene: 'scene id',
  timeline: 'timeline id',
  moves: 'moves id',
  material: 'material id',
  parts: 'Part=material id;Part=material id',
  motion: 'motion, animation id, or clip name',
  action: 'input name',
  variable: 'variable name',
  tag: 'tag',
  hud: 'id of an item in hud, or of a screen',
  screen: 'screen id',
  size: 'pixels, "fit" or "grow"',
  property: 'component.field or world.field',
  any: 'number, text, true or false',
};

function fieldSaid(field: Field): string {
  const kind =
    field.kind === 'choice'
      ? (field.options ?? []).map((one) => one.value).join('|')
      : field.kind === 'asset'
        ? `${field.asset ?? 'file'} under assets/`
        : (KINDS[field.kind] ?? field.kind);
  const range =
    field.min !== undefined || field.max !== undefined
      ? ` ${field.min ?? ''}..${field.max ?? ''}`
      : '';
  const when =
    field.when === undefined
      ? ''
      : `; only when ${field.when.field} is ${field.when.is.join(' or ')}`;
  const usual = field.theme === undefined ? JSON.stringify(field.default) : 'the theme’s';
  return `\`${field.name}\` (${kind}${range}${field.unit === undefined ? '' : ` ${field.unit}`}, ${usual}${when}) ${field.help}`;
}

const kindSaid = (kind: Kind, brief: boolean): string =>
  brief
    ? `- \`${kind.type}\`: ${kind.help} ${kind.fields.map((one) => `${one.name}${one.kind === 'choice' ? `=${(one.options ?? []).map((option) => option.value).join('|')}` : `:${KINDS[one.kind] ?? one.kind}`}${one.default === null ? '' : `(${JSON.stringify(one.default)})`}`).join(', ')}`
    : `### ${kind.type}\n\n${kind.help}\n\n${kind.fields.map((one) => `- ${fieldSaid(one)}`).join('\n')}`;

/** How much of the guide to write. */
export interface GuideOptions {
  /** A line a kind instead of a line a field: enough to write by, and a quarter of the length. */
  readonly brief?: boolean;
}

/** Settings for somebody who measures what they do. An agent that reads of them turns them. */
const EXPERT = new Set(
  PICTURE_GROUPS.filter((group) => group.expert === true).flatMap((group) =>
    group.fields.map((one) => one.name),
  ),
);

/** The whole format as Markdown. */
export function formatGuide(options: GuideOptions = {}): string {
  const brief = options.brief === true;
  const all = (kinds: readonly Kind[]): string =>
    kinds.map((kind) => kindSaid(kind, brief)).join(brief ? '\n' : '\n\n');
  const fields = (kind: Kind): string =>
    brief
      ? kindSaid(kind, true).replace(/^- `[^`]*`: /, '')
      : kind.fields.map((one) => `- ${fieldSaid(one)}`).join('\n');
  return `# A DriftEngine game as files

\`\`\`
game.json             name, start scene, variables, saved, input, settings
scenes/<id>.json      { name, world, entities, hud, rules }
prefabs/<id>.json     { name, root, entities }: things made again and again
timelines/<id>.json   { name, length, loop?, tracks }
moves/<id>.json       { name, moves }: what fighters can do
screens/<id>.json     { name, holds?, shown?, theme?, root }: an interface: a menu, a shop, what lies over the game, a sign in it
materials/<id>.json   { name, surface }: a look that shapes and parts of models share
animations/<id>.json  { name, length, loop?, skeleton, bones }: a motion made by hand
scripts/<name>.drs    DriftScript, for what rules cannot say
scripts/<name>.drawing.json  where its nodes stand when it is shown as nodes, and shaders/<name>.drawing.json; written by the editor, and never needed
shaders/<name>.glsl   a shader of the game's own: what something is made of, a picture over the screen, or a sky
code/main.ts          TypeScript with the whole engine, for what none of those can
assets/...            models (drft, glb, gltf, fbx, obj, stl, usdz, 3mf), images, sounds, fonts
\`\`\`

Ids are a to z, 0 to 9 and "-". Every field left out has its default, so write only what differs.

## An entity

\`entities\` is an object by id. Each is:

\`\`\`json
{
  "name": "Lamp",
  "parent": "id of what it hangs from, left out at the top",
  "position": [0, 2, 0], "rotation": [0, 90, 0], "scale": [1, 1, 1],
  "hidden": false, "tags": ["lamp"],
  "components": { "shape": { "kind": "sphere" }, "light": { "strength": 6 } },
  "rules": [{ "when": { "type": "click" }, "do": [{ "type": "show", "who": "door", "how": "hide" }] }]
}
\`\`\`

- Metres, y up, degrees. Rotation is applied about y, then x, then z.
- A thing faces +z. **Cameras and spot lights look along -z**, so a spot pointing down has rotation [-90, 0, 0].
- The place of a shape is its middle: a box 1 high stands on the ground at y 0.5. A model and a picture stand on their place.
- Two faces in one plane flicker against each other: a door as high as its wall, a plate level with the floor. Keep a centimetre between them.
- The player is whatever has the tag \`player\`. Walk it with \`character\` or drive it with \`vehicle\`, and follow it with a \`camera\`.
- Somebody is \`person\` and a car is \`car\`: made here, with no files, and both stand on their place, so y is the ground. Give each their own look. \`person\` walks, runs and jumps by itself beside \`character\` or \`mind\`.
- What somebody holds or wears is a thing with \`parent\` them and \`held\`: a hand, the head, the back, the belt. Its position is from there, so start from [0, 0, 0]. In a hand +y goes up from the thumb, as a blade does, and +z on from the arm, as a barrel does. \`arm\` ready holds it up in front and aim points it. A light and particles under it go with it. To the rules it is still where its holder stands.
- Many of one kind, such as trees, rocks or posts, hang from one thing with no components named for them ("Pines"), so the scene's list stays short. Its place is where theirs start from: put it at [0, 0, 0] and theirs stay as they were.
- \`pattern\` on a shape gives it bricks, planks, tiles and the rest in true size. Use it: a plain box is not a wall.
- Solid things need \`body\`. A \`character\`, a \`mind\`, a \`vehicle\`, a \`fighter\`, a \`road\` and \`buildings\` are solid by themselves and need none.
- \`body.kind\`: fixed does not move, loose falls and is pushed, moved is for what rules, motion and timelines move, zone is felt and not bumped into.

## A prefab

\`root\` is the id of one of its entities, as text. The others hang from it with \`parent\`:

\`\`\`json
{
  "name": "Fly",
  "root": "fly",
  "entities": {
    "fly": { "name": "Fly", "position": [0, 1, 0], "components": { "shape": { "kind": "sphere", "size": [0.3, 0.3, 0.3], "glow": 2 }, "pickup": { "adds": "score" } } },
    "wing": { "name": "Wing", "parent": "fly", "position": [0.2, 0.1, 0], "components": { "shape": { "size": [0.3, 0.02, 0.15] } } }
  }
}
\`\`\`

The root keeps its own height: give it a y that makes it stand on y 0, and copies stand on the ground where they are made.
Put one in a scene with \`"components": { "prefab": { "prefab": "fly" } }\`, or make them while playing with the \`make\` step or a \`spawner\`.
Five of something in a scene is five entities with a place each, and needs no script.

## A fight

Two things with \`person\` (or a humanoid \`model\`) and \`fighter\`, one with \`match\`, and a \`versus\` camera:

\`\`\`json
{
  "floor": { "name": "Floor", "position": [0, -0.5, 0], "components": { "shape": { "size": [18, 1, 18], "color": "#8a6a4a", "pattern": "planks" }, "body": {} } },
  "ana": { "name": "Ana", "position": [-1.2, 0, 0], "rotation": [0, 90, 0], "tags": ["player"], "components": { "person": { "hair": "ponytail", "top": "vest" }, "fighter": {} } },
  "kio": { "name": "Kio", "position": [1.2, 0, 0], "rotation": [0, -90, 0], "components": { "person": { "build": 0.6, "top": "none", "bottoms": "shorts" }, "fighter": { "control": "computer", "level": 2 } } },
  "match": { "name": "Match", "components": { "match": { "arena": 7 } } },
  "camera": { "name": "Camera", "position": [0, 1.2, 5.5], "components": { "camera": { "kind": "versus", "fov": 40 } } }
}
\`\`\`

A match fills the variables health1, health2, wins1, wins2, name1, name2, combo1, combo2, round, clock and announce: show them with bars (\`"flip": true\` on the left one, \`"trail": true\` on both) and text. Hear it with the rule \`{ "when": { "type": "fight", "who": "ana", "what": "match" } }\`.
Without a match, fighters of other teams fight whoever is nearest: with a \`follow\` camera that is a brawl through a level. A second player at the same keyboard is \`"control": "second"\`.
A fighter with no \`moves\` has twenty good ones. Write \`moves/<id>.json\` only for a style of their own:

\`\`\`json
{
  "name": "Heron",
  "moves": {
    "palm": { "name": "Palm", "data": { "input": "left punch", "motion": "jab", "startup": 10, "damage": 6 }, "next": [{ "move": "beak" }] },
    "beak": { "name": "Beak", "data": { "input": "right punch", "motion": "uppercut", "startup": 15, "height": "mid", "does": "launch", "damage": 14, "onGuard": -12 } },
    "wing": { "name": "Wing", "data": { "input": "down, down-forward, forward + right kick", "motion": "spinKick", "startup": 22, "damage": 30, "does": "down", "push": 1.2 } }
  }
}
\`\`\`

${fields(MOVE)}

\`next\`, what it goes on into: ${NEXT.fields.map((one) => one.name).join(', ')}. Motions: ${Object.keys(MOTIONS).join(', ')}.
Balance: a fast move (10 to 12) does little, a strong one is slow or far behind on guard, and everything has something that beats it.

## A race

A \`road\`, a \`race\`, a \`vehicle\` for the player and others with \`"control": "rival"\`. The race puts everybody on the grid, so where they stand does not matter:

\`\`\`json
{
  "road": { "name": "Circuit", "position": [0, 0.3, 0], "components": { "road": { "points": [[0, 0, 0], [0, 0, 120], [60, 2, 170], [130, 3, 120], [110, 1, 30], [140, 0, -50], [50, 0, -70]], "loop": true, "width": 12, "start": true, "barriers": "rails", "lamps": 28 } } },
  "street": { "name": "Street", "components": { "buildings": { "style": "city", "height": 30 } } },
  "me": { "name": "Me", "position": [0, 0.2, -10], "tags": ["player"], "components": { "car": { "kind": "sports", "color": "#d8313f" }, "vehicle": { "speed": 55, "power": 1.4, "boost": 1, "shows": "speed" } } },
  "rival": { "name": "Bex", "position": [4, 0.2, -10], "components": { "car": { "kind": "muscle" }, "vehicle": { "control": "rival", "skill": 0.7, "speed": 55, "power": 1.4 } } },
  "race": { "name": "Race", "components": { "race": { "laps": 3 } } },
  "camera": { "name": "Camera", "components": { "camera": { "kind": "follow", "behind": true, "distance": 6.5, "height": 2 } } }
}
\`\`\`

Points are 40 to 120 metres apart and a bend needs three. It fills lap, laps, place, racers, time, lapTime, bestLap and announce. Hills under a road are made level by themselves, and nothing grows on it.

## Components

${all(COMPONENTS)}

Names that start with a capital are components a script declares: \`"components": { "Door": { "speed": 2 } }\`.

## World: \`scene.world\`

${fields(WORLD)}

## Screen: \`scene.hud\`, an object by id, each with a \`type\`

${all(HUD)}

Text holds \`{score}\` for a variable and \`{jump}\` for the key of an input.

## Screens: \`screens/<id>.json\`

An interface the engine draws itself: a menu, a shop, an inventory, a dialogue with choices, everything that lies over the game, or a sign or a
health bar in the world. Use one for anything that is pressed or has more than a line; \`hud\` is for a score and a bar. It is a tree, and
nothing in it has coordinates: columns and rows hold the rest, and each is as large as a number, as what is in it (\`fit\`) or as what is left (\`grow\`).

\`\`\`json
{
  "name": "Shop",
  "holds": true,
  "root": { "type": "panel", "width": "grow", "height": "grow", "align": "center", "justify": "center", "color": "#05070b", "opacity": 0.6, "radius": 0, "lineWidth": 0, "lifted": false, "children": [
    { "type": "panel", "width": 420, "children": [
      { "type": "text", "style": "title", "text": "Supplies" },
      { "type": "text", "text": "You have {coins} coins.", "width": "grow" },
      { "type": "button", "look": "main", "text": "A potion, 5 coins",
        "if": [{ "type": "variable", "variable": "coins", "is": ">=", "value": 5 }],
        "do": [{ "type": "add", "variable": "coins", "amount": -5 }, { "type": "add", "variable": "potions", "amount": 1 }] },
      { "type": "toggle", "text": "Music", "variable": "music", "width": "grow" },
      { "type": "button", "text": "Leave", "do": [{ "type": "screen", "item": "shop", "how": "hide" }] }
    ] }
  ] }
}
\`\`\`

- A press is a rule whose \`when\` is the press: \`do\` are steps of a rule, and \`if\`, steps that have to hold for it to be pressed. A toggle
  and a slider change their variable first. On a part that is not pressed, \`if\` says when it is shown: a line that is there only while there are too few coins.
- Open it from a rule: \`{ "when": { "type": "near", "who": "keeper" }, "do": [{ "type": "screen", "item": "shop", "how": "show" }] }\`, from a script with
  \`game.showScreen("shop")\`, or let it be \`shown\` from the start. \`holds\` is a menu: the game waits, and keys, a controller and the pointer are its own.
- What lies over the game is a \`shown\` screen whose root is a column that grows both ways, with rows at its top and its bottom.
- In the world it is put on a thing: \`"components": { "display": { "screen": "shop", "width": 2 } }\`. For a health bar over a head, hang a thing from them, at
  [0, 2.1, 0], with a display of a screen that has a bar of \`health.left\`, full at \`health.amount\`.

A screen's own:

${fields(SCREEN)}

### Parts, each with a \`type\`

${all(NODES)}

### Theme: \`theme\` in game.json for all of them, and in a screen for what differs on it

${fields(THEME)}

## Rules

A rule is \`{ "when": step, "if": [steps], "do": [steps], "once": true }\`. A step is \`{ "type": ..., fields }\`. They are on an entity, or in \`scene.rules\` for the scene.
Where a field names an entity it takes an id, \`"self"\`, \`"other"\` (the one that touched), or \`"#tag"\` for everything with a tag.

### When

${all(WHENS)}

### If (every one has to hold)

${all(IFS)}

### Do (in order; wait holds the ones after it)

${all(DOS)}

## Timelines

\`tracks\`: \`{ "target": "entity id, or empty for the scene", "property": "position | rotation | scale | hidden | component.field | world.field | sound | message | say", "keys": [{ "at": seconds, "value": ..., "ease": "linear|in|out|both|hold" }] }\`.
Play one with the \`play\` step, or with the \`timeline\` component.

## Animations

A motion made by hand, which a person's \`motion\` or a model's \`animation\` names by its id. \`skeleton\` is \`person\` for every
person and every model whose skeleton is a person's, or the path of one model. \`bones\` holds keys by bone:
\`{ "turn": [{ "at": seconds, "value": [x, y, z], "ease": "linear|in|out|both|hold" }], "move": [...] }\`. A turn is degrees about y,
then x, then z, from how the bone was built; a move is metres from where it rests, and only the root's is used. \`lands\` is how many seconds into it its blow lands, for a fighter's move, whose startup is stretched to it. \`events\`: \`[{ "at": seconds, "message": "step" }]\` are messages said as it passes them, for rules, by whoever does it. A person's
bones: ${JOINTS.join(', ')}.

## game.json

\`variables\` is an object of what each starts at; \`saved\` lists the ones that \`save\` keeps for the next time, on the device and with the player's account on the Studio. \`input\` is an object of actions by name:
\`{ "kind": "button", "keys": ["Space"], "buttons": ["faceDown"], "touch": "button", "label": "Jump" }\` or
\`{ "kind": "stick", "stick": "left", "up": ["KeyW"], "down": ["KeyS"], "left": ["KeyA"], "right": ["KeyD"], "touch": "stick" }\`.
\`settings\`, each left out where it is the usual one. How it is drawn is chosen for the device, so set one of those only when asked to:

${fields({ ...SETTINGS, fields: SETTINGS.fields.filter((one) => !EXPERT.has(one.name)) })}

### online: several people in one game

Set \`online.players\` above 1 and the game can be played in a room, by a link or a code. Nothing else has to be built: whoever has the tag \`player\` in the scene is who plays, and each of them gets a copy of it with everything that hangs from it, with their own keys, camera, health, shots and car.

${fields(ONLINE)}
- \`each\`: a list of variables there is one of for each player, such as \`["kills"]\`. Everything else is shared by all. What the player's own health, ammunition and speed are shown in is theirs already.

How to think of it:

- A rule that comes about because of one player is about that player: \`add\` gives them the point, \`say\` and \`screen\` are seen by them, and \`win\` is theirs, which the others lost.
- Who beat whom: \`{ "when": { "type": "beaten", "who": "#player" }, "do": [{ "type": "add", "variable": "kills", "amount": 1 }] }\` in the scene gives the point to whoever did it, with \`"each": ["kills"]\`.
- Give the player \`health\` with \`"atZero": "respawn"\`, and put things with the tag \`start\` where they begin and come back.
- \`players\` on the screen lists who is there with a variable beside each. \`join\` and \`quit\` are events.
- \`"way": "host"\` for nearly everything: people come and go as they like. \`"together"\` for fights, boards and turns, which then play from a guess and correct it (rollback), so a slow line is not felt.
- Whoever has nobody to send a link to presses Quick match and gets somebody who is looking too. It is there by itself; \`"quick": false\` takes it away, as for a game that friends play over an evening.
- \`"ranked": true\` with two players and \`"way": "together"\` adds matches that count: a rating, a board and seasons, on DriftEngine Studio. The winner is whoever the \`win\` is about, so a rule has to say it of one player; \`lose\` gives it to the other. One that is about nobody counts as a draw.
- A match ends: \`{ "when": { "type": "variable", "variable": "kills", "is": ">=", "value": 10 }, "do": [{ "type": "win", "text": "First to ten" }] }\`.
`;
}

const SCRIPT_GUIDE = `# DriftScript in a game

Use rules first. Write a script for what they cannot say: arithmetic on many things, steering, patterns.

\`\`\`
import { seconds } from "drift/game"
import { sin } from "std/math"

component Place from host {
    x: f32
    y: f32
    z: f32
    turn: f32
}

// Put it on an entity: "components": { "Floater": { "height": 2 } }
component Floater {
    height: f32 = 1
}

system Floating {
    reads Floater
    writes Place
    update {
        for e in query<Floater, Place>() {
            e.Place.y = 1 + math.sin(game.seconds()) * e.Floater.height
        }
    }
}
\`\`\`

- A function is imported by name and called through its module: \`import { sin } from "std/math"\`, then \`math.sin(x)\`; \`import { pressed } from "drift/game"\`, then \`game.pressed("jump")\`.
- \`component X from host\` reads what the game holds: Place (x, y, z, turn in degrees), Velocity (x, y, z), Walk (x, z, jump: a character with control none), Drive (throttle, brake, steer), Health (left).
- A system says what it \`reads\` and \`writes\`, and runs 60 times a second, so a speed in metres a second is divided by 60.
- Types: f32, i32, u32, bool, String, Entity, and \`Entity?\` read with \`if let one = game.find("door") { ... }\`.
- \`let\` is fixed, \`var\` changes. No semicolons.
`;

/** A function a script can call, for the guide. */
export interface ScriptFunction {
  readonly module: string;
  readonly name: string;
  readonly signature: string;
  readonly doc: string;
}

/** How scripts are written for a game, with every function one may call. */
export function scriptGuide(functions: readonly ScriptFunction[]): string {
  const modules = [...new Set(functions.map((one) => one.module))];
  return `${SCRIPT_GUIDE}\n${modules
    .map(
      (module) =>
        `## ${module}\n\n${functions
          .filter((one) => one.module === module)
          .map((one) => `- \`${one.name}${one.signature.replace(/^fn/, '')}\` ${one.doc}`)
          .join('\n')}`,
    )
    .join('\n\n')}\n`;
}

/**
 * The format in outline, for a model with little room to read: the files, and each component, rule and screen item by its
 * name and what it is for, without their fields, which `partGuide` gives one at a time. A tenth of the brief guide.
 */
export function outlineGuide(): string {
  const full = formatGuide();
  const head = full.slice(0, full.indexOf('## An entity'));
  const line = (kind: Kind): string => `- \`${kind.type}\`: ${kind.help}`;
  return `${head}## What there is

Ask for any of these by name for its fields, and for "world", "entity", "prefab", "screens", "timelines", "animations" or "game".

Components: ${COMPONENTS.map(line).join('\n')}

Rules: a rule is \`{ "when": step, "if": [steps], "do": [steps] }\`, a step \`{ "type": ..., fields }\`, on an entity or in \`scene.rules\`.
When: ${WHENS.map((one) => one.type).join(', ')}.
If: ${IFS.map((one) => one.type).join(', ')}.
Do: ${DOS.map((one) => one.type).join(', ')}.

Screen items in \`scene.hud\`: ${HUD.map((one) => one.type).join(', ')}.
Screens, in \`screens/<id>.json\`, are trees of: ${NODES.map((one) => one.type).join(', ')}. Ask for "screens" before the first.
`;
}

/** Where each part asked for by a word begins in the full guide. */
const PARTS: Readonly<Record<string, string>> = {
  world: '## World',
  entity: '## An entity',
  prefab: '## A prefab',
  fight: '## A fight',
  race: '## A race',
  timelines: '## Timelines',
  animations: '## Animations',
  game: '## game.json',
  rules: '## Rules',
  screen: '## Screen:',
  screens: '## Screens:',
};

/**
 * One part of the format in full: a component, a rule's step or a screen item by its type, or a section by its word. Says
 * what there is where nothing is called that.
 */
export function partGuide(name: string): string {
  const full = formatGuide();
  const said = name.trim();
  const heading = PARTS[said.toLowerCase()];
  if (heading !== undefined) {
    const from = full.indexOf(heading);
    const to = full.indexOf('\n## ', from + heading.length);
    return full.slice(from, to < 0 ? undefined : to).trim();
  }
  const kind = [...COMPONENTS, ...WHENS, ...IFS, ...DOS, ...HUD, ...NODES].find(
    (one) => one.type === said,
  );
  if (kind !== undefined) return kindSaid(kind, false);
  return `Nothing is called ${said}. There are the components ${COMPONENTS.map((one) => one.type).join(', ')}; the rule steps ${[...WHENS, ...IFS, ...DOS].map((one) => one.type).join(', ')}; the screen items ${HUD.map((one) => one.type).join(', ')}; the parts of a screen ${NODES.map((one) => one.type).join(', ')}; and ${Object.keys(PARTS).join(', ')}.`;
}
