/**
 * Choosing a file, and writing one out.
 *
 * **Nothing in a game needs this**; an editor does, which is why it is a separate capability
 * rather than a member of a larger one — a consumer that never opens a file never has to supply
 * it. `AGENTS.md` calls this the SDF-text shape: opt-in costs a consumer nothing until asked for.
 *
 * **Every browser can do both**, and only some have a picker of files for it. In the others a file is opened through an
 * `<input>` and saved as a download, which is what a link to a file does; Safari and Firefox are such. What that gives up is
 * asking where a file goes, and hearing that somebody changed their mind about saving it, so `saveFile` says true there.
 *
 * **A cancel and an absent API are different answers.** Cancel is `null`, because a person
 * changing their mind is ordinary. Neither a picker nor a page throws, because that is a boot-time
 * capability failure and the caller should say so rather than show an empty screen.
 */
export interface OpenedFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

export interface FileDialogs {
  /** `null` when the person cancelled. Ask for it out of a press: a browser opens nothing by itself. Throws where there is no page. */
  openFile(accept: readonly string[]): Promise<OpenedFile | null>;
  /** `false` when the person cancelled, where a browser tells. Throws where there is no page. */
  saveFile(name: string, bytes: Uint8Array): Promise<boolean>;
}

/** What the File System Access API hands back, named minimally rather than typed from a lib. */
interface PickedFileHandle {
  getFile(): Promise<{ name: string; arrayBuffer(): Promise<ArrayBuffer> }>;
}

interface WritableFileHandle {
  createWritable(): Promise<{
    write(data: Uint8Array): Promise<void>;
    close(): Promise<void>;
  }>;
}

export class BrowserFileDialogs implements FileDialogs {
  async openFile(accept: readonly string[]): Promise<OpenedFile | null> {
    const picker = (globalThis as { showOpenFilePicker?: unknown }).showOpenFilePicker;
    if (typeof picker !== 'function') return await openByInput(accept);
    try {
      const [handle] = await (picker as (options: unknown) => Promise<PickedFileHandle[]>)({
        /* One entry rather than one per extension: the map's keys are MIME types and the
           engine's own container has none registered, so the extensions carry the filter. */
        types: [{ description: 'files', accept: { '*/*': [...accept] } }],
      });
      if (handle === undefined) return null;
      const file = await handle.getFile();
      return { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
    } catch {
      /* Every rejection here is a cancel: the picker was present, so a failure to produce a
         file is a person who closed it. A real read error surfaces from `getFile` as a throw
         that this also swallows, which is the one case where null is thin — and a caller that
         got null after a chooser closed has nothing better to do either way. */
      return null;
    }
  }

  async saveFile(name: string, bytes: Uint8Array): Promise<boolean> {
    const picker = (globalThis as { showSaveFilePicker?: unknown }).showSaveFilePicker;
    if (typeof picker !== 'function') {
      saveByLink(name, bytes);
      return true;
    }
    try {
      const handle = await (picker as (options: unknown) => Promise<WritableFileHandle>)({
        suggestedName: name,
      });
      const writable = await handle.createWritable();
      await writable.write(bytes);
      await writable.close();
      return true;
    } catch {
      return false;
    }
  }
}

/** As long as a browser may take to read what it was given. */
const READ_IN_MS = 60_000;
const page = (): Document => {
  if (typeof document === 'undefined')
    throw new Error(
      '[driftengine] there is no page here to choose a file in; a shell supplies `FileDialogs` of its own',
    );
  return document;
};

async function openByInput(accept: readonly string[]): Promise<OpenedFile | null> {
  const input = page().createElement('input');
  input.type = 'file';
  /* A phone greys out every file whose ending it does not know, and `.drft` is one of those, so there all of them are offered. */
  if (globalThis.navigator.maxTouchPoints <= 1) input.accept = accept.join(',');
  input.hidden = true;
  page().body.append(input);
  try {
    const file = await new Promise<File | null>((chosen) => {
      input.addEventListener('change', () => chosen(input.files?.[0] ?? null));
      input.addEventListener('cancel', () => chosen(null));
      input.click();
    });
    return file === null
      ? null
      : { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) };
  } finally {
    input.remove();
  }
}

function saveByLink(name: string, bytes: Uint8Array): void {
  const link = page().createElement('a');
  link.href = URL.createObjectURL(new Blob([bytes.slice()]));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), READ_IN_MS);
}
