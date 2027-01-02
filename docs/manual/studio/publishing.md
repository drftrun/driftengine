---
title: Deliver and publish
description: Take a game out of DriftEngine Studio: a web page, a desktop or Android app, a kit for each store, or a page of its own where others play it and vote.
---

# Deliver and publish

**Deliver**, at the top right, has each place a game can go, with the steps in order.

![The Deliver window: the web first, then a project, desktop and Android, and the stores.](pictures/deliver.webp)

| What you get         | What it is for                                                                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| A web build          | A folder that plays from any host, installs as an app and opens with no network                                                                       |
| A project            | The game with its sources, a typecheck, a test and the [packager's](../systems/packaging.md) configuration, for Windows, macOS, Linux and Android     |
| A store kit          | What itch.io, Steam, Google Play, the Microsoft Store and the App Store ask for: pictures in their sizes, words to start from, and the steps in order |
| A page on the studio | The game where others can play it, vote and say what they think                                                                                       |

It is your game. A download has no account in it and tells us nothing, and you can sell it.

## Before you do

- **Problems** is empty, or you know why it is not.
- The name, what it is about and who made it are under **Game settings**. They are what the first screen
  and every store show.
- Play it once on a phone. Open the web build there, or the game's page.
- While it plays, the camera beside **Play** keeps a picture of the moment, and the round button beside it
  records a clip of it with its sound until it is pressed again; the clip is downloaded, for a store page or
  to show somebody.

## The version

Three numbers such as `1.4.0`, under **Game settings**. A player reads it on the first screen and when the
game is paused, so they can say which one a remark is about; emptying the word **Version** under **Game
settings, Playing** hides it. When you publish again the studio offers the next one, and a number that
people have played is never used for anything else.

## A page on the studio

**Publish**, at the top, puts it at `studio.driftengine.dev`, where others can play it in their
browser, vote and say what they think. You need an account for that, with Google or with an email address
that we send a code to. Whoever plays needs nothing.

It asks first who can play it:

| Who can play it  | What happens                                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Everybody        | A person plays it before anybody else can, usually within a day or two, and then it is on the list                                                                                                                                   |
| Only me, for now | A draft. It has a page only you can open, on any computer or phone you are signed in on; the people who run the Studio can see it too, but not change it. Send it again as it changes, and publish it from that page when it is done |

A game that is up can be made **private** under your name, **Your games**. Its page is gone for everybody
else, with its votes and comments kept, and it comes back as it was when you make it public again.

- The cover is a picture from the game, from your files, or of what is in the view right now.
- Two buttons in the corner of the game fill the browser's window with it, or the whole screen. They go when the
  pointer rests and while somebody plays. On a phone the button is under the game.
- **Full screen** turns a phone on its side. For a game that is held another way, choose **Upright** or
  **Either way up** beside **On a phone** in **Game settings**. A web build that somebody installs, and the
  Android and iOS apps of a downloaded project, are held the same way.
- Say what is new when you publish again. It is shown on the page.
- Whoever is signed in finds what they saved in it on every device they play on. A game says nothing for that, and
  neither you nor another player can see it.
- A game there can be 60 MB, so that it loads for anybody. A web build has no such limit.
- You can take it down again at any time.

## Going back to an earlier version

Where something in the last one is wrong, put an earlier one back while you mend it. **Choose version** is on the game's page, under your name, and in the
studio where you publish. It changes at once, for everybody who can open the game, and nobody has to look at it
again, because it was looked at when it first went up. The newer one can be chosen again in the same way.

- Its name, its description and everything people said stay as they are. Only what is played goes back.
- The files of a version are cleared a week after it was replaced or last opened, and then it cannot be put back.
- What somebody saved in a newer version may not work in an older one. On their account, the save of the newer one is
  set aside for 30 days before the older one writes over it, and they can go back to it on their own page.
- The next version you send still needs a number higher than any that was up.

## From a folder, with its key

A game kept in a folder, made with the editor on your computer or by hand, is sent with a key of its own and no
browser. Make the key on the game's page, under **Publish new versions by command**, and keep it where your other secrets are: it sends
versions of that game and does nothing else.

```sh
DRIFTENGINE_KEY=driftkey_… npx @driftengine/editor@latest publish my-game --news "Two more levels"
```

It sends what the studio does not have yet, and the game's code made as its players are sent it, without your comments.
`--dry` says what would be sent and sends nothing; `--words` takes the name and description in `game.json` to the page;
`--over` sends it over a version that somebody changed in the studio meanwhile, which is otherwise refused.

While a game loads it shows the mark of DriftEngine, in a download as on the studio.
