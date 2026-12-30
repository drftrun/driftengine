/**
 * What is said, what to press and the pages of a menu, over a bright frame and a dark one: `?show=subtitles`, `signs`, `title`, `settings` or `credits`, `?size=` for how large, `?sky=0.7` for how bright what is behind is.
 *
 * A subtitle is read over whatever is there, so this is the page to look at one on. It is drawn after `endFrame`, as a game does.
 */
import {
  ActionMap,
  Camera,
  Dialogue,
  PromptFinder,
  createEnvironment,
  createRenderer,
} from '@driftengine/core';
import type { GamepadFamily, InputSource } from '@driftengine/core';
import {
  GlyphAtlas,
  InterfaceCanvas,
  Menu,
  PromptSigns,
  Subtitles,
  UiStore,
  createPagePainter,
  createPixelPainter,
  createUiPass,
  creditsPage,
  keyRows,
  pictureRows,
  soundRows,
} from '@driftengine/ui2d/interface';

const query = new URLSearchParams(location.search);
const show = query.get('show') ?? 'subtitles';
const size = Number(query.get('size') ?? 1);
const sky = Number(query.get('sky') ?? 0.55);
const canvas = document.querySelector<HTMLCanvasElement>('#scene') as HTMLCanvasElement;
const backend = query.get('backend');
const { renderer } = await createRenderer(
  canvas,
  { sceneSamples: 1 },
  { preferWebGpu: backend !== 'webgl2', splash: false },
);
/* The canvas as large as it is shown: without this it is three hundred by a hundred and fifty, and so is every letter. */
addEventListener('resize', () => renderer.resize());
renderer.resize();
const atlas = new GlyphAtlas(createPagePainter() ?? createPixelPainter());
/* `?scale=0.4` draws the picture smaller as a governor does, and `?over=1` gives the interface a canvas of its own. */
renderer.applyResolutionScale(Number(query.get('scale') ?? 1));
const over = query.get('over') === '1' ? new InterfaceCanvas(canvas, atlas) : null;
const pass = createUiPass(new UiStore(atlas));
const handle = renderer.registerPass(pass);

const dialogue = new Dialogue({
  languages: ['en'],
  speakers: {
    keeper: { name: 'Keeper', color: '#ffc46b' },
    radio: { name: 'Radio', color: '#8fd3ff' },
    child: {},
    far: { name: '灯台守', color: '#b9f2a1' },
  },
  lines: {
    tide: {
      who: 'keeper',
      text: 'He took the lamp and the boat, and he said that he would be back before the tide.',
    },
    come: { who: 'radio', text: 'Come in, lighthouse. Come in.' },
    ja: { who: 'far', text: '潮が変わる前に戻ると言っていたのに、まだ帰って来ない。' },
    ar: { who: 'child', text: 'قال إنه سيعود قبل المد.' },
  },
});
const subtitles = new Subtitles(atlas, {
  size,
  speaker: (query.get('speaker') ?? 'before') as 'before',
  box: Number(query.get('box') ?? 0),
  outline: Number(query.get('outline') ?? 0.07),
});

