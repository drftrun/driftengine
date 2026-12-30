/**
 * What a mouth has to do for a text, in order: lips that shut, a lip under the teeth, lips drawn together, a hiss, a tongue, a vowel.
 *
 * It is read off the letters and not looked up in a dictionary, since a game has names in it no dictionary has, in more languages than there are dictionaries for. What of a vowel is heard is taken from the recording, so the letters
 * have only to say where the consonants are, and for lips that shut nearly every script says so plainly. A letter that may be silent is told as one that may be left out.
 *
 * What it gives up is a language written in signs for words: Chinese is lined up by its syllables and shut by ear. What would make it wrong is a text that is not what was said, which `fits` tells.
 */
export type Does = 'pause' | 'shut' | 'bite' | 'round' | 'hiss' | 'hush' | 'tongue' | 'vowel';
export interface Unit {
  readonly does: Does;
  /** It may be silent, and is left out where it is not heard. */
  readonly mayGo?: true;
  /** A vowel the letters are sure of: how far open, back and round it is. */
  readonly like?: readonly [open: number, wide: number, round: number];
}

const V = (open: number, wide: number, round: number): Unit => ({
  does: 'vowel',
  like: [open, wide, round],
});
const [A, E, I, O, U] = [
  V(1, 0.2, 0),
  V(0.5, 0.6, 0),
  V(0.15, 1, 0),
  V(0.5, 0, 0.7),
  V(0.15, 0, 1),
];
const VOWEL: Unit = { does: 'vowel' };
const is = (does: Does): Unit => ({ does });
const [SHUT, BITE, ROUND, HISS, HUSH, TONGUE, PAUSE] = (
  ['shut', 'bite', 'round', 'hiss', 'hush', 'tongue', 'pause'] as const
).map(is) as [Unit, Unit, Unit, Unit, Unit, Unit, Unit];
const maybe = (unit: Unit): Unit => ({ ...unit, mayGo: true });

/** Letters that stand together for one sound, the longest first, in every language with Latin letters, and what is another's own before them. */
const TOGETHER: Readonly<Record<string, readonly (readonly [RegExp, readonly Unit[]])[]>> = {
  '': [
    [/^(tsch|tch|sch|sh|ch|cz|sz|ž|š|č|ş|ç(?=[aou]))/, [HUSH]],
    [/^(ph|pf|ff|vv)/, [BITE]],
    [/^(mm|bb|pp)/, [SHUT]],
    [/^(th|ng|nk|gn|ck|qu(?=e$)|tt|dd|nn|ll|rr|gg|kk)/, [TONGUE]],
    [/^(ss|zz|ts|tz)/, [HISS]],
    [/^qu/, [TONGUE, ROUND]],
    [/^x/, [TONGUE, HISS]],
    [/^[aeiouyàáâãäåæèéêëìíîïòóôõöøùúûüýœąęıőűů]+/, [VOWEL]],
    [/^[mbp]/, [SHUT]],
    [/^[fv]/, [BITE]],
    [/^w/, [ROUND]],
    [/^[szß]/, [HISS]],
    [/^[jg]/, [TONGUE]],
    [/^h/, [maybe(TONGUE)]],
    [/^\p{L}/u, [TONGUE]],
  ],
  en: [
    [/^(kn|gn)(?=[a-z])/, [TONGUE]],
    [/^wr/, [TONGUE]],
    [/^mb$/, [SHUT]],
    [/^mn$/, [SHUT]],
    [/^ps(?=y)/, [HISS]],
    [/^(gh)(?=t)/, []],
    [/^(gh)$/, [maybe(BITE)]],
    [/^(tion|sion|cian)/, [HUSH, VOWEL, TONGUE]],
    [/^wh(?=o)/, [TONGUE]],
    [/^wh/, [ROUND]],
    [/^e$/, [maybe(VOWEL)]],
    [/^es$/, [maybe(VOWEL), HISS]],
    [/^ed$/, [maybe(VOWEL), TONGUE]],
    [/^c(?=[eiy])/, [HISS]],
    [/^j|^dge|^g(?=[ei])/, [HUSH]],
    [/^y(?=[aeiou])/, [TONGUE]],
    [/^r/, [ROUND]],
  ],
  de: [
    [/^w/, [BITE]],
    [/^v/, [BITE]],
    [/^st(?=[aeiouräöü])/, [HUSH, TONGUE]],
    [/^sp/, [HUSH, SHUT]],
    [/^z/, [HISS]],
    [/^(ig)$/, [VOWEL, HUSH]],
    [/^b$/, [SHUT]],
  ],
  fr: [
    [/^(eau|au)/, [O]],
    [/^ou/, [U]],
    [/^(e|es|ent)$/, []],
    [/^[tdsxzp]$/, []],
    [/^(an|en|on|in|un|am|em|om|im)(?![aeiouymn])/, [VOWEL]],
    [/^j|^g(?=[eiy])/, [HUSH]],
    [/^c(?=[eiy])|^ç/, [HISS]],
    [/^w/, [ROUND]],
  ],
  es: [
    [/^[bv]/, [SHUT]],
    [/^h/, []],
    [/^ll/, [TONGUE]],
    [/^[jx]/, [TONGUE]],
    [/^z|^c(?=[ei])/, [HISS]],
  ],
  it: [
    [/^c(?=[ei])|^g(?=[ei])|^sc(?=[ei])/, [HUSH]],
    [/^h/, []],
  ],
  pl: [
    [/^w/, [BITE]],
    [/^(rz|ż|ź|ś|ć|dz)/, [HUSH]],
    [/^ł/, [ROUND]],
  ],
  nl: [
    [/^w/, [BITE]],
    [/^sch/, [HISS, TONGUE]],
  ],
};

