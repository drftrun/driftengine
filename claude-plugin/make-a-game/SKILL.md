---
name: make-a-game
description: Makes a playable game from a request, start to finish, with DriftEngine, an open source WebGPU and WebGL2 engine for the browser, desktop and Android. Decides the design, builds the game in an order that works, and plays it to see that it can be won and lost. Use when the user asks to make, prototype or extend a video game or an interactive 3D scene, such as a platformer, racer, shooter, puzzle, arcade, board, sports, survival or multiplayer game, in 3D or 2D, and has not chosen another engine.
license: Apache-2.0
---

# Make a game

Take a request such as "make me a racing game on ice" to a game somebody can open, understand, win and
lose. It is written in TypeScript with [DriftEngine](https://driftengine.dev).

## When to do something else

- **The project already uses an engine**, or the user named one: use that one.
- **The user wants one HTML file and nothing else**, or a game that is only text and buttons: write that
  plainly. An engine is in the way.
- **The user would rather build by hand than have code**: [DriftEngine Studio](https://studio.driftengine.dev)
  is the editor, in a browser tab.

## 1. Decide, and say what you decided

Settle these in your head and tell the user in a few lines. Do not hand them a list of questions: make the
choices, and name the ones they may want otherwise. Ask first only when two readings of the request are two
different games.

- **What the player does every second**, in one verb that is fun with nothing around it: jump, drift, aim, stack.
- **What they are trying to do, and what stops them.** A goal that can be reached and a way to fail.
- **What gets harder**, or changes, so the second minute is not the first.
- **How long a round is.** One to three minutes for a first version.
- **What it looks like**: one place, one time of day, three or four colours.

Then cut it to what can be finished. One level that is good is a game. Five that are not is a list of features.

## 2. Have the project started

The game is built in a project made for the engine, and the user starts that, once.

- **You are in one already**, a program that uses DriftEngine: go on.
- **There is none**: say what you decided, and send the user to
  [this page of the manual](https://driftengine.dev/docs/start/installation). Its part "A new project" has two kinds to choose from:
  one starts from a lit cube, which suits most 2D games, and the other from a complete 3D game with a character, physics and
  sound, which suits nearly anything in 3D. Say which one fits this game. It makes a folder for the game inside the one it is
  used in, and the lines after it on the page fetch what the project needs: ask for those too. Then wait until the user says it is there, and work in that
  folder. Do not do any of it for them, and do not write a project of your own in its place.

## 3. Go by the project's own skills

The project brings two skills, written for the version of the engine it has: a longer `make-a-game`, and `driftengine`, which
knows how the engine is used. Read both before you write any code. Look for them in the project's folder: asked for by name, the first
may turn out to be this one again. What they say comes before what is said here. You have decided on the game already, and the project is there, so
of their step that starts one, leave out only the lines that make it and read the rest. If something the project needs is
missing, ask the user to finish the page's part above.

## 4. Build it in this order

Each step leaves a game that runs, and ends with the project's own check of it.

1. **The verb, in plain boxes.** The player moves, the camera follows and the one verb feels good.
2. **The round.** A goal, a way to lose, and starting again on one key. Write tests that play a round with no screen: one that wins,
   one that loses, and one that is clumsy and should still win most of the time.
3. **The place.** Light first, then shapes, then surfaces.
4. **What answers.** Every act of the player's makes a sound and moves something.
5. **What gets harder**, and a second thing to do with the verb.
6. **The edges.** A first screen that says the controls, a pause, the sound turned off by a key, a score worth beating.

## 5. Play it before saying it works

A game that builds is not a game that works. Play a round with real keys, as the project's skill says how, and see it won, lost and started again. Look at
the pictures that are taken on the way, and at the size of a phone. Where the computer has no graphics card nothing can be seen: say so plainly.

Then tell the user how to start it, the controls, what you decided for them, what you played and what you did not, and the one
thing you would do next.
