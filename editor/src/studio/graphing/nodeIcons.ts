/** A picture for each node, so that one is known before its title is read: by what it is called, by where its function is from, or by what kind of node it is. */
import type { FlowNode } from '@driftengine/game';
import type { IconName } from '../ui/icons.ts';

const TITLES: Readonly<Record<string, IconName>> = {
  Surface: 'shader',
  Screen: 'monitor',
  Sky: 'cloud',
  Discard: 'hole',
  Result: 'flag',
  Repeat: 'again',
  Choose: 'branch',
  If: 'branch',
  'If there is': 'search',
  Color: 'palette',
  Glow: 'light',
  Roughness: 'gauge',
  Metalness: 'metal',
  Opacity: 'clear',
  Normal: 'facing',
  Position: 'spot',
  UV: 'grid',
  'View direction': 'eye',
  Time: 'clock',
  'Screen size': 'monitor',
  'Sun direction': 'sun',
  Noise: 'water',
  Clouds: 'cloud',
  Random: 'dice',
  Chance: 'dice',
  Clamp: 'limits',
  Mix: 'shader',
  Smoothstep: 'wave',
  Sine: 'wave',
  Cosine: 'wave',
  Tangent: 'wave',
  Rotate: 'turned',
  Arctangent: 'turned',
  'Dot product': 'direction',
  'Cross product': 'axis',
  Normalize: 'direction',
  Reflect: 'mirror',
  Length: 'ruler',
  Distance: 'ruler',
  Luminance: 'sun',
  'To sRGB': 'palette',
  'From sRGB': 'palette',
  'Sample picture': 'image',
  'Scene color': 'image',
  'Scene depth': 'ruler',
  'Combine XY': 'combine',
  'Combine XYZ': 'combine',
  'Combine XYZW': 'combine',
  'When pressed': 'keyboard',
  'While held': 'keyboard',
  'When told': 'told',
  'While touching': 'hand',
  Touching: 'hand',
  Send: 'send',
  Find: 'search',
};
/** What a line sets, by its last word: `Set color` is a colour. */
const SETS: Readonly<Record<string, IconName>> = {
  color: 'palette',
  glow: 'light',
  roughness: 'gauge',
  metalness: 'metal',
  opacity: 'clear',
  normal: 'facing',
};
const MODULES: Readonly<Record<string, IconName>> = {
  'drift/audio': 'sound',
  'drift/input': 'keyboard',
  'drift/physics': 'body',
  'drift/render': 'image',
  'drift/animation': 'animation',
  'drift/net': 'globe',
};
const LOOKS: Readonly<Record<FlowNode['look'], IconName>> = {
  event: 'play',
  when: 'told',
  do: 'zap',
  choose: 'branch',
  again: 'again',
  keep: 'value',
  know: 'worked',
  work: 'worked',
  words: 'code',
};

/** What of a node its icon is chosen by: something that is offered has less to say than one that is drawn. */
type Pictured = Pick<FlowNode, 'title' | 'look' | 'sub'> & { readonly inputs?: FlowNode['inputs'] };

export function iconOf(node: Pictured): IconName {
  const known = TITLES[node.title];
  if (known !== undefined) return known;
  if (node.look === 'keep') return SETS[node.title.split(' ').at(-1) as string] ?? LOOKS.keep;
  /* What is only known by its name is a setting of a shader, or a part of a thing. */
  if (node.look === 'know' && node.inputs?.length === 0 && node.sub === undefined) return 'sliders';
  return MODULES[node.sub ?? ''] ?? LOOKS[node.look];
}
