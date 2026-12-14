/**
 * What each store asks for: pictures at its sizes, words at its lengths, and what a person has to do there.
 *
 * Checked against each store's own pages on 2026-12-14. They change, and the link beside each is where to look.
 */

export interface StoreImage {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  /** The scene with the name over it, the scene alone, only the name, the icon, or pictures taken while playing. */
  readonly what: 'cover' | 'art' | 'logo' | 'icon' | 'shots';
  readonly type?: 'image/jpeg';
  readonly optional?: boolean;
}

export interface StoreText {
  readonly name: 'title' | 'short' | 'long';
  readonly label: string;
  readonly most: number;
}

export interface Store {
  readonly id: string;
  readonly name: string;
  /** What is uploaded there. */
  readonly takes: 'web' | 'desktop' | 'phone';
  readonly cost: string;
  readonly link: string;
  readonly help: string;
  readonly images: readonly StoreImage[];
  readonly texts: readonly StoreText[];
  readonly steps: readonly string[];
}

export const STORES: readonly Store[] = [
  {
    id: 'itch',
    name: 'itch.io',
    takes: 'web',
    cost: 'Free. You choose what share of a sale they keep',
    link: 'https://itch.io/game/new',
    help: 'https://itch.io/docs/creators/html5',
    images: [
      { name: 'cover', width: 630, height: 500, what: 'cover' },
      { name: 'screenshot', width: 1920, height: 1080, what: 'shots' },
    ],
    texts: [
      { name: 'title', label: 'Title', most: 60 },
      { name: 'short', label: 'Short description', most: 140 },
      { name: 'long', label: 'Description', most: 10000 },
    ],
    steps: [
      'Choose HTML as the kind of project.',
      'Upload the web build as it is, and tick “This file will be played in the browser”.',
      'Set the size to 1280 by 720, and turn on the full screen button.',
      'Say whether an AI helped make it. The page asks, and a wrong answer gets a page taken down.',
    ],
  },
  {
    id: 'steam',
    name: 'Steam',
    takes: 'desktop',
    cost: '100 US dollars a game, given back once it has earned 1,000',
    link: 'https://partner.steamgames.com',
    help: 'https://partner.steamgames.com/doc/store/assets',
    images: [
      { name: 'header', width: 920, height: 430, what: 'cover' },
      { name: 'small capsule', width: 462, height: 174, what: 'cover' },
      { name: 'main capsule', width: 1232, height: 706, what: 'cover' },
      { name: 'vertical capsule', width: 748, height: 896, what: 'cover' },
      { name: 'library capsule', width: 600, height: 900, what: 'cover' },
      { name: 'library header', width: 920, height: 430, what: 'cover' },
      { name: 'library hero', width: 3840, height: 1240, what: 'art' },
      { name: 'library logo', width: 1280, height: 720, what: 'logo' },
      { name: 'page background', width: 1438, height: 810, what: 'art' },
      { name: 'shortcut icon', width: 256, height: 256, what: 'icon' },
      { name: 'app icon', width: 184, height: 184, what: 'icon', type: 'image/jpeg' },
      { name: 'screenshot', width: 1920, height: 1080, what: 'shots' },
    ],
    texts: [
      { name: 'title', label: 'Name', most: 60 },
      { name: 'short', label: 'Short description', most: 300 },
      { name: 'long', label: 'About this game', most: 8000 },
    ],
    steps: [
      'Pay for the app, and wait for its number. Put that number under steam.appId in drift.package.json.',
      'Build the Windows, macOS and Linux versions from the project, then run npx drift-package steam for the two files the upload needs.',
      'Put up the page with at least five screenshots. It has to be public for two weeks before the game is.',
      'Say what an AI made, in the content survey.',
    ],
  },
  {
    id: 'play',
    name: 'Google Play',
    takes: 'phone',
    cost: '25 US dollars once',
    link: 'https://play.google.com/console',
    help: 'https://support.google.com/googleplay/android-developer/answer/9866151',
    images: [
      { name: 'icon', width: 512, height: 512, what: 'icon' },
      { name: 'feature graphic', width: 1024, height: 500, what: 'cover' },
      { name: 'phone screenshot', width: 1920, height: 1080, what: 'shots' },
    ],
    texts: [
      { name: 'title', label: 'App name', most: 30 },
      { name: 'short', label: 'Short description', most: 80 },
      { name: 'long', label: 'Full description', most: 4000 },
    ],
    steps: [
      'Build the Android version from the project, signed with a key of your own. Keep that key: without it there are no updates, ever.',
      'A new personal account has to test with 12 people for 14 days before it may publish.',
      'Fill in the content rating and the data safety form. A game from here collects nothing unless you made it.',
    ],
  },
  {
    id: 'microsoft',
    name: 'Microsoft Store',
    takes: 'desktop',
    cost: 'Free for one person',
    link: 'https://partner.microsoft.com/dashboard',
    help: 'https://learn.microsoft.com/windows/apps/publish/publish-your-app/msi/app-screenshots-and-images',
    images: [
      { name: 'poster', width: 1440, height: 2160, what: 'cover' },
      { name: 'box art', width: 1080, height: 1080, what: 'cover' },
      { name: 'tile', width: 300, height: 300, what: 'icon' },
      { name: 'hero', width: 1920, height: 1080, what: 'art' },
      { name: 'screenshot', width: 1920, height: 1080, what: 'shots' },
    ],
    texts: [
      { name: 'title', label: 'Name', most: 256 },
      { name: 'short', label: 'Short description', most: 500 },
      { name: 'long', label: 'Description', most: 10000 },
    ],
    steps: [
      'Build the Windows version on Windows. The installer has to be signed, or put inside an MSIX, which the store signs for you.',
      'Reserve the name first: it has to match the one in the package.',
    ],
  },
  {
    id: 'apple',
    name: 'App Store',
    takes: 'phone',
    cost: '99 US dollars a year, and a Mac',
    link: 'https://appstoreconnect.apple.com',
    help: 'https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications',
    images: [
      { name: 'icon', width: 1024, height: 1024, what: 'icon' },
      { name: 'iphone screenshot', width: 2622, height: 1206, what: 'shots' },
      { name: 'ipad screenshot', width: 2752, height: 2064, what: 'shots' },
    ],
    texts: [
      { name: 'title', label: 'Name', most: 30 },
      { name: 'short', label: 'Subtitle', most: 30 },
      { name: 'long', label: 'Description', most: 4000 },
    ],
    steps: [
      'The iPhone project is written and built by Xcode on a Mac. No game from here has been through it yet: expect to mend something the first time.',
      'Add ios to the targets in drift.package.json, then run npx drift-package bootstrap --target=ios on the Mac.',
    ],
  },
];
