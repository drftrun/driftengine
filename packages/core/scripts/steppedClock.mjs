/**
 * A page's clock in somebody else's hands: it stands still until it is told to go on by so many pictures, of whatever length.
 *
 * `heldClock.mjs` goes to one frame and stays there, which is a photograph. This goes on from there as often as it is asked, which is a
 * strip of pictures, a movement watched at 30, 60 and 144 pictures a second, or the same second played four times. What the page reads,
 * `performance.now`, `Date.now`, the time a frame is given and `Math.random`, is the same each time, so the same commands give the same
 * pixels.
 *
 * While it stands still the page's frames are still called, with no time between them: a level that is loaded, a shader that is
 * compiled and a picture that is decoded all arrive while nothing moves.
 *
 *     await client.page(url, 1280, 720, { beforeLoad: steppedClockScript({ startWhen: 'globalThis.game?.isLoaded' }) });
 *     await page.settled('globalThis.__driftengineClock?.taken');
 *     await page.eval('__driftengineClock.run(30)');       // half a second
 *     await page.eval('__driftengineClock.run(15, 30)');   // half a second in half the pictures
 *     await page.eval('__driftengineClock.run(45, 45, true)'); // about a second, in pictures as uneven as on a real screen
 */

/*
 * `standsFrom`: an expression that is asked once, before anything of the page has run. Where it is true the clock stands at nought from there on, and what
 * the page does before its first picture takes no time either. Where it is not, the clock is the page's own until `startWhen`, and how many pictures it has
 * drawn by then is a picture more or less each time: right for a page whose loading screen needs time to pass, and for no other.
 */
export function steppedClockScript({ startWhen = 'true', seed = 1, standsFrom = 'false' } = {}) {
  return `(() => {
  const realRaf = window.requestAnimationFrame.bind(window);
  const realNow = performance.now.bind(performance);
  const realDate = Date.now.bind(Date);
  let state = ${Math.floor(seed) >>> 0};
  Math.random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let now = 0;
  let began = 0;
  let date = 0;
  let pending = [];
  let next = 1;
  let left = 0;
  let step = 1000 / 60;
  let uneven = 0;
  /* A quarter shorter or longer than they should, and one in fourteen nearly twice as long: the same as unevenPictures in @driftengine/animation. */
  const long = () => {
    if (uneven === 0) return step;
    uneven = (uneven * 16807) % 2147483647;
    const r = uneven / 2147483647;
    return step * (0.75 + 0.5 * r + (r > 0.93 ? 0.9 : 0));
  };
  let done = null;
  let last = 0;
  const clock = {
    taken: false,
    /** Pictures drawn since it was taken, and what is called after each, with its number and how long it lasted, in seconds. */
    frame: 0,
    after: null,
    run(frames, hz = 60, isUneven = false) {
      if (done !== null) return Promise.reject(new Error('the clock is running already'));
      left = Math.max(0, Math.floor(frames));
      step = 1000 / hz;
      uneven = isUneven ? uneven || 7 : 0;
      if (left === 0) return Promise.resolve(clock.frame);
      return new Promise((resolve) => { done = resolve; });
    },
  };
  window.__driftengineClock = clock;
  const ready = () => { try { return Boolean(${startWhen}); } catch { return false; } };
  const take = (from) => {
    clock.taken = true;
    /* On from the real clock, but for a page that has not begun: one that has kept a time would otherwise see it run backwards. */
    began = now = from;
    date = realDate();
    performance.now = () => now;
    Date.now = () => Math.round(date + now - began);
    window.requestAnimationFrame = (callback) => { pending.push([next, callback]); return next++; };
    window.cancelAnimationFrame = (id) => { pending = pending.filter(([one]) => one !== id); };
    const pump = () => {
      const due = pending;
      pending = [];
      /* Time passes for a picture that is drawn, and not for a turn that finds nobody waiting for one. */
      if (due.length > 0) last = realNow();
      /* A page that has asked for none for half a second draws nothing by itself, as a menu does, and is not waited for. */
      const goes = left > 0 && (due.length > 0 || realNow() - last > 500);
      const lasts = goes ? long() : 0;
      if (goes) { now += lasts; left -= 1; }
      for (const [, callback] of due) {
        try { callback(now); } catch (error) { console.error(error); }
      }
      if (goes) {
        clock.frame += 1;
        clock.after?.(clock.frame, lasts / 1000);
        if (left === 0) { const told = done; done = null; told?.(clock.frame); }
      }
      /* A task and not a microtask, so that what loads has its turn. Still, it is asked no oftener than a screen would. */
      if (left > 0) setTimeout(pump, 0);
      else realRaf(pump);
    };
    realRaf(pump);
  };
  const watch = () => { if (ready()) take(realNow()); else realRaf(watch); };
  if (${standsFrom}) take(0);
  else realRaf(watch);
})();`;
}
