---
title: Scripts and shaders as nodes
description: See a DriftScript or a shader as nodes and wires in DriftEngine Studio, change it by hand, and watch it work. It stays one script, or one shader.
covers: ['Scripts as nodes', 'Shaders as nodes']
plain: ['Ctrl', 'Alt', 'Shift', 'Delete']
---

# Scripts and shaders as nodes

A script can be shown as words, as nodes, or as both beside each other. Open one and choose **Words**,
**Nodes** or **Both** over it.

![A script as nodes while its game runs: what happens at that moment is dashed, each value has its number under it, and the game is played in the corner.](pictures/nodes.webp)

**It is the same script.** Nothing is kept twice: each change to the nodes changes the words, and a line you
type appears as a node. So you can begin with nodes and go on in words, or have an agent write a script and
read it as nodes. Comments stay where they are.

## What the nodes are

- **Red** is when: in every step for each thing that has the script's component, when an input is pressed,
  when a message is heard, while two things touch.
- **Blue** does something in the game. **Purple** sets a value.
- **Grey** chooses: one way if something is so and another if it is not, or the same for each of many things.
- **Green** knows something: where a thing stands, what a variable is, whether there is a door.
- The signs between them, `+`, `<`, _and_, work something out of two.

White arrows say what comes after what. Round pins carry values, and a wire goes only where its colour fits:
orange for numbers, red for yes or no, yellow for words, blue for things. The thing a script is about is
nearly everywhere in it, so its wires are hidden: the pin says its name, and the wire appears when you rest
on the node.

## Change it

- **Pull a wire** out of a pin and let go on another pin. Let go on empty ground and a list opens with only
  what fits there; what you choose is joined at once.
- **Double-click** the board, or press **Add**, to look for anything by name.
- **Write in a pin** that has no wire: a number, a word, a tick. Names of inputs, variables, tags, things
  and sounds are offered as you type.
- **Cut a wire** by pressing it and then `Delete`, or with `Alt` and a click. What hung on it lies beside,
  with a dashed edge. It is in no script until you join it again, and it is not lost.
- **Delete** a node and the next one takes its place. What was inside a branch lies beside.

The lines at the head of a script, what it imports, reads and writes, follow by themselves. `Ctrl Z` takes
anything back, whether you typed it or drew it.

| To                      | Do                                      |
| ----------------------- | --------------------------------------- |
| Move about              | Drag the board, or two fingers on a pad |
| Look closer or farther  | The wheel, or pinch                     |
| See all of it           | `F`                                     |
| Choose several          | `Shift` and drag round them             |
| Copy what is chosen     | `Ctrl D`                                |
| Move what is chosen     | Drag it, or the arrow keys              |
| Lay the nodes out again | The last button over the board          |
| See a node's words      | Its right-click menu                    |

## Watch it work

Press **Play** while the nodes are open. The game is played in the corner of the board, with its keys, and
the nodes show what it does: the way the script takes at that moment is dashed, and under each node that
works something out stands what it was. A branch that is never lit is one the game never takes, which is
usually the answer to why nothing happens.

## Shaders as nodes

What something is made of, a picture over the whole screen and a sky are
[shaders of the game's own](../games/shaders.md), and each opens as nodes in the same way.

![A shader as nodes: its lines go down at the right, what each is worked out from stands to its left, and the ball beside them wears it.](pictures/shader-nodes.webp)

The order goes down here: each line of the shader is a node at the right, and to its left stands what it is worked
out from. A name the shader has given to something, `rim` here, is written where it is used, and its wire
appears when you rest on the node.

- **Add** has the settings of the shader, what there is to know of a point (where it is, which way it faces, the way to
  whoever looks), patterns such as noise and clouds, and everything that works one thing out of others. _Bright at the
  edge_ is several nodes at once, to begin from.
- **A new number, colour, switch or picture** under _Settings_ is a setting whoever wears the shader can change, and
  rules and timelines too. It is beside the picture at once, with its slider.
- **Press the arrow** under a step to add what comes next, or pull a wire out of it.
- **Pick a colour** where a step sets one, or type it as `#ff8800`.
- Green pins are two numbers, such as a place on a picture. Yellow ones are three: a colour, a place, a direction. A grey
  pin takes any of them.

Both of the graphics systems a browser may have, WebGPU and WebGL2, are asked about each change, and what is wrong is said
with its line. Until it is right again, the last one that was goes on being shown.

## Objects that bring their own script

A `.drft` file can hold what an object does beside how it looks: a door with its hinge and its script, a
lamp that flickers. Right-click a model in the scene that has a script and save it as `.drft`: the script goes
with it. Bring such a file into another game and the studio says so, lets you read it, and asks.
**Until you let it in, none of it runs.** After that it is a script of your game like any other.

On the command line, a [model made of steps](../content/drft.md) gets one with the step `behave`.
