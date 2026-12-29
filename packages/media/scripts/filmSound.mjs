/**
 * What a page sounds like, by the clock of its film: every `AudioContext` it makes is one that is rendered, as far as the film has come and no further.
 *
 * A page plays its sounds when they happen, on a context that runs by itself. Filmed at eight pictures a second, everything would be heard seven times
 * too early. The web's offline context can be stopped and gone on with, so it is given to the page in place of a live one, and rendered up to each picture
 * before the picture is made. What the page starts, fades or moves then is heard at that picture and at no other, and an analyser that a light goes by
 * hears what has been played so far. Nothing has to be changed in the page, and it need not be the engine's audio.
 *
 * A sound begins with the first block of 128 samples after its picture, 2.7 ms at the most. What it gives up is what comes from outside the graph: an
 * `<audio>` or a `<video>` element plays by its own clock and a microphone by the world's, so both are silent here and `unheard` says so.
 */

/**
 * Put it into `page`, a window that has a film's clock. `seconds` is the longest any context may be, from when it is made: it is rendered into one
 * piece of memory, and the web wants its length first.
 *
 * **This goes into the page as text, so it may name nothing that is not its own.**
 */
export function installFilmSound(page, film, { seconds }) {
  const Offline = page.OfflineAudioContext;
  if (Offline === undefined) return null;
  const { suspend, resume, startRendering } = Offline.prototype;
  const BLOCK = 128;
  const contexts = [];
  const unheard = new Set();
  const ownOf = new WeakMap();

  class FilmedAudioContext extends Offline {
    constructor({ sampleRate = 48_000 } = {}) {
      super(2, Math.ceil(seconds * sampleRate), sampleRate);
      const own = {
        context: this,
        /* When in the page's time its own begins, which moves on while it is held. */
        zero: film.now() / 1000,
        isHeld: false,
        isClosed: false,
        rendering: null,
        /* Which of what was rendered is heard when: from and to in its own time, and what is zero there in the page's. */
        cuts: [],
      };
      contexts.push(own);
      ownOf.set(this, own);
    }
    /* A page that films itself is not kept waiting for somebody to press something. */
    get state() {
      const own = ownOf.get(this);
      if (own === undefined) return 'running';
      return own.isClosed ? 'closed' : own.isHeld ? 'suspended' : 'running';
    }
    get baseLatency() {
      return 0;
    }
    get outputLatency() {
      return 0;
    }
    getOutputTimestamp() {
      return { contextTime: this.currentTime, performanceTime: film.now() };
    }
    async suspend() {
      ownOf.get(this).isHeld = true;
      this.dispatchEvent(new page.Event('statechange'));
    }
    async resume() {
      ownOf.get(this).isHeld = false;
      this.dispatchEvent(new page.Event('statechange'));
    }
    async close() {
      ownOf.get(this).isClosed = true;
      this.dispatchEvent(new page.Event('statechange'));
    }
    async setSinkId() {}
    createMediaStreamDestination() {
      return Object.assign(this.createGain(), { stream: new page.MediaStream() });
    }
    createMediaElementSource(element) {
      unheard.add(`a <${element.localName}> element, which plays by its own clock`);
      return this.createGain();
    }
    createMediaStreamSource() {
      unheard.add('a microphone or another live stream');
      return this.createGain();
    }
  }
  page.AudioContext = FilmedAudioContext;
  page.webkitAudioContext = FilmedAudioContext;

  /** Render one as far as the page has come. */
  const go = async (own, at) => {
    const { context, cuts } = own;
    const block = BLOCK / context.sampleRate;
    const from = context.currentTime;
    if (own.isHeld || own.isClosed) {
      own.zero = Math.max(own.zero, at - from);
      return;
    }
    const to = Math.ceil((at - own.zero) / block - 1e-3) * block;
    if (to < from + block / 2 || to > context.length / context.sampleRate - block) return;
    const cut = cuts.at(-1);
    if (cut !== undefined && cut.zero === own.zero) cut.to = to;
    else cuts.push({ zero: own.zero, from, to });
    /* A little before it, since where it stops is rounded up to a whole block. */
    const there = suspend.call(context, to - block / 4);
    if (own.rendering === null) own.rendering = startRendering.call(context);
    else void resume.call(context);
    await there;
  };
  let going = null;
  film.follow = async (at) => {
    /* While a page loads nobody waits for this, so a frame that comes before it is there leaves it to the next. */
    if (going !== null && !film.isTaken) return;
    await going;
    going = Promise.all(contexts.map((own) => go(own, at)));
    await going;
    going = null;
  };

  return {
    unheard,
    /**
     * What was heard from `from`, in the page's seconds, for so long, with a track laid under it where there is one: `{ audio, isSilent }`. It is the last
     * that may be asked, since every context is rendered to its end for it.
     */
    async mix(from, long, { withPage = true, track = null, trackGain = 1, rate = 48_000 } = {}) {
      const out = new Offline(2, Math.round(long * rate), rate);
      const play = (buffer, when, offset, much, gain = 1) => {
        const late = Math.max(0, -when);
        if (much - late <= 0 || when >= long) return;
        const source = out.createBufferSource();
        source.buffer = buffer;
        const level = out.createGain();
        level.gain.value = gain;
        source.connect(level).connect(out.destination);
        source.start(Math.max(0, when), offset + late, much - late);
      };
      for (const { context, rendering, cuts } of withPage ? contexts : []) {
        if (rendering === null) continue;
        void resume.call(context);
        const buffer = await rendering;
        for (const { zero, from: begins, to } of cuts)
          play(buffer, zero + begins - from, begins, to - begins);
      }
      if (track !== null) {
        const buffer = await out.decodeAudioData(track);
        play(buffer, 0, 0, buffer.duration, trackGain);
      }
      const audio = await startRendering.call(out);
      const isSilent = [0, 1].every((channel) =>
        audio.getChannelData(channel).every((v) => Math.abs(v) < 1e-5),
      );
      return { audio, isSilent };
    },
  };
}
