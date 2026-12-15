/**
 * What runs in a game's page before the game, so that the studio can show what it draws with and change it while it runs.
 *
 * **Nothing of the game is altered for it.** A renderer hands itself to `__driftengineRenderer` as it is made, and every call
 * made of it from then on passes through here: what a frame is drawn with is read off the calls, and what somebody changed is
 * put in their place. What it gives up is whatever a game builds for itself and never hands to a call, which nobody outside
 * can see. `tunable` of `@driftengine/tools` is how a game names that.
 *
 * One function, sent to the browser as its own source, so it may name nothing outside itself. Never in a build: only the
 * server a person starts for their own project puts it on a page.
 */
import type {
  LiveAbout,
  LiveAsk,
  LiveDraw,
  LiveEye,
  LiveGroup,
  LiveSaid,
  LiveValue,
} from './liveProtocol.ts';

/** `holders` are the origins the page answers to, with `*` for a port. */
export function liveProbe(holders: readonly string[]): void {
  type Loose = Record<string, unknown>;
  type Call = (...given: unknown[]) => unknown;
  interface Eye extends Loose {
    readonly position: Float32Array;
    readonly invViewProjection: Float32Array;
    updateMatrices(aspect: number): void;
  }
  interface Named {
    readonly values: Record<string, LiveValue>;
    readonly about?: Record<string, LiveAbout>;
    readonly file?: string;
  }
  interface Page {
    __driftengineRenderer?: (renderer: Loose) => void;
    AudioContext?: new (...given: unknown[]) => AudioContext;
  }
  const page = globalThis as unknown as Page & Window;

  // -------------------------------------------------------------- who is listening

  let holder: string | null = null;
  const isHolder = (origin: string): boolean =>
    holders.some((one) =>
      one.endsWith(':*') ? origin.replace(/:\d+$/, '') === one.slice(0, -2) : origin === one,
    );
  /** What was logged before anybody was there to hear it. */
  const early: LiveSaid[] = [];
  const say = (said: LiveSaid): void => {
    if (holder !== null) window.parent.postMessage({ driftLive: 1, ...said }, holder);
    else if (said.say === 'log' && early.length < 200) early.push(said);
  };

  // -------------------------------------------------------------- time

  const realNow = performance.now.bind(performance);
  let rate = 1;
  let [realAt, gameAt] = [realNow(), realNow()];
  const gameNow = (real = realNow()): number => gameAt + (real - realAt) * rate;
  const setRate = (next: number): void => {
    const real = realNow();
    [gameAt, realAt] = [gameNow(real), real];
    rate = next;
    for (const one of sounds)
      void (next === 0 ? one.suspend() : one.resume()).catch(() => undefined);
  };
  performance.now = () => gameNow();

  const sounds: AudioContext[] = [];
  const Sounds = page.AudioContext;
  if (Sounds !== undefined)
    page.AudioContext = new Proxy(Sounds, {
      construct: (made, given) => {
        const one = new made(...(given as unknown[]));
        sounds.push(one);
        return one;
      },
    });

  let spent = 0;
  const times: number[] = [];
  const frames: number[] = [];
  const nextFrame = window.requestAnimationFrame.bind(window);
  let shown = -1;
  window.requestAnimationFrame = (act) =>
    nextFrame((time) => {
      if (time !== shown) {
        if (shown >= 0) times.push(time - shown);
        if (times.length > 60) times.shift();
        shown = time;
        frames.push(spent);
        if (frames.length > 60) frames.shift();
        spent = 0;
      }
      const began = realNow();
      act(gameNow(time));
      spent += realNow() - began;
      drawAgain();
      afterFrame();
    });

  // -------------------------------------------------------------- what was said

  for (const [name, level] of [
    ['log', 'info'],
    ['info', 'info'],
    ['warn', 'warning'],
    ['error', 'error'],
  ] as const) {
    const told = console[name].bind(console);
    console[name] = (...given: unknown[]) => {
      told(...given);
      const text = given
        .map((one) =>
          one instanceof Error
            ? (one.stack ?? one.message)
            : typeof one === 'object'
              ? (() => {
                  try {
                    return JSON.stringify(one) ?? String(one);
                  } catch {
                    return String(one);
                  }
                })()
              : String(one),
        )
        .join(' ');
      say({ say: 'log', level, text: text.slice(0, 4000) });
    };
  }
  window.addEventListener('error', (event) =>
    say({
      say: 'log',
      level: 'error',
      text: `${event.message} (${event.filename}:${event.lineno}:${event.colno})`,
    }),
  );
  window.addEventListener('unhandledrejection', (event) =>
    say({ say: 'log', level: 'error', text: `Nobody caught: ${String(event.reason)}` }),
  );

  // -------------------------------------------------------------- what is drawn

  const isRow = (one: unknown): one is ArrayLike<number> =>
    ((Array.isArray(one) && one.length > 0 && one.every((n) => typeof n === 'number')) ||
      one instanceof Float32Array) &&
    one.length <= 4;
  const isAir = (one: unknown): one is Loose =>
    typeof one === 'object' && one !== null && 'directionalDir' in one && 'ambient' in one;
  const isEye = (one: unknown): one is Eye =>
    typeof one === 'object' && one !== null && 'fovYDeg' in one && 'invViewProjection' in one;

  let renderer: Loose | null = null;
  let canvas: HTMLCanvasElement | null = null;
  /** The camera as the game has it, for what is told of it. */
  let eye: Eye | null = null;
  let air: Loose | null = null;
  const airAsked = new Map<string, LiveValue>();
  const dialAsked = new Map<string, readonly number[]>();
  const dialSaid = new Map<string, readonly number[]>();
  let eyeAsked: LiveEye | null = null;
  let free: Eye | null = null;
  const hidden = new Set<string>();
  let only: string | null = null;
  const moved = new Map<string, readonly [number, number, number]>();

  const ids = new WeakMap<object, number>();
  let serial = 0;
  const idOf = (one: object): number => {
    let id = ids.get(one);
    if (id === undefined) ids.set(one, (id = serial += 1));
    return id;
  };
  /** What a thing with no name of its own is called: the second mesh there was is Mesh 2. */
  const names = new WeakMap<object, string>();
  const counted = new Map<string, number>();
  const nameOf = (of: Loose, call: string): string => {
    const said = of['label'] ?? (of['mesh'] as Loose | undefined)?.['label'];
    if (typeof said === 'string' && said !== '') return said;
    let name = names.get(of);
    if (name === undefined) {
      const kind = call.replace(/^draw/, '').replace(/^./, (one) => one.toUpperCase());
      const n = (counted.get(kind) ?? 0) + 1;
      counted.set(kind, n);
      names.set(of, (name = `${kind} ${n}`));
    }
    return name;
  };
  interface Drawn {
    key: string;
    call: string;
    of: Loose;
    count: number;
    readonly places: Float32Array[];
  }
  let drawing = new Map<string, Drawn>();
  let drawn = new Map<string, Drawn>();

  /** The dials of a picture that a game turns while it runs, by the names of what they take. */
  const DIALS = new Set([
    'setOutputExposure',
    'setBloom',
    'setSpeedRush',
    'setCameraMotionBlur',
    'setDepthOfField',
    'setEnvironmentGain',
    'setEmissiveGain',
  ]);

  /* One copy for each environment a game has, so that a game that keeps its own untouched finds it untouched. */
  const copies = new WeakMap<object, Loose>();
  const airFor = (own: Loose): Loose => {
    air = own;
    if (airAsked.size === 0) return own;
    let copy = copies.get(own);
    if (copy === undefined) copies.set(own, (copy = {}));
    Object.assign(copy, own);
    for (const [field, value] of airAsked) copy[field] = value;
    return copy;
  };

  /**
   * The game's own camera, stood where somebody looks from for as long as a frame is made, so that what the game leaves out
   * of the picture is what cannot be seen from here. It is put back as the frame ends: a game may keep its player's head in it.
   */
  let main: Eye | null = null;
  let mainOfFrame = false;
  let aspect = 16 / 9;
  /** Cameras the engine made of the one it was given, such as its mirror in water: those follow by themselves. */
  const made = new WeakSet<object>();
  const held = { position: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, fovYDeg: 60 };
  let stood = false;
  const stand = (one: Loose & Eye, as: LiveEye | typeof held): void => {
    for (let k = 0; k < 3; k += 1) one.position[k] = as.position[k] as number;
    for (const name of ['yaw', 'pitch', 'roll', 'fovYDeg'] as const) one[name] = as[name];
  };
  const follow = (own: Eye): void => {
    const turn = own.updateMatrices.bind(own);
    own.updateMatrices = (shape: number) => {
      if (own === main) aspect = shape;
      if (own !== main || eyeAsked === null || again) return turn(shape);
      if (!stood) {
        for (let k = 0; k < 3; k += 1) held.position[k] = own.position[k] as number;
        for (const name of ['yaw', 'pitch', 'roll', 'fovYDeg'] as const)
          held[name] = Number(own[name] ?? 0);
        stood = true;
      }
      stand(own, eyeAsked);
      turn(shape);
    };
  };
  const putBack = (): void => {
    if (stood && main !== null) stand(main, held);
    stood = false;
  };
  const followed = new WeakSet<object>();
  const eyeFor = (own: Eye): Eye => {
    if (own === free || made.has(own)) return own;
    /* The first that a frame is drawn through. Another after it is an inset, or a photograph of something. */
    if (!mainOfFrame) {
      mainOfFrame = true;
      main = own;
      if (!followed.has(own)) {
        followed.add(own);
        follow(own);
      }
    }
    if (own !== main) return own;
    if (!stood) eye = own;
    if (eyeAsked === null) return own;
    if (free === null) {
      free = Object.create(Object.getPrototypeOf(own) as object) as Eye;
      for (const [name, value] of Object.entries(own))
        if (typeof value !== 'function')
          (free as Loose)[name] =
            value instanceof Float32Array || Array.isArray(value) ? value.slice() : value;
    }
    const to = free as Loose & Eye;
    to['near'] = own['near'];
    to['far'] = own['far'];
    stand(to, eyeAsked);
    /* As wide for its height as the game draws it, which is not always as the canvas is. */
    to.updateMatrices(lensOf(own)?.shape ?? aspect);
    return to;
  };
  const given = (one: unknown): unknown =>
    isAir(one) ? airFor(one) : isEye(one) ? eyeFor(one) : one;

  /* A mesh is `drawMesh` into the picture and `mesh` into a shadow, and is one thing either way. */
  const keyOf = (one: object): string => `${idOf(one)}`;
  const isOut = (key: string): boolean => hidden.has(key) || (only !== null && only !== key);
  const isPlace = (one: unknown): one is ArrayLike<number> =>
    (one instanceof Float32Array || Array.isArray(one)) && one.length === 16;
  const placed = (key: string, rest: unknown[]): unknown[] => {
    const by = moved.get(key);
    const at = rest.findIndex(isPlace);
    if (by === undefined || at < 0) return rest;
    const place = Float32Array.from(rest[at] as ArrayLike<number>);
    for (let k = 0; k < 3; k += 1) place[12 + k] = (place[12 + k] as number) + (by[k] as number);
    return rest.map((one, i) => (i === at ? place : one));
  };
  /** Write down that a thing is drawn. `rest` is what the call was given after it. */
  const draws = (call: string, of: Loose, rest: readonly unknown[]): string => {
    const key = keyOf(of);
    const known = drawing.get(key) ?? { key, call, of, count: 0, places: [] };
    known.count += 1;
    const at = rest.find(isPlace);
    if (at !== undefined && known.places.length < 64) known.places.push(Float32Array.from(at));
    drawing.set(key, known);
    return key;
  };
  /** The other way a game says what there is: a list it reads out to a sink, once for a shadow and once for the picture. */
  const sinkFor = (sink: Loose, shadow: boolean): Loose =>
    new Proxy(sink, {
      get: (of, name) => {
        const act = of[name as string];
        if (typeof act !== 'function') return act;
        return (first: unknown, ...rest: unknown[]) => {
          if (typeof first !== 'object' || first === null)
            return (act as Call).call(of, first, ...rest);
          const key = shadow ? keyOf(first) : draws(String(name), first as Loose, rest);
          if (isOut(key)) return undefined;
          within += 1;
          try {
            return (act as Call).call(of, first, ...placed(key, rest));
          } finally {
            within -= 1;
          }
        };
      },
    });

  /** Every call a game makes of its renderer, until a call of ours is within it. */
  let within = 0;
  const wrap = (of: Loose, name: string, act: Call): Call => {
    /* These hand the game's own list on, and what is in it comes back through here by itself. */
    if (name.endsWith('Casters'))
      return (casters, ...rest) =>
        act.call(
          of,
          typeof casters === 'function'
            ? (sink: Loose) => (casters as Call)(sinkFor(sink, name.includes('Shadow')))
            : casters,
          ...rest.map(given),
        );
    if (DIALS.has(name))
      return (...numbers) => {
        dialSaid.set(
          name,
          numbers.filter((one): one is number => typeof one === 'number'),
        );
        const asked = dialAsked.get(name);
        return act.apply(of, asked === undefined ? numbers : [...asked]);
      };
    if (!name.startsWith('draw') || name === 'drawPass')
      return (...rest) => act.apply(of, rest.map(given));
    return (first, ...rest) => {
      if (within > 0 || typeof first !== 'object' || first === null || isAir(first) || isEye(first))
        return act.call(of, given(first), ...rest.map(given));
      const key = draws(name, first as Loose, rest);
      if (isOut(key)) return undefined;
      within += 1;
      try {
        return act.call(of, first, ...placed(key, rest.map(given)));
      } finally {
        within -= 1;
      }
    };
  };

  /*
   * What was asked of the renderer since the last frame was shown, to ask it again. Many a game draws only when its own clock
   * has gone on, so while time is held it draws nothing, and a camera that is moved meanwhile would move nothing.
   */
  let asking: [string, unknown[]][] = [];
  let whole: [string, unknown[]][] = [];
  let deep = 0;
  let again = false;
  let idle = 0;
  const FRAME = /^(begin|end|bind|draw|set|upload|update|cameraCut)/;
  const noted = (name: string, act: Call): Call =>
    FRAME.test(name)
      ? (...rest) => {
          if (!again && deep === 0) asking.push([name, rest]);
          deep += 1;
          try {
            const answer = act(...rest);
            if (isEye(answer)) made.add(answer);
            return answer;
          } finally {
            deep -= 1;
          }
        }
      : act;
  const drawAgain = (): void => {
    if (rate !== 0 || renderer === null || whole.length === 0) return;
    idle += 1;
    if (idle < 3) return;
    again = true;
    try {
      for (const [name, rest] of whole) (renderer[name] as Call)(...rest);
    } finally {
      again = false;
    }
  };

  const told = page.__driftengineRenderer;
  page.__driftengineRenderer = (one) => {
    told?.(one);
    renderer = one;
    canvas = ((one['canvas'] as HTMLCanvasElement | undefined) ??
      document.querySelector('canvas')) as HTMLCanvasElement | null;
    const line: object[] = [];
    for (let at: object | null = one; at !== null && at !== Object.prototype;) {
      line.push(at);
      at = Object.getPrototypeOf(at) as object | null;
    }
    for (const name of new Set(line.flatMap((each) => Object.getOwnPropertyNames(each)))) {
      if (name === 'constructor' || name.startsWith('_')) continue;
      /* Read by its description, since a getter that is asked for its value might do something. */
      const held = line
        .map((each) => Object.getOwnPropertyDescriptor(each, name))
        .find((each) => each !== undefined);
      if (typeof held?.value === 'function')
        one[name] = noted(name, wrap(one, name, held.value as Call));
    }
    const begin = one['beginFrame'] as Call;
    one['beginFrame'] = (...rest: unknown[]) => {
      drawn = drawing;
      drawing = new Map();
      for (const [name, numbers] of dialAsked) (one[name] as Call)(...numbers);
      mainOfFrame = false;
      if (!again) idle = 0;
      return begin(...rest);
    };
    const end = one['endFrame'] as Call;
    one['endFrame'] = (...rest: unknown[]) => {
      const done = end(...rest);
      putBack();
      if (!again) [whole, asking] = [asking, []];
      return done;
    };
    hello();
  };
  const hello = (): void =>
    say({
      say: 'hello',
      backend: String(renderer?.['backend'] ?? ''),
      gpu: String(renderer?.['rendererName'] ?? ''),
      title: document.title,
    });

  // -------------------------------------------------------------- telling

  const shownValue = (one: unknown): LiveValue | null =>
    typeof one === 'number' || typeof one === 'boolean' || typeof one === 'string'
      ? one
      : isRow(one)
        ? Array.from(one)
        : null;
  const middle = (all: readonly number[]): number =>
    [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)] ?? 0;
  const groups = (): LiveGroup[] => {
    const named = (globalThis as Loose)[Symbol.for('driftengine.tunable') as unknown as string] as
      Map<string, Named> | undefined;
    return [...(named ?? [])].map(([name, { values, about, file }]) => ({
      name,
      values: Object.fromEntries(
        Object.entries(values).flatMap(([key, one]) => {
          const value = shownValue(one);
          return value === null ? [] : [[key, value]];
        }),
      ),
      about: about ?? {},
      file: file ?? null,
    }));
  };
  type Three = [number, number, number];
  const minus = (a: Three, b: Three): Three => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: Three, b: Three): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a: Three): Three => {
    const size = Math.hypot(...a) || 1;
    return [a[0] / size, a[1] / size, a[2] / size];
  };
  /** A matrix of four by four, the other way about, or null for one that has none. */
  const inverted = (m: ArrayLike<number>): number[] | null => {
    const rows = [0, 1, 2, 3].map((r) => [
      ...[0, 1, 2, 3].map((c) => m[c * 4 + r] as number),
      ...[0, 1, 2, 3].map((c) => (c === r ? 1 : 0)),
    ]);
    for (let c = 0; c < 4; c += 1) {
      let best = c;
      for (let r = c + 1; r < 4; r += 1)
        if (Math.abs(rows[r]?.[c] ?? 0) > Math.abs(rows[best]?.[c] ?? 0)) best = r;
      [rows[c], rows[best]] = [rows[best] as number[], rows[c] as number[]];
      const row = rows[c] as number[];
      const by = row[c] as number;
      if (Math.abs(by) < 1e-12) return null;
      for (let k = 0; k < 8; k += 1) row[k] = (row[k] as number) / by;
      for (let r = 0; r < 4; r += 1) {
        if (r === c) continue;
        const other = rows[r] as number[];
        const part = other[c] as number;
        for (let k = 0; k < 8; k += 1) other[k] = (other[k] as number) - part * (row[k] as number);
      }
    }
    return [0, 1, 2, 3].flatMap((c) => rows.map((row) => row[4 + c] as number));
  };
  /**
   * Where a picture is seen from and through what, worked out of the lines of sight through it.
   *
   * Not read off the camera's fields: a game may write its matrices by itself and leave the angles as they were, and have a
   * view that is scaled or a lens that is off its middle. What it drew with is all that is sure.
   */
  const lensOf = (
    one: Loose,
  ): {
    readonly from: Three;
    readonly along: (x: number, y: number) => Three;
    readonly fovY: number;
    readonly shape: number;
  } | null => {
    const m = inverted(one['viewProjection'] as ArrayLike<number>);
    if (m === null) return null;
    const at = (x: number, y: number, z: number): Three => {
      const p = [0, 1, 2, 3].map(
        (r) =>
          x * (m[r] as number) +
          y * (m[4 + r] as number) +
          z * (m[8 + r] as number) +
          (m[12 + r] as number),
      ) as [number, number, number, number];
      return [p[0] / p[3], p[1] / p[3], p[2] / p[3]];
    };
    const line = (x: number, y: number): [Three, Three] => {
      const [a, b] = [at(x, y, 0.2), at(x, y, 0.8)];
      return [a, unit(minus(b, a))];
    };
    const [[p, d], [q, e]] = [line(-1, -1), line(1, 1)];
    /* Two lines of sight meet where the eye is. */
    const w = minus(p, q);
    const [along, across] = [dot(d, e), 1 - dot(d, e) ** 2];
    if (across < 1e-9) return null;
    const t = (along * dot(e, w) - dot(d, w)) / across;
    const from: Three = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
    /* The nearer end is not always at the lower depth, so a line is made to lead away from the eye. */
    const away = (x: number, y: number): Three => unit(minus(at(x, y, 0.5), from));
    const opening = (a: Three, b: Three): number => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    const [tall, wide] = [opening(away(0, 1), away(0, -1)), opening(away(1, 0), away(-1, 0))];
    return { from, along: away, fovY: tall, shape: Math.tan(wide / 2) / Math.tan(tall / 2) };
  };
  const eyeNow = (): LiveEye | null => {
    const lens = eye === null ? null : lensOf(eye);
    if (eye === null || lens === null) return null;
    const [x, y, z] = lens.along(0, 0);
    return {
      position: lens.from,
      yaw: Math.atan2(x, -z),
      pitch: Math.asin(Math.max(-1, Math.min(1, y))),
      roll: Number(eye['roll'] ?? 0),
      fovYDeg: (lens.fovY * 180) / Math.PI,
      ahead: under(0.5, 0.5)?.far ?? null,
    };
  };

  let lastTold = 0;
  const pictures: number[] = [];
  function afterFrame(): void {
    /* In the frame it was drawn in, while a canvas that shows itself and keeps nothing still has it. */
    for (const id of pictures.splice(0)) {
      const done = (picture: Blob | null): void => say({ say: 'picture', id, picture });
      if (canvas === null) done(null);
      else canvas.toBlob(done, 'image/jpeg', 0.85);
    }
    const now = realNow();
    if (holder === null || renderer === null || now - lastTold < 250) return;
    lastTold = now;
    const draws = [...(drawn.size > 0 ? drawn : drawing).values()].map(
      ({ key, call, of, count }): LiveDraw => {
        const mesh = (of['mesh'] ?? of) as Loose;
        const indices = mesh['indexCount'];
        return {
          key,
          call,
          label: nameOf(of, call),
          count,
          triangles: typeof indices === 'number' ? Math.round(indices / 3) : null,
          hidden: isOut(key),
        };
      },
    );
    const airNow: Record<string, LiveValue> = {};
    for (const [field, one] of Object.entries(air ?? {})) {
      const value = airAsked.get(field) ?? shownValue(one);
      if (value !== null && value !== undefined) airNow[field] = value;
    }
    say({
      say: 'frame',
      perSecond: times.length === 0 ? 0 : 1000 / middle(times),
      making: frames.reduce((sum, one) => sum + one, 0) / Math.max(1, frames.length),
      draws,
      eye: eyeNow(),
      air: airNow,
      dials: { ...Object.fromEntries(dialSaid), ...Object.fromEntries(dialAsked) },
      groups: groups(),
      rate,
    });
  }

  // -------------------------------------------------------------- what is under a pointer

  /** The nearest thing a line meets, by the box around each in its own space. */
  function under(x: number, y: number): { readonly key: string; readonly far: number } | null {
    const from = eyeAsked === null ? eye : free;
    if (from === null) return null;
    const lens = lensOf(from);
    if (lens === null) return null;
    const start = lens.from;
    const way = lens.along(x * 2 - 1, 1 - y * 2);
    let best = Infinity;
    let found: { key: string; far: number } | null = null;
    for (const { key, of, places } of drawn.values()) {
      const bounds = of['bounds'] as
        { min?: ArrayLike<number>; max?: ArrayLike<number> } | undefined;
      if (bounds?.min === undefined || bounds.max === undefined || isOut(key)) continue;
      for (const place of places) {
        /* Into its own space, by the inverse of the part that turns and scales. */
        const [a, b, c, d, e, f, g, h, i] = [0, 1, 2, 4, 5, 6, 8, 9, 10].map(
          (n) => place[n] as number,
        ) as [number, number, number, number, number, number, number, number, number];
        const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
        if (Math.abs(det) < 1e-12) continue;
        const inverse = [
          e * i - f * h,
          g * f - d * i,
          d * h - g * e,
          h * c - b * i,
          a * i - g * c,
          g * b - a * h,
          b * f - e * c,
          d * c - a * f,
          a * e - d * b,
        ].map((n) => n / det);
        const local = (v: readonly number[]): number[] =>
          [0, 1, 2].map(
            (r) =>
              (inverse[r * 3] as number) * (v[0] as number) +
              (inverse[r * 3 + 1] as number) * (v[1] as number) +
              (inverse[r * 3 + 2] as number) * (v[2] as number),
          );
        const o = local(start.map((n, k) => n - (place[12 + k] as number)));
        const w = local(way);
        let [near, end] = [0, Infinity];
        for (let k = 0; k < 3; k += 1) {
          const one = ((bounds.min[k] as number) - (o[k] as number)) / (w[k] as number);
          const two = ((bounds.max[k] as number) - (o[k] as number)) / (w[k] as number);
          near = Math.max(near, Math.min(one, two));
          end = Math.min(end, Math.max(one, two));
        }
        /* Where somebody stands inside a box, such as a sky or a room, it is not what they point at. */
        if (near > 0 && near <= end && near < best) {
          best = near;
          found = { key, far: near };
        }
      }
    }
    return found;
  }

  // -------------------------------------------------------------- what is asked

  window.addEventListener('message', (event: MessageEvent<LiveAsk & { driftLive?: number }>) => {
    if (event.source !== window.parent || window.parent === window) return;
    if (event.data?.driftLive !== 1 || !isHolder(event.origin)) return;
    const { data } = event;
    switch (data.ask) {
      case 'hello':
        holder = event.origin;
        for (const one of early.splice(0)) say(one);
        if (renderer !== null) hello();
        return;
      case 'air':
        if (data.value === null) airAsked.delete(data.field);
        else airAsked.set(data.field, data.value);
        return;
      case 'dial':
        if (data.values === null) {
          dialAsked.delete(data.name);
          const own = dialSaid.get(data.name);
          if (own !== undefined) (renderer?.[data.name] as Call | undefined)?.(...own);
        } else dialAsked.set(data.name, data.values);
        return;
      case 'eye':
        eyeAsked = data.eye;
        return;
      case 'hide':
        if (data.hidden) hidden.add(data.key);
        else hidden.delete(data.key);
        return;
      case 'only':
        only = data.key;
        return;
      case 'move':
        if (data.by === null) moved.delete(data.key);
        else moved.set(data.key, data.by);
        return;
      case 'rate':
        setRate(Math.max(0, Math.min(4, data.rate)));
        return;
      case 'step':
        gameAt += data.ms;
        return;
      case 'value': {
        const named = (globalThis as Loose)[
          Symbol.for('driftengine.tunable') as unknown as string
        ] as Map<string, Named> | undefined;
        const held = named?.get(data.group)?.values;
        if (held === undefined || !Object.hasOwn(held, data.name)) return;
        const now = held[data.name];
        /* In place where it is a row of numbers, since somebody may hold on to the row. */
        if (isRow(now) && Array.isArray(data.value))
          data.value.forEach((n: number, k) => ((now as unknown as number[])[k] = n));
        else held[data.name] = data.value;
        return;
      }
      case 'pick':
        say({ say: 'picked', key: under(data.x, data.y)?.key ?? null });
        return;
      case 'picture':
        pictures.push(data.id);
        return;
      case 'reload':
        location.reload();
        return;
      default:
    }
  });
}
