/** How a game's own shader is written, for an agent and for whoever reads the manual. */

/** One of each kind, short enough to be read in one go. */
export const SHADER_SAMPLES = {
  surface: `// Force field
// Energy that gathers at the edges.

uniform vec3 tint;   // #35e0b0: its colour
uniform float speed; // 1.5, 0 to 8: how fast it moves
uniform bool solid;  // no: whether it hides what is behind it

void surface(inout Surface s) {
  float rim = pow(1.0 - max(dot(s.normal, s.eye), 0.0), 2.5);
  float stir = noise(s.position * 5.0 + time * speed);
  s.color = vec3(0.0);
  s.glow = tint * (rim * 2.0 + stir * 0.1);
  s.alpha = solid ? 1.0 : clamp(rim + 0.06, 0.0, 1.0);
}
`,
  picture: `// Old film
uniform float fade; // 0.8, 0 to 1: how much of the colour is gone

vec3 picture(vec2 uv) {
  vec3 seen = scene(uv);
  float corner = 1.0 - 0.6 * pow(length(uv - 0.5) * 1.3, 3.0);
  return mix(seen, vec3(luma(seen)) * vec3(1.1, 1.0, 0.82), fade) * corner;
}
`,
  sky: `// Red evening
uniform vec3 low; // #d8552f: the colour along the ground

vec3 sky(vec3 direction) {
  float up = max(direction.y, 0.0);
  return mix(low, vec3(0.02, 0.03, 0.09), pow(up, 0.5)) + pow(max(dot(direction, sun), 0.0), 400.0) * 4.0;
}
`,
} as const;

const block = (code: string): string => `\`\`\`glsl\n${code.trim()}\n\`\`\``;

/** The whole of it, as Markdown. */
export const shaderGuide = (): string => `# A shader of a game's own

\`shaders/<name>.glsl\` is GLSL (ES 3.00) with one function and no \`main\`. It is made ready for WebGPU and WebGL2 both, and a mistake
in either is said with its line. Each file is **a component** called after it: \`shaders/force-field.glsl\` is \`forceField\`, with
its uniforms for fields, so a thing wears it as \`"components": { "shape": { "kind": "sphere" }, "forceField": { "speed": 3 } }\`, and
rules (\`set\` with \`forceField.speed\`), timelines, scripts and code change them while it is played.

## What something is made of

${block(SHADER_SAMPLES.surface)}

- Put it on anything with a \`shape\`, a \`model\` or a \`person\`. **The engine lights what comes out**: the sun and its shadows, lamps,
  reflections and fog fall on it as on everything else, so write what the surface is and never how light falls on it.
- \`s\` comes filled with what the thing was made of, so what is not written stays: \`color\` (light, not sRGB), \`roughness\`,
  \`metalness\`, \`normal\` (in the world), \`glow\` (light of its own), \`alpha\`. To read: \`position\` (metres, in the world), \`uv\`, \`eye\` (the way to
  whoever looks). Writing \`alpha\` at all makes it something that is seen through. \`discard\` leaves a hole, and its shadow stays whole.
- The shape itself does not change. It has room for six numbers: a \`float\`, an \`int\`, a \`bool\` or a colour is one, a \`vec3\` that is no
  colour is three, and it can read up to four pictures (\`uniform sampler2D map;\`, \`texture(map, s.uv)\`). A second takes the place of
  the bumps of what wears it.

## Over the whole screen

${block(SHADER_SAMPLES.picture)}

- \`uv\` goes from 0 to 1, from the bottom left. \`scene(uv)\` is what was drawn there, as light before it is graded, \`depth(uv)\` how many
  metres away it is, and \`resolution\` the size of the picture. It changes the game's screens too, unless one says \`under: false\`, and the HUD
  where the game has the engine draw it; what the page draws is over it.
- It is there while the thing that has it is shown. Each has \`amount\` from 0 to 1 as well, to bring it in and out. Put it on an
  entity with nothing else: \`"noir": { "name": "Old film", "components": { "oldFilm": {} } }\`. It can read up to four pictures.

## The sky

${block(SHADER_SAMPLES.sky)}

- \`direction\` is where somebody looks, one long, with \`y\` up. \`sun\` is the way to the sun. It takes the place of the sky the world has and of
  its clouds; the light still comes from the world's own settings (\`hour\`, \`sun\`), so set those to go with it.

## Settings

\`uniform <type> <name>; // <what it starts as>, <least> to <most>: <what it is for>\`, each alone on its line. A colour is a
\`vec3\` that starts as \`#rrggbb\`. The first \`//\` lines of the file are its name and what it does, as the editor shows them.

## There without being written

\`time\` in seconds, \`PI\`, \`random(vec2 or vec3)\`, \`noise(vec2 or vec3)\`, \`clouds(vec3)\` (five sizes of noise), \`turned(vec2, angle)\`,
\`luma(vec3)\`, \`toSrgb(vec3)\`, \`fromSrgb(vec3)\`, and all of GLSL's own. Other functions, constants and structs are yours to write.

Keep loops short and bounded: this runs for every point of every frame, on a phone as well.
`;
