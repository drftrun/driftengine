import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { iosColorSet, iosIconSet, iosProductName, iosSpec, parseIosOptions } from './iosProject.ts';
import type { IosProject } from './iosProject.ts';

const TEMPLATE = readFileSync(new URL('../../ios/project.yml', import.meta.url), 'utf8');

const project = (over: Partial<IosProject> = {}): IosProject => ({
  id: 'dev.example.title',
  name: 'Title',
  version: '1.10.0',
  versionCode: 11000,
  team: '',
  background: '#0b0c0d',
  ios: parseIosOptions(undefined),
  ...over,
});
/** The value of a key, wherever it sits, as the file writes it. */
const valueOf = (spec: string, key: string): string | undefined =>
  new RegExp(`^\\s*${key}: (.*)$`, 'm').exec(spec)?.[1];

describe('what a manifest asks of iOS', () => {
  test('nothing, unless it says so, and the screen stays on', () => {
    expect(parseIosOptions(undefined)).toEqual({
      usage: {},
      orientation: 'any',
      cleartextTraffic: false,
      keepScreenOn: true,
      inspectable: false,
    });
  });

  test('A PERMISSION IS ITS SENTENCE, and one with none is refused with its name', () => {
    const usage = { camera: 'Puts your room behind the game.' };
    expect(parseIosOptions({ usage }).usage).toEqual(usage);
    expect(() => parseIosOptions({ usage: { camera: ' ' } })).toThrow(/ios\.usage\.camera/);
    expect(() => parseIosOptions({ usage: { camera: true } })).toThrow(/the sentence the player/);
    expect(() => parseIosOptions({ usage: { contacts: 'x' } })).toThrow(/camera, microphone/);
  });

  test("an orientation of Android's is refused, naming the three there are", () => {
    expect(() => parseIosOptions({ orientation: 'sensorLandscape' })).toThrow(
      /any, landscape, portrait/,
    );
  });
});

describe('the finished project', () => {
  test('nothing is left to fill in', () => {
    const said = iosSpec(TEMPLATE, project())
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('#'));
    expect(said.length).toBeGreaterThan(40);
    expect(said.filter((line) => line.includes('__DRIFT_'))).toEqual([]);
  });

  test("THE VERSION AND THE IDENTIFIER REACH THE INFO.PLIST, which is the phone's copy", () => {
    const spec = iosSpec(TEMPLATE, project());
    expect(valueOf(spec, 'MARKETING_VERSION')).toBe('"1.10.0"');
    expect(valueOf(spec, 'CURRENT_PROJECT_VERSION')).toBe('"11000"');
    expect(valueOf(spec, 'PRODUCT_BUNDLE_IDENTIFIER')).toBe('"dev.example.title"');
    expect(valueOf(spec, 'CFBundleShortVersionString')).toBe('$(MARKETING_VERSION)');
    expect(valueOf(spec, 'CFBundleVersion')).toBe('$(CURRENT_PROJECT_VERSION)');
  });

  test('a name that would be read as something else is still a name', () => {
    const name = 'Rock: Paper "$&" #1';
    const spec = iosSpec(TEMPLATE, project({ name }));
    expect(JSON.parse(valueOf(spec, 'CFBundleDisplayName') ?? 'null')).toBe(name);
    expect(JSON.parse(valueOf(spec, 'PRODUCT_NAME') ?? 'null')).toBe('Rock- Paper --&- #1');
    expect(iosProductName('Either/Or')).toBe('Either-Or');
  });

  test('SAVING A CLIP HAS ITS SENTENCE IN EVERY BUILD, since the share sheet offers it in every one', () => {
    expect(valueOf(iosSpec(TEMPLATE, project()), 'NSPhotoLibraryAddUsageDescription')).toMatch(
      /^"Saves the pictures/,
    );
    expect(iosSpec(TEMPLATE, project())).not.toContain('NSCameraUsageDescription');
  });

  test('what was asked for is written, at the depth the Info.plist is at', () => {
    const ios = parseIosOptions({
      usage: { location: 'Places you on the map.', localNetwork: 'Finds a game near you.' },
      orientation: 'landscape',
      cleartextTraffic: true,
      keepScreenOn: false,
      inspectable: true,
    });
    const spec = iosSpec(TEMPLATE, project({ ios }));
    expect(spec).toContain(
      [
        '        UISupportedInterfaceOrientations:',
        '          - UIInterfaceOrientationLandscapeLeft',
        '          - UIInterfaceOrientationLandscapeRight',
        '        NSLocationWhenInUseUsageDescription: "Places you on the map."',
        '        NSLocalNetworkUsageDescription: "Finds a game near you."',
      ].join('\n'),
    );
    expect(spec).not.toContain('UIInterfaceOrientationPortrait');
    expect(spec).toContain(
      '        NSAppTransportSecurity:\n          NSAllowsArbitraryLoads: true',
    );
    expect(valueOf(spec, 'DriftKeepScreenOn')).toBe('false');
    expect(valueOf(spec, 'DriftInspectable')).toBe('true');
    expect(valueOf(spec, 'DriftCleartextTraffic')).toBe('true');
  });

  test('a template with nowhere to put a value stops the build', () => {
    expect(() => iosSpec('name: DriftHost\n', project())).toThrow(/__DRIFT_APP_NAME__/);
  });

  test('the launch colour is the background, channel for channel', () => {
    const { colors } = JSON.parse(iosColorSet('#0b80ff')) as {
      colors: { color: { components: Record<string, string> } }[];
    };
    expect(colors[0]?.color.components).toEqual({
      red: '0x0B',
      green: '0x80',
      blue: '0xFF',
      alpha: '1.000',
    });
    expect(JSON.parse(iosIconSet('icon.png')).images[0].filename).toBe('icon.png');
  });
});
