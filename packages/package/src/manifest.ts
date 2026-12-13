/**
 * `drift.package.json`, parsed once and trusted afterwards.
 *
 * **Every rejection names its field.** A packaging manifest is written by hand, usually once, and
 * a wrong value surfaces at signing or at first launch on a machine the author does not have. The
 * cost of validating here is a few dozen lines; the cost of not validating is a build.
 *
 * **What is defaulted and what is not** is the only interesting decision in this file. Window size
 * and features default, because a short manifest is easier to read and a wrong window is visible
 * immediately. The id, the entry, the targets and the backend policy do not, because each of them
 * is silent when wrong: the wrong id writes saves to a directory nobody looks in.
 */
import {
  checkOrientation,
  checkPermission,
  fullPermissionName,
  type AndroidOrientation,
} from './mobile/androidManifest.ts';
import { parseIosOptions, type IosOptions } from './mobile/iosProject.ts';
import { parseImageOptions, type ImageOptions } from './images.ts';

export type WebGpuPolicy = 'prefer' | 'require' | 'off';
export type Target =
  'win-x64' | 'mac-arm64' | 'mac-x64' | 'linux-x64' | 'native-linux-x64' | 'android' | 'ios';

/** The two that are a phone rather than a desktop, and differ in almost every way that matters. */
export const MOBILE_TARGETS: readonly Target[] = ['android', 'ios'];

const POLICIES: readonly WebGpuPolicy[] = ['prefer', 'require', 'off'];
const TARGETS: readonly Target[] = [
  'win-x64',
  'mac-arm64',
  'mac-x64',
  'linux-x64',
  'native-linux-x64',
  'android',
  'ios',
];
/**
 * How long the engine badge holds the screen before the game gets it.
 *
 * **Both ends are clamped rather than trusted.** Long enough to be read is about a second and a
 * half; past six seconds it is a wait somebody resents, and a splash that outlives a failed boot
 * hides the failure behind a logo. Zero is allowed and means the badge shows only for as long as
 * the game takes to paint, which on a fast machine is a flash.
 */
const SPLASH_DEFAULT_MS = 1400;
const SPLASH_MAX_MS = 6000;

/** Reverse-DNS, which is what all three platforms key an application on. */
const ID = /^[a-z0-9]+(\.[a-z0-9][a-z0-9-]*)+$/;

