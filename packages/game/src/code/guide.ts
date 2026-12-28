/** How a game's own code is written, for an agent and for whoever reads the manual. */

/* Apart, so that no tool reading this file takes a line of a game's code for an import of ours. */
const FROM = 'from';

/** A first `code/main.ts`: a component that does something, and nothing that has to be taken out again. */
export const FIRST_CODE = `/**
 * This game's own code. A component made here is in the editor's Add list, beside the ones there are.
 */
import { component, defineCode, field } ${FROM} '@driftengine/game';

const bob = component('bob', {
  help: 'Goes up and down where it stands.',
  fields: {
    height: field.number(0.5, 'How far, in metres.', { min: 0, max: 20, step: 0.1 }),
    seconds: field.number(2, 'How long each time takes.', { min: 0.1, max: 60, step: 0.1 }),
  },
});

export default defineCode({
  components: [bob],
  scene: (play) => ({
    step: (dt) => {
      for (const thing of play.having('bob')) {
        const turn = (play.tick * dt * Math.PI * 2) / thing.number('bob', 'seconds');
        const { position } = thing.node;
        thing.node.setPosition(
          Number(position[0]),
          Number(thing.home[1]) + Math.sin(turn) * thing.number('bob', 'height'),
          Number(position[2]),
        );
      }
    },
  }),
});
`;

/** Drawing something of one's own: a mesh made from numbers, where a component says, with its shadow. */
export const DRAWN_CODE = `import { MeshBuilder, SceneNode, srgbColor } ${FROM} '@driftengine/core';
import { component, defineCode, field } ${FROM} '@driftengine/game';

const crystal = component('crystal', {
  help: 'A stone that turns and shines.',
  fields: { speed: field.number(1, 'Turns in ten seconds.', { min: 0, max: 20 }) },
});

export default defineCode({
  components: [crystal],
  view: ({ renderer, page, editing }) => {
    const shape = new MeshBuilder();
    shape.addBox([0, 0.8, 0], [0.25, 0.8, 0.25], srgbColor(0.3, 0.9, 0.8));
    const mesh = renderer.createMesh(shape.build());
    const places: SceneNode[] = [];
    const count = document.createElement('p');
    count.style.cssText = 'position:absolute;left:24px;bottom:24px;margin:0;font:600 20px sans-serif;color:#fff';
    if (!editing) page.append(count);
    let seconds = 0;
    let shown = 0;
    return {
      update: (play, alpha, dt) => {
        seconds += dt;
        shown = 0;
        for (const thing of play.having('crystal')) {
          if (!thing.shown) continue;
          const place = (places[shown] ??= new SceneNode());
          const from = thing.before;
          const now = thing.drawn;
          const between = (k: number): number =>
            Number(from[k]) + (Number(now[k]) - Number(from[k])) * alpha;
          place.setPosition(between(12), between(13), between(14));
          place.setRotationAxisAngle(0, 1, 0, seconds * thing.number('crystal', 'speed') * 0.63);
          place.updateWorld();
          shown += 1;
        }
        const words = \`\${shown} to find\`;
        if (count.textContent !== words) count.textContent = words;
      },
      cast: (sink) => {
        for (let i = 0; i < shown; i += 1) sink.mesh(mesh, (places[i] as SceneNode).worldMatrix);
      },
      draw: () => {
        for (let i = 0; i < shown; i += 1) renderer.drawMesh(mesh, (places[i] as SceneNode).worldMatrix);
      },
      dispose: () => {
        renderer.disposeMesh(mesh);
        count.remove();
      },
    };
  },
});
`;

/** A screen of one's own, in place of the one that stands over the game when it is held still. */
export const SCREEN_CODE = `import { defineCode } ${FROM} '@driftengine/game';

export default defineCode({
  screen: ({ screen, title, choices }) => {
    if (screen !== 'pause') return null;
    const all = document.createElement('div');
    all.style.cssText =
      'position:absolute;inset:0;display:grid;place-content:center;gap:12px;background:#160c2ecc;color:#fff;font:600 24px serif';
    all.append(title);
    for (const one of choices) {
      const button = document.createElement('button');
      button.textContent = one.label;
      button.onclick = one.act;
      all.append(button);
    }
    return all;
  },
});
`;

