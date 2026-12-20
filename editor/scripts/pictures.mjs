/*
 * The pictures of the studio's chapters in the manual, taken of the studio doing what the chapter says.
 *
 *   npx vite editor --port 5640            in one terminal
 *   node editor/scripts/pictures.mjs       all of them, or the names of some
 *
 * **The first game is made here with the same presses the chapter asks of a reader**, and then played until it is won, so a
 * step that no longer works fails this before it fails somebody. They are taken on this machine's own graphics card.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { launch, requireHardwareGpu } from '../../packages/core/scripts/browser.mjs';
import { connect, sleep } from '../../packages/core/scripts/cdp.mjs';

const OUT = path.resolve(import.meta.dirname, '../../docs/manual/studio/pictures');
const AT = process.env.STUDIO ?? 'http://localhost:5640/studio.html';
const [WIDE, HIGH] = [1440, 860];

/** A page of the studio, and what somebody does in one. */
async function studio(client) {
  const page = await client.page(AT, WIDE, HIGH, {});
  const run = (words) => page.eval(`(async () => { ${words} })()`);
  const until = async (what, test, most = 15_000) => {
    const end = Date.now() + most;
    while (Date.now() < end) {
      if (await page.eval(`Boolean(${test})`)) return;
      await sleep(60);
    }
    throw new Error(`waited for ${what} and it never came`);
  };
  await run(`
    window.shown = (one) => one.getClientRects().length > 0;
    window.named = (name, within = 'button, [role=menuitem], [role=treeitem], label') =>
      [...document.querySelectorAll(within)].filter(shown).find((one) => {
        const said = one.textContent.trim();
        return said === name || one.title === name || said.startsWith(name);
      });`);
  const press = async (name, within) => {
    const of = within === undefined ? '' : `, ${JSON.stringify(within)}`;
    await until(`“${name}”`, `named(${JSON.stringify(name)}${of})`);
    const [x, y] = JSON.parse(
      await page.eval(
        `(() => { const one = named(${JSON.stringify(name)}${of}); one.scrollIntoView({ block: 'nearest' }); const r = one.getBoundingClientRect(); return JSON.stringify([r.left + Math.min(40, r.width / 2), r.top + r.height / 2]); })()`,
      ),
    );
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
      await page.call('Input.dispatchMouseEvent', {
        type,
        x,
        y,
        button: type === 'mouseMoved' ? 'none' : 'left',
        clickCount: 1,
      });
    await sleep(250);
  };
  const key = async (one, code, modifiers = 0, text) => {
    const said = { key: one, code, modifiers, ...(text === undefined ? {} : { text }) };
    await page.call('Input.dispatchKeyEvent', { type: 'keyDown', ...said });
    await page.call('Input.dispatchKeyEvent', { type: 'keyUp', ...said });
    await sleep(120);
  };
  /** Type in a box as a person does: press it, take what is there away, write, and leave it. */
  const type = async (find, words) => {
    await page.eval(`(() => { const one = ${find}; one.focus(); one.select?.(); })()`);
    await page.call('Input.insertText', { text: String(words) });
    await key('Tab', 'Tab');
  };
  const picture = async (name, most = 82) => {
    await sleep(350);
    const { data } = await page.call('Page.captureScreenshot', { format: 'webp', quality: most });
    await writeFile(path.join(OUT, `${name}.webp`), Buffer.from(data, 'base64'));
    console.log(`${name}.webp ${Math.round((data.length * 3) / 4 / 1024)} KB`);
  };
  const open = async (template) => {
    await until('the first page', `document.querySelector('[data-template=${template}]')`);
    await page.eval(`document.querySelector('[data-template=${template}]').click()`);
    await until('the scene', `window.studio?.workbench !== undefined`);
    await sleep(5000);
    await run(
      `[...document.querySelectorAll('.moving button, .how button')].forEach((one) => /close|put/i.test(one.title) && one.click());`,
    );
  };
  const tab = (name) =>
    page.eval(`document.querySelector('[data-tab=${name}]').click()`).then(() => sleep(300));
  const command = (name) =>
    page
      .eval(
        `studio.workbench.commands().find((one) => one.name.startsWith(${JSON.stringify(name)})).act()`,
      )
      .then(() => sleep(500));
  return { page, run, until, press, key, type, picture, open, tab, command };
}

