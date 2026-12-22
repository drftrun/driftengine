---
title: Play with others
description: Make a multiplayer game in DriftEngine Studio: rooms joined by a link or a code, scores for each player, and a way to try it as two on one computer.
---

# Play with others

Say how many can play, and a game can be played in a room. People come by a link or a code of five
letters, with nothing to install and no account. There is no server to write and none to pay for.

**Dock Nine**, on the first page, is a shooter for up to eight people. Open it to see how one is made.

## Let more than one play

1. Open **Edit, Game settings, Online** and set **Players** to the most there can be.
2. Give whoever is played the tag `player`. Each person who comes gets one of their own, with everything
   that hangs from it: the camera follows theirs, and their keys move theirs.
3. Put empty things with the tag `start` where people begin. They come back at the one furthest from
   everybody else, looking the way it faces.

![The Online page of the Game settings, with the number of players and how they are kept together.](pictures/online-settings.webp)

Each player wears a colour of their own and has their name over their head. Both can be turned off.

## Try it as two

Beside **Play** there is **Play as two**. The view is cut in half, with a player in each, as two people
would have it on two computers. Press in a half to have the keys there.

![A game played as two, side by side, with the names and the points of both.](pictures/online-two.webp)

**Line** says how far apart they are. Choose **Another continent** or **A bad one** before you decide that
it plays well, because that is what some of them will have.

## What belongs to each, and what to all

Everybody sees the same world. Some values are each player's own:

- Health, the rounds in a gun and the speed of a car are theirs already.
- A variable is shared by all, unless **Each player's** is on beside it, under **Game settings,
  Variables**. A score usually has it on.
- A rule that comes about because of a player is about that player. **Add to a variable** gives them the
  point, **Say something** is read by them, and **Win** is theirs, which the others have lost.

Who beat whom is a rule too. _When_ something tagged `player` is beaten, _do_ add 1 to `points`, gives the
point to whoever did it. **Players** on the screen lists everybody with a variable beside their name.

## Somebody to play with

Whoever has nobody to send a link to presses **Quick match**. They wait, see how many are looking and how
many play, and are in a game with somebody who was looking too. Every game for several has it. Turn it
off under **Online** for a game that is meant for friends.

The first screen says how many others are there before anybody presses it, so two who come at the same
moment know that they are not alone. A player who has gone to another tab is not counted until they are back.

## Matches that count

**Ranked**, in the same settings, is for two players who play in step. Who wins goes up, who loses goes
down, and the game's page has a board of everybody.

- It counts on DriftEngine Studio, for people with an account. Each of them is asked once whether the
  game may know their name.
- The winner is whoever the **Win** action is about. In a fight that is the one who won it. One
  that is about nobody is a draw.
- Both computers have to say the same. Leaving before the end is a defeat.
- It takes five matches to be on the board. **Weeks in a season** says when everybody begins again, half
  of the way back to where they started. **Floors** are ratings that are not lost again until then.

## Two ways to keep a game together

| Kept together by        | For                                     | What it means                                                                                                                  |
| ----------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| One player's computer   | Shooters, adventures, races             | People come and go as they like. If whoever made the room leaves, somebody else's computer goes on with it                     |
| Every computer, in step | Fights, boards, anything of short turns | Everybody runs the same game from the same presses, and all of them begin together. A slow line is guessed ahead and corrected |

Both hide a slow line. In the second, your own press is seen a thirtieth of a second later and the others'
are guessed until they arrive, which fighting games call rollback.

## Where the rooms are

A room introduces people to each other, and from then on their computers talk straight to one another. Where
a network does not allow it, the room carries the game between them.

- A game on the studio's own page has rooms by itself, and its page is the link to send.
- A web build uses DriftEngine's rooms from wherever you host it.
- A web build has a `serve.mjs` beside it as well. Run it with Node on a computer at home, and the game and
  its rooms are there, with nothing of it on the internet.
- **Rooms are at**, in the same settings, is for a server of your own.

> [!NOTE]
> People in a room can see each other's internet address, as in most games where computers talk to each
> other. The first screen says so.
