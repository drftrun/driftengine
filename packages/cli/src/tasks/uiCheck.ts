import path from 'node:path';
import type { ToolBox } from '@driftengine/core';
import { writeWhole } from '../cache.ts';
import { type Captioned, encoded, mark, sheetOf } from '../game/sheet.ts';
import { buildOf } from '../game/shots.ts';
import { onStage } from '../game/stage.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

/** A small phone upright and lying, a tablet, a laptop, a wide screen. */
const SIZES = ['360x640', '844x390', '820x1180', '1366x768', '2560x1080'];
/** As small as a finger can be sure to hit, in the page's pixels: what both makers of phones ask for. */
const FINGER = 44;

export const uiCheck = defineTask({
  name: 'ui-check',
  about: 'Every screen of the interface at many sizes and in every language',
  takes: '',
  examples: [
    'driftengine ui-check',
    'driftengine ui-check --screens pause settings --sizes 390x844 1920x1080',
  ],
  notes: [
    'Elements of the page are looked at by themselves. A game that draws its interface tells its boxes with forTools({ …, screens, show, boxes }).',
  ],
  options: {
    screens: { kind: 'many', about: 'Which screens. All the game has told, where left out' },
    languages: { kind: 'many', about: 'In which languages. All the game has told, where left out' },
    sizes: { kind: 'many', about: 'At which sizes, as 390x844. Five usual ones where left out' },
    finger: {
      kind: 'number',
      least: 1,
      about: 'How large a button has to be on a phone, in pixels: 44 where left out',
    },
    out: {
      kind: 'text',
      short: 'o',
      about: 'The sheet with what was found: .driftengine/ui.jpg where left out',
    },
    ...STAGE_OPTIONS,
  },
  async run({ options, root }) {
    const { sizes = SIZES, finger = FINGER, out = '.driftengine/ui.jpg' } = options;
    const build = buildOf(root);
    const found: { screen: string; language: string; size: string; says: string }[] = [];
    const sheet: Captioned[] = [];
    let looked = 0;
    for (const size of sizes) {
      const [wide, high] = size.split('x').map(Number) as [number, number];
      await onStage(
        { ...stageOf({ ...options, size }, root), ...(wide < 900 ? { isPhone: false } : {}) },
        async (stage) => {
          const screens: (string | null)[] = [...(options.screens ?? stage.told.screens)];
          if (screens.length === 0) screens.push(null);
          const languages: (string | null)[] = [...(options.languages ?? stage.told.languages)];
          if (languages.length === 0) languages.push(null);
          for (const language of languages) {
            if (language !== null) {
              stage.needs('speak', 'languages', `languages: ['en', 'de'], speak: (language) => …`);
              await stage.page.eval(
                `(async () => { await __driftengineGame.speak(${JSON.stringify(language)}); })()`,
              );
            }
            for (const screen of screens) {
              if (screen !== null) {
                stage.needs('show', 'screens', `screens: ['pause'], show: (screen) => …`);
                await stage.page.eval(
                  `(async () => { await __driftengineGame.show(${JSON.stringify(screen)}); })()`,
                );
              }
              await stage.run(20);
              const boxes = (await stage.page.eval(BOXES)) as ToolBox[];
              looked += boxes.length;
              const wrong = wrongIn(boxes, wide, high, Math.min(wide, high) < 500 ? finger : 0);
              const name = `${screen ?? 'as it begins'}${language === null ? '' : ` ${language}`} ${size}`;
              for (const { says } of wrong) {
                found.push({ screen: screen ?? '', language: language ?? '', size, says });
                warn(`${name}: ${says}`);
              }
              if (wrong.length > 0) {
                const picture = await stage.picture();
                for (const { at } of wrong) mark(picture, at);
                sheet.push({ picture, says: `${name} ${build}` });
              }
            }
          }
        },
      );
    }
    if (looked === 0)
      warn(
        'no box was seen anywhere: an interface that is drawn has to tell them, with forTools({ …, boxes })',
      );
    if (sheet.length > 0)
      writeWhole(
        path.resolve(root, out),
        await encoded(sheetOf(sheet.slice(0, 24), Math.min(4, sheet.length), 480), out),
      );
    say(
      found.length === 0
        ? `Nothing wrong with ${looked} boxes at ${sizes.length} sizes`
        : `${found.length} found, marked in ${out}`,
    );
    return {
      ok: found.length === 0 && looked > 0,
      build,
      boxes: looked,
      found,
      ...(sheet.length > 0 ? { file: out } : {}),
    };
  },
});

type At = readonly [number, number, number, number];

