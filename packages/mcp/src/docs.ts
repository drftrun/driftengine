import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The manual and the examples, of the version this package is of, searched and read without a network.
 *
 * **Found by section and not by page**, because a page is twenty thousand characters and the answer is a
 * paragraph of it. A section is everything under one heading; an example is one section a file.
 */
export interface Section {
  /** `rendering/shadows` for the manual, `examples/shadows/main.ts` for an example. */
  readonly page: string;
  readonly title: string;
  /** Its heading, or the page's title for what is above the first. */
  readonly heading: string;
  readonly text: string;
}

const HERE = fileURLToPath(new URL('..', import.meta.url));

/**
 * Where the pages are: packed beside this module, or, where this runs from the engine's own repository,
 * the pages themselves.
 */
export function contentRoots(): { readonly manual: string; readonly examples: string } {
  const packed = path.join(HERE, 'content');
  if (existsSync(packed)) {
    return { manual: path.join(packed, 'manual'), examples: path.join(packed, 'examples') };
  }
  const repository = path.join(HERE, '..', '..');
  return {
    manual: path.join(repository, 'docs', 'manual'),
    examples: path.join(repository, 'examples'),
  };
}

const PROGRAM = /\.(?:ts|drs|html)$/;

function filesUnder(dir: string, wanted: RegExp): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(({ name }) => name !== 'node_modules' && name !== 'dist')
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return filesUnder(full, wanted);
      return wanted.test(entry.name) ? [full] : [];
    })
    .sort();
}

