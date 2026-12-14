---
title: The studio
description: "DriftEngine Studio: an editor for games made of files, in a browser tab, with an agent, a code editor, play in place, and what each store asks for."
packages: ['@driftengine/game']
covers: ['DriftEngine Studio']
---

# The studio

DriftEngine Studio is an editor for [games made of files](games-as-files.md), in a browser tab at
[studio.driftengine.dev](https://studio.driftengine.dev). It needs no account and no installation: a
project is kept in the browser that made it, and can be downloaded at any time as the same folder
this section describes. It is made of the engine's own packages, so what it plays is what the player
plays.

## Make something

Start from one of ten small games, each of which can be won, a versus fighter and a street race
among them, from nothing, or from an idea said to an agent. Then:

- **In the view**, click a thing to pick it and drag its handles to move, turn or size it. `W`, `E`
  and `R` choose between them, `F` looks at what is picked, and `Ctrl+D` copies it.
- **In the tree**, drag a thing onto another to put it under it. A thing and everything under it can
  become a prefab, and every copy follows when the prefab changes.
- **In the inspector**, add a component and change its fields. Numbers can be dragged.
- **In the rules**, say what happens: when, if, do. Each rule reads as a sentence.
- **In the timeline**, set keys on anything that has a value: a door, a light, the hour of the day.
- **On a road**, pull its points into shape. The ground is levelled under it and the street along it
  follows.
- **Under Moves**, see each move of a fighter as its frames, scrub through it on the fighter in the
  view with its reach drawn, and change its numbers.

`Ctrl+P`, or the button at the top, plays the game where it stands. Every change
can be undone, whoever made it, and `Ctrl+K` finds any command.

## How it looks

**Game settings, Picture** has everything the renderer can be asked for, with the picture in sight while
it is changed: antialiasing by samples, over frames, or drawn smaller and rebuilt by
[DriftTR](../rendering/drifttr.md); how fine shadows are, and whether light through coloured glass is
coloured; reflections of what is in the picture, of the surroundings and in water; light that
[bounces](../rendering/driftray.md), once or traced; the tone curve, and a display with a high dynamic
range. Each is chosen for the device unless you say otherwise, and a phone keeps what is right for it
even then, except for what you turned off. The last group is for somebody who measures.

What belongs to one scene is under **World**: the hour or a photograph as the sky, haze that light
shows in, warmth, contrast, bloom, grain, and eyes that get used to the dark. What belongs to a lens is
on the **camera**: what is in focus, motion blur, and streaks at speed. A **light** can be a lamp, a
spot that throws a picture, or a panel as large as a window, and can shine as the `.ies` file of a real
lamp says. A **surface** has a finish, lacquer, cloth, brushed metal or glass, and takes the normal,
surface and glow maps that model programs save.

## Bring in an artist's work

Drop in a model: GLB, FBX, OBJ, STL, USDZ or 3MF. A card beside it says how large it is, how many
triangles it has, which clips, and whether its skeleton is a person's. If it is, it can be used as the
player, an enemy or a fighter with one press, or take the place of somebody already in the scene, and
it does every motion with no clips of its own. A file that is only motions, as the usual libraries
give a take "without skin", is given to whoever should learn it. See
[People, fights and races](people-fights-and-races.md).

**Make with words** asks a service you have an account with for a character, a model, a picture, a
sound or music: Meshy, fal, OpenRouter or ElevenLabs. Your browser asks them directly with your own
key, which is kept in that browser, and what is made is paid for there. An agent may ask for one too,
and you are asked first, every time. None of it is needed: people, cars, streets and surfaces are made
by the engine and cost nothing.

## By hand

Every file of the game opens in a code editor, scripts with completion and the compiler's errors as
they are typed. Connect a folder on your disk and the studio keeps it in step both ways: edit it in
your own editor or from a terminal, and the view follows; change something in the studio and the file
changes. That needs a browser that can write to a folder, which today is Chrome or Edge; in the
others, download the project and open it again.

## With an agent

The agent panel takes a game in words and makes it through the same edits a hand makes. It reads the
whole project, checks it, plays it with nothing drawn to prove that it can be won, and looks at
photographs of it. What it did is told as it goes, and one step of undo takes back each.

It uses your own account with a model: a key for Claude, OpenAI, Gemini or OpenRouter, kept in your
browser and sent to nobody else, or a model running on your own machine through any server that speaks
the same protocol, such as Ollama or LM Studio.

An agent you already have can do the same. The studio gives a link for it: add the link to Claude,
ChatGPT, Codex or anything else that takes an MCP server, and it works in the tab you have open while
you watch. Whoever has the link can change the project that is open, so make a new one when you are
done, which ends the old.

## Take it somewhere

| What you get         | What it is for                                                                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| A web build          | A folder that plays from any host, installs as an app and opens with no network                                                                       |
| A project            | The game with its sources, a typecheck, a test and the [packager's](../systems/packaging.md) configuration, for Windows, macOS, Linux and Android     |
| A store kit          | What itch.io, Steam, Google Play, the Microsoft Store and the App Store ask for: pictures in their sizes, words to start from, and the steps in order |
| A page on the studio | The game where others can play it, vote and say what they think                                                                                       |

Publishing on the studio needs an account, and a person looks at every game before anybody else can
play it.

A game has a version, three numbers like `1.4.0`, under its settings. A player reads it at the foot of
the first screen and of the pause menu, so they can say which one a remark is about, and two people who
compare a time or a score can tell that it was the same game. A script has it as `game.version()`.
When you publish a game again the studio offers the next number, and a number that people have played is
never used for anything else. What you say is new in it is shown on its page.

While a game loads it shows the mark of DriftEngine, in a download as on the studio.