/** A game that is a program: a canvas nobody has touched, and everything after that its own. */
export const PAGE_CODE = `import { Camera, DensityGovernor, MeshBuilder, SceneNode, createEnvironment, createRenderer, srgbColor } ${FROM} '@driftengine/core';
import { defineCode } ${FROM} '@driftengine/game';

export default defineCode({
  run: async ({ canvas, page, log }) => {
    /* A phone has three pixels where a desk has one, and a small part of the card to fill them with. */
    const small = matchMedia('(pointer: coarse)').matches;
    const { renderer, backend } = await createRenderer(canvas, { maxDevicePixelRatio: small ? 1.5 : 2 });
    const density = new DensityGovernor({
      ceiling: renderer.resolutionScale,
      apply: (scale) => renderer.applyResolutionScale(scale),
    });
    const shape = new MeshBuilder();
    shape.addBox([0, 0, 0], [0.5, 0.5, 0.5], srgbColor(0.95, 0.6, 0.2));
    const mesh = renderer.createMesh(shape.build());
    const camera = new Camera();
    [camera.position[0], camera.position[1], camera.position[2]] = [0, 1, 4];
    camera.lookAt(0, 0, 0);
    const env = createEnvironment();
    const box = new SceneNode();
    const words = document.createElement('p');
    words.textContent = 'A game of nobody else';
    words.style.cssText = 'position:absolute;left:24px;top:24px;margin:0;color:#fff;font:600 20px sans-serif';
    page.append(words);
    let held = false;
    let turned = 0;
    let before = 0;
    let frame = requestAnimationFrame(function draw(now) {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      density.observe(dt, held);
      if (held) return;
      turned += dt;
      box.setRotationAxisAngle(0, 1, 0, turned);
      box.updateWorld();
      renderer.resize();
      camera.updateMatrices(canvas.clientWidth / Math.max(1, canvas.clientHeight));
      renderer.beginFrame([0.05, 0.06, 0.1]);
      renderer.bindMeshPass(camera, env);
      renderer.drawMesh(mesh, box.worldMatrix);
      renderer.endFrame();
    });
    log(\`drawn by \${backend}\`);
    return {
      pause: (paused) => {
        held = paused;
      },
      dispose: () => {
        cancelAnimationFrame(frame);
        renderer.dispose();
      },
    };
  },
});
`;

const block = (code: string): string => `\`\`\`ts\n${code.trim()}\n\`\`\``;

