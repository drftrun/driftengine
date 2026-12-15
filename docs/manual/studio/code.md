---
title: Scripts and code
description: Write DriftScript and TypeScript in DriftEngine Studio with the whole engine's names known, and keep a project in a folder of your own, in step both ways.
plain: ['Alt']
---

# Scripts and code

Every file of a game opens in the studio's own editor, with completion, the engine's documentation under
the pointer, and what the compiler says as you type. There are two languages, for two kinds of work.

## DriftScript, for what a thing does

A script makes a component of your own: its settings show on the right like any other's, and it says what
happens each step. It is small, it is safe to run from anybody, and it can be changed while the game
plays.

![A script open in the middle, with the scene it belongs to on the left.](pictures/script.webp)

**Add, Script** starts one from a piece that works. [DriftScript](../scripting/driftscript.md) is
the language, and [What a script can reach](../scripting/reach.md) is every function it can call.

## TypeScript, for anything

**Add, Code** makes `code/main.ts`, and asks what it is to begin with: a component, something to draw,
screens of your own, or the whole page. It can import any package of the engine, so it can do whatever
the engine can: another way to move, a shader, a menu, a kind of game nobody has made.

![TypeScript in the editor: a component called bob, and what it does each step.](pictures/code.webp)

[A game's own code](../games/code-of-its-own.md) is the chapter about it, and a game you download builds
it from DriftEngine 4.19 on. It is a program and not a
file of settings, so a game that came from somebody else asks you before its code runs, and lets you read
it first.

Hold `Alt` over a number and drag, and it changes while you watch the game.

## Every file

**Files**, on the left beside **Scene**, is the project as it is on disk. A press on a scene or a prefab
opens it in the view, and a press on anything written opens it as text. Right click a file to rename it,
and everything that names it follows; to duplicate it, to save a copy, to read it as text or to delete it.

## When the game is all yours

A game can leave the editor behind and be a program of its own. Delete `game.json` or the last scene in
**Files**, and the studio says what that means and asks: from then on the game is run by `code/main.ts`
alone, with the whole page in its hands. The studio shows its files, plays it, and publishes and delivers
it as before, and has no scene, object or rule to show.

**Bring the editor back** is in the view, and Undo does it too.

## When something stops it

**Problems** lists what the checks found, and a press goes to the line. **Console** is what the running
game said, and an error there names the file and the line that you wrote.

## In a folder of your own

Under the game's name, **Work in a folder** puts the project on your disk and keeps the two in step: edit
a file in your own editor, or let an agent in a terminal do it, and the view follows. Change something in
the studio and the file changes. Put the folder under Git and you have every version of it.

That needs a browser that can write to a folder, which is Chrome or Edge. In the others, download the
project and open it again.