/** What is wrong with the boxes of one screen. */
export function wrongIn(
  boxes: readonly ToolBox[],
  width: number,
  height: number,
  finger: number,
): { readonly says: string; readonly at: At }[] {
  const out: { says: string; at: At }[] = [];
  const at = ({ x, y, width: w, height: h }: ToolBox): At => [
    Math.round(x),
    Math.round(y),
    Math.round(x + w),
    Math.round(y + h),
  ];
  const named = ({ name, text }: ToolBox): string =>
    text === undefined || text === '' || text === name
      ? `"${name}"`
      : `"${name}" (${text.slice(0, 40)})`;
  const byName = new Map(boxes.map((box) => [box.name, box]));
  const holds = (outer: ToolBox, inner: ToolBox): boolean => {
    for (
      let box: ToolBox | undefined = inner, k = 0;
      box?.inside !== undefined && k < 50;
      box = byName.get(box.inside), k++
    )
      if (box.inside === outer.name) return true;
    return false;
  };
  for (const box of boxes) {
    if (
      box.x < -1 ||
      box.y < -1 ||
      box.x + box.width > width + 1 ||
      box.y + box.height > height + 1
    )
      out.push({
        says: `${named(box)} goes past the edge of the screen by ${Math.round(Math.max(-box.x, -box.y, box.x + box.width - width, box.y + box.height - height))} pixels`,
        at: at(box),
      });
    if ((box.textWidth ?? 0) > box.width + 1 || (box.textHeight ?? 0) > box.height + 1)
      out.push({
        says: `the text of ${named(box)} is ${Math.round(Math.max((box.textWidth ?? 0) - box.width, (box.textHeight ?? 0) - box.height))} pixels larger than its place`,
        at: at(box),
      });
    if (box.isPressed === true && finger > 0 && Math.min(box.width, box.height) < finger - 0.5)
      out.push({
        says: `${named(box)} is ${Math.round(box.width)} by ${Math.round(box.height)}, and a finger needs ${finger}`,
        at: at(box),
      });
  }
  /* What can be pressed or says something, over one another. A panel behind its own buttons is as it should be. */
  const speaks = boxes.filter(
    ({ isPressed, text }) => isPressed === true || (text !== undefined && text !== ''),
  );
  speaks.forEach((a, i) => {
    for (const b of speaks.slice(i + 1)) {
      const wide = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const high = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (wide <= 2 || high <= 2 || holds(a, b) || holds(b, a)) continue;
      out.push({
        says: `${named(a)} and ${named(b)} lie on each other, ${Math.round(wide)} by ${Math.round(high)} pixels`,
        at: [
          Math.round(Math.max(a.x, b.x)),
          Math.round(Math.max(a.y, b.y)),
          Math.round(Math.max(a.x, b.x) + wide),
          Math.round(Math.max(a.y, b.y) + high),
        ],
      });
    }
  });
  return out;
}

/** Runs in the page: the game's own boxes and the page's elements that say something or can be pressed. */
const BOXES = `(() => {
  const out = [...(globalThis.__driftengineGame?.boxes?.() ?? [])].map((box) => ({ ...box }));
  const names = new Map();
  const used = new Map();
  const nameOf = (element) => {
    if (!names.has(element)) {
      const name = element.id ? '#' + element.id : element.getAttribute('aria-label') || element.textContent.trim().slice(0, 24) || element.tagName.toLowerCase();
      used.set(name, (used.get(name) ?? 0) + 1);
      names.set(element, used.get(name) > 1 ? name + ' ' + used.get(name) : name);
    }
    return names.get(element);
  };
  const wanted = 'button, a[href], input, select, textarea, [role=button], [tabindex], h1, h2, h3, p, label, li, span, td, th, div';
  const kept = [];
  for (const element of document.body.querySelectorAll(wanted)) {
    const isPressed = element.matches('button, a[href], input, select, textarea, [role=button]');
    const own = [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() !== '');
    if (!isPressed && !own) continue;
    if (!element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    kept.push([element, isPressed, own, rect]);
  }
  const all = new Set(kept.map(([element]) => element));
  for (const [element, isPressed, own, rect] of kept) {
    let up = element.parentElement;
    while (up !== null && !all.has(up)) up = up.parentElement;
    const cuts = getComputedStyle(element);
    out.push({ name: nameOf(element), x: rect.x, y: rect.y, width: rect.width, height: rect.height, isPressed, ...(own ? { text: element.textContent.trim().slice(0, 80) } : {}), ...(own && cuts.overflow !== 'visible' ? { textWidth: element.scrollWidth, textHeight: element.scrollHeight } : {}), ...(up === null ? {} : { inside: nameOf(up) }) });
  }
  return out;
})()`;
