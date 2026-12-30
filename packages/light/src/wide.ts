/**
 * The tree of `bvh.ts` made four wide and put where WebAssembly walks it (`native/rays.c`), for whatever runs that: about four times
 * the rays. All threads walk the one tree, each with a hand of its own at the start of the memory.
 *
 * Where memory cannot be shared or there are no vector instructions, `bvh.ts` does the same in plain numbers.
 */
import { type BvhData, type Rays, buildBvh, createRays as plainRays } from './bvh.ts';
import { RAYS_WASM } from './rays.wasm.ts';

/** What a ray needs to be asked, for handing to a thread. */
export interface WideData {
  readonly memory: WebAssembly.Memory;
  readonly nodes: number;
  readonly blocks: number;
}
export type Tree = { readonly plain: BvhData } | { readonly wide: WideData };

const PAGE = 65536;
/** Bytes of a node, a block and a thread's hand, as the C has them. */
const NODE = 128;
const BLOCK = 160;
const HAND = 1040;
/** The most threads there may be. */
export const THREADS = 256;

/** The tree four wide, or as it is where that cannot be. */
export function buildTree(positions: Float32Array, indices: Uint32Array): Tree {
  const plain = buildBvh(positions, indices);
  return (canShare() ? widened(plain, positions, indices) : null) ?? { plain };
}

let isAble: boolean | null = null;
function canShare(): boolean {
  if (isAble !== null) return isAble;
  isAble = false;
  if (typeof WebAssembly === 'undefined' || typeof SharedArrayBuffer === 'undefined') return isAble;
  if ((globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated === false)
    return isAble;
  isAble = WebAssembly.validate(bytes());
  return isAble;
}

function bytes(): Uint8Array<ArrayBuffer> {
  const text = atob(RAYS_WASM);
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out;
}

function widened(
  { boxes, links, order }: BvhData,
  positions: Float32Array,
  indices: Uint32Array,
): Tree | null {
  if (order.length === 0) return null;
  /* Every node takes its children's children, the largest first, until it has four. */
  const picked: number[][] = [];
  const numbers = new Map<number, number>();
  const waiting = [0];
  const area = (node: number): number => {
    const at = node * 6;
    const [x, y, z] = [0, 1, 2].map((c) => boxes[at + 3 + c]! - boxes[at + c]!) as [
      number,
      number,
      number,
    ];
    return x * y + y * z + z * x;
  };
  const isLeaf = (node: number): boolean => links[node * 2 + 1]! > 0;
  let leaves = 0;
  for (let i = 0; i < waiting.length; i++) {
    const node = waiting[i]!;
    numbers.set(node, i);
    const four = isLeaf(node) ? [node] : [links[node * 2]!, links[node * 2]! + 1];
    while (four.length < 4) {
      let best = -1;
      for (let k = 0; k < four.length; k++)
        if (!isLeaf(four[k]!) && (best < 0 || area(four[k]!) > area(four[best]!))) best = k;
      if (best < 0) break;
      const first = links[four[best]! * 2]!;
      four.splice(best, 1, first, first + 1);
    }
    picked.push(four);
    for (const child of four)
      if (isLeaf(child)) leaves += Math.ceil(links[child * 2 + 1]! / 4);
      else waiting.push(child);
  }
  const nodesAt = Math.ceil((THREADS * HAND) / NODE) * NODE;
  const blocksAt = nodesAt + picked.length * NODE;
  const pages = Math.ceil((blocksAt + leaves * BLOCK) / PAGE);
  if (pages > PAGE) return null;
  let memory: WebAssembly.Memory;
  try {
    memory = new WebAssembly.Memory({ initial: pages, maximum: pages, shared: true });
  } catch {
    return null;
  }
  const floats = new Float32Array(memory.buffer);
  const ints = new Int32Array(memory.buffer);
  let block = 0;
  picked.forEach((four, i) => {
    const at = (nodesAt + i * NODE) / 4;
    four.forEach((child, k) => {
      for (let c = 0; c < 3; c++) {
        floats[at + c * 4 + k] = boxes[child * 6 + c]!;
        floats[at + 12 + c * 4 + k] = boxes[child * 6 + 3 + c]!;
      }
      if (!isLeaf(child)) {
        ints[at + 24 + k] = numbers.get(child)!;
        return;
      }
      /* A leaf holds no more than a block does. */
      const from = links[child * 2]!;
      const count = links[child * 2 + 1]!;
      const to = (blocksAt + block * BLOCK) / 4;
      for (let t = 0; t < count; t++) {
        const e = (order[from + t] as number) * 3;
        for (let corner = 0; corner < 3; corner++)
          for (let c = 0; c < 3; c++)
            floats[to + (corner * 3 + c) * 4 + t] = positions[indices[e + corner]! * 3 + c]!;
        ints[to + 36 + t] = order[from + t]!;
      }
      ints[at + 24 + k] = -1 - block;
      block += 1;
    });
  });
  return { wide: { memory, nodes: nodesAt, blocks: blocksAt } };
}

type Walk = (
  nodes: number,
  blocks: number,
  hand: number,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  far: number,
) => number;

/** Rays through a tree, for the thread that has this number. No two may have the same. */
export function createRays(tree: Tree, thread = 0): Rays {
  if ('plain' in tree) return plainRays(tree.plain);
  const { memory, nodes, blocks } = tree.wide;
  const { exports } = new WebAssembly.Instance(new WebAssembly.Module(bytes()), {
    env: { memory },
  });
  const { closest, any } = exports as unknown as { closest: Walk; any: Walk };
  const hand = thread * HAND;
  const said = new Float32Array(memory.buffer, hand, 3);
  const rays: Rays = {
    t: 0,
    u: 0,
    v: 0,
    closest(ox, oy, oz, dx, dy, dz, far) {
      const met = closest(nodes, blocks, hand, ox, oy, oz, dx, dy, dz, far);
      if (met < 0) return -1;
      rays.t = said[0] as number;
      rays.u = said[1] as number;
      rays.v = said[2] as number;
      return met;
    },
    any: (ox, oy, oz, dx, dy, dz, far) =>
      any(nodes, blocks, hand, ox, oy, oz, dx, dy, dz, far) !== 0,
  };
  return rays;
}
