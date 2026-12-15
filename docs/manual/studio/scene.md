---
title: Building a scene
description: How to move about, place things, use components, prefabs, roads and terrain in DriftEngine Studio, and how to keep a large scene in order.
plain: ['Home', 'Shift']
---

# Building a scene

A scene is a list of things, and a thing is a name, a place and the components on it. Everything in this
chapter is a way to change that list.

## Move about

| To                   | Do                                             |
| -------------------- | ---------------------------------------------- |
| Go round             | Drag in the view                               |
| Slide                | Hold the space bar and drag                    |
| Come nearer          | Turn the wheel                                 |
| Fly                  | Hold the right button, and use `W` `A` `S` `D` |
| Go to what is picked | `F`                                            |
| See everything       | `Home`                                         |

The coloured figure at the top right looks from a side when you press one of its ends. The camera button
beside it looks from the game's own camera, and can put a new camera where you are looking from.

## Place things

Press **Add**, or `Shift A`, and write the first letters of what you want. Shapes, people, cars, lamps,
water, trees, a road, sounds and cameras are all in one list, and so are your own prefabs and files. A
right click in the view adds something right there.

Click a thing to pick it, and `Shift` click to pick more. `W` moves, `E` turns and `R` sizes, by the
handles on it. `G` hides the grid and the marks. The grid button makes everything go in steps, and a
right click on it says how long a step is.

![The player picked, with the handles on them and their settings on the right.](pictures/picked.webp)

## What a thing is made of

**Object**, on the right, has a card for each component of what is picked. A number can be typed, or
dragged by its arrows. The dots on a card put it back as it usually is, copy it or take it away, and a
word held under the pointer says what a setting does.

**Add a component** is how a thing learns to do something: to be solid, to walk, to have health, to be
picked up, to shine, to make copies of something else. [Components and
rules](../games/components-and-rules.md) has every one with its settings.

A **Joint** holds a thing whose body falls to another thing, or to where it is: a hinge for a door, which can
have ends and a motor, a ball, a rope, a weld or a slider. **Add** has a door on a hinge and a crate on a rope
to start from. A joint can break under a pull, and says so in a message rules can wait for.

A **tag**, under the name, is how rules speak of a thing without naming it: `#enemy` is all of them.

## Keep it in order

- Drag a thing onto another in the list and it goes with it: a torch in a hand, a door in a house.
- `Ctrl G` groups what is picked. `F2` renames. `Ctrl F` finds.
- The eye hides a thing until a rule shows it, and the lock keeps it from being picked by accident.

## Make many of one

Right click something and choose **Make a prefab of it**. From then on it is in **Assets** and in **Add**,
each copy follows it when you change it, and a copy can still have a setting of its own. A spawner, a
launcher and a rule make copies of a prefab while the game runs, which is where waves of enemies and
bullets come from.

## Ground, roads and streets

**Hills** is ground made from a number: another number, other hills. Trees, grass and flowers stand on
whatever is under them.

**Road** is a line of points. Pull them into shape in the view, and the ground is levelled under it, with
the lanes, the kerbs and the barriers drawn along it. **Street** puts buildings along the nearest road,
and **Race** makes laps of it.

![A city street at night with the road picked, and a list of the points it goes through.](pictures/road.webp)

## More than one scene

The name over the list opens the others, and makes new ones. A rule goes from one to another with **Go to
a scene**, and variables go along. Which one a player starts in is under **Game settings**.

## Scenes to choose between

A game with several places, tracks or arenas can ask which one. In each scene that can be chosen, switch on
**World, Stage, Can be chosen**. From the second one on, a screen with all of them comes up before the
game begins, and again from its pause and its end.

Give each a picture and a few words there. **What the view shows now** takes the picture from where you
are looking. Without one, the card has the colours of the scene's sky.

In a game played together, whoever runs the room chooses. A rule can bring the screen up at any moment
with **Let them choose a stage**.