/** The whole of it, as Markdown. */
export const codeGuide = (): string => `# A game's own code

\`code/main.ts\` is TypeScript with the whole engine in its hands, for what components, rules and scripts do not say: movement
of your own, another kind of fight, enemies that think, a shader, an interface, a game that is no like of ours. It is part of
the project like a scene: it runs in the editor, in a run with no picture, in a build and in a downloaded copy.

**Nothing is out of reach because no field says it.** Go as far as the game needs and no farther: a field, then a rule, then a
script, then a component of your own with \`scene\`, then drawing with \`view\`, then the screens with \`screen\`, then a library, and
in the end the whole page with \`run\`, where nothing of ours is left.

It exports \`defineCode({ components, scene, view, screen, run })\` by default, and each part can be left out. Other files go beside it and
are imported as \`./enemies\`. \`./water.wgsl?raw\` is a file as text, and \`./levels.json\` is its data.

## Components and steps

${block(FIRST_CODE)}

- \`component(name, { label?, help, fields })\` is a component of your own: in the Add list, with its fields in the inspector, for
  rules (\`set\` with \`bob.height\`), timelines and prefabs to use like any other. In a scene it is
  \`"components": { "bob": { "height": 2 } }\`. Its name starts with a small letter and is none of ours.
- \`field\` has number, integer, toggle, text, longtext, color, vector, asset, entity, prefab, scene, timeline, motion, action,
  variable, tag and choice: \`field.choice({ slow: 'Slow', fast: 'Fast' }, 'slow', 'How it goes.')\`.
- \`scene(play)\` is called when a scene begins. What it answers can have \`enter(thing)\`, \`leave(thing)\`, \`hear(event)\`,
  \`before(dt)\`, \`step(dt)\`, \`after(dt)\` and \`end()\`. A step is always a sixtieth of a second: \`before\` is ahead of everything,
  \`step\` is with what moves things and before the physics, \`after\` is once all of it has moved and bumped.

## What a run gives

- \`play.having('bob')\`, \`play.tagged('enemy')\`, \`play.firstTagged('player')\`, \`play.find('door')\` are things. A thing has \`x\`, \`y\`, \`z\`,
  \`node\` (place, turn, scale), \`tags\`, \`shown\`, \`number(component, field)\`, \`text\`, \`on\`, \`triple\`, and \`remember(key, make)\` for what your
  code keeps about it.
- \`play.teleport(thing, x, y, z)\`, \`play.make(prefab, x, y, z, heading)\`, \`play.destroy(thing)\`, \`play.setHidden(thing, true)\`,
  \`play.write(thing, 'light.strength', 4)\`, \`play.read(thing, 'light.strength')\`, \`play.setWorld('hour', 20)\`.
- \`play.variables\`, \`play.number('score')\`, \`play.setVariable('score', 3)\`: what the HUD and rules read.
- \`play.input.sticks.move\` is \`[right, up]\`, \`play.input.held.has('jump')\`, \`play.input.pressed.has('use')\`, \`play.input.look\`. Inputs are named
  in game.json, and a new one is added there.
- \`play.solids.world\` is the physics: rays, bodies, joints (\`look_up PhysicsWorld\`). \`play.solids.ownerOf(body)\` is the thing a body
  belongs to, and \`thing.body\` is a thing's own, or -1.
- \`play.rules.emit({ type: 'message', message: 'opened', who: thing })\` is heard by rules and by \`hear\`.
- \`play.cue({ kind: 'sound', file: null, built: 'click', volume: 0.5, at: null })\`, \`{ kind: 'burst', … }\`, \`{ kind: 'shake', … }\`, \`{ kind: 'rumble', strong, weak, seconds }\`,
  \`{ kind: 'say', … }\`, \`{ kind: 'replay', seconds: 3, speed: 0.5, way: 'forwards', camera: null }\`, which shows what was drawn again
  while the run waits. \`play.end(true, 'You made it', null)\` ends the game.
- \`play.screens.show('shop', true)\` shows one of the game's screens or hides it, and \`play.screens.isUp('shop')\` says whether it is there.

## Drawing, and an interface

${block(DRAWN_CODE)}

- \`view({ renderer, view, canvas, page, assets, editing })\` is called once for each picture there is, not for each scene. It can answer
  \`update(play, alpha, dt)\`, \`cast(sink)\`, \`draw(eye)\`, \`blended(eye)\`, \`over(eye)\` and \`dispose()\`.
- \`draw\` is with the mesh pass bound, so \`renderer.drawMesh(mesh, matrix)\` is lit and shadowed like the rest, and \`sink.mesh(mesh, matrix)\` in \`cast\` gives it a shadow. A shader of your own is
  \`renderer.registerPass({ label, init, draw })\` once and \`renderer.drawPass(handle)\` in \`draw\` or \`blended\`: WGSL for WebGPU, GLSL ES 3.00
  for WebGL2, and \`init\` is told which. Write both, or nothing is drawn where the other runs.
- The camera is \`view.camera\`. What \`update\` writes to its \`position\`, \`yaw\`, \`pitch\` or \`fovYDeg\` is what a player sees.
- \`page\` is an element over the picture for HTML of your own. Give a button \`pointer-events: auto\`, since the page lets presses through.
- In the editor \`view\` runs too, with \`editing\` true and \`page\` hidden: the scene stands still and is drawn as it is.
- What you create, \`dispose\` lets go. Make meshes, arrays and nodes once and not in every frame.

## The screens over the game

${block(SCREEN_CODE)}

- \`screen(asked)\` is called when a screen is to stand over the game: \`start\`, \`stages\`, \`pause\`, \`menu\`, \`won\`, \`lost\`, \`trouble\`, and for a
  game of several \`door\`, \`waiting\` and \`room\`. Answer an element and it is shown in place of ours; answer null and ours is.
- \`asked\` has the \`title\`, the \`note\` and the \`choices\` ours would have, each with its \`label\` and what it does in \`act()\`. \`stages\` and
  \`choose\` are there where a stage is picked, and \`rooms\`, \`code\` and \`people\` where somebody comes together with others.
- It fills the picture and takes presses. It is taken away when the game goes on, and everything in it with it.

## The whole page

${block(PAGE_CODE)}

- With \`run\`, nothing else is used: no player, no scene, no screens, no renderer. \`canvas\` has never been asked for a context, \`page\` is
  over it, \`project\` is the files as data, \`assets.read(path)\` a file, \`log(text)\` writes to the console. Make a renderer with \`createRenderer(canvas)\`, or draw in 2D, or with a library.
- \`saves\` keeps how far somebody came, and \`store\` what belongs to the device: how it is drawn, how loud, which keys. Both have
  \`read(key)\`, \`write(key, text)\` and \`remove(key)\`, which answer at once, or are null. On DriftEngine Studio what is in \`saves\` is on every
  device a player signs in on, and it is there before \`run\` is called; anywhere else it is on the device under the same keys. Write all
  of a save under one key at each safe place, with a number for its format, since an earlier version of the game may meet it. 64 KB in all.
- Nothing makes it lighter on a phone but this code. Draw fewer pixels there, as above, and tell a \`DensityGovernor\` of every frame:
  where a machine cannot keep up it draws fewer still, and puts them back when it can.
- Answer \`{ pause(paused), dispose() }\`, or only a function that ends it. Whatever was begun has to end there: the loop, the listeners,
  the sound. Stop and Play in the editor do that many times.
- The editor shows the scenes as before, and Play runs the code. \`try_out\` cannot play it, since there is no run to look at: look at it.

## Libraries, and servers

- \`@driftengine/*\` and \`gl-matrix\` are there. Anything else on npm that a browser can run is put in with \`add_library\`, or Add, Library
  from npm, and imported by its name. It is kept in \`code/lib/\`, which nobody edits by hand.
- A published game reaches no server but those named in the game's setting \`servers\`: \`"servers": "https://scores.example wss://live.example"\`.
  Whoever approves the game sees them, and so do players. \`fetch\` and \`WebSocket\` work as they do on any page. For several players
  the game's own \`online\` needs no server at all.

## What keeps it whole

- **Steps decide, pictures show.** \`scene\` must do the same every time from the same inputs: use \`play.tick\` for time and \`play.chance()\`
  for chance, never \`Date.now()\`, \`performance.now()\` or \`Math.random()\`, and never read the page or the view there. That is what makes a
  run something that can be tried, replayed and played over a network.
- A part that throws is named in the console with its file and line, and is not called again in that scene.
- There is no \`await\` at the top of a file and no \`import.meta\`.
`;
