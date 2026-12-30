---
title: With an agent
description: Have an agent build in DriftEngine Studio: the one in the panel with your own key, one that runs on your computer, or the Claude, ChatGPT or Codex you have.
---

# With an agent

Say what you want and an agent makes it: a whole game from a sentence, or one thing in the one you have.
It changes the same scene you have open, plays the game with nothing drawn to see that it can be won, and
looks at the picture. You watch, and any step can be undone.

![The Agent panel, with the accounts that can be used.](pictures/agent.webp)

## In the panel

Open **Agent** on the right and choose who it is:

- **OpenRouter**, with one sign-in for many models.
- **Claude**, **OpenAI** or **Gemini**, with a key from your account there. Gemini's has a free
  allowance.
- **A model on this computer**, through Ollama, LM Studio, llama.cpp or anything that speaks the same way.
  Free, and nothing leaves the machine. **Look on this computer** finds one where each of those listens by
  itself, and **How to have one, free** says how to start one. Give it a context of 32,000 tokens: the
  studio tells such a model about the game in some five thousand, and it asks for the rest as it needs it.
  Measured on the studio's own work, a model of four billion did one thing in six; one of thirty-five billion
  that runs three at a time did four in six, slowly, on a graphics card of sixteen gigabytes.

A key stays in your browser and is sent to nobody but the one it is for. What the agent uses is paid for
in that account, and the panel shows how much was read and written.

## What it can do beside building

It works with the same things you do, and looks at what comes out:

- **Models**: makes them from shapes and mends those you brought, in [the workshop](workshop.md)'s own steps.
- **Baked light**: bakes the light of the scene and looks at it by itself.
- **Playing**: plays your game with keys, a gamepad, fingers that pinch and turn, the wheel, and a phone that is tilted, and
  takes pictures of what happens.
- **Scripts**: reads them as steps, a line for each, and writes them.

## Ask well

- Say what it should feel like, and not how to build it: _too easy_, _like the first warm evening of the
  year_, _they should be scared of the dark_.
- Show it a picture, with the button beside the words or by dropping one in.
- Pick something first, and _this_ is what is picked.
- Ask it to play: _Play it and tell me what is missing_.

**Ideas**, on the first page and in the panel, has beginnings of whole games to change and send.

## The agent you already have

Claude, ChatGPT, Codex, or anything else that takes an MCP server can work in the tab you have open. Press
**Connect** under **Your own Claude, ChatGPT or Codex** and the studio gives you a link to add to it. Then
talk there and watch here.

Whoever has the link can change the project that is open. Make a new link when you are done, and the old
one ends.

In a terminal, open your agent in the folder of a project: each one comes with a file that tells it how
the game is made and with tools to check it and try it. [Starting with an
agent](../start/with-an-agent.md) is about that.
