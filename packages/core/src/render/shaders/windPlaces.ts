/**
 * How much of the scene's one wind there is at a place: gusts that go across the land with it, and the lee of what stands in its way. The same arithmetic as `WindPlaces.shareAt`, line for line, since a banner that hangs still behind
 * a wall whose grass is waving is two winds; `windPlaces.test.ts` holds the two to each other.
 *
 * `[0]` is how far the wind has gone, how strong its gusts are and how many shelters there are; then two to a shelter: its middle and half its size across the ground, and its top, its foot and how much it takes.
 */
export const WIND_PLACES_SLOTS = 17;

const SHARE = `
float windShare(vec3 at) {
  vec4 head = uWindPlaces[0];
  float share = 1.0;
  if (head.z > 0.0) {
    vec2 q = at.xz - head.xy;
    share += head.z * (
      0.6 * sin(q.x * 0.11 + q.y * 0.047 + 1.3 * sin(q.y * 0.083 - q.x * 0.031)) +
      0.4 * sin(q.y * 0.19 - q.x * 0.067 + 2.1));
  }
  int count = int(head.w + 0.5);
  for (int i = 0; i < 8; i++) {
    if (i >= count) break;
    vec4 a = uWindPlaces[1 + i * 2];
    vec4 b = uWindPlaces[2 + i * 2];
    vec2 d = uWindDirection;
    vec2 from = at.xz - a.xy;
    float along = dot(from, d);
    float across = abs(from.x * d.y - from.y * d.x);
    float wide = a.z * abs(d.y) + a.w * abs(d.x);
    float deep = a.z * abs(d.x) + a.w * abs(d.y);
    float high = max(b.x - b.y, 0.01);
    float behind = max(along - deep, 0.0);
    share *= 1.0 - b.z
      * smoothstep(-deep - 0.5, -deep + 0.5, along)
      * (1.0 - smoothstep(high * 2.0, high * 12.0, behind))
      * (1.0 - smoothstep(wide * 0.85, wide + 0.3 + 0.12 * behind, across))
      * (1.0 - smoothstep(b.x - high * 0.15, b.x + high * 0.2 + 0.05 * behind, at.y));
  }
  return max(share, 0.0);
}
`;
/** For a program whose wind is its own, after `uWindDirection`. */
export const WIND_PLACES = `
uniform vec4 uWindPlaces[17];
${SHARE}`;
/** For the lit stage, whose wind is in its view block. */
export const LIT_WIND_PLACES = `
uniform vec4 uWindPlaces[17]; // wgsl:view
${SHARE}`;