export interface PackageManifest {
  readonly id: string;
  readonly name: string;
  readonly entry: string;
  readonly window: {
    readonly width: number;
    readonly height: number;
    readonly mode: 'windowed' | 'borderless' | 'fullscreen';
    readonly resizable: boolean;
  };
  readonly backend: { readonly webgpu: WebGpuPolicy; readonly allowSoftwareRenderer: boolean };
  readonly features: { readonly clipExport: boolean; readonly gamepad: boolean };
  readonly targets: readonly Target[];
  /**
   * The module a native target mounts: it exports `mount(canvas)`, which the native host calls with
   * its canvas, since there is no page there to find one in. Null unless a native target is built.
   */
  readonly native: { readonly entry: string } | null;
  readonly steam: { readonly appId: number | null };
  readonly splash: { readonly show: boolean; readonly minMs: number };
  /**
   * What is done to the game's files on their way into an application.
   *
   * **`images` re-encodes its pictures**, each under the name it had: `quality`, 1 to 100 and 80 unless
   * said; `maxSize`, the longer side's most in pixels, none unless said; and `only`, the folders it is
   * meant for. Null, and nothing touched, unless a manifest asks. See `images.ts`.
   */
  readonly assets: { readonly images: ImageOptions | null };
  /**
   * What the Android build asks the platform for. Nothing, unless a game says otherwise.
   *
   * **`permissions` is empty by default and that default is the feature**: the manifest template
   * declares none, so a game asks for what it needs and the asking is visible in the store listing
   * rather than granted to every game the packager ever builds. `"INTERNET"` and
   * `"android.permission.INTERNET"` are both accepted.
   *
   * **`cleartextTraffic` is false by default and is the other half of reaching a relay.** The game
   * is served from `https://appassets.androidplatform.net`, which is a secure context, so Blink
   * refuses `ws://` from it as mixed content whatever Android's own policy says. Setting this true
   * sets `android:usesCleartextTraffic` *and* is what `MainActivity` reads at runtime to allow
   * mixed content in the WebView, so the platform and the renderer cannot disagree about it. A
   * relay on a LAN cannot hold a certificate, which is the case it exists for.
   *
   * **`orientation` is `unspecified` by default**, which leaves it to the phone, and takes any
   * value Android documents for an activity (`landscape`, `sensorLandscape`, `portrait`, ...). A
   * game played sideways says so here, and the activity starts that way before any of its code
   * runs; one Android does not know is refused rather than written.
   *
   * **Location, camera and microphone are asked of the player when the page asks for them**, and
   * only where the permission is declared here: `navigator.geolocation` wants `ACCESS_FINE_LOCATION`
   * or `ACCESS_COARSE_LOCATION`, and `getUserMedia` wants `CAMERA` or `RECORD_AUDIO`. One that is not
   * declared is refused to the page, as a player's no is.
   *
   * **`keepScreenOn` is true by default**, since a game is watched rather than touched. False lets
   * the phone sleep, and the page keeps the screen lit while it needs to with the Screen Wake Lock
   * API or `ScreenPresentation.keepAwake`, which the host answers either way.
   *
   * **`inspectable` is false by default**, and true lets `chrome://inspect` on a computer the phone
   * is plugged into open the page's inspector. A build to find a fault with and not one to ship: it
   * lets whoever holds the phone and a cable read the game's storage.
   */
  readonly android: {
    readonly permissions: readonly string[];
    readonly cleartextTraffic: boolean;
    readonly orientation: AndroidOrientation;
    readonly keepScreenOn: boolean;
    readonly inspectable: boolean;
  };
  /**
   * What the iOS build tells the system, and what it asks the player for.
   *
   * **`usage` is the permissions**: `camera`, `microphone`, `location` and `localNetwork`, each the
   * sentence the player is shown when the page first asks. One without a sentence is refused to the
   * page, as a permission an Android build does not declare is. `photos` is the sentence for saving a
   * clip from the share sheet, and has a default because every build offers that.
   *
   * **`orientation` is `any`, `landscape` or `portrait`**, not Android's own list: iOS takes the ways a
   * game may be held and turns between them itself. `cleartextTraffic`, `keepScreenOn` and `inspectable`
   * mean what they mean for Android, with the same defaults; the inspector is Safari's, on a Mac.
   */
  readonly ios: IosOptions;
  /**
   * The colour of the window before the game has painted anything, `#rrggbb`. Black by default.
   *
   * The window is drawn before the web view and the web view before the page, so a game that opens on
   * another colour flashes twice on its way in. This is both of them, on a desktop, on Android from
   * the launcher's own opening animation on, and on iOS.
   */
  readonly background: string;
  /**
   * Who an installer says this is from.
   *
   * Defaulted from the id's own organisation label rather than demanded, because it is right
   * there and a manifest a person writes by hand should be short — `dev.example.title` gives
   * `example`. It is worth setting properly before a Windows release: it is the name in the
   * installer's header and in Add or Remove Programs.
   */
  readonly publisher: string;
  /**
   * A 1024x1024 PNG for the application, relative to the project. `null` uses the engine's mark.
   *
   * **A default that is a real icon rather than none**, because electron-builder's fallback is
   * Electron's own logo — which ships a game branded as the framework that built it. The engine's
   * mark is at least honest about what made it, and a game replaces it in one line.
   */
  readonly icon: string | null;
}

function requireString(source: Record<string, unknown>, field: string): string {
  const value = source[field];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`drift.package.json: "${field}" must be a non-empty string`);
  }
  return value;
}

