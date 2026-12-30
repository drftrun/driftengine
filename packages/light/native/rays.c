/*
 * Rays through a tree of boxes, four boxes and four triangles at a time. What `bvh.ts` does, in the instructions a processor has for
 * it; `npm run light:wasm` compiles it into `src/rays.wasm.ts`.
 *
 * It keeps nothing of its own: the tree, what it answers and the branches it still has to walk are all in memory the caller names, so
 * that many threads can walk one tree. No array may be local for the same reason: they would all have it in the same place.
 */
#include <wasm_simd128.h>

typedef struct {
  float low[3][4];
  float high[3][4];
  /* A node's number, or a block of triangles' as -1 less it; 0 for nothing, since no node has the root for a child. */
  int child[4];
  int spare[4];
} Node;

typedef struct {
  float a[3][4];
  float b[3][4];
  float c[3][4];
  int which[4];
} Block;

typedef struct {
  float t, u, v, spare;
  int waiting[128];
  float begins[128];
} Hand;

#define LOAD(p) wasm_v128_load(p)
#define ALL(x) wasm_f32x4_splat(x)
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define ADD wasm_f32x4_add

/* One over a number, and for nothing something very large and not endless: endless times nothing is no number. */
static inline float over(float x) { return x > -1e-18f && x < 1e-18f ? (x < 0 ? -1e18f : 1e18f) : 1.0f / x; }

