---
title: Looking at a running game
description: One call in a game, and then pictures of any moment, what a change changed, what a picture costs, and the game on a phone or played by a script.
covers: ['Looking at a running game']
packages: ['@driftengine/cli', '@driftengine/core']
---

# Looking at a running game

A test cannot see. Whether a hand is in the rail, whether a change in one room made another one dark, whether
the start screen fits a phone in German: somebody has to look, again after every change, and nobody does. These
tasks look for you, and the same command gives the same picture each time.

## One call in the game

The tools do not know your game. So it says, once and while it is developed, where somebody can be put, what
they can do and whose camera it is:

```ts sample=first-game/main.ts#state
// What a player goes by, for the script that plays a round (`npm run play`), and what the tools go by: where to put somebody, what they can
// do and whose camera it is. `npx driftengine shoot --at tower --act jump --count 6` needs no more. A built game has none of it.
let toolView: ToolView | null = null;
/** Whether every shader of what there is to see is made. */
let isReady = false;
const PLACES: Readonly<Record<string, Vec3>> = {
  start: START,
  tower: [-6, 3, -6],
  corner: [9, 1, 9],
};
if (import.meta.env.DEV) {
  const ready = () => isReady;
  Object.assign(globalThis, { game: { round, player, orbs, renderer, ready } });
  forTools({
    ready,
    places: Object.keys(PLACES),
    put: (place) => player.teleport(...(PLACES[place] ?? START)),
    acts: { walk: { held: ['KeyW'] }, jump: { held: ['Space'], seconds: 1 } },
    camera: (view) => (toolView = view),
    state: () => ({ gathered: round.gathered, remaining: round.remaining, phase: round.phase.tag }),
  });
}
```

Every field but `ready` can be left out, and what needs it then says so. `import.meta.env.DEV` keeps all of it out
of what players get. These are the fields there are:

| Field                      | What it is                                                                              | Who asks for it              |
| -------------------------- | --------------------------------------------------------------------------------------- | ---------------------------- |
| `ready`                    | Whether there is something to look at: the level is there and nothing loads             | all of them                  |
| `places`, `put`            | Where somebody can be put, by name                                                      | `shoot`, `freeze`, `measure` |
| `acts`                     | What can be done: keys that are held, or a function that begins it, for so many seconds | `shoot`, `watch`, `listen`   |
| `camera`                   | Look from here, or let the game have its own camera again                               | `shoot`, `watch`             |
| `figures`                  | Who is in the picture: their joints and their pose as it is drawn                       | `watch`, and `shoot --near`  |
| `state`                    | How the game stands, printed beside a picture                                           | `shoot`                      |
| `saves`, `load`            | Saves by name, and how to go on from one                                                | `saves`, and `--save`        |
| `screens`, `show`, `boxes` | The screens of the interface, and every box on one that the game draws itself           | `ui-check`                   |
| `languages`, `speak`       | The languages there are                                                                 | `ui-check`                   |
| `qualities`, `quality`     | The levels of quality, by name                                                          | `measure`                    |
| `round`                    | A round played without a picture                                                        | `tryout`                     |

The tools start your project's own development server for as long as they need it, so what they see is what is on
the disk. Each of them takes `--backend webgl2`, `--phone`, `--size 1280x720` and `--save`, and `--device` for a
machine worse than yours: one with a weak card, no storage, or a file that does not arrive.

## Pictures

```sh
npx driftengine shoot --at start --act walk --count 6 --every 12
```

![Six pictures of one walk on a sheet: a figure on a green field with yellow orbs, each picture a fifth of a second later.](pictures/shoot.webp)

The clock stands still between the pictures, so walking is six moments of one walk and not six walks. `--after 90`
lets ninety pictures go by first. With `--of`, `--near hand.L`, `--from left` and `--away 0.5` it goes up to
somebody and looks at one of their joints. A file with a list of such shots, `--shots shots.json`, puts them all on one sheet.

## What a change changed

```sh
npx driftengine freeze before
npx driftengine compare before now
```

