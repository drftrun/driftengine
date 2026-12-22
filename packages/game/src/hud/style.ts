import { FAMILIES } from './faces.ts';

/** How the screen over a game looks. One string, for a shadow root. */
export const HUD_CSS = `
:host { --accent: #f5a524; font: 500 16px/1.35 ${FAMILIES['plain']}; color: #fff; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.layer, .labels { position: absolute; inset: 0; pointer-events: none; }
.layer { container-type: size; }
.edges { position: absolute; visibility: hidden; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
.item { position: absolute; text-shadow: 0 1px 3px #000a, 0 0 1px #000; white-space: pre-wrap; max-width: calc(100% - 24px); line-height: 1.15; }
.at-top-left { left: max(var(--x), env(safe-area-inset-left)); top: max(var(--y), env(safe-area-inset-top)); }
.at-top { left: 50%; top: max(var(--y), env(safe-area-inset-top)); transform: translateX(calc(-50% + var(--x) - 24px)); text-align: center; }
.at-top-right { right: max(var(--x), env(safe-area-inset-right)); top: max(var(--y), env(safe-area-inset-top)); text-align: right; }
.at-left { left: max(var(--x), env(safe-area-inset-left)); top: 50%; transform: translateY(calc(-50% + var(--y) - 24px)); }
.at-middle { left: 50%; top: 50%; transform: translate(calc(-50% + var(--x, 24px) - 24px), calc(-50% + var(--y, 24px) - 24px)); text-align: center; }
.at-right { right: max(var(--x), env(safe-area-inset-right)); top: 50%; transform: translateY(calc(-50% + var(--y) - 24px)); text-align: right; }
.at-bottom-left { left: max(var(--x), env(safe-area-inset-left)); bottom: max(var(--y), env(safe-area-inset-bottom)); }
.at-bottom { left: 50%; bottom: max(var(--y), env(safe-area-inset-bottom)); transform: translateX(calc(-50% + var(--x) - 24px)); text-align: center; }
.at-bottom-right { right: max(var(--x), env(safe-area-inset-right)); bottom: max(var(--y), env(safe-area-inset-bottom)); text-align: right; }
.at-top, .at-middle, .at-bottom { width: max-content; }
.bold { font-weight: 700; }
.panel { background: #0b0d12b8; border-radius: 10px; padding: .45em .7em; text-shadow: none; }
.face-round { font-family: ${FAMILIES['round']}; }
.face-narrow { font-family: ${FAMILIES['narrow']}; font-stretch: condensed; }
.face-typed { font-family: ${FAMILIES['typed']}; }
.face-book { font-family: ${FAMILIES['book']}; }
.bar.at-top-left, .bar.at-top-right, .bar.at-bottom-left, .bar.at-bottom-right { max-width: calc(50% - var(--x) - 34px); }
.bar .name { display: block; font-size: 13px; font-weight: 600; margin-bottom: 4px; }
.track { position: relative; height: var(--tall); border-radius: 999px; background: #0b0d12b0; box-shadow: inset 0 0 0 1.5px #ffffff2e; overflow: hidden; }
.flip .name { text-align: right; }
.trail { position: absolute; inset: 0 auto 0 0; width: calc(var(--part, 1) * 100%); background: #ffffff; opacity: .75; border-radius: inherit; transition: width .5s ease-in .35s; }
.flip .trail { inset: 0 0 0 auto; }
.flip .full { margin-left: auto; }
.full { position: relative; height: 100%; width: calc(var(--part, 1) * 100%); background: var(--paint); border-radius: inherit; transition: width .18s ease-out; }
.counter { display: flex; align-items: center; gap: .35em; font-weight: 700; font-variant-numeric: tabular-nums; }
.counter .icon { height: 1.1em; width: auto; }
.counter .sign { color: var(--accent); }
.counter.bump .count { animation: bump .22s ease-out; }
@keyframes bump { 40% { transform: scale(1.28); } }
.counter .count { display: inline-block; }
.button { pointer-events: auto; cursor: pointer; border: 0; border-radius: 12px; padding: .6em 1.2em; font: inherit; font-weight: 700; color: #14110a; background: var(--paint); text-shadow: none; box-shadow: 0 3px 14px #0006; }
.button:active { filter: brightness(.9); }
.button:focus-visible, .choice:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.cross { width: var(--size); height: var(--size); }
.cross.dot { border-radius: 50%; background: currentColor; box-shadow: 0 0 2px #000; }
.cross.ring { border-radius: 50%; border: 2px solid currentColor; }
.cross.cross::before, .cross.cross::after { content: ""; position: absolute; background: currentColor; box-shadow: 0 0 2px #000; }
.item.cross.cross:not(.dot):not(.ring)::before { left: 50%; top: 0; bottom: 0; width: 2px; margin-left: -1px; }
.item.cross.cross:not(.dot):not(.ring)::after { top: 50%; left: 0; right: 0; height: 2px; margin-top: -1px; }
.item.cross.dot::before, .item.cross.dot::after, .item.cross.ring::before, .item.cross.ring::after { display: none; }
.label { position: absolute; left: 0; top: 0; font-weight: 650; text-align: center; white-space: pre-wrap; max-width: 320px; text-shadow: 0 1px 3px #000c, 0 0 2px #000; will-change: transform; }
.hint { position: absolute; left: 50%; bottom: 22%; transform: translateX(-50%); background: #0b0d12cc; border-radius: 10px; padding: 8px 16px; font-weight: 650; }
.talk { position: absolute; left: 50%; bottom: max(28px, env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(680px, calc(100% - 32px)); background: #0b0d12e0; border-radius: 14px; padding: 16px 22px; font-size: 19px; line-height: 1.45; box-shadow: 0 8px 40px #0007; }
.talk strong { color: var(--accent); display: block; font-size: 14px; margin-bottom: 4px; }
.talk p { margin: 0; white-space: pre-wrap; }
.talk .more { position: absolute; right: 18px; bottom: 8px; animation: nod 1s infinite alternate ease-in-out; }
@keyframes nod { to { transform: translateY(4px); } }
.shade { position: absolute; inset: 0; pointer-events: auto; display: grid; grid-template-rows: minmax(min-content, 1fr) auto; gap: 14px; place-items: center; overflow: auto; padding: 20px 20px max(14px, env(safe-area-inset-bottom)); color: var(--menu-ink, #fff); background: radial-gradient(120% 90% at 50% 40%, var(--shade-near, #07090d88), var(--shade-far, #07090ddd)), var(--menu-picture, none) center / cover no-repeat; }
.card { text-align: center; max-width: 640px; animation: rise .3s cubic-bezier(.2,.8,.3,1); }
@keyframes rise { from { opacity: 0; transform: translateY(10px); } }
.card h1 { font-size: clamp(34px, 7vw, 64px); line-height: 1.04; letter-spacing: -.02em; margin: 0 0 14px; text-wrap: balance; text-shadow: 0 4px 30px #000a; }
@media (max-height: 660px) { .card h1 { font-size: clamp(28px, 8vh, 48px); } }
.card.trouble h1 { font-size: 26px; letter-spacing: 0; }
.card h1.has-logo { font-size: 0; line-height: 0; margin-bottom: 18px; }
.card h1 .logo { display: none; }
.card h1.has-logo .logo { display: block; margin: 0 auto; width: min(var(--logo-width, 420px), 86cqw, 86vw); max-height: 34vh; object-fit: contain; filter: drop-shadow(0 4px 24px #0008); }
.card .note { font-size: 17px; color: color-mix(in srgb, var(--menu-ink, #fff) 90%, transparent); margin: 0 auto 8px; max-width: 46ch; text-wrap: pretty; }
.version { margin: 0; text-align: center; font-size: 13px; color: color-mix(in srgb, var(--menu-ink, #fff) 78%, transparent); text-shadow: 0 1px 6px #000c; font-variant-numeric: tabular-nums; }
.row { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 22px; }
.choice { pointer-events: auto; cursor: pointer; font: inherit; font-size: 18px; font-weight: 700; padding: 13px 28px; border-radius: 12px; border: 0; background: var(--accent); color: #14110a; min-width: 132px; }
.choice + .choice { background: color-mix(in srgb, var(--menu-ink, #fff) 14%, transparent); color: var(--menu-ink, #fff); }
.choice:hover { filter: brightness(1.08); }
.card.stages { width: min(1080px, 100%); max-width: none; }
.card.stages h1 { font-size: clamp(28px, 5vw, 44px); }
.stage-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 300px)); justify-content: center; gap: 16px; margin-top: 22px; }
.stage { pointer-events: auto; cursor: pointer; display: grid; align-content: start; gap: 2px; padding: 0 0 13px; border: 0; border-radius: 14px; overflow: hidden; background: #14161dd9; color: #fff; font: inherit; text-align: left; box-shadow: inset 0 0 0 1px #ffffff26; transition: transform .16s, box-shadow .16s; }
.stage:hover { transform: translateY(-3px); box-shadow: inset 0 0 0 1px #ffffff59; }
.stage:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
.stage-picture { position: relative; display: block; aspect-ratio: 16 / 9; margin-bottom: 10px; }
.stage-picture img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.stage b, .stage small { padding-inline: 15px; }
.stage b { font-size: 18px; line-height: 1.25; }
.stage small { color: #c9cfdb; font-size: 14px; line-height: 1.4; }
@media (max-width: 560px) { .stage-grid { grid-template-columns: 1fr 1fr; gap: 10px; } .stage b, .stage small { padding-inline: 11px; } .stage b { font-size: 16px; } }
.keys { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 18px; padding: 0; margin: 26px 0 0; font-size: 14px; color: color-mix(in srgb, var(--menu-ink, #fff) 78%, transparent); }
.stick { --t: var(--touch-size, 1); position: absolute; left: max(26px, env(safe-area-inset-left)); bottom: max(26px, env(safe-area-inset-bottom)); width: calc(132px * var(--t)); height: calc(132px * var(--t)); border-radius: 50%; background: #0b0d1255; border: 2px solid #ffffff44; pointer-events: auto; touch-action: none; opacity: var(--touch-opacity, .9); }
.stick i { position: absolute; left: 50%; top: 50%; width: calc(56px * var(--t)); height: calc(56px * var(--t)); margin: calc(-28px * var(--t)); border-radius: 50%; background: #ffffffaa; }
.pads { --t: var(--touch-size, 1); position: absolute; right: max(22px, env(safe-area-inset-right)); bottom: max(26px, env(safe-area-inset-bottom)); display: flex; flex-direction: row-reverse; flex-wrap: wrap-reverse; gap: calc(14px * var(--t)); width: calc(190px * var(--t)); opacity: var(--touch-opacity, .9); }
.pad { pointer-events: auto; touch-action: none; width: calc(82px * var(--t)); height: calc(82px * var(--t)); border-radius: 50%; border: 2px solid #ffffff55; background: #0b0d1266; color: #fff; font: inherit; font-weight: 700; font-size: calc(14px * var(--t)); }
.stick-right .stick { left: auto; right: max(26px, env(safe-area-inset-right)); }
.stick-right .pads { right: auto; left: max(22px, env(safe-area-inset-left)); flex-direction: row; }
.stick-right .turn { right: auto; left: 0; }
.pad.down { background: var(--accent); color: #14110a; }
.turn { position: absolute; right: 0; top: 0; bottom: 0; width: 55%; pointer-events: auto; touch-action: none; }

.players ol { list-style: none; margin: 0; padding: 0; min-width: 9em; }
.players li { display: flex; justify-content: space-between; gap: 1.4em; padding: .12em 0; font-variant-numeric: tabular-nums; }
.players li.is-me { color: var(--accent); font-weight: 700; }
.players b { display: block; margin-bottom: .25em; }
.label.is-player { padding: 1px 8px 2px; border-radius: 999px; background: #0b0d1299; font-size: 13px; text-shadow: none; }
.notices { position: absolute; left: 50%; top: max(18px, env(safe-area-inset-top)); transform: translateX(-50%); display: grid; gap: 6px; justify-items: center; }
.notices p { margin: 0; padding: 6px 14px; border-radius: 999px; background: #0b0d12cc; font-size: 14px; animation: notice 4.5s both; }
@keyframes notice { 0% { opacity: 0; transform: translateY(-8px); } 6%, 88% { opacity: 1; transform: none; } 100% { opacity: 0; } }
.door { display: grid; gap: 12px; width: min(22rem, 78vw); margin: 22px auto 0; text-align: start; }
.door label { display: grid; gap: 5px; font-size: 14px; color: #c9cfdb; }
.door input { pointer-events: auto; width: 100%; padding: 11px 13px; border: 1.5px solid #ffffff3d; border-radius: 10px; background: #0b0d12b8; color: #fff; font: inherit; font-size: 17px; }
.door input:focus { outline: none; border-color: var(--accent); }
.door .code { text-transform: uppercase; letter-spacing: .3em; font-weight: 700; }
.door .choice { width: 100%; }
.door .join { display: flex; gap: 8px; }
.door .crowd { margin: 0; min-height: 1.4em; font-size: 14px; line-height: 1.4; text-align: center; color: #c9cfdb; font-variant-numeric: tabular-nums; }
.door .join .choice { width: auto; min-width: 96px; padding-inline: 18px; background: #ffffff22; color: #fff; }
/* A game in a frame on a page is seldom as tall as a screen: the buttons stand beside each other, and all of them can be seen. */
@media (max-height: 740px) {
  .card.door { width: min(34rem, 90vw); margin-top: 0; gap: 8px; }
  .card .door { grid-template-columns: 1fr 1fr; width: 100%; margin-top: 8px; gap: 10px; }
  .card .door > :is(label, .crowd, .join, .wrong, .is-wide) { grid-column: 1 / -1; }
  .card.door > :is(.note, .small) { margin-inline: 0; max-width: none; }
  /* Beside the word over the name, where there is room and it takes no height. */
  .card .door > label, .card .door > .crowd { grid-row: 1; }
  .card .door > .crowd { justify-self: end; align-self: start; text-align: end; }
  .card.door h1 { margin-bottom: 4px; }
}
@media (max-height: 400px) {
  .card.door > .note { display: none; }
  .card.door h1 { font-size: 22px; }
  .card .door { gap: 7px; margin-top: 0; }
  .card .door label { grid-template-columns: auto 1fr; align-items: center; }
  .card .door > .crowd { grid-row: 2; justify-self: center; font-size: 13px; }
  .card .door input { padding: 6px 10px; font-size: 16px; }
  .card .door .choice { padding-block: 8px; font-size: 15px; }
}
.wrong { margin: 0; color: #ff9d94; font-size: 15px; min-height: 1.35em; }
.wrong:empty { display: none; }
.room-code { margin: 14px 0 0; font-size: clamp(34px, 9cqw, 56px); font-weight: 800; letter-spacing: .22em; padding-left: .22em; line-height: 1.1; }
.here { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 18px 0 0; padding: 0; }
.here li { padding: 6px 14px; border-radius: 999px; background: #ffffff1c; font-size: 15px; font-weight: 600; }
.here li.is-me { box-shadow: inset 0 0 0 1.5px var(--accent); }
.here small { margin-left: 6px; color: #c9cfdb; font-weight: 500; }
.small { margin: 18px auto 0; max-width: 44ch; font-size: 13px; color: #aab1c0; }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;