/** One letter, one sound: scripts that are written as they are said. */
const CYRILLIC: Readonly<Record<string, readonly Unit[]>> = {
  а: [A],
  я: [A],
  э: [E],
  е: [E],
  ы: [I],
  и: [I],
  і: [I],
  ї: [I],
  є: [E],
  о: [O],
  ё: [O],
  у: [U],
  ю: [U],
  м: [SHUT],
  б: [SHUT],
  п: [SHUT],
  в: [BITE],
  ф: [BITE],
  с: [HISS],
  з: [HISS],
  ц: [HISS],
  ш: [HUSH],
  щ: [HUSH],
  ж: [HUSH],
  ч: [HUSH],
  ъ: [],
  ь: [],
};
const GREEK: Readonly<Record<string, readonly Unit[]>> = {
  α: [A],
  ά: [A],
  ε: [E],
  έ: [E],
  η: [I],
  ή: [I],
  ι: [I],
  ί: [I],
  υ: [I],
  ύ: [I],
  ο: [O],
  ό: [O],
  ω: [O],
  ώ: [O],
  μ: [SHUT],
  π: [SHUT],
  ψ: [SHUT, HISS],
  β: [BITE],
  φ: [BITE],
  σ: [HISS],
  ς: [HISS],
  ζ: [HISS],
  ξ: [TONGUE, HISS],
};
const KANA_VOWELS = [A, I, { does: 'vowel', like: [0.15, 0.2, 0.4] }, E, O] as readonly Unit[];
const KANA_ROWS: readonly (readonly [string, readonly Unit[]])[] = [
  ['あいうえお', []],
  ['かきくけこ', [TONGUE]],
  ['がぎぐげご', [TONGUE]],
  ['さしすせそ', [HISS]],
  ['ざじずぜぞ', [HISS]],
  ['たちつてと', [TONGUE]],
  ['だぢづでど', [TONGUE]],
  ['なにぬねの', [TONGUE]],
  ['はひふへほ', [maybe(TONGUE)]],
  ['ばびぶべぼ', [SHUT]],
  ['ぱぴぷぺぽ', [SHUT]],
  ['まみむめも', [SHUT]],
  ['らりるれろ', [TONGUE]],
];
const KANA = new Map<string, readonly Unit[]>(
  KANA_ROWS.flatMap(([row, before]) =>
    [...row].map((one, i) => [one, [...before, KANA_VOWELS[i]!]] as const),
  ),
);
for (const [one, units] of [
  ['や', [TONGUE, A]],
  ['ゆ', [TONGUE, U]],
  ['よ', [TONGUE, O]],
  ['わ', [ROUND, A]],
  ['を', [O]],
  ['ん', [TONGUE]],
  ['ゃ', [A]],
  ['ゅ', [U]],
  ['ょ', [O]],
  ['っ', []],
  ['ー', [maybe(VOWEL)]],
] as const)
  KANA.set(one, units);

