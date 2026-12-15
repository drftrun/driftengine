---
title: Your first game in the studio
description: Make a small 3D game in DriftEngine Studio from nothing: a player, five coins, a rule that wins it and a counter on the screen, in ten minutes.
---

# Your first game in the studio

Five coins on a field, somebody to run after them, a number that counts them, and an end. It takes about
ten minutes and not a line of code.

## Start from nothing

Open [the studio](https://studio.driftengine.dev/make) and press **Start from an empty project**, under the
box. It asks how empty. Choose **A floor and somebody to walk**. The others are the same floor through
their eyes, from above or from the side, a car on open ground, and only a sky.

![The six ways to begin empty, in a list under the button.](pictures/first-start.webp)

There is a floor, a player and a camera that follows them. Press **Play** at the top and walk with `W` `A`
`S` `D`, jump with the space bar, and press **Stop**.

![An empty game: a green floor and somebody standing on it.](pictures/first-empty.webp)

## Add a coin

Press **Add** over the view and choose **Coin**. It is put in the middle and picked, so its settings are
on the right. Under **Place**, type `4` for X and `-3` for Z. You can also drag the arrows on it.

![The Add list, with shapes first and people after them.](pictures/first-add.webp)

A coin already knows what it is: it turns, it is taken by whoever is tagged `player`, and it adds one to
a variable called `score`. Those are its components, Motion and Pickup, and every number in them can be
changed.

![A coin, with its place and its shape on the right.](pictures/first-coin.webp)

Now press `Ctrl D`. That makes another one in the same place, picked, so give it a place of its own.
Do it until there are five: X `-4` and Z `-3`, then `6` and `-9`, `-6` and `-9`, and `0` and `-13`.

![Five coins around the player.](pictures/first-coins.webp)

## Say how it is won

A rule is a sentence: **when** something happens, **if** something holds, **do** this. This one is about
the whole scene, so it goes under **World**, at the very bottom, in **Rules of the scene**.

1. Press **Add a rule** and choose **None are left**. Write `coin` as its tag.
2. Press **Then** and choose **Win**.

![The rule, open: when none are left with the tag coin, win, with the words You win!](pictures/first-rule.webp)

Over it the rule reads as a sentence: _When no coin is left, the game is won_.

## Put the score on the screen

Open **Screen**, press **Add to the screen** and choose **Counter**. It shows `score` at the top right
without being told to.

![The Counter's settings, with the variable it shows.](pictures/first-counter.webp)

## Play it

Press **Play**, or `Ctrl P`, and take all five.

![The player running, with two coins to go and a three on the screen.](pictures/first-playing.webp)

![The end: You win!, and a button to play again.](pictures/first-won.webp)

That is a whole game. **Deliver** can make a web page of it as it is.

## Make it yours

Each of these takes a minute, and all of them can be undone:

- **World, Dusk** at the top of the list changes the sky, the light and the haze together.
- **Add, Enemy** puts somebody in it who runs after the player. Give the player **Health** with **Add a
  component**, and they can lose.
- Pick the coin's **Pickup** and choose another sound, or a longer reach.
- **Add, Moving platform**, and put a coin where only it can take you.
- Open **Agent** and say what you would like. It changes the same scene while you watch.
