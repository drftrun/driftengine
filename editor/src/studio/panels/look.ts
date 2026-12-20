/**
 * A file that no panel works on, as what it is: a picture, a sound, words to read, or a fact about it.
 *
 * It is looked at and not changed here. What gives is that words in a file a game brought in, a licence or a list of
 * sources, are read and are written in another program; what would change that is somebody who writes one here.
 */
import { fill, h } from '../ui/dom.ts';
import { showsAsItIs, viewable } from '../ui/preview.ts';
import { saveFile } from './fileMenus.ts';
import { sizeSaid } from './files.ts';

/** More than this is not laid out as words: a page can hold it, and nobody can read it. */
const MOST_READ = 1024 * 1024;
const WORDS =
  /\.(md|txt|json5?|csv|xml|ya?ml|toml|css|html?|svg|[cm]?[jt]sx?|drs|wgsl|glsl)$|(^|\/)(LICENSE|NOTICE)$/i;

export interface Look {
  readonly element: HTMLElement;
  /** Draw it again, where the file may be another now. */
  draw(): Promise<void>;
  dispose(): void;
}

export function lookAt(path: string, read: () => Promise<Blob | null>): Look {
  const element = h('div', { class: 'look-at' });
  let url = '';
  const draw = async (): Promise<void> => {
    const file = await read();
    if (file === null)
      return fill(element, h('p', { class: 'empty' }, 'It is not there any more.'));
    const about = h('p', { class: 'empty' }, `${path}, ${sizeSaid(file.size)}`);
    if (WORDS.test(path) && file.size > MOST_READ)
      return fill(
        element,
        h('p', null, 'This is more words than a page can lay out. Save a copy to read it.'),
        h(
          'button',
          {
            class: 'button',
            on: { click: () => saveFile(file, path.slice(path.lastIndexOf('/') + 1)) },
          },
          'Save a copy',
        ),
        about,
      );
    if (WORDS.test(path)) {
      const words = h('pre', { class: 'look-words', tabindex: 0, attrs: { 'aria-label': path } });
      words.textContent = await file.text();
      return fill(element, words, about);
    }
    URL.revokeObjectURL(url);
    url = URL.createObjectURL(
      showsAsItIs(path) ? file : await viewable(path, file, 4096).catch(() => file),
    );
    if (/\.(png|jpe?g|webp|gif|avif|bmp|ico|tga|dds|exr|ktx2)$/i.test(path)) {
      const image = h('img', { attrs: { src: url, alt: path } });
      image.addEventListener('load', () => {
        about.textContent = `${path}, ${image.naturalWidth} × ${image.naturalHeight}, ${sizeSaid(file.size)}`;
      });
      fill(element, image, about);
    } else if (/\.(mp3|ogg|opus|wav|m4a|flac)$/i.test(path))
      fill(element, h('audio', { attrs: { src: url, controls: true } }), about);
    else if (/\.(mp4|webm)$/i.test(path))
      fill(element, h('video', { attrs: { src: url, controls: true } }), about);
    else if (/\.(woff2?|ttf|otf)$/i.test(path)) {
      const face = new FontFace('looked-at', `url(${url})`);
      void face.load().then((made) => document.fonts.add(made));
      fill(element, h('p', { class: 'look-font' }, 'Hamburgefonstiv 0123456789'), about);
    } else fill(element, h('p', null, 'This is nothing a page can show.'), about);
  };
  void draw();
  return { element, draw, dispose: () => URL.revokeObjectURL(url) };
}