/** The box beside a name, in whatever is open on the right. */
const box = (name) =>
  `[...document.querySelectorAll('input, select, textarea')].filter(shown).find((one) => one.getAttribute('aria-label') === ${JSON.stringify(name)})`;

const SETS = {
  /** The chapter “Your first game”, press by press. */
  async first(s) {
    await s.until('the choices', `document.querySelector('[data-template=empty]')`);
    await s.page.eval(
      `document.querySelector('[data-template=empty]').scrollIntoView({ block: 'end' })`,
    );
    await sleep(1500);
    await s.picture('first-start');
    await s.press('Empty', '[data-template=empty]');
    await s.until('the scene', `window.studio?.workbench !== undefined`);
    await sleep(3500);
    await s.picture('first-empty');
    await s.press('Add', '.text-tool');
    await s.picture('first-add');
    await s.press('Coin', '[role=menuitem], .menu button, button');
    const put = async (x, z) => {
      await s.type(box('Place x'), x);
      await s.type(box('Place z'), z);
    };
    await put(4, -3);
    await sleep(1200);
    await s.picture('first-coin');
    for (const [x, z] of [
      [-4, -3],
      [6, -9],
      [-6, -9],
      [0, -13],
    ]) {
      await s.press('Coin', '[role=treeitem]');
      await s.key('d', 'KeyD', 2);
      await put(x, z);
    }
    await s.picture('first-coins');
    await s.tab('world');
    await s.press('Add a rule');
    await s.press('None are left', '[role=menuitem], button');
    await s.type(box('Tag'), 'coin');
    await s.press('Then');
    await s.press('Win', '[role=menuitem], button');
    await s.page.eval(`document.querySelector('.rules').scrollIntoView({ block: 'end' })`);
    await s.picture('first-rule');
    await s.tab('screen');
    await s.press('Add to the screen');
    await s.press('Counter', '[role=menuitem], button');
    await s.picture('first-counter');

    /* Played as a person would, with the keys, from one coin to the next. */
    await s.press('Play', '.play');
    await s.until('the game', `studio.workbench.viewport.player?.play`);
    const game = 'studio.workbench.viewport.player.play';
    await s.page.eval(`studio.workbench.viewport.player.begin?.()`);
    const KEYS = { KeyW: 'w', KeyS: 's', KeyA: 'a', KeyD: 'd' };
    let down = new Set();
    const hold = async (wanted) => {
      for (const [code, key] of Object.entries(KEYS)) {
        if (wanted.has(code) === down.has(code)) continue;
        await s.page.call('Input.dispatchKeyEvent', {
          type: wanted.has(code) ? 'keyDown' : 'keyUp',
          key,
          code,
        });
      }
      down = wanted;
    };
    let shot = false;
    for (let i = 0; i < 500; i += 1) {
      const now = JSON.parse(
        await s.page.eval(`(() => {
          const play = ${game};
          if (play === null || play === undefined || play.over !== null) return 'null';
          const [player] = play.tagged('player');
          const near = play.tagged('coin').map((one) => [one.x - player.x, one.z - player.z]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0] ?? [0, 0];
          const yaw = play.camera.yaw;
          return JSON.stringify({ left: play.tagged('coin').length, right: near[0] * Math.cos(yaw) - near[1] * Math.sin(yaw), up: -near[0] * Math.sin(yaw) - near[1] * Math.cos(yaw) });
        })()`),
      );
      if (now === null) break;
      if (now.left <= 2 && !shot) {
        shot = true;
        await s.picture('first-playing');
      }
      const most = Math.max(Math.abs(now.right), Math.abs(now.up));
      await hold(
        new Set([
          ...(now.right > most * 0.4 ? ['KeyD'] : now.right < -most * 0.4 ? ['KeyA'] : []),
          ...(now.up > most * 0.4 ? ['KeyW'] : now.up < -most * 0.4 ? ['KeyS'] : []),
        ]),
      );
      await sleep(50);
    }
    await hold(new Set());
    const over = await s.page.eval(`${game}?.over`);
    if (over !== 'won') throw new Error(`the first game was not won: ${over}`);
    await sleep(600);
    await s.picture('first-won');
  },

  /** Where everything is, and somebody picked in the scene. */
  async scene(s) {
    await s.open('garden');
    await s.picture('window');
    await s.press('Player', '[role=treeitem]');
    await s.command('Look at what is selected');
    await sleep(1200);
    await s.picture('picked');
    await s.tab('world');
    await s.picture('world');
    await s.command('Game settings');
    await s.page.eval(
      `[...document.querySelectorAll('.nav-item')].find((one) => one.textContent.trim() === 'Picture').click()`,
    );
    await sleep(600);
    await s.picture('picture-settings');
  },

  async road(s) {
    await s.open('neon');
    await s.page.eval(
      `studio.session.select([Object.entries(studio.session.entities).find(([, one]) => one.components?.road)[0]])`,
    );
    await sleep(1500);
    await s.picture('road');
  },

  async moves(s) {
    await s.open('dusk');
    await s.command('Moves of fighters');
    await sleep(500);
    await s.page.eval(`[...document.querySelectorAll('.move-list tbody tr')][3].click()`);
    await sleep(1500);
    await s.picture('moves');
  },

  /** A menu of a game's own, over the game, with one of its buttons picked. */
  async screens(s) {
    await s.open('arena');
    await s.command('Menus and screens');
    await s.run(`
      studio.session.select([]);
      studio.workbench.screens.choose('bench');
      studio.workbench.screens.pick([0, 1]);`);
    await sleep(1200);
    await s.picture('screens');
  },

  async timeline(s) {
    await s.open('crates');
    await s.command('Timelines');
    await sleep(900);
    await s.picture('timeline');
    await s.page.eval(`[...document.querySelectorAll('[data-tab=files]')][0].click()`);
    await s.page.eval(
      `[...document.querySelectorAll('.file')].find((one) => one.textContent.includes('.drs')).click()`,
    );
    await sleep(2500);
    await s.picture('script');
  },

  async agent(s) {
    await s.open('arena');
    await s.tab('agent');
    await sleep(600);
    await s.picture('agent');
    await s.command('Deliver and download');
    await sleep(900);
    await s.picture('deliver');
  },

  async online(s) {
    await s.open('harbour');
    await s.command('Game settings');
    await s.press('Online', '.nav-item');
    await s.picture('online-settings');
    await s.run(`document.querySelector('dialog').close()`);
    await s.press('Play as two');
    await s.until('two of them', `studio.workbench.viewport.second?.play?.seats.length === 2`);
    /* Until what is said at the start has gone. */
    await sleep(6500);
    /* Where each of them can see the other. */
    await s.run(`
      const { player, second } = studio.workbench.viewport;
      const [one, two] = player.play.seats;
      const face = (game, yaw) => Object.assign(game.play.camera, { yaw, pitch: 0.02 });
      player.play.teleport(one.thing, 0.5, 0.1, -18);
      player.play.teleport(two.thing, 3.2, 0.1, -10.5);
      face(player, Math.PI + 0.12);
      face(second, 0.2);`);
    await sleep(1300);
    await s.picture('online-two');
  },

  async sounds(s) {
    await s.open('harbour');
    await s.run(`
      studio.session.select(['player']);
      const path = await studio.session.addAsset('gravel.wav', new File([new Uint8Array(44)], 'gravel.wav'), 'sound');
      studio.session.change({ label: 'Steps', edits: [{ set: ['scenes', 'yard', 'entities', 'player', 'components', 'character', 'stepSound'], to: path }, { set: ['scenes', 'yard', 'entities', 'player', 'components', 'character', 'jumpSound'], to: 'none' }] });`);
    await sleep(700);
    await s.run(
      `for (const one of [...document.querySelectorAll('.more-fields > summary')].slice(0, 2)) one.click();`,
    );
    await sleep(300);
    await s.run(`document.querySelector('.more-fields[open]').scrollIntoView({ block: 'center' })`);
    await s.picture('sounds');
  },

  async code(s) {
    await s.open('empty');
    await s.command('New code');
    await sleep(3500);
    await s.picture('code');
  },

  /**
   * A project that is a program, from a folder of one that runs for the studio:
   *
   *   PROJECT=<folder> node editor/scripts/pictures.mjs project
   */
  async project(s) {
    const root = process.env.PROJECT;
    if (root === undefined) return void console.log('project: left out, with no PROJECT to open');
    const walk = async (at, under = '') => {
      const found = [];
      for (const one of await readdir(path.join(root, at), { withFileTypes: true })) {
        if (one.name.startsWith('.') || ['node_modules', 'dist'].includes(one.name)) continue;
        /* What its tests ask for is a hundred packages, which are not copied only to be photographed. */
        if (one.name.endsWith('.test.ts')) continue;
        const said = under + one.name;
        if (one.isDirectory()) found.push(...(await walk(said, `${said}/`)));
        else found.push([said, (await readFile(path.join(root, said))).toString('base64')]);
      }
      return found;
    };
    const files = await walk('');
    for (const one of ['driftscript', 'vite'])
      for (const file of await readdir(path.join(root, 'node_modules', one), { recursive: true }))
        if (/(\.d\.ts|^package\.json)$/.test(file) && !file.includes('node_modules'))
          files.push([
            `node_modules/${one}/${file}`,
            (await readFile(path.join(root, 'node_modules', one, file))).toString('base64'),
          ]);
    /* A driven browser cannot be asked for a folder, so it is given one of its own with the same files in it. */
    await s.run(`
      const top = await (await navigator.storage.getDirectory()).getDirectoryHandle('my-own-game', { create: true });
      for (const [file, said] of ${JSON.stringify(files)}) {
        let at = top;
        const parts = file.split('/');
        for (const one of parts.slice(0, -1)) at = await at.getDirectoryHandle(one, { create: true });
        const out = await (await at.getFileHandle(parts.at(-1), { create: true })).createWritable();
        await out.write(Uint8Array.from(atob(said), (one) => one.charCodeAt(0)));
        await out.close();
      }
      window.showDirectoryPicker = async () => top;`);
    await s.press('Open a folder');
    await s.until(
      'the game',
      `document.querySelector('.live > div:not([hidden]) .live-draw')`,
      30_000,
    );
    await sleep(2500);
    await s.picture('project');
  },
};

const asked = process.argv.slice(2);
await mkdir(OUT, { recursive: true });
const browser = await launch();
const client = await connect(browser.port);
try {
  await requireHardwareGpu(client);
  for (const [name, take] of Object.entries(SETS))
    if (asked.length === 0 || asked.includes(name)) {
      const s = await studio(client);
      await sleep(3500);
      await take(s);
      /* Asked whether a game runs here, a port with none says so in the console, and that is not a fault. */
      const said = s.page.complaints().filter((one) => !/favicon|ERR_CONNECTION_REFUSED/.test(one));
      if (said.length > 0) throw new Error(`${name} said: ${said.slice(0, 3).join(' | ')}`);
      await s.page.close();
    }
} finally {
  client.close();
  await browser.close();
}