`freeze` takes a picture at every place the game has and keeps them under a name, with the commit they were taken
of. After your change, `compare` takes them again and shows the two side by side with what differs marked. It
ends with 1 where more changed than `--lets` allows, so a build can hold you to it. A change you did not
mean is on that sheet, in a room you had no thought of.

## What a picture costs

```sh
npx driftengine measure --places all --seconds 4 --most 16
```

```text
  start, as it is: a picture 0.43 / 0.60, processor 0.20 / 0.30, card 0.19 / 0.23, longest gap 4.4, 67 MB
    card by pass: frame 0.09, shadow.static 0.06, post.composite 0.02, text 0.01
    compiled late: directionalShadows+pointShadows|flat:normals~…|dark, 73 pictures after it was ready
```

Milliseconds, on average and what one picture in twenty is over. The second line is where the card's time
went, and the third is a shader that was made while somebody played, and a picture waited for it: ask for it with
`renderer.ready()` while the game loads. Measure on a machine that does nothing else, and on the one that is
slowest: `phone` tells the same from there.

## How people move

```sh
npx driftengine watch --act run --as running
```

This plays everything your people do, at 30, 60 and 144 pictures a second, at 8 to 20 as a machine draws that does not
keep up, and begun from several moments of a stride, and tells what nobody does: a foot that slides while it stands, a hand that leaps, a knee that bends the wrong way.
Each finding has a strip of pictures. With `--bare` it makes none, and tells the game so before its first line: a game that
asks `isBare()` leaves out what is only looked at, its level's models, light and hair, and a run takes a fraction of the time. `if (!isBare()) await loadLevel()` is all there is to it, with
`isBare` from `@driftengine/core`.

The ground people walk on has to be there all the same.

Each act is played alone and then all of them one after another in two orders, since what somebody did before changes how
the next one comes out. A figure whose `isStill` answers true may not stir at all in that moment.

Somebody with a gun says what they aim with `aims` in their figure: the end of the barrel, which way it points, what it is
aimed at, and how many shots went out of it. A shot that goes off while the gun is beside somebody's leg is told then, and so
is a gun that is held on something and points past it. Take the barrel from the pose as it is drawn, after the last thing that
moves a hand: a rule that keeps hands out of a body and runs later leaves the gun where the hand was. The command needs `figures`, and [people in a
world](../simulation/people-in-a-world.md) shows how to tell them.

## Every screen, every language

```sh
npx driftengine ui-check
```

Elements of the page are found by themselves, and a game that draws its interface tells its boxes. Each screen is
looked at in five sizes and in every language: text that is cut off, buttons that lie on each other, one that is too small for
a finger, one that goes past the edge.

## Played to the end

```sh
npx driftengine tryout --bot scripts/bot.ts --rounds 1000
```

A round is told as four functions, `reset`, `step`, `state` and `outcome`, and the bot is a file that says what to do in
each step. Nothing is drawn, so rounds go by as fast as your rules do, and it says how many were won, how many got stuck, and
which seed to play again to see it. `--wins 40` makes a share of the rounds a rule that a build can keep.

## Every save there ever was

```sh
npx driftengine saves saves/
```

Keep one save of each version you publish in a folder. This goes on from every one of them in turn. [Saves and
preferences](../systems/saves.md#a-save-that-outlives-its-version) is about writing them so that they last.

## On a phone, and at home

```sh
npx driftengine phone
npx driftengine lan
```

`phone` gives an address for a phone on the same network, and whatever the phone says, how fast it draws there and a
picture now and then come back to your terminal. The phone warns once that nobody vouches for the address, which is
your own machine. `lan` keeps the last build that passed its checks at such an address, for the people you live with:
each time you save, the game is checked, built and opened once, and only then is it what they get.

## From an agent

`npx driftengine shoot --at hall --json` answers with one object that names the picture. [An agent with the
engine's local server](../start/with-an-agent.md) has `look`, `play` and `measure` as tools of their own, and all the rest by way of
`run_tool`.