/** A Korean syllable by its three parts: which consonant begins it, its vowel and what ends it. */
function hangul(code: number): Unit[] {
  const [lead, vowel, tail] = [Math.floor(code / 588), Math.floor((code % 588) / 28), code % 28];
  const begins = [6, 7, 8, 17].includes(lead)
    ? [SHUT]
    : [9, 10, 12, 13, 14].includes(lead)
      ? [HISS]
      : lead === 11
        ? []
        : [TONGUE];
  const v = [A, E, A, E, O, E, O, E, O, A, E, E, O, U, O, E, I, U, I, I, I][vowel]!;
  const ends = tail === 0 ? [] : [16, 17, 18, 26].includes(tail) ? [SHUT] : [TONGUE];
  return [...begins, v, ...ends];
}

/** The sounds of one word. */
function wordOf(word: string, language: string): Unit[] {
  const own = TOGETHER[language] ?? [];
  const out: Unit[] = [];
  for (let at = 0; at < word.length;) {
    const one = word[at]!;
    const code = word.codePointAt(at)! - 0xac00;
    const plain = /[\u30a1-\u30f6]/.test(one) ? String.fromCharCode(one.charCodeAt(0) - 0x60) : one;
    const said =
      CYRILLIC[one] ??
      GREEK[one] ??
      KANA.get(plain) ??
      (code >= 0 && code < 11172 ? hangul(code) : undefined) ??
      (/\p{Script=Han}/u.test(one) ? [maybe(TONGUE), VOWEL] : undefined);
    if (said !== undefined) {
      out.push(...said);
      at += 1;
      continue;
    }
    const rest = word.slice(at);
    const rule = [...own, ...TOGETHER['']!].find(([is_]) => is_.test(rest));
    if (rule !== undefined) out.push(...rule[1]);
    at += Math.max(1, rule?.[0].exec(rest)?.[0].length ?? 1);
  }
  /* Two of a kind beside each other are one: `lamp post` has its lips shut once. */
  return out.filter(
    (unit, i) => i === 0 || unit.does === 'vowel' || unit.does !== out[i - 1]!.does,
  );
}

const DIGITS: Readonly<Record<string, readonly string[]>> = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  de: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'],
  fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'],
  es: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'],
  it: ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove'],
};

/** What a mouth does for a text, with a pause before it, after it and wherever there may be one. */
export function unitsOf(text: string, language = 'en'): Unit[] {
  const short = language.slice(0, 2).toLowerCase();
  const digits = DIGITS[short] ?? DIGITS['en']!;
  const plain = text
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/\d/g, (one) => ` ${digits[Number(one)]} `);
  const out: Unit[] = [PAUSE];
  for (const run of plain.match(/[\p{L}\p{M}'’]+|[^\p{L}\p{M}'’\s]+/gu) ?? []) {
    if (!/\p{L}/u.test(run)) {
      if (/[.!?…;:,—–。、！？]/.test(run) && out.at(-1)!.does !== 'pause') out.push(PAUSE);
      continue;
    }
    const last = out.at(-1)!;
    if (last.does !== 'pause') out.push(maybe(PAUSE));
    out.push(...wordOf(run.replace(/['’]/g, ''), short));
  }
  if (out.at(-1)!.does !== 'pause') out.push(PAUSE);
  return out;
}
