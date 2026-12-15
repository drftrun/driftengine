/** Shaders to begin with. Each is whole, does something worth looking at, and is short enough to be read. */
export interface ShaderStart {
  readonly id: string;
  readonly label: string;
  readonly about: string;
  readonly kind: 'surface' | 'picture' | 'sky';
  readonly text: string;
}

export const SHADER_STARTS: readonly ShaderStart[] = [
  {
    id: 'force-field',
    label: 'Force field',
    about: 'Clear in the middle and bright at its edges, with waves running over it.',
    kind: 'surface',
    text: `// Force field
// Energy that gathers at the edges and runs over what wears it.

uniform vec3 tint;     // #35e0b0: its colour
uniform float edge;    // 2.5, 0.5 to 8: how thin the bright edge is
uniform float waves;   // 6, 0 to 30: how many run over it
uniform float speed;   // 1.5, 0 to 8: how fast they go
uniform float strength; // 1.6, 0 to 6: how much light it gives

void surface(inout Surface s) {
  float rim = pow(1.0 - max(dot(s.normal, s.eye), 0.0), edge);
  float wave = smoothstep(0.85, 1.0, sin(s.position.y * waves - time * speed * 3.0));
  float stir = noise(s.position * 5.0 + time * speed * 0.4);
  s.color = vec3(0.0);
  s.roughness = 0.1;
  s.glow = tint * strength * (rim + wave * 0.35 + stir * 0.08);
  s.alpha = clamp(rim + wave * 0.3 + 0.06, 0.0, 1.0);
}
`,
  },
  {
    id: 'snowed',
    label: 'Snow on top',
    about: 'Whatever it is made of, with snow where it faces up. The engine lights both.',
    kind: 'surface',
    text: `// Snow on top
// Snow that lies where a surface faces up, over what it was made of.

uniform float cover; // 0.55, 0 to 1: how much of it is covered
uniform float soft;  // 0.15, 0.01 to 0.5: how softly the snow ends
uniform float grain; // 9, 1 to 40: how fine the edge of it is

void surface(inout Surface s) {
  float broken = (noise(s.position * grain) - 0.5) * 0.35;
  float lies = smoothstep(1.0 - cover - soft, 1.0 - cover + soft, s.normal.y + broken);
  s.color = mix(s.color, vec3(0.86, 0.9, 0.96), lies);
  s.roughness = mix(s.roughness, 0.75, lies);
  s.metalness = mix(s.metalness, 0.0, lies);
}
`,
  },
  {
    id: 'dissolve',
    label: 'Dissolve',
    about: 'Burns away from nothing to everything as one number goes from 0 to 1.',
    kind: 'surface',
    text: `// Dissolve
// Burns away as \`gone\` goes from 0 to 1. Have a timeline or a rule change it.

uniform float gone;  // 0.35, 0 to 1: how much of it is burnt
uniform vec3 ember;  // #ff7a1a: the colour of the edge that burns
uniform float size;  // 4, 0.5 to 20: how fine the holes are
uniform float width; // 0.06, 0 to 0.3: how wide the edge is

void surface(inout Surface s) {
  float left = clouds(s.position * size) - gone * 1.02;
  if (left < 0.0) discard;
  float burn = 1.0 - smoothstep(0.0, width, left);
  s.color = mix(s.color, vec3(0.02), burn);
  s.glow += ember * burn * 4.0;
}
`,
  },
  {
    id: 'hologram',
    label: 'Hologram',
    about: 'Lines of light that flicker, for somebody who is not there.',
    kind: 'surface',
    text: `// Hologram
// Somebody made of lines of light, who is not quite there.

uniform vec3 tint;    // #4fb8ff: its colour
uniform float lines;  // 90, 10 to 300: how many lines to a metre
uniform float flicker; // 0.3, 0 to 1: how badly it is received

void surface(inout Surface s) {
  float line = 0.55 + 0.45 * sin(s.position.y * lines + time * 4.0);
  float rim = pow(1.0 - max(dot(s.normal, s.eye), 0.0), 2.0);
  float broken = step(0.93, random(vec2(floor(s.position.y * 14.0), floor(time * 9.0))));
  float there = 1.0 - flicker * (broken * 0.8 + 0.2 * noise(vec2(time * 11.0, 1.0)));
  vec3 was = vec3(luma(s.color));
  s.color = vec3(0.0);
  s.glow = tint * (was * 0.8 + rim * 1.4 + 0.12) * line * there * 1.6;
  s.alpha = clamp((0.25 + rim) * line * there, 0.0, 1.0);
}
`,
  },
  {
    id: 'lava',
    label: 'Lava',
    about: 'A crust that drifts and cracks over what is hot beneath it.',
    kind: 'surface',
    text: `// Lava
// A crust that drifts over what is hot beneath.

uniform float size;  // 0.8, 0.1 to 6: how many pieces to a metre
uniform float speed; // 0.12, 0 to 1: how fast it flows
uniform float heat;  // 2.4, 0 to 12: how brightly the cracks glow

void surface(inout Surface s) {
  vec3 at = s.position * size;
  vec3 flow = vec3(time * speed, 0.0, time * speed * 0.6);
  float folds = clouds(at + flow + clouds(at * 2.0 - flow) * 1.5);
  float crack = 1.0 - smoothstep(0.0, 0.16, abs(folds - 0.5));
  s.color = mix(vec3(0.035, 0.025, 0.022), vec3(0.1, 0.06, 0.05), folds);
  s.roughness = 0.95 - crack * 0.3;
  s.metalness = 0.0;
  s.glow = mix(vec3(1.0, 0.08, 0.005), vec3(1.0, 0.36, 0.05), crack) * crack * crack * heat;
}
`,
  },
  {
    id: 'old-television',
    label: 'Old television',
    about: 'Lines, a little colour pulled apart, and dark corners, over the whole screen.',
    kind: 'picture',
    text: `// Old television
// Lines, colours a little apart and dark corners, over everything that is drawn.

uniform float lines; // 420, 60 to 1200: how many lines
uniform float apart; // 0.0016, 0 to 0.01: how far the colours come apart
uniform float bend;  // 0.06, 0 to 0.3: how round the glass is
uniform float dark;  // 0.7, 0 to 2: how dark the corners are

vec3 picture(vec2 uv) {
  vec2 from = uv * 2.0 - 1.0;
  vec2 at = from * (1.0 + bend * dot(from.yx, from.yx)) * 0.5 + 0.5;
  if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return vec3(0.0);
  vec3 seen = vec3(scene(at + vec2(apart, 0.0)).r, scene(at).g, scene(at - vec2(apart, 0.0)).b);
  float line = 0.86 + 0.14 * sin(at.y * lines * 3.14159);
  float corner = 1.0 - dark * pow(dot(from, from) * 0.5, 2.0);
  return seen * line * max(corner, 0.0) * (0.98 + 0.02 * sin(time * 60.0));
}
`,
  },
  {
    id: 'drawn',
    label: 'Drawn by hand',
    about: 'Flat colours and dark lines where things end, as in a comic.',
    kind: 'picture',
    text: `// Drawn by hand
// Flat colours, and a dark line where one thing ends and another begins.

uniform float steps; // 5, 2 to 16: how many shades of each colour
uniform float line;  // 1.5, 0 to 5: how thick the lines are
uniform vec3 ink;    // #14121a: their colour

vec3 picture(vec2 uv) {
  vec3 seen = scene(uv);
  float light = luma(toSrgb(seen));
  vec3 flatter = seen * (floor(light * steps + 0.5) / steps) / max(light, 0.001);
  vec2 one = line / resolution;
  /* One over the distance goes evenly along anything flat, so what it does not go evenly over is an edge. */
  float here = 1.0 / depth(uv);
  float across = 1.0 / depth(uv + vec2(one.x, 0.0)) + 1.0 / depth(uv - vec2(one.x, 0.0)) - 2.0 * here;
  float up = 1.0 / depth(uv + vec2(0.0, one.y)) + 1.0 / depth(uv - vec2(0.0, one.y)) - 2.0 * here;
  float edge = max(abs(across), abs(up)) / here;
  return mix(flatter, ink, smoothstep(0.02, 0.06, edge) * step(0.01, line));
}
`,
  },
  {
    id: 'two-suns',
    label: 'Another sky',
    about: 'A sky that is nowhere on Earth: bands of cloud, stars and a ring.',
    kind: 'sky',
    text: `// Another sky
// Bands of cloud, stars, and a planet with a ring, for somewhere that is not here.

uniform vec3 high;    // #0a0c24: straight up
uniform vec3 low;     // #b4526a: along the ground
uniform float stars;  // 0.6, 0 to 1: how many
uniform vec3 planet;  // #c9a27a: the planet's colour

vec3 sky(vec3 direction) {
  float up = max(direction.y, 0.0);
  vec3 made = mix(low, high, pow(up, 0.45)) * 0.6;
  vec3 cell = floor(direction * 160.0);
  float star = step(1.0 - 0.012 * stars, random(cell)) * smoothstep(0.05, 0.4, up);
  made += star * (0.4 + 0.6 * random(cell.zxy)) * (0.7 + 0.3 * sin(time * 3.0 + random(cell) * 40.0));
  float band = clouds(vec3(direction.x * 2.0, direction.y * 9.0, direction.z * 2.0) + time * 0.01);
  made += low * smoothstep(0.45, 0.8, band) * (1.0 - up) * 0.35;
  vec3 to = normalize(vec3(0.35, 0.42, -1.0));
  float off = distance(direction, to);
  float ball = smoothstep(0.2, 0.196, off);
  float lit = clamp(dot(normalize(direction - to * 0.98), sun) * 0.8 + 0.4, 0.04, 1.0);
  made = mix(made, planet * lit * (0.8 + 0.3 * noise(direction * vec3(6.0, 60.0, 6.0))), ball);
  return made + pow(max(dot(direction, sun), 0.0), 900.0) * 6.0;
}
`,
  },
];
