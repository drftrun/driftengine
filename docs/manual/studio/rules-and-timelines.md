---
title: Rules and timelines
description: Say what happens in a game without code: rules that read as sentences, variables, messages, and timelines for doors, cameras, lights and cut scenes.
---

# Rules and timelines

## A rule is a sentence

_When_ something happens, _if_ something holds, _do_ these, in order. Every rule is written out as a
sentence over its settings, so a game can be read by somebody who did not make it.

Rules about one thing are on that thing, under **Object**. Rules about the whole scene are under
**World**, at the bottom. On a thing, **This thing** is the one the rule is on, and **The other** is
whoever set it off: what touched it, who pressed the button near it.

A few that most games have:

| When                                  | Do                                             |
| ------------------------------------- | ---------------------------------------------- |
| Something tagged `player` touches it  | Make this where it comes back to: a checkpoint |
| A button is pressed near it           | Play a timeline: a door opens                  |
| It is hurt, and a variable is below 1 | Say something, then go to a scene              |
| Every 10 seconds                      | Make a copy of a prefab at `#gate`             |
| A variable reaches a value            | Win                                            |

**Wait** goes between two things a rule does. **Only once** is in the rule's menu. **Send a message**
sets off every rule that waits for that word, which is how one switch moves three doors.

[Components and rules](../games/components-and-rules.md) lists everything a rule can wait for, ask and
do.

## Variables

A variable is a name with a value that the whole game shares: `score`, `health`, `has_key`. What each
starts at is under **Game settings, Variables**, where it can also be kept on the player's device until
the next time. On the screen, `{score}` in any words is the value as it is now.

## Timelines

A timeline changes things over seconds: a door that slides, a camera that flies over the valley, a light
that goes out, a line that is spoken.

![A timeline of a door, with a key where it is closed and one where it is open.](pictures/timeline.webp)

1. Open **Timeline**, at the bottom, and make one.
2. Pick something in the scene and press **Change something**: its place, its turn, whether it is there,
   or any setting of any component. The whole scene has the hour, the haze and the rest of **World**.
3. Put the playhead where you want, and a key with the plus on the track.

The round button records: with it on, whatever you change in the scene becomes a key at the playhead. A
key says how the value travels to the next one, evenly, slowly at the ends, or not until then. Sounds and
messages can be put on a timeline as well.

A rule starts it with **Play a timeline**, and another can wait for **A timeline ends**.

## When rules are not enough

A formula, a loop over a hundred things or a decision with ten branches is easier written. That is what
[Scripts and code](code.md) are for, and rules can speak to both.
