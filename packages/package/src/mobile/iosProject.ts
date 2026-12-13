/**
 * What the iOS project is told about one game: the finished `project.yml`, the launch colour and the
 * icon, as text.
 *
 * Apart from `ios.ts`, which copies and runs, because this half is the half that can be checked away
 * from a Mac, and a Mac is what nobody in this repository has had to build one on.
 */

/** Which way up the game is held. `any` is all three a phone offers: upright, and on either side. */
export type IosOrientation = 'any' | 'landscape' | 'portrait';

/**
 * Why a game wants each thing the system asks the player about, in the words it shows them.
 *
 * **The sentence is the declaration.** iOS has no list of permissions: an application that uses one of
 * these without its sentence in the Info.plist is ended on the spot, so a page is refused what the
 * manifest does not explain.
 */
export interface IosUsage {
  readonly camera?: string;
  readonly microphone?: string;
  readonly location?: string;
  /** Reaching a machine on the player's own network: a relay on a desk, a television. */
  readonly localNetwork?: string;
  /** Saving to the photo library from the share sheet, which every build offers for a clip. */
  readonly photos?: string;
}

export interface IosOptions {
  readonly usage: IosUsage;
  readonly orientation: IosOrientation;
  readonly cleartextTraffic: boolean;
  readonly keepScreenOn: boolean;
  readonly inspectable: boolean;
}

const USAGE_KEYS: Readonly<Record<keyof IosUsage, string>> = {
  camera: 'NSCameraUsageDescription',
  microphone: 'NSMicrophoneUsageDescription',
  location: 'NSLocationWhenInUseUsageDescription',
  localNetwork: 'NSLocalNetworkUsageDescription',
  photos: 'NSPhotoLibraryAddUsageDescription',
};

const ORIENTATIONS: Readonly<Record<IosOrientation, readonly string[]>> = {
  any: [
    'UIInterfaceOrientationPortrait',
    'UIInterfaceOrientationLandscapeLeft',
    'UIInterfaceOrientationLandscapeRight',
  ],
  landscape: ['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'],
  portrait: ['UIInterfaceOrientationPortrait'],
};

/**
 * The sentence a build has for the photo library when it was given none.
 *
 * Not optional, unlike the rest: the share sheet a clip goes to has "Save Video" on it whether a game
 * thought of that or not, and the player who taps it in a build without this sentence loses the game.
 */
const PHOTOS = 'Saves the pictures and clips you choose to your photo library.';

/** Read the manifest's `ios` block, refusing by name what it does not know. */
export function parseIosOptions(raw: unknown): IosOptions {
  const source = (raw ?? {}) as Record<string, unknown>;
  const orientation = source.orientation ?? 'any';
  if (typeof orientation !== 'string' || !Object.hasOwn(ORIENTATIONS, orientation)) {
    throw new Error(
      `drift.package.json: "ios.orientation" is ${JSON.stringify(orientation)}, expected one of ` +
        Object.keys(ORIENTATIONS).join(', '),
    );
  }
  const usageRaw = (source.usage ?? {}) as Record<string, unknown>;
  const usage: Record<string, string> = {};
  for (const [key, value] of Object.entries(usageRaw)) {
    if (!Object.hasOwn(USAGE_KEYS, key)) {
      throw new Error(
        `drift.package.json: "ios.usage.${key}" is not something iOS is asked for here — expected ` +
          Object.keys(USAGE_KEYS).join(', '),
      );
    }
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(
        `drift.package.json: "ios.usage.${key}" must be the sentence the player is shown, such as ` +
          '"Reads your position to place you on the map."',
      );
    }
    usage[key] = value;
  }
  return {
    usage,
    orientation: orientation as IosOrientation,
    cleartextTraffic: source.cleartextTraffic === true,
    keepScreenOn: source.keepScreenOn !== false,
    inspectable: source.inspectable === true,
  };
}

export interface IosProject {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly versionCode: number;
  /** An Apple team, or empty for an unsigned build. */
  readonly team: string;
  /** `#rrggbb`. */
  readonly background: string;
  readonly ios: IosOptions;
}

/**
 * The bundle's own file name. The player never sees it, a slash or a colon in one is a folder to half the
 * tools that handle it, and a quote or a dollar is something to a build setting.
 */
export function iosProductName(name: string): string {
  return name.replace(/[/:\\"$]/g, '-');
}

/** The template spec with a game's values in it. Throws where the template has nowhere to put one. */
export function iosSpec(template: string, project: IosProject): string {
  const { ios } = project;
  let spec = template;
  /* JSON's quoted string is YAML's, so this is the quoting of both. A function, since a `$&` in a game's
     name would otherwise be an instruction to `replace`. */
  const put = (placeholder: string, value: string): void => {
    if (!spec.includes(placeholder)) {
      throw new Error(`ios/project.yml has no ${placeholder}, so a build could not say it`);
    }
    spec = spec.replaceAll(placeholder, () => JSON.stringify(value));
  };
  put('__DRIFT_APP_NAME__', project.name);
  put('__DRIFT_PRODUCT_NAME__', iosProductName(project.name));
  put('__DRIFT_APP_ID__', project.id);
  put('__DRIFT_VERSION_NAME__', project.version);
  put('__DRIFT_VERSION_CODE__', String(project.versionCode));
  put('__DRIFT_TEAM_ID__', project.team);

  const info: string[] = [
    /* What is behind the web view until the game paints, and three answers the host reads at run time. */
    `DriftBackground: ${JSON.stringify(project.background)}`,
    `DriftKeepScreenOn: ${String(ios.keepScreenOn)}`,
    `DriftInspectable: ${String(ios.inspectable)}`,
    `DriftCleartextTraffic: ${String(ios.cleartextTraffic)}`,
    'UISupportedInterfaceOrientations:',
    ...ORIENTATIONS[ios.orientation].map((name) => `  - ${name}`),
  ];
  for (const [key, plist] of Object.entries(USAGE_KEYS)) {
    const sentence = ios.usage[key as keyof IosUsage] ?? (key === 'photos' ? PHOTOS : undefined);
    if (sentence !== undefined) info.push(`${plist}: ${JSON.stringify(sentence)}`);
  }
  if (ios.cleartextTraffic) {
    info.push('NSAppTransportSecurity:', '  NSAllowsArbitraryLoads: true');
  }
  const line = /^([ \t]*)__DRIFT_INFO__: ''$/m;
  if (!line.test(spec)) throw new Error('ios/project.yml has no __DRIFT_INFO__ line');
  return spec.replace(line, (_, indent: string) => info.map((entry) => indent + entry).join('\n'));
}

/** `Contents.json` of the launch screen's colour, which is the manifest's background. */
export function iosColorSet(background: string): string {
  const channel = (at: number): string => `0x${background.slice(at, at + 2).toUpperCase()}`;
  return contents({
    colors: [
      {
        idiom: 'universal',
        color: {
          'color-space': 'srgb',
          components: { red: channel(1), green: channel(3), blue: channel(5), alpha: '1.000' },
        },
      },
    ],
  });
}

/** `Contents.json` of the icon: one picture, which Xcode makes every size from. */
export function iosIconSet(filename: string): string {
  return contents({
    images: [{ filename, idiom: 'universal', platform: 'ios', size: '1024x1024' }],
  });
}

/** `Contents.json` of the catalog itself, which Xcode wants at its root. */
export function iosCatalog(): string {
  return contents({});
}

function contents(body: Record<string, unknown>): string {
  return `${JSON.stringify({ ...body, info: { author: 'xcode', version: 1 } }, null, 2)}\n`;
}
