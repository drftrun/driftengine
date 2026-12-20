---
title: Menus and screens
description: Make a menu, a shop, a health bar or a sign in the world out of parts, and have the engine draw it: in recordings, under your shaders, on a desk and on a phone.
---

# Menus and screens

A score in a corner is under **Screen**, on the right, and is right for what is read at a glance. A menu, a
shop, a bag, anything with a list or with things to press, is a **screen** of its own. The engine draws it in
the picture of the game, so it is in recordings and screenshots, and a shader over the screen changes it with
the rest.

![A shop open over a game, its parts in a tree under it, and the fields of the one that is picked.](pictures/screens.webp)

## Make one

1. Open **Screens**, at the bottom, and press **New screen**. It starts as a shade over the game with a
   panel, a title and a button that closes it.
2. Press **Part** to add to whatever is picked. What can hold others gets it inside, and beside anything else.
3. Press a part in the view, or in the tree, and change it on the right.

Nothing on a screen has coordinates. A **column** and a **row** put what is in them one after another, and
each part is as large as what is in it, as all that is left, or as many pixels as you say. That is why the same
screen is right on a desk and on a phone. The three buttons beside **Part** show it at the size of either, and
of a phone held upright.

Drag a part in the tree to move it. `Ctrl C`, `Ctrl V` and `Ctrl D` copy, paste and double one with all that is
in it, also from one screen to another.

| Part        | For                                                                      |
| ----------- | ------------------------------------------------------------------------ |
| Column, row | Putting things one under another, or side by side                        |
| Panel       | The same, on a plate. A large pale one is the shade behind a menu        |
| Words       | A title, a line, `{score}` for a variable and `{jump}` for the key of it |
| Picture     | An icon or a photograph of yours                                         |
| Button      | Something to press, with words or with other parts on it                 |
| Bar         | How full a variable is: health, time, fuel                               |
| Switch      | Turns a variable on and off                                              |
| Slider      | Sets a variable between two numbers                                      |
| List        | More than there is room for: it scrolls                                  |
| Space       | Pushes what is round it apart                                            |

## What a press does

**When it is pressed** holds the same steps as a rule: take five coins away, play a timeline, change a setting
of a thing, go to a scene. **It can be pressed only if** holds the same questions: five coins or more. Until
then the button is pale, or not there at all if you choose that. On any other part the questions say when it is
shown, so a line that says **Sold** is there only once it is.

## Bring it up

A rule shows it: **A button is pressed near it**, then **Show something on the screen** with the name of the
screen. Another takes it away, and so does a button on it. **Up from the start** has it there as a scene
begins.

**Holds the game** makes it a menu. The game waits behind it, and the pointer, the arrows, `Enter`, `Escape`
and a controller are the menu's. Switched off, the game goes on under it, and touches that are not on a button
go through to the game.

A script shows one with `game.showScreen("shop")` and takes it away with `game.hideScreen("shop")`.

## In the world

Give a thing a **Display** and say which screen is on it. Turned to the camera it is a name or a health bar
over a head. Not turned, it is a sign on a wall or a terminal, whose buttons are pressed by pointing at them
from near enough. On a display, a bar of `health.left` that is full at `health.amount` shows the health of the
thing it is on, or of the one that thing hangs from.

## One look for all of them

Press the name of the screen, over its parts, for **Theme of every screen**: the colours, the corners, the
space between things, the size of the letters and what a button does under the pointer. A part says something
else for itself only where you change it there, and **On this screen alone** changes one screen.

Letters are made from the fonts of whoever plays, in any language, or from a font file of the game. Nothing is
fetched for them.

## The score as well

**Game settings, Playing, What lies over it** has the engine draw what is under **Screen** too. Choose it to have
the score in recordings, or under a shader over the screen. The page is the usual choice because its letters are
as sharp as the display: on a phone the game's picture has fewer pixels than the screen, and letters in the
picture have as many as it does.

The menu before a game starts, the pause and the end are the page's either way.