/** A colour as the platforms' own files write it: `#rrggbb`, the short form spelled out. */
function checkColour(value: unknown): string {
  const text = typeof value === 'string' ? value.toLowerCase() : '';
  if (/^#[0-9a-f]{6}$/.test(text)) return text;
  if (/^#[0-9a-f]{3}$/.test(text)) return text.replace(/[0-9a-f]/g, '$&$&');
  throw new Error(
    `drift.package.json: "background" is ${JSON.stringify(value)}, expected a colour like "#0b0b0d"`,
  );
}

export function parseManifest(raw: unknown): PackageManifest {
  if (typeof raw !== 'object' || raw === null) throw new Error('drift.package.json: not an object');
  const source = raw as Record<string, unknown>;

  const id = requireString(source, 'id');
  if (!ID.test(id)) {
    throw new Error(
      `drift.package.json: "id" must be reverse-DNS, like dev.example.title — got "${id}"`,
    );
  }

  const backendRaw = (source.backend ?? {}) as Record<string, unknown>;
  const webgpu = backendRaw.webgpu;
  if (typeof webgpu !== 'string' || !POLICIES.includes(webgpu as WebGpuPolicy)) {
    throw new Error(
      `drift.package.json: "backend.webgpu" must be one of ${POLICIES.join(', ')} — got "${String(webgpu)}"`,
    );
  }

  const targetsRaw = source.targets;
  if (!Array.isArray(targetsRaw) || targetsRaw.length === 0) {
    throw new Error('drift.package.json: "targets" must be a non-empty array');
  }
  for (const target of targetsRaw) {
    if (typeof target !== 'string' || !TARGETS.includes(target as Target)) {
      throw new Error(
        `drift.package.json: unknown target "${String(target)}" — expected one of ${TARGETS.join(', ')}`,
      );
    }
  }

  const nativeRaw = (source.native ?? {}) as Record<string, unknown>;
  const nativeEntry =
    typeof nativeRaw.entry === 'string' && nativeRaw.entry.length > 0 ? nativeRaw.entry : null;
  if ((targetsRaw as unknown[]).includes('native-linux-x64') && nativeEntry === null) {
    throw new Error(
      'drift.package.json: the native-linux-x64 target needs "native.entry", the module whose ' +
        '`mount(canvas)` the native host calls — there is no page there to find a canvas in',
    );
  }

  const windowRaw = (source.window ?? {}) as Record<string, unknown>;
  const featuresRaw = (source.features ?? {}) as Record<string, unknown>;
  const steamRaw = (source.steam ?? {}) as Record<string, unknown>;
  const splashRaw = (source.splash ?? {}) as Record<string, unknown>;
  const androidRaw = (source.android ?? {}) as Record<string, unknown>;
  const permissionsRaw = androidRaw.permissions ?? [];
  if (!Array.isArray(permissionsRaw)) {
    throw new Error('drift.package.json: "android.permissions" must be an array of strings');
  }
  const permissions = permissionsRaw.map((entry) => {
    if (typeof entry !== 'string') {
      throw new Error(
        `drift.package.json: "android.permissions" holds ${typeof entry}, expected strings`,
      );
    }
    checkPermission(entry);
    return fullPermissionName(entry);
  });
  const appId = steamRaw.appId;

  return {
    id,
    name: requireString(source, 'name'),
    entry: requireString(source, 'entry'),
    window: {
      width: typeof windowRaw.width === 'number' ? windowRaw.width : 1280,
      height: typeof windowRaw.height === 'number' ? windowRaw.height : 720,
      mode:
        windowRaw.mode === 'fullscreen' || windowRaw.mode === 'borderless'
          ? windowRaw.mode
          : 'windowed',
      resizable: windowRaw.resizable !== false,
    },
    backend: {
      webgpu: webgpu as WebGpuPolicy,
      allowSoftwareRenderer: backendRaw.allowSoftwareRenderer === true,
    },
    features: {
      clipExport: featuresRaw.clipExport === true,
      gamepad: featuresRaw.gamepad !== false,
    },
    targets: targetsRaw as readonly Target[],
    native: nativeEntry === null ? null : { entry: nativeEntry },
    steam: { appId: typeof appId === 'number' ? appId : null },
    publisher:
      typeof source.publisher === 'string' && source.publisher.length > 0
        ? source.publisher
        : (id.split('.')[1] ?? id),
    icon: typeof source.icon === 'string' && source.icon.length > 0 ? source.icon : null,
    assets: {
      images: parseImageOptions(((source.assets ?? {}) as Record<string, unknown>).images),
    },
    android: {
      permissions,
      cleartextTraffic: androidRaw.cleartextTraffic === true,
      orientation:
        androidRaw.orientation === undefined
          ? 'unspecified'
          : checkOrientation(androidRaw.orientation),
      keepScreenOn: androidRaw.keepScreenOn !== false,
      inspectable: androidRaw.inspectable === true,
    },
    ios: parseIosOptions(source.ios),
    background: source.background === undefined ? '#000000' : checkColour(source.background),
    splash: {
      show: splashRaw.show !== false,
      minMs:
        typeof splashRaw.minMs === 'number'
          ? Math.min(SPLASH_MAX_MS, Math.max(0, splashRaw.minMs))
          : SPLASH_DEFAULT_MS,
    },
  };
}