/** A page's sections, split at its second and third headings, outside any code. */
export function sectionsOf(page: string, markdown: string): Section[] {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(markdown);
  const title = /^title: (.*)$/m.exec(front?.[1] ?? '')?.[1]?.replace(/^['"]|['"]$/g, '') ?? page;
  const description = /^description: (.*)$/m.exec(front?.[1] ?? '')?.[1] ?? '';
  const out: Section[] = [];
  let heading = title;
  let lines: string[] = [description];
  let code = false;
  const close = (): void => {
    const text = lines.join('\n').trim();
    if (text !== '') out.push({ page, title, heading, text });
  };
  for (const line of markdown.slice(front?.[0].length ?? 0).split('\n')) {
    if (line.startsWith('```')) code = !code;
    const found = code ? null : /^#{2,3} (.+)$/.exec(line);
    if (found === null) {
      if (code || !line.startsWith('# ')) lines.push(line);
      continue;
    }
    close();
    heading = found[1] as string;
    lines = [];
  }
  close();
  return out;
}

/** Words as they are searched for: `drawShadowCasters` is itself, and draw, shadow and casters. */
export function wordsOf(text: string): string[] {
  const out: string[] = [];
  for (const [word] of text.matchAll(/[A-Za-z][A-Za-z0-9]*|\d+/g)) {
    out.push(word.toLowerCase());
    const parts = word.split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/);
    if (parts.length > 1) for (const part of parts) out.push(part.toLowerCase());
  }
  return out.map((word) =>
    word.replace(/(?<=\w{3})(?:ies|es|s)$/, (end) => (end === 'ies' ? 'y' : '')),
  );
}

/* As `wordsOf` leaves them, so that "this" is here however it is cut. */
const COMMON = new Set(
  wordsOf(
    'a an and are as at be by can do does for from how i if in is it its my no not of on or so that the then this to what when where which why with you your',
  ),
);

export interface Found {
  readonly section: Section;
  readonly score: number;
  readonly excerpt: string;
}

export class Docs {
  private readonly sections: Section[] = [];
  private readonly counts: Map<string, number>[] = [];
  private readonly lengths: number[] = [];
  private readonly among = new Map<string, number>();
  private readonly mean: number;

  constructor(roots = contentRoots()) {
    for (const file of filesUnder(roots.manual, /\.md$/)) {
      const page = path.relative(roots.manual, file).split(path.sep).join('/').replace(/\.md$/, '');
      if (page === 'README') continue;
      this.sections.push(...sectionsOf(page, readFileSync(file, 'utf8')));
    }
    for (const file of filesUnder(roots.examples, PROGRAM)) {
      const page = `examples/${path.relative(roots.examples, file).split(path.sep).join('/')}`;
      this.sections.push({ page, title: page, heading: page, text: readFileSync(file, 'utf8') });
    }
    for (const { heading, title, text } of this.sections) {
      const counts = new Map<string, number>();
      const words = wordsOf(text);
      for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
      /* A word in the heading is what the section is about. */
      for (const word of wordsOf(heading)) counts.set(word, (counts.get(word) ?? 0) + 8);
      for (const word of wordsOf(title)) counts.set(word, (counts.get(word) ?? 0) + 3);
      for (const word of counts.keys()) this.among.set(word, (this.among.get(word) ?? 0) + 1);
      this.counts.push(counts);
      this.lengths.push(words.length);
    }
    this.mean =
      this.lengths.reduce((sum, each) => sum + each, 0) / Math.max(1, this.lengths.length);
  }

  /** The sections that say most about `query`, best first: BM25, the manual before the examples. */
  search(query: string, limit: number): Found[] {
    const asked = [...new Set(wordsOf(query))].filter((word) => !COMMON.has(word));
    const scored = this.sections.map((section, i) => {
      const counts = this.counts[i] as Map<string, number>;
      let score = 0;
      for (const word of asked) {
        const count = counts.get(word) ?? 0;
        if (count === 0) continue;
        const among = this.among.get(word) ?? 0;
        const rare = Math.log(1 + (this.sections.length - among + 0.5) / (among + 0.5));
        const long = 0.25 + 0.75 * ((this.lengths[i] as number) / this.mean);
        score += (rare * count * 2.2) / (count + 1.2 * long);
      }
      /* A page explains and a program shows: the same words are worth more where they are explained. */
      return { section, score: section.page.startsWith('examples/') ? score * 0.6 : score };
    });
    return scored
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((each) => ({ ...each, excerpt: excerptOf(each.section.text, asked) }));
  }

  /** The sections that name `word` exactly, those that name it most first, the manual's before the rest. */
  naming(word: string, limit: number): Section[] {
    const exact = new RegExp(`(?<![\\w$])${word.replace(/[^\w]/g, '\\$&')}(?![\\w$])`, 'g');
    return this.sections
      .map((section) => {
        const said = [...section.text.matchAll(exact)].length;
        const headed = exact.test(section.heading) ? 10 : 0;
        exact.lastIndex = 0;
        return {
          section,
          score: section.page.startsWith('examples/') ? said / 100 : said + headed,
        };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ section }) => section);
  }

  pages(): string[] {
    return [...new Set(this.sections.map(({ page }) => page))];
  }

  /** A page's sections by its name, however it was written, or null where there is none. */
  page(name: string): Section[] | null {
    const wanted = name
      .replace(/^https?:\/\/[^/]+\/(?:docs\/)?/, '')
      .replace(/^(?:docs\/)?manual\//, '')
      .replace(/#.*$/, '')
      .replace(/\.md$/, '')
      .replace(/^\/|\/$/g, '');
    const pages = this.pages();
    const exact =
      pages.find((page) => page === wanted) ??
      pages.find((page) => page === `${wanted}/main.ts` || page === `examples/${wanted}/main.ts`) ??
      pages.filter((page) => page.endsWith(`/${wanted}`))[0];
    return exact === undefined ? null : this.sections.filter(({ page }) => page === exact);
  }
}

/** The paragraph that says most of what was asked for: prose where any of it is, and code where none is. */
function excerptOf(text: string, asked: readonly string[]): string {
  const parts = text.split(/\n\s*\n|(?=^```)/m).filter((part) => part.trim() !== '');
  let code = false;
  let best = { part: parts[0] ?? '', score: -1 };
  for (const part of parts) {
    const fence = part.startsWith('```');
    if (fence) code = part.indexOf('```', 3) === -1;
    const words = new Set(wordsOf(part));
    const found = asked.filter((word) => words.has(word)).length;
    const score = found === 0 ? 0 : found + (code || fence ? 0 : 0.9);
    if (score > best.score) best = { part, score };
    if (!fence && part.trimEnd().endsWith('```')) code = false;
  }
  const said = best.part.trim();
  return said.length > 420 ? `${said.slice(0, 420)}…` : said;
}
