/**
 * A game made of files with code of its own: a component that moves things, and one that is drawn by hand.
 *
 * A snippet, typechecked with the examples and quoted by the manual's chapter on a game's own code. In a game the first part
 * is `code/main.ts` as it stands, and the second is another file that it imports.
 */
import { MeshBuilder, SceneNode, createRenderer, srgbColor } from '@driftengine/core';
import { component, defineCode, field } from '@driftengine/game';

// #region component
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
// #endregion

// #region view
const crystal = component('crystal', { help: 'A stone of our own making.' });

export const crystals = defineCode({
  components: [crystal],
  view: ({ renderer, page, editing }) => {
    const shape = new MeshBuilder();
    shape.addBox([0, 0.8, 0], [0.25, 0.8, 0.25], srgbColor(0.3, 0.9, 0.8));
    const mesh = renderer.createMesh(shape.build());
    const place = new SceneNode();
    const words = document.createElement('p');
    if (!editing) page.append(words);
    let there = false;
    return {
      update: (play) => {
        const thing = play.having('crystal')[0];
        there = thing?.shown === true;
        if (thing === undefined) return;
        place.setPosition(thing.x, thing.y, thing.z);
        place.updateWorld();
        words.textContent = there ? 'It is here' : 'It is gone';
      },
      cast: (sink) => {
        if (there) sink.mesh(mesh, place.worldMatrix);
      },
      draw: () => {
        if (there) renderer.drawMesh(mesh, place.worldMatrix);
      },
      dispose: () => {
        renderer.disposeMesh(mesh);
        words.remove();
      },
    };
  },
});
// #endregion

// #region screen
export const pauses = defineCode({
  screen: ({ screen, title, choices }) => {
    if (screen !== 'pause') return null;
    const all = document.createElement('div');
    all.className = 'my-pause';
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
// #endregion

// #region page
export const aProgram = defineCode({
  run: async ({ canvas, store, log }) => {
    const { renderer, backend } = await createRenderer(canvas);
    log(`drawn by ${backend}`);
    const best = Number(store?.read('best') ?? 0);
    let held = false;
    let frame = requestAnimationFrame(function draw() {
      frame = requestAnimationFrame(draw);
      if (held) return;
      renderer.resize();
      renderer.beginFrame([0.05, 0.06, best > 0 ? 0.2 : 0.1]);
      renderer.endFrame();
    });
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
// #endregion
