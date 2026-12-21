/**
 * What `?measure=1` shows over a game: how long its frames take and where the graphics card spends them, once a second.
 *
 * For whoever makes the game faster, on the device it is slow on: the same numbers `player.measured()` gives, as words in
 * a corner. A second's average and the worst frame in it, then the card's time and its five dearest passes, which only
 * WebGPU names; WebGL2 says the three it can time. Nothing is kept: each second starts again.
 */
import type { Measured } from '@driftengine/game/player';

interface Measuring {
  measured(): Measured | null;
  measureAgain(): void;
}

export function showMeasured(player: Measuring): void {
  const box = document.createElement('pre');
  box.setAttribute('aria-live', 'off');
  box.style.cssText =
    'position:fixed;left:8px;top:8px;z-index:9;margin:0;padding:6px 8px;border-radius:6px;background:rgb(0 0 0/0.62);' +
    'color:#e6f2ee;font:12px/1.35 ui-monospace,monospace;pointer-events:none;white-space:pre';
  document.body.append(box);
  setInterval(() => {
    const said = player.measured();
    player.measureAgain();
    if (said === null || said.frames === 0) return;
    const lines = [`${said.frameMs.toFixed(1)} ms a frame, worst ${said.worstMs.toFixed(0)}`];
    if (said.gpu !== null) {
      const { shadows, reflection, rest } = said.gpu;
      lines.push(
        `GPU ${(shadows + reflection + rest).toFixed(2)} ms: shadows ${shadows.toFixed(2)}, reflection ${reflection.toFixed(2)}, rest ${rest.toFixed(2)}`,
      );
      const dearest = Object.entries(said.passes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
      for (const [name, ms] of dearest) lines.push(`  ${ms.toFixed(2)}  ${name}`);
    } else lines.push('GPU time: this browser does not give it here');
    box.textContent = lines.join('\n');
  }, 1000);
}
