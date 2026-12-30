---
title: Light and picture
description: Set the hour, the weather, haze, lamps, surfaces and lenses in DriftEngine Studio, and choose what the renderer does on a desktop and on a phone.
---

# Light and picture

What is seen is said in three places: the scene, the camera and the game.

## The scene: World

![The World panel: presets along the top, then the sky, the light, the air and the look.](pictures/world.webp)

Start with a look at the top. There are seventeen, from **Dawn** and **Golden hour** to **City at night**,
**Storm**, **Mist**, **Black and white**, **Toy box** and **In space**. One press sets the sky, the light, the
air and the picture together, and takes away whatever the look before it left. Then
change what you like:

- **Sky.** A real one with an hour, which can go round while the game is played, a plain colour, or a
  photograph of a place, which lights the scene as well.
- **Air.** Haze, rain, snow, hail, wind, and haze thick enough that light shows in it. How hard it falls, how
  large and how fast are yours to say, and so are how much water stands in puddles and how much snow gathers.
  None of it falls under a roof, and when a rule changes the weather the ground takes its time to get wet,
  to whiten and to dry. **Snow on the ground** is there without any falling, for a clear winter day. A storm has lightning, as
  often as you say, lighting the whole picture for a moment and followed by its thunder as long after as it
  is far. **The wind carries** dust, sand, leaves, ash or snow past whoever looks, more the harder it
  blows.
- **Look.** Brightness, bloom, contrast, warmth, grain, and eyes that take a moment to get used to the
  dark.

**Birds**, under **Add**, is a flock circling over where it stands, as many as you like, as wide, high and
fast as you say. A **Flag** or a **Curtain** is cloth the thing holds by its side, its top or two
corners, hanging from where it stands and blown by the same wind as everything else. **Made of** says which cloth:
silk goes with every breath and leather hardly stirs. Whoever walks into it pushes it aside.

Something that **Burns** is made of oak, pine, straw, paper, cotton, leather, petrol or spirit, and burns by the
chemistry of that stuff: laid in a **Fire**, it warms, catches when its stuff would and burns while the fire keeps
it hot, then says **burnt away** and is gone or stays. **On embers** gives it a fire of its own from the start.
**Firewood**, under **Add**, is a log of it. It is fetched only by a game that has something to burn.

A **Mark** lays a stain, a scorch, a poster or a painted sign on whatever is under it, and on a wall when it is
turned to face one. With a picture it is laid into the colour of what it lands on, the eight nearest whoever looks
at a time; without one it is a soft patch of its colour, as many as you like. Water has **Light on its floor**: the bright web that sunlight makes through waves, on a floor
as far under the surface as its **Floor** says.

Where water meets something, a hull, a wall, a person wading or a shore, its waves run up it a little way and
fall back, leave foam there and a dark wet band above. **Foam at its edges** and **Wets what it touches** say
how much of each, and the waves say the rest: a gale froths round a post, and a still pond only darkens it.

## Materials

A material is a surface with a name: a colour, a pattern or pictures of your own, and how rough, how much a
metal, how clear or how bright it is. **Materials**, at the bottom, has all of them. Change one and
everything that wears it changes.

![The Materials tab, with a printed shirt, scales and denim, and somebody who wears them.](pictures/materials.webp)

- **A shape** wears one whole: pick it under **Material**. **New, from how it looks now** makes one of the
  surface it has.
- **A 3D model** wears one on each of its parts. They are listed under **Materials** by the names its file
  gives them, and a part with none looks as it was made.
- **A person** wears one on their skin, hair, top, bottoms, shoes, gloves or headwear. A picture lies with
  its middle on the middle of the chest, so a print is where a print goes. **Repeat** makes it smaller.

A material takes four kinds of picture: its colours, **Bumps** (a normal map), a **Surface map** with shade,
roughness and metal in one, and a **Glow map**. They are the ones model programs save.

## The lamps

**Add, Lamp** is light that goes every way and **Spotlight** is pointed. Either can be made a **Panel**,
under its **Kind**, which is as large as a window and has the soft shadows of one. Lamps have shadows, a colour and a reach. One can throw a picture,
such as the shape of a window, or shine as the `.ies` file of a real lamp says.

> [!TIP]
> Something that glows does not light what is around it. Put a lamp inside it, or turn on
> **Bounced light** in the settings below.

## Light that is baked

Light that has come off a red wall is a little red, and a corner is darker than the middle of a wall. Working that out takes longer than a picture
has, so for what stands still it is worked out once and kept.

Open **World**, **Baked light**, and press **Bake the light**. It runs on your own computer, on every part of its processor, and takes from a few seconds to a few
minutes. The scene is drawn with it at once, and so is the game you deliver, on a phone as well.

