/** How the screen over a game looks. One string, for a shadow root. */
export const HUD_CSS = `
:host { --accent: #f5a524; font: 500 16px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif; color: #fff; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.layer, .labels { position: absolute; inset: 0; pointer-events: none; }
.layer { container-type: size; }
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
.face-round { font-family: "Nunito", "Quicksand", "Arial Rounded MT Bold", system-ui, sans-serif; }
.face-narrow { font-family: "Roboto Condensed", "Arial Narrow", "Barlow Condensed", system-ui, sans-serif; font-stretch: condensed; }
.face-typed { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
.face-book { font-family: Georgia, "Iowan Old Style", "Noto Serif", serif; }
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
.shade { position: absolute; inset: 0; pointer-events: auto; display: grid; place-items: center; padding: 20px; background: radial-gradient(120% 90% at 50% 40%, #0a0c1188, #07090ddd); }
.card { text-align: center; max-width: 640px; animation: rise .3s cubic-bezier(.2,.8,.3,1); }
@keyframes rise { from { opacity: 0; transform: translateY(10px); } }
.card h1 { font-size: clamp(34px, 7vw, 64px); line-height: 1.04; letter-spacing: -.02em; margin: 0 0 14px; text-wrap: balance; text-shadow: 0 4px 30px #000a; }
.card.trouble h1 { font-size: 26px; letter-spacing: 0; }
.card .note { font-size: 17px; color: #e6e9f0; margin: 0 auto 8px; max-width: 46ch; text-wrap: pretty; }
.version { position: absolute; left: 0; right: 0; bottom: max(14px, env(safe-area-inset-bottom)); margin: 0; text-align: center; font-size: 13px; color: #c9cfdb; text-shadow: 0 1px 6px #000c; font-variant-numeric: tabular-nums; }
.row { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 22px; }
.choice { pointer-events: auto; cursor: pointer; font: inherit; font-size: 18px; font-weight: 700; padding: 13px 28px; border-radius: 12px; border: 0; background: var(--accent); color: #14110a; min-width: 132px; }
.choice + .choice { background: #ffffff22; color: #fff; }
.choice:hover { filter: brightness(1.08); }
.keys { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 18px; padding: 0; margin: 26px 0 0; font-size: 14px; color: #c9cfdb; }
.stick { position: absolute; left: max(26px, env(safe-area-inset-left)); bottom: max(26px, env(safe-area-inset-bottom)); width: 132px; height: 132px; border-radius: 50%; background: #0b0d1255; border: 2px solid #ffffff44; pointer-events: auto; touch-action: none; }
.stick i { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px; border-radius: 50%; background: #ffffffaa; }
.pads { position: absolute; right: max(22px, env(safe-area-inset-right)); bottom: max(26px, env(safe-area-inset-bottom)); display: flex; flex-direction: row-reverse; flex-wrap: wrap-reverse; gap: 14px; width: 190px; }
.pad { pointer-events: auto; touch-action: none; width: 82px; height: 82px; border-radius: 50%; border: 2px solid #ffffff55; background: #0b0d1266; color: #fff; font: inherit; font-weight: 700; font-size: 14px; }
.pad.down { background: var(--accent); color: #14110a; }
.turn { position: absolute; right: 0; top: 0; bottom: 0; width: 55%; pointer-events: auto; touch-action: none; }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;
