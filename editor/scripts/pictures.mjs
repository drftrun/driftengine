// The picture of every game the studio starts people with, taken by the game's own camera.
//
//   npm run editor                      in one terminal
//   node editor/scripts/pictures.mjs    in another, after a template changes
//
// Written to editor/public/templates as WebP, 480 by 270. Asks for a hardware GPU and refuses without one.
import { writeFileSync } from 'node:fs';
import { launch, requireHardwareGpu } from '../../packages/core/scripts/browser.mjs';
import { connect } from '../../packages/core/scripts/cdp.mjs';

const address = process.argv[2] ?? 'http://localhost:5173/studio.html';
const only = process.argv.slice(3);
const out = new URL('../public/templates/', import.meta.url).pathname;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await launch();
const client = await connect(browser.port);
try {
  await requireHardwareGpu(client);
  const page = await client.page(address, 1400, 860);
  await wait(3000);
  const ids = await page.eval(
    `[...document.querySelectorAll('[data-template]')].map((one) => one.dataset.template)`,
  );
  for (const id of ids) {
    if (id === 'empty' || (only.length > 0 && !only.includes(id))) continue;
    await page.eval(`document.querySelector('[data-template=${id}]').click()`);
    await wait(6000);
    await page.eval(`studio.workbench.togglePlay()`);
    await wait(3500);
    const data = await page.eval(
      `studio.workbench.viewport.picture(480, 270, 'image/webp').then((blob) => new Promise((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.readAsDataURL(blob); }))`,
      { awaitPromise: true },
    );
    writeFileSync(`${out}${id}.webp`, Buffer.from(data, 'base64'));
    console.log(`${id}.webp`);
    await page.eval(
      `(async () => { const id = studio.session.stored.id; const { library } = studio.session; await studio.home(); await library.remove(id); })()`,
      { awaitPromise: true },
    );
    await wait(1200);
  }
  await page.close();
} finally {
  client.close();
  await browser.close();
}
