import { describe, expect, it, vi } from 'vitest';

import { BrowserFileDialogs } from './files.ts';

describe('BrowserFileDialogs', () => {
  it('answers null when the person cancels', async () => {
    vi.stubGlobal(
      'showOpenFilePicker',
      vi.fn(async () => {
        throw new DOMException('abort', 'AbortError');
      }),
    );
    expect(await new BrowserFileDialogs().openFile(['.drft'])).toBeNull();
    vi.unstubAllGlobals();
  });

  /* A cancel and a missing API are different answers: null for both would make a host with no page look like a person who changed their mind. */
  it('reports loudly where there is neither a picker nor a page', async () => {
    vi.stubGlobal('showOpenFilePicker', undefined);
    await expect(new BrowserFileDialogs().openFile(['.drft'])).rejects.toThrow(/no page here/i);
    await expect(new BrowserFileDialogs().saveFile('a.drft', new Uint8Array(1))).rejects.toThrow(
      /no page here/i,
    );
    vi.unstubAllGlobals();
  });

  it('OPENS AND SAVES IN A BROWSER WITHOUT A PICKER, and a phone is offered every file', async () => {
    const made: Record<string, unknown>[] = [];
    let answers: 'change' | 'cancel' = 'change';
    const element = (kind: string): object => {
      const heard = new Map<string, () => void>();
      const one = {
        kind,
        files: [new File([new Uint8Array([7, 8])], 'house.drft')],
        addEventListener: (type: string, hear: () => void) => heard.set(type, hear),
        click: () => heard.get(answers)?.(),
        remove: () => Object.assign(one, { isGone: true }),
      };
      made.push(one);
      return one;
    };
    vi.stubGlobal('document', { createElement: element, body: { append() {} } });
    vi.stubGlobal('navigator', { maxTouchPoints: 0 });
    const files = new BrowserFileDialogs();
    const opened = await files.openFile(['.drft', '.glb']);
    expect([opened?.name, ...(opened?.bytes ?? [])]).toEqual(['house.drft', 7, 8]);
    expect(made[0]).toMatchObject({ type: 'file', accept: '.drft,.glb', isGone: true });
    answers = 'cancel';
    vi.stubGlobal('navigator', { maxTouchPoints: 5 });
    expect(await files.openFile(['.drft'])).toBeNull();
    expect(made[1]).not.toHaveProperty('accept');
    expect(await files.saveFile('house.drft', new Uint8Array([1, 2, 3]))).toBe(true);
    const { href, download } = made[2] as { href: string; download: string };
    expect(download).toBe('house.drft');
    expect([...new Uint8Array(await (await fetch(href)).arrayBuffer())]).toEqual([1, 2, 3]);
    vi.unstubAllGlobals();
  });

  it('hands back the bytes the person chose', async () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    vi.stubGlobal(
      'showOpenFilePicker',
      vi.fn(async () => [
        {
          getFile: async () => ({
            name: 'world.drft',
            arrayBuffer: async () => bytes.buffer,
          }),
        },
      ]),
    );
    const opened = await new BrowserFileDialogs().openFile(['.drft']);
    expect(opened?.name).toBe('world.drft');
    expect([...(opened?.bytes ?? [])]).toEqual([1, 2, 3, 4]);
    vi.unstubAllGlobals();
  });

  it('answers false when a save is cancelled', async () => {
    vi.stubGlobal(
      'showSaveFilePicker',
      vi.fn(async () => {
        throw new DOMException('abort', 'AbortError');
      }),
    );
    expect(await new BrowserFileDialogs().saveFile('a.drft', new Uint8Array(1))).toBe(false);
    vi.unstubAllGlobals();
  });
});
