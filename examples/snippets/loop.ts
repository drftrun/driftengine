/**
 * Slowing time down for a moment, as a part of the game's own state, and a number that the rules count.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page on the loop.
 */
import { BetweenSteps, startLoop } from '@driftengine/core';

// #region slow
/** How fast time goes is a number in the game's state, so a replay or a rollback has it as well. */
const game = { x: 0, before: 0, speed: 1, slowFor: 0 };

/** Time goes at `speed` for so many steps of the game: a hit that is worth seeing. */
export function slowDown(speed: number, steps: number): void {
  game.speed = speed;
  game.slowFor = steps;
}

export function run(draw: (x: number, dt: number) => void): () => void {
  return startLoop({
    timeScale: () => game.speed,
    simulate(dt) {
      if (game.slowFor > 0) {
        game.slowFor -= 1;
        if (game.slowFor === 0) game.speed = 1;
      }
      game.before = game.x;
      game.x += 4 * dt;
    },
    render(alpha, frameDt) {
      /* Sparks and smoke slow down with the game. What should not, such as a menu, takes `frameDt` as it is. */
      draw(game.before + (game.x - game.before) * alpha, frameDt * game.speed);
    },
  });
}
// #endregion

// #region counted
/** How far through a climb somebody is, from 0 to 1, as the rules count it and as it is drawn. */
const through = new BetweenSteps();

export const climbs = (climbed: (through: number) => void): (() => void) =>
  startLoop({
    simulate(dt) {
      if (through.now < 1) through.step(Math.min(1, through.now + dt / 1.2));
      /* It begins again: said to, or it would run back through the whole of it. */
      else through.cut(0);
    },
    render(alpha) {
      climbed(through.at(alpha));
    },
  });
// #endregion
