---
title: What the studio is
description: DriftEngine Studio is an editor for whole 3D games in a browser tab: what is where in its window, where your work is kept, and what it needs.
covers: ['DriftEngine Editor']
---

# What the studio is

[DriftEngine Studio](https://studio.driftengine.dev) makes whole 3D games in a browser tab. You build
the scene, say the rules, play it where it stands, and take it away as a web page, a desktop app or a
project. An agent can do any part of it with you, and you can do all of it by hand.

It is made of the engine's own packages, so what you see while you work is what a player sees.

![The studio with a game open: the scene's list on the left, the view in the middle, settings on the right and files below.](pictures/window.webp)

## What is where

- **On the left, the scene.** Everything in it, by name. The name over the list is the scene you are in,
  and a game can have as many as it needs. **Files**, beside it, is the same game as it is on disk: every
  file, in its folder.
- **In the middle, the view.** Drag to go round, turn the wheel to come nearer, and click a thing to pick
  it. [Building a scene](scene.md) is about this.
- **On the right, what is picked.** **Object** is the thing itself, **World** is the sky, the light, the
  weather and the scene's own rules, **Screen** is what is written over the game, and **Agent** is
  somebody to ask.
- **Below, the rest.** The game's assets, its materials and timelines, the moves of fighters, what the
  running game says, and anything that needs mending.
- **At the top, Play.** It plays the game in the same place, at any moment. **Deliver** takes it
  somewhere.

Everything can be undone, whoever did it. `Ctrl K` finds any command by its name, and a right click
shows what can be done to whatever is under it.

## Where your work is

In your own browser, on your own computer. Nothing is sent anywhere until you share it, and no account
is needed to make a game, to play it or to download it. It is saved as you go, and a project can be as
large as the computer has room for.

Because it is in the browser, clearing the browser's data clears it too. Keep a copy of what matters:

- **Download the project** at any time, under **Deliver, Project**. It is a ZIP of ordinary files, the ones
  [Games as files](../games/games-as-files.md) describes, and the studio opens it again.
- **Work in a folder** keeps the project on your disk, where Git, your own editor and your backups find
  it. See [Scripts and code](code.md).
- **Keep it on your account**, under the game's name, and open it from another computer.

## What it needs

A desktop browser with WebGPU or WebGL2, which today's Chrome, Edge, Safari and Firefox have. A folder on
your disk can be opened in Chrome and Edge, and in any browser through the editor on your own computer
(below). The studio itself costs nothing. An agent or a service that
makes models is paid for where you have an account with it, or runs on your own machine.

## On your own computer

The editor in the studio comes with the engine, and runs on your computer with nothing of ours in between:

```sh
npx @driftengine/editor@latest my-game
```

Open the address it prints, in any browser. It works in the folder you name: a game in it opens at once,
and with none, the one you begin is kept there, in step both ways with your own editor as **Work in a
folder** is. It is the same editor without an account: no projects kept online and no publishing on the
hub, while a web page, a desktop app or a project is delivered as it is here.

## Where to go from here

- [Your first game](first-game.md), in about ten minutes.
- One of the ten games on the first page, each of which can be won and taken apart.
- [Open a project of your own](your-own-project.md), if you already write games with DriftEngine.
