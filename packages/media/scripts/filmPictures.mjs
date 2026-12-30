/**
 * The pictures of a film, as the page draws them: each looked at while it is still on its canvas, put on a sheet of the film's size, and encoded there by
 * this package's own `ClipEncoder`, or handed out as a JPEG for whoever encodes elsewhere.
 */

/**
 * Put it into `page`, a window that has a film's clock. `canvas` is a selector, or null for the largest canvas there is.
 *
 * **This goes into the page as text, so it may name nothing that is not its own.**
 */
export function installFilmPictures(page, film, { width, height, canvas }) {
  /** How good a JPEG that is encoded again has to be for nobody to see that it was one. */
  const QUALITY = 0.98;
  const PIECE = 6 * 1024 * 1024;
  const sheet = page.document.createElement('canvas');
  sheet.width = width;
  sheet.height = height;
  const ink = sheet.getContext('2d', { alpha: false });
  ink.imageSmoothingQuality = 'high';
  let encoder = null;
  let file = null;
  let titles = [];
  let rate = 60;
  /** How long words take to come and to go, in seconds, and how large they are where nothing is said. */
  const FADE = 0.25;
  const LARGE = 0.09;
  /** The words that are over this picture, in the middle of its width, with a shadow of their own so that they are read over snow. */
  const words = (index) => {
    const now = index / rate;
    for (const {
      text: said,
      at = 0,
      for: lasts = Infinity,
      place = 'middle',
      size = LARGE,
    } of titles) {
      const shown = Math.min(1, (now - at) / FADE, (at + lasts - now) / FADE);
      if (!(shown > 0)) continue;
      const tall = Math.round(size * Math.min(height, width));
      ink.save();
      ink.globalAlpha = shown;
      ink.fillStyle = '#fff';
      ink.textAlign = 'center';
      ink.textBaseline = 'middle';
      ink.font = `700 ${tall}px system-ui, sans-serif`;
      ink.shadowColor = 'rgb(0 0 0 / 0.65)';
      ink.shadowBlur = tall * 0.35;
      const lines = String(said).split('\n');
      const middle = { high: 0.18, middle: 0.5, low: 0.82 }[place] * height;
      lines.forEach((line, i) =>
        ink.fillText(
          line,
          width / 2,
          middle + (i - (lines.length - 1) / 2) * tall * 1.2,
          width * 0.92,
        ),
      );
      ink.restore();
    }
  };

  const drawnOn = () => {
    if (canvas !== null) return page.document.querySelector(canvas);
    const all = [...page.document.querySelectorAll('canvas')];
    return all.sort((a, b) => b.width * b.height - a.width * a.height)[0] ?? null;
  };
  /** All of it, as large as it goes, in the middle. */
  const put = (picture, w, h) => {
    const scale = Math.min(width / w, height / h);
    ink.fillStyle = '#000';
    ink.fillRect(0, 0, width, height);
    ink.drawImage(picture, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
  };
  const text = (blob) =>
    new Promise((resolve, reject) => {
      const reader = new page.FileReader();
      reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  const bytes = (base64) => page.fetch(`data:application/octet-stream;base64,${base64}`);
  const encode = async (index) => {
    await encoder.addFrame(sheet, index);
    if (encoder.error !== null) throw new Error(`the browser's encoder: ${encoder.error}`);
  };

  return {
    /** How large the canvas is that the pictures are taken from, or null where there is none. */
    size() {
      const from = drawnOn();
      return from === null ? null : [from.width, from.height];
    },
    /** Encode in the page from here on. `media` is this package, as the page has it. */
    async open(media, { fps, bitrate, sound }) {
      encoder = await media.ClipEncoder.open({
        width,
        height,
        fps,
        bitrate,
        sampleRate: 48_000,
        sound,
      });
      return encoder.audioCodec;
    },
    /** Words that go over the pictures from here on, by the film's own seconds. */
    write(list, fps) {
      titles = list;
      rate = fps;
    },
    /** The canvas as it is at this moment. Encoded where an encoder is open, and otherwise what is returned. */
    take(index) {
      const from = drawnOn();
      if (from === null) throw new Error('there is no canvas in the page to film');
      put(from, from.width, from.height);
      words(index);
      if (encoder !== null) return encode(index).then(() => null);
      return new Promise((resolve) => sheet.toBlob(resolve, 'image/jpeg', QUALITY)).then(text);
    },
    /** A picture of the whole page, that was taken of it from outside. */
    async give(index, png) {
      const picture = await page.createImageBitmap(await (await bytes(png)).blob());
      put(picture, picture.width, picture.height);
      words(index);
      picture.close();
      await encode(index);
    },
    /** The file, with its sound where it was opened with one: how many bytes it is, for `piece` to be asked for them. */
    async finish(audio) {
      if (audio !== null) await encoder.addAudio(audio);
      file = await encoder.finish();
      if (file === null) throw new Error(`the browser's encoder: ${encoder.error}`);
      return file.size;
    },
    /** Hand out sound instead of a file: two channels of 32-bit samples, one after the other. */
    hold(audio) {
      const both = new Float32Array(audio.length * 2);
      const [left, right] = [audio.getChannelData(0), audio.getChannelData(1)];
      for (let i = 0; i < audio.length; i += 1) {
        both[i * 2] = left[i];
        both[i * 2 + 1] = right[i];
      }
      file = new Blob([both]);
      return file.size;
    },
    /** A piece of what is held, from a byte on, as base64. */
    piece: (from) => text(file.slice(from, from + PIECE)),
    PIECE,
    bytes: async (base64) => (await bytes(base64)).arrayBuffer(),
  };
}
