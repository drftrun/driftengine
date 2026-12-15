---
title: Open a project of your own
description: Open any DriftEngine project from its folder in the studio: its code, its running game, its light and camera in hand, and an agent on the same files.
packages: ['@driftengine/core']
---

# Open a project of your own

A game written in TypeScript with DriftEngine is a program: it has no scenes the studio could list. It can
be opened all the same, and as much of it as can be reached is in your hands.

![A project of its own: its files on the left, the game running in the middle, and its light on the right.](pictures/project.webp)

## Open the folder

**Open a folder**, on the first page, takes any folder whose `package.json` asks for `@driftengine/core`.
Nothing is copied and nothing is sent anywhere. The files are read and written where they are, when you
press `Ctrl S`, and the project goes on being built as it was. A folder with no DriftEngine in it is not
opened.

It needs Chrome or Edge, which can write to a folder when you allow it.

## Run the game inside the studio

Start its own development server in a terminal, as you always do, and say its address over the view. The
game is there, to play.

To hold it in your hands as well, start it this way, in the folder of the project. It needs DriftEngine
4.19 or later:

```sh
npx @driftengine/mcp studio
```

That runs the project's own server and changes nothing in the project. A browser asks once whether the
page may reach apps on this device. That is your game, so allow it.

Then, in the studio:

- **Hold it still**, go on one step at a time, or let time go slower.
- **Take the camera** and look from anywhere, while the game goes on.
- **Light and air** is every light, colour and haze the game draws with. Turn them, and **Copy as code**
  gives you the lines to keep.
- **What is drawn** lists what is in the picture. Press **What is that?** and click on something to find
  it, hide it or move it.

## Give a name to your own numbers

What only your game knows, how fast somebody runs or how often an enemy fires, shows up there when the
game names it, with `tunable` of `@driftengine/tools`. What you settle on is written back where it stands,
in the code or in the JSON file it came from, and the words round it are left alone.

## Have the project looked over

**Check-up**, below the game, lists what would make the project easier to work with here: values in your
code that could be fields, a command that lets the studio see into the game, parts of the engine that are
of different versions, a page that refuses to be shown in a frame. **See the fix** shows the change line
by line, and nothing is written until you say so. Afterwards **Take it back** undoes it. What a program
cannot mend by itself goes to the agent.

## Write in it

Every file opens in the code editor, with the names of the engine and of the packages the project uses,
by its own `tsconfig.json`. Pictures and sounds are shown, and another can be put in the place of one. The
[agent](agent.md) reads, searches and writes the same files, has the compiler check them, and looks at
the running game.

## What stays outside

A scene tree, rules and timelines are for games made of files: nothing in a program says what they would
be. If you want those, [make a game of files](first-game.md) and write the rest of it in
[code of its own](../games/code-of-its-own.md).