static inline int walk(const Node *nodes, const Block *blocks, Hand *hand, float ox, float oy, float oz, float dx, float dy, float dz,
                       float far, int first) {
  const v128_t x = ALL(ox), y = ALL(oy), z = ALL(oz);
  const v128_t ix = ALL(over(dx)), iy = ALL(over(dy)), iz = ALL(over(dz));
  const v128_t none = ALL(0.0f);
  /* The way it goes most is along, and the other two are across and up. */
  const float lx1 = dx < 0 ? -dx : dx, ly1 = dy < 0 ? -dy : dy, lz1 = dz < 0 ? -dz : dz;
  const int kz = lx1 > ly1 && lx1 > lz1 ? 0 : ly1 > lz1 ? 1 : 2;
  const int kx = kz == 2 ? 0 : kz + 1, ky = kx == 2 ? 0 : kx + 1;
  const float dk = kz == 0 ? dx : kz == 1 ? dy : dz;
  const v128_t slantx = ALL((kx == 0 ? dx : kx == 1 ? dy : dz) / dk), slanty = ALL((ky == 0 ? dx : ky == 1 ? dy : dz) / dk), slantz = ALL(1.0f / dk);
  const v128_t along = kz == 0 ? x : kz == 1 ? y : z, across = kx == 0 ? x : kx == 1 ? y : z, up = ky == 0 ? x : ky == 1 ? y : z;
  float best = far;
  int met = -1;
  int depth = 0;
  int at = 0;
  for (;;) {
    if (at >= 0) {
      const Node *n = nodes + at;
      const v128_t lx = MUL(SUB(LOAD(n->low[0]), x), ix), hx = MUL(SUB(LOAD(n->high[0]), x), ix);
      const v128_t ly = MUL(SUB(LOAD(n->low[1]), y), iy), hy = MUL(SUB(LOAD(n->high[1]), y), iy);
      const v128_t lz = MUL(SUB(LOAD(n->low[2]), z), iz), hz = MUL(SUB(LOAD(n->high[2]), z), iz);
      const v128_t near = wasm_f32x4_pmax(wasm_f32x4_pmax(wasm_f32x4_pmin(lx, hx), wasm_f32x4_pmin(ly, hy)),
                                          wasm_f32x4_pmax(wasm_f32x4_pmin(lz, hz), none));
      const v128_t end = wasm_f32x4_pmin(wasm_f32x4_pmin(wasm_f32x4_pmax(lx, hx), wasm_f32x4_pmax(ly, hy)),
                                         wasm_f32x4_pmin(wasm_f32x4_pmax(lz, hz), ALL(best)));
      /* A hair wider than it is, or a ray along a wall misses the wall's own box. */
      const v128_t in = wasm_v128_and(wasm_f32x4_le(near, MUL(end, ALL(1.000001f))), wasm_i32x4_ne(LOAD(n->child), wasm_i32x4_splat(0)));
      unsigned bits = wasm_i32x4_bitmask(in);
      if (bits) {
        /* The nearest is walked next and the rest wait, the further ones deeper. */
        const int from = depth;
        while (bits) {
          const int k = __builtin_ctz(bits);
          bits &= bits - 1;
          float how;
          switch (k) {
            case 0: how = wasm_f32x4_extract_lane(near, 0); break;
            case 1: how = wasm_f32x4_extract_lane(near, 1); break;
            case 2: how = wasm_f32x4_extract_lane(near, 2); break;
            default: how = wasm_f32x4_extract_lane(near, 3);
          }
          int j = depth++;
          if (!first)
            while (j > from && hand->begins[j - 1] < how) {
              hand->begins[j] = hand->begins[j - 1];
              hand->waiting[j] = hand->waiting[j - 1];
              j -= 1;
            }
          hand->begins[j] = how;
          hand->waiting[j] = n->child[k];
        }
        depth -= 1;
        at = hand->waiting[depth];
        continue;
      }
    } else {
      const Block *b = blocks + (-1 - at);
      /*
       * The corners as somebody sees them who looks along the ray: how far each is off it across and up, and how far along. Every
       * triangle at a corner has the very same two numbers for it, so all of them agree on which side of each edge the ray passes and
       * nothing gets between them, however far away they are (Woop, Benthin and Wald's way of doing it).
       */
      const v128_t az = SUB(LOAD(b->a[kz]), along), bz = SUB(LOAD(b->b[kz]), along), cz = SUB(LOAD(b->c[kz]), along);
      const v128_t ax = SUB(SUB(LOAD(b->a[kx]), across), MUL(slantx, az)), ay = SUB(SUB(LOAD(b->a[ky]), up), MUL(slanty, az));
      const v128_t bx = SUB(SUB(LOAD(b->b[kx]), across), MUL(slantx, bz)), by = SUB(SUB(LOAD(b->b[ky]), up), MUL(slanty, bz));
      const v128_t cx = SUB(SUB(LOAD(b->c[kx]), across), MUL(slantx, cz)), cy = SUB(SUB(LOAD(b->c[ky]), up), MUL(slanty, cz));
      const v128_t wa = SUB(MUL(cx, by), MUL(cy, bx));
      const v128_t wb = SUB(MUL(ax, cy), MUL(ay, cx));
      const v128_t wc = SUB(MUL(bx, ay), MUL(by, ax));
      const v128_t det = ADD(ADD(wa, wb), wc);
      const v128_t inv = wasm_f32x4_div(ALL(1.0f), det);
      const v128_t u = MUL(wb, inv), v = MUL(wc, inv);
      const v128_t t = MUL(MUL(ADD(ADD(MUL(wa, az), MUL(wb, bz)), MUL(wc, cz)), inv), slantz);
      const v128_t front = wasm_v128_and(wasm_v128_and(wasm_f32x4_ge(wa, none), wasm_f32x4_ge(wb, none)), wasm_f32x4_ge(wc, none));
      const v128_t back = wasm_v128_and(wasm_v128_and(wasm_f32x4_le(wa, none), wasm_f32x4_le(wb, none)), wasm_f32x4_le(wc, none));
      v128_t in = wasm_v128_or(front, back);
      in = wasm_v128_and(in, wasm_v128_and(wasm_f32x4_gt(t, none), wasm_f32x4_lt(t, ALL(best))));
      in = wasm_v128_and(in, wasm_f32x4_ne(det, none));
      const unsigned bits = wasm_i32x4_bitmask(in);
      if (bits) {
        if (first) return b->which[__builtin_ctz(bits)];
#define LANE(k)                                          \
  if ((bits & (1u << k)) && wasm_f32x4_extract_lane(t, k) < best) { \
    best = wasm_f32x4_extract_lane(t, k);                \
    met = b->which[k];                                   \
    hand->u = wasm_f32x4_extract_lane(u, k);             \
    hand->v = wasm_f32x4_extract_lane(v, k);             \
  }
        LANE(0) LANE(1) LANE(2) LANE(3)
      }
    }
    do depth -= 1;
    while (depth >= 0 && hand->begins[depth] >= best);
    if (depth < 0) break;
    at = hand->waiting[depth];
  }
  hand->t = best;
  return met;
}

__attribute__((export_name("closest"))) int closest(const Node *nodes, const Block *blocks, Hand *hand, float ox, float oy, float oz,
                                                    float dx, float dy, float dz, float far) {
  return walk(nodes, blocks, hand, ox, oy, oz, dx, dy, dz, far, 0);
}

__attribute__((export_name("any"))) int any(const Node *nodes, const Block *blocks, Hand *hand, float ox, float oy, float oz, float dx,
                                            float dy, float dz, float far) {
  return walk(nodes, blocks, hand, ox, oy, oz, dx, dy, dz, far, 1) >= 0;
}
