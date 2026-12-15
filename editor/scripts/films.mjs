// Films of the first page's games, for pages that cannot run them: the site's band, and the studio's own front page.
//
//   npm run editor                                          in one terminal
//   node editor/scripts/films.mjs <folder> [address] [ids]  in another, after a game or an act changes
//
// The stage is stepped a frame at a time, so nothing in a film depends on how fast this machine is. It is drawn at 2560
// by 1440 and made smaller, which is where the sharpness comes from. Written for each game, in the folder:
//   <id>.webm      1920 by 1080, 60 a second, AV1
//   <id>.mp4       the same in H.264, for a browser without AV1
//   <id>-s.mp4     1280 by 720, 30 a second, for a phone
//   <id>.webp      the picture that stands there until a film does
// The rate has a ceiling: grain on a road at night asks for four times what a lake does, behind words nobody looks past.
// Asks for a hardware GPU and refuses without one. Needs ffmpeg with SVT-AV1 and x264.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, requireHardwareGpu } from '../../packages/core/scripts/browser.mjs';
import { connect } from '../../packages/core/scripts/cdp.mjs';

const [folder, address = 'http://localhost:5173/studio.html', ...only] = process.argv.slice(2);
if (folder === undefined) throw new Error('Say which folder the films go in.');
mkdirSync(folder, { recursive: true });
const [WIDTH, HEIGHT, RATE] = [2560, 1440, 60];
const work = mkdtempSync(join(tmpdir(), 'films-'));
const ffmpeg = (...args) =>
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: 'inherit',
  });

const browser = await launch();
const client = await connect(browser.port);
try {
  await requireHardwareGpu(client);
  const page = await client.page(address, WIDTH, HEIGHT);
  await new Promise((done) => setTimeout(done, 3000));
  const acts = JSON.parse(
    await page.eval(
      `(async () => { const { SCENES } = await import('/src/studio/stage/acts.ts'); const { lasts } = await import('/src/studio/stage/reel.ts'); return JSON.stringify(SCENES.map((one) => ({ id: one.id, lasts: lasts(one) }))); })()`,
      { awaitPromise: true },
    ),
  );
  for (const [index, act] of acts.entries()) {
    if (only.length > 0 && !only.includes(act.id)) continue;
    await page.eval(
      `(async () => {
        globalThis.filmed?.dispose();
        for (const one of document.querySelectorAll('#filmed, #behind')) one.remove();
        const { Stage } = await import('/src/studio/stage/stage.ts');
        const canvas = Object.assign(document.createElement('canvas'), { id: 'filmed' });
        canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;background:#0a0b0f';
        /* The stage fades its own canvas in and out, so what is behind it is in the film too: black, and not this page. */
        const behind = Object.assign(document.createElement('div'), { id: 'behind' });
        behind.style.cssText = 'position:fixed;inset:0;z-index:99998;background:#0a0b0f';
        document.body.append(behind, canvas);
        const calls = { act() {}, words() {}, live() {}, slow() {} };
        globalThis.filmed = new Stage(canvas, calls, ${index});
        await filmed.start();
        filmed.stop();
      })()`,
      { awaitPromise: true },
    );
    const frames = Math.round(act.lasts * RATE);
    const at = join(work, act.id);
    mkdirSync(at);
    for (let i = 0; i < frames; i += 1) {
      await page.eval(
        `(async () => { filmed.draw(1 / ${RATE}); await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); })()`,
        { awaitPromise: true },
      );
      const { data } = await page.call('Page.captureScreenshot', { format: 'jpeg', quality: 98 });
      writeFileSync(join(at, `${String(i).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
    }
    const from = ['-framerate', String(RATE), '-i', join(at, '%05d.jpg')];
    const size = (wide) =>
      `scale=${wide}:-2:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p`;
    const said = [
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-colorspace',
      'bt709',
      '-an',
    ];
    ffmpeg(
      ...from,
      '-vf',
      size(1920),
      '-c:v',
      'libsvtav1',
      '-preset',
      '5',
      '-crf',
      '33',
      '-maxrate',
      '4500k',
      '-bufsize',
      '9000k',
      '-g',
      '240',
      ...said,
      join(folder, `${act.id}.webm`),
    );
    ffmpeg(
      ...from,
      '-vf',
      size(1920),
      '-c:v',
      'libx264',
      '-preset',
      'veryslow',
      '-crf',
      '23',
      '-maxrate',
      '5500k',
      '-bufsize',
      '11000k',
      '-movflags',
      '+faststart',
      ...said,
      join(folder, `${act.id}.mp4`),
    );
    ffmpeg(
      ...from,
      '-vf',
      `fps=30,${size(1280)}`,
      '-c:v',
      'libx264',
      '-preset',
      'veryslow',
      '-crf',
      '25',
      '-maxrate',
      '1800k',
      '-bufsize',
      '3600k',
      '-movflags',
      '+faststart',
      ...said,
      join(folder, `${act.id}-s.mp4`),
    );
    const still = join(at, `${String(Math.round((act.lasts - 4) * RATE)).padStart(5, '0')}.jpg`);
    ffmpeg(
      '-i',
      still,
      '-vf',
      'scale=1920:-2:flags=lanczos',
      '-c:v',
      'libwebp',
      '-quality',
      '86',
      join(folder, `${act.id}.webp`),
    );
    rmSync(at, { recursive: true });
    console.log(`${act.id}: ${frames} frames`);
  }
  for (const said of page.complaints()) console.log('SAID', String(said).slice(0, 300));
  await page.close();
} finally {
  client.close();
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