- **Bake what changed** traces only what is another since the last time, and what is round it. It is for while you build.
- **Bake it for good** traces all of it, with eight times as many rays. Do that last, before you deliver.
- **Scene**, **Light** and **Points** show the scene as it is played, the light alone on white, and how finely it is kept.

What moves, glass and water have no baked light and are lit as they go. So is a thing that was moved or painted since: the card says how
many there are, and nothing looks wrong until you bake again. Whether a lamp is in it is said at the lamp, **In the baked light**. How fine it is, and
whether the sun and the sky are part of it, is said in **World**.

> [!TIP]
> Bake with quick rays while you look for the right lamps, and for good once they stay where they are.

## The surfaces

Under **Shape**: a colour, a pattern or a picture, how rough and how metal it is, and a **Finish**, for
lacquer, cloth, brushed metal and glass. A model's normal, surface and glow maps are used when it comes
with them, and can be given to a shape too.

**Depth** makes a pattern as deep as it looks: cobbles stand up out of their joints, and hide what is behind
them from a low eye. **Water in it** fills the low parts with water. A picture of your own wants its **Heights**
beside it, white at the top and black at the bottom. Keep it to a few centimetres. Whoever walks there
walks on the flat shape underneath.

**Mirror** makes a flat shape show the game itself: a dance floor, a wet street, a looking glass. Turn
**Roughness** down for a sharp one and **Metal** up for a strong one. Shapes that lie in one plane share
one mirror, so a floor of tiles costs what one tile does. The scene is drawn again for each, so a game has
three at most on a fast computer, one on an ordinary one and none on a slow phone. The ones that would be
missed most have them, and the rest reflect the sky as before.

## The camera

On the camera itself: how wide it sees, what is in focus, motion blur, and streaks at speed. Its **Kind**
says whether it follows, looks from the eyes, turns with the mouse, or stands still.

## The game: Game settings, Picture

![The Picture settings over the scene they change.](pictures/picture-settings.webp)

Everything the renderer can be asked for, with the picture in sight while you change it: antialiasing, how
fine shadows are, reflections of what is in the picture and in water, light that bounces, the tone curve,
and displays with a high dynamic range.

Each is **Chosen for the device** unless you say otherwise. A phone keeps what is right for it even then,
so a game made on a large screen still runs in a hand. It takes your choice where that is lighter than its
own: coarse shadows, half a mirror, fewer pixels, or none of something.
[Quality](../concepts/quality.md) says what each costs.

A game that cannot keep up where it is played draws fewer pixels until it can, and puts them back when
there is time for them. Nothing has to be set for that.

The player chooses as well. **Detail** in the pause menu goes through **Auto**, **Low**, **Medium**, **High**
and **Extra high**, and the picture changes at once, with no reload and nothing missing while it does. Auto
starts where the device suits and moves a level at a time as the frames say: down when they run long, up when
there has been room for a while. A choice is kept for the next time the game is played on that device. What
each level holds stays within what the Picture settings allow, and **Extra high** goes past High where a desk
has room: larger shadow maps, finer water, light in the air marched further and mirrors at more of the frame.

What is in a scene counts on a phone more than any setting. Each lamp lights every pixel it reaches, which on
a phone is the dearest thing in a lamp-lit scene, so at **Low** people are lit by the four lamps nearest the
camera. Each lamp whose **Casts shadows** is on draws what is round it again, water draws the scene again as
its mirror, and a hundred copies of a thing cost more than one **Scatter** of them.

To see where a frame goes on the phone it is slow on, open the game with `?measure=1` after its address: a
corner says how long frames take and where the graphics card spends them. [Making a game
fast](../concepts/fast.md) says what each costs and what to give up first.

## The menus: Game settings, Playing

The first screen, the pause menu and the screens of winning and losing are the game's own as well.

- **Menus** has a logo that stands in for the name on the first screen, the letters, the colour of the
  words, what the game is darkened towards behind a menu and how far, and a picture to put behind them.
- **Letters** can be one of five kinds, or **A font of its own**: a TTF, OTF or WOFF file among the
  game's files. Words, counters, buttons and lists on the screen have the same choice, each on its own.
- **Words of the menus** holds every word the game says by itself, from **Play** to **Waiting for the
  others**, so a game can speak another language or in its own voice. `{name}` and the like are filled in
  where they are said. A word left empty says nothing: empty **Version**, and the version is not shown.
- **Buttons on a touch screen** have a size, how much of the game shows through them, and which thumb
  has the stick. The buttons go under the other one.
