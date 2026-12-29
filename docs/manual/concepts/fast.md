---
title: Making a game fast
description: Where a frame goes and how to measure it, then what to give up first: pixels, lamps, what is drawn twice, small triangles, beams and the start.
packages: ['@driftengine/core', '@driftengine/game']
---

# Making a game fast

Measure first, on the device that is slow, and give up what costs the most and shows the least. The numbers on this
page were measured on real hardware, most of them by a consumer making a game for phones, and each says what
it was measured on. A desk's GPU is a poor guide to a phone's: a main pass of 1.3 ms on a desktop card took more than 60
ms on a phone drawing a small part of its pixels, so a game that is fast here has proved nothing there.

## Measure where the frame goes

`gpuTiming` asks the renderer to time its passes, and `renderer.gpuTimer.poll()` hands back a sample a few frames late:
the three slots on both backends, and on WebGPU every pass by the name it was drawn under. WebGPU can only be asked as
the renderer starts, so it is an option of `createRenderer`.

```ts sample=snippets/fast.ts#measure
/**
 * The GPU's time for each pass by its name, on WebGPU; the three slots on WebGL2. Asked for when the renderer is made,
 * because WebGPU can only be asked then. A sample arrives a few frames late and not every frame.
 */
export async function timedPasses(canvas: HTMLCanvasElement) {
  const { renderer } = await createRenderer(canvas, { gpuTiming: true });
  return (): Readonly<Record<string, number>> | null => {
    const sample = renderer.gpuTimer.poll();
    if (sample === null) return null;
    return (
      sample.passes ?? { shadows: sample.shadows, reflection: sample.reflection, rest: sample.rest }
    );
  };
}
```

A game made of files measures itself: `openGame({ measure: true })` keeps the average frame, the worst and the GPU's
time by pass, `player.measured()` says them, and the player page shows them in a corner with `?measure=1`, on a
delivered game and on the studio's play pages alike.

Three things make a number lie. **A phone heats**: one measured from 66 ms to 137 ms over four minutes with nothing
changed, so compare a change with the rows either side of it in time and not with the first. **A phone's GPU steps its
clocks**: one flipped between sixty frames a second and fifteen to twenty-two every second or two, whatever was drawn. **And some
browsers' timestamps are not true**: one read 64 ms of GPU time for frames shown sixty a second, and another 3,300 ms
for frames of 170. The timer stops believing a browser that keeps saying what could not have happened, and says so once
in the console.

## Fewer pixels first

Pixels are the lever that moves in a frame and in small steps, so it is the first. `maxDevicePixelRatio` and
`maxDrawingBufferPixels` are the profile's ceiling, and `applyResolutionScale` draws a share of it, which
`DensityGovernor` moves by the frame's time and gives back where a drop bought nothing. Given the card's own time as
well, it leaves the picture alone when the frame is late for the processor's sake, which fewer pixels do not help.

```ts sample=snippets/fast.ts#density
/** Fewer pixels first: a share of the profile's density, moved in small steps by the frame's time. */
export function holdTheFrame(renderer: RendererApi): (dtSec: number, hidden: boolean) => void {
  const density = new DensityGovernor({
    ceiling: renderer.resolutionScale,
    apply: (share) => renderer.applyResolutionScale(share),
  });
  return (dtSec, hidden) => {
    /* The card's own time where it is measured (`gpuTiming: true`): late for another reason, the picture stays sharp. */
    const sample = renderer.gpuTimer.poll();
    const gpuMs = sample === null ? null : sample.shadows + sample.reflection + sample.rest;
    density.observe(dtSec, hidden, gpuMs);
  };
}
```

Everything else a level means moves through `setQuality`, a whole profile at a time, and `LevelGovernor` moves between
a game's own levels: down after bad windows in two of the last three, so a phone whose frames flip still steps down,
and up only where the GPU's own time says there is room. A game made of files has both behind its Detail choice, Auto
by default.

## Lamps light every pixel each

Every lamp the frame chose is a turn of the lit loop for every pixel it might reach. On a desk that is cheap; on a
phone's GPU it was not. Measured on one at 343 by 705: about 2.6 ms a lamp, so sixteen lamps were most of a frame, and
four of them half of it. Fewer lamps is not the whole answer, because the frame chooses its lamps and not each pixel,
and eight in place of sixteen visibly darkened the characters there.

`lampLimit` is the answer for what covers much of the screen: a material lit by its first lamps leaves the loop there,
in the order the frame handed them over, nearest the camera first. A character lit by four while the floor keeps sixteen is most of
the saving with none of the floor going dark.

```ts sample=snippets/fast.ts#lamps
/** What covers much of a small screen and is lit by many lamps takes the first four; the floor keeps them all. */
export const CLOSE_UP: SurfaceMaterial = { lampLimit: 4 };
```

`lightChannels` decides which lamps light a surface at all, and the clustered path, `clusteredLights`, gives each part
of the screen only the lamps that reach it. A lamp's shadow is the lamp's world drawn again, face by face, so give
shadows to the one or two that matter.

## What is drawn twice

A mirror, the water's reflection and a surface mirror draw the world again, and their cost is the drawing and not its
light: lighting one mirror with four lamps in place of sixteen saved 0.07 ms on a laptop. A reflection probe draws it six times when it bakes. One water and not five; a mirror where it is seen.

## Small triangles

A GPU shades pixels in blocks of four, so a triangle smaller than a pixel costs a block for one pixel's worth. Hair
cards, a dense model far away and grass are where that happens. On one laptop the characters were 20 ms of a 47 ms frame
and their hair 11 of those. A model drawn by its height on the screen at a lighter mesh, with a margin so it does not
flip back and forth, cut one game's characters from 352,000 triangles to 174,000; a lighter mesh for what casts a shadow
helps the same way. A real person is for the few seen near, and its hair can be its outer layer alone where the frame is
tight.

## Beams and air

A beam marches through the air, and its cost grows with its samples and its pixels. `lightVolumeHalfResolution` marches
at half size and adds it back by depth, which took a main pass from 2.56 ms to 1.90 ms at one game's lowest level. Thirty
two samples cost 4.3 ms of a 12.3 ms frame at 1440p on one laptop, and ten looked the same there: `lightVolumeSamples`
is worth lowering until a beam bands, and no further. On the engine's own beam page sixteen stays within two levels of
255 of thirty-two and twelve within four, so a game made of files takes twelve at its lowest level, sixteen at its
middle one and thirty-two above.

## The start

A shader compiled the first time it is needed stops the frame that needs it. Under `pipelineCompile: 'skip'` everything
compiled at once held one page still for 3.5 s; a part of the scene at a time, with `ready()` between, held it at most
0.3 s. A feature first used after the first frame compiles the lit shaders again, so one game sets every material once
and lays one overlay before its first frame; with that and a part at a time, its first visit went from 26 s to 11.
`litFeatures` says the same beforehand, with no material set to say it: name what the scene's materials will ask for,
such as `['detail', 'overlay']`, and the lit shaders are compiled with them once. `movingSun` is the same for the sun's
moving shadows. One game drew all of its rooms behind its loading screen and compiled 159 whole lit shaders there; with its
features named, `movingSun: true` and `prepareMeshes: false` it compiled 27, and was up in 33 seconds instead of 47 with
nothing in the shader cache.