const hands = {
  lastDevice: 'keyboard' as InputSource['lastDevice'],
  lastPad: null as { identity: { family: GamepadFamily } } | null,
};
const actions = new ActionMap({ pad: () => null } as unknown as InputSource, {
  jump: { keys: ['Space'], buttons: ['faceDown'] },
  use: { keys: ['KeyE'], buttons: ['faceLeft'] },
  drop: { keys: ['Backspace'], buttons: ['faceRight'] },
  map: { keys: ['Tab'], buttons: ['faceUp'] },
  fire: { mouseButtons: ['left'], buttons: ['r2'] },
  aim: { mouseButtons: ['right'], buttons: ['l1'] },
  zoom: { mouseButtons: ['middle'], buttons: ['r3'] },
  next: { keys: ['ArrowRight'], buttons: ['dpadRight'] },
  pause: { keys: ['Escape'], buttons: ['start'] },
  move: { stick: 'left', up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' },
});
const finder = new PromptFinder(actions, hands as never, { touch: { use: 'Open' } });
const signs = new PromptSigns(atlas, finder);
const sound = { music: 0.6, effects: 0.85, voice: 1 };
const now = { level: 1, auto: false, subtitles: true };
const menu = new Menu(atlas, {
  actions,
  signs,
  look: { place: (query.get('place') ?? 'middle') as 'middle' },
  pages: {
    title: {
      title: 'The Long Night',
      rows: [
        { kind: 'do', label: 'Continue', does: () => {} },
        { kind: 'do', label: 'New game', does: () => {} },
        { kind: 'go', label: 'Settings', to: 'settings' },
        { kind: 'go', label: 'Credits', to: 'credits' },
      ],
    },
    settings: {
      title: 'Settings',
      rows: [
        { kind: 'head', label: 'Picture' },
        ...pictureRows('Quality', ['Low', 'Middle', 'High'], {
          get: () => now.level,
          set: (level) => void (now.level = level),
          auto: {
            label: 'Chosen by the device',
            get: () => now.auto,
            set: (on) => void (now.auto = on),
          },
        }),
        {
          kind: 'switch',
          label: 'Subtitles',
          get: () => now.subtitles,
          set: (on) => void (now.subtitles = on),
        },
        { kind: 'head', label: 'Sound' },
        ...soundRows(
          {
            bus: (name) => ({
              level: sound[name as 'music'],
              fadeLevel: (level) => void (sound[name as 'music'] = level),
            }),
          },
          { music: 'Music', effects: 'Effects', voice: 'Voices' },
        ),
        { kind: 'head', label: 'Keys' },
        ...keyRows(
          actions,
          { jump: 'Jump', use: 'Open, take, talk to somebody who is there', fire: 'Throw' },
          'As they were',
        ),
        { kind: 'back', label: 'Back' },
      ],
    },
    credits: creditsPage(
      {
        Voices: ['Somebody', 'Somebody else'],
        Music: ['A third one'],
        'With thanks to': ['Everybody who waited'],
      },
      'Back',
      'Credits',
    ),
  },
});
if (show === 'title' || show === 'settings' || show === 'credits') menu.open(show);
for (let i = Number(query.get('down') ?? 0); i > 0; i -= 1) menu.steer('down');
if (show === 'subtitles')
  for (const line of (query.get('lines') ?? 'tide,come').split(','))
    subtitles.say(dialogue.said(line), 60, 1);

const camera = new Camera();
const env = createEnvironment();
canvas.addEventListener('pointermove', (event) =>
  menu.point(event.offsetX, event.offsetY, event.buttons === 1),
);
canvas.addEventListener('pointerdown', (event) => menu.point(event.offsetX, event.offsetY, true));
canvas.addEventListener('pointerup', (event) => menu.point(event.offsetX, event.offsetY, false));
canvas.addEventListener('wheel', (event) => menu.wheel(event.deltaY));

function frame(): void {
  const { cssWidth: width, cssHeight: height } = renderer;
  const density = devicePixelRatio;
  renderer.beginFrame([sky, sky * 1.05, sky * 1.12]);
  renderer.bindMeshPass(camera, env);
  renderer.endFrame();
  pass.reset();
  pass.setScreen(width, height);
  const batch = over?.begin() ?? pass.batch;
  subtitles.draw(batch, width, height, density);
  if (show === 'signs') {
    const high = Math.min(height / 9, width / 14) * size;
    let y = high * 0.6;
    for (const [device, family] of [
      ['keyboard', null],
      ['gamepad', 'xbox'],
      ['gamepad', 'playstation'],
      ['gamepad', 'nintendo'],
      ['gamepad', 'generic'],
      ['touch', null],
    ] as const) {
      hands.lastDevice = device;
      hands.lastPad = family === null ? null : { identity: { family } };
      let x = high * 0.6;
      for (const action of [
        'jump',
        'use',
        'drop',
        'map',
        'fire',
        'aim',
        'zoom',
        'next',
        'pause',
        'move',
      ])
        x += signs.draw(batch, action, x, y, high, 1, density) + high * 0.3;
      y += high * 1.35;
    }
    hands.lastDevice = 'keyboard';
  }
  menu.draw(batch, width, height, density);
  if (over === null) renderer.drawPass(handle);
  else over.end();
  (window as unknown as { draws: number }).draws = over?.draws ?? 0;
  requestAnimationFrame(frame);
}
frame();
(window as unknown as { ready: boolean }).ready = true;
