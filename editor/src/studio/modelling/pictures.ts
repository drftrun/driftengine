import { CODEC_JPEG, CODEC_PNG, CODEC_WEBP } from '@driftengine/drft';

/** What a page calls a picture of a `.drft`, or null for one that only a graphics card reads. */
export const imageTypeOf = (codec: number): string | null =>
  ({ [CODEC_PNG]: 'image/png', [CODEC_JPEG]: 'image/jpeg', [CODEC_WEBP]: 'image/webp' })[codec] ??
  null;
