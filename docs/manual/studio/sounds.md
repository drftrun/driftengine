---
title: Sounds, music and effects
description: Give every step, shot, splash, engine and fire in a DriftEngine Studio game its own sound and effect, and every scene its music.
---

# Sounds, music and effects

Whatever makes a noise in a game says which noise, on itself. Pick it and open **Sounds**, under the
component that does it.

![The sounds and the effects of somebody who walks, with a file, a sound of the engine's and none.](pictures/sounds.webp)

Each of them takes one of three things:

- **A sound the engine makes**, from a list. The arrow plays it.
- **A file of yours**: MP3, OGG, Opus, WAV, M4A or FLAC.
- **None.**

**Loudness** is for all of one component, and what goes on for long says how far it is heard.

| On                 | It has a sound for                                                                |
| ------------------ | --------------------------------------------------------------------------------- |
| Character          | Jumping, landing, and each step as a foot comes down                              |
| Mind               | Its steps, and the moment it notices somebody                                     |
| Launcher, Lifetime | Firing, firing with nothing left, and what was thrown as it hits                  |
| Health             | Being hurt, being healed, and having none left                                    |
| Fighter            | Blows thrown, landed, heavy and guarded, falls and jumps. A move may have its own |
| Vehicle            | The engine, the tyres as they slide, the boost, and bumps                         |
| Race, Match        | The count, the start, a lap, the bell                                             |
| Water              | The sea or the stream as it goes on, and whatever falls into it                   |
| Particles, Light   | A fire that crackles, a tube that buzzes                                          |
| Motion, Solid body | A lift as it moves, a crate as it lands                                           |
| Trees and grass    | Birds or crickets among them                                                      |

The weather and the wind have theirs under **World, Air**. For a sound that comes from a place and belongs
to nothing else, add a **Sound**.

A **Room that echoes**, under **Add**, is a box where every sound is heard with its echo: a cave, a church, a
tiled hall. Its **Echo** says how much comes back and **Rings for** how long; it fades in over a metre of its
edge, and the music is never echoed. A storm's **Thunder** is heard after each strike, as long after as the
strike is far.

## Music

Every scene has music of its own, under **World, Music**. Choose one of the seven tunes the engine makes
(Calm, Wonder, Night, Tense, Chase, Fight and Arcade) or a file of yours. The arrow plays it, and a second
press stops it.

- **Before it** is played once as the scene begins, and the music follows without a gap.
- **Comes and goes over** is how long one piece takes to become the next. Where the next scene has the same
  music, it goes on as it is.
- **Goes round**, switched off, plays it once.

The first screen, winning and losing can have music as well, under **Game settings, Playing**.

To change it while the game is played, give a rule **Change the music**: calm until somebody is seen, then
tense. Turn it down with **Change the world** and **Volume**, over as many seconds as you like.

## Effects

What is seen as something happens is chosen in the same way, under **Effects**: sparks, smoke, dust, fire,
water, stars or nothing, in a colour of yours. How hard a blow shakes the picture is there as well.

## While the game runs

Every one of these can be changed by a game as it is played. A rule does it with **Change a setting** and
the name of the component and of the field, such as `character.stepSound`. So somebody walks on gravel and
then on wood, and a gun is quieter once it has a silencer.

A rule can also play one by itself, at any pitch, with **Play a sound**, and a timeline can have one on it.
