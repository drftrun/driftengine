# The packages

Every package is published to npm under `@driftengine/`. A release publishes only the packages that
changed, so they do not carry the same version, and one asked for at another's number may not be
there: add each by its name alone, `npm install @driftengine/audio`, and npm takes its newest.
`@driftengine/core` is the one every game needs.
Generated from the packages' own manifests.

- `@driftengine/ai`: Provider-neutral intelligence sessions, typed tools and context, and an agent loop that does not wait.
- `@driftengine/animation`: Skeletons, clips, poses and the graphs over them: sampling as a pure function of a caller-supplied time.
- `@driftengine/animator`: DriftAnimator: a person’s movement from a few poses, done the way recorded people do it, with every joint looked after.
- `@driftengine/assets`: Model readers and the streaming loader for the .drft container.
- `@driftengine/audio`: Layered stems, synthesis, rhythm analysis and positional placement.
- `@driftengine/capture`: A video to a playable scene, on the player's device: the models it runs and the stages that use them.
- `@driftengine/chemistry`: Thermochemistry of bulk matter: elements, species, substances and what they turn into.
- `@driftengine/cli`: The driftengine command: bake and compare models, photograph and measure a running game, make movement, light and sound, and pack it for players.
- `@driftengine/core`: The runtime of DriftEngine, a WebGPU game engine with a WebGL2 fallback: renderer, loop, input, cameras, scene graph and physics.
- `@driftengine/create`: Starts a DriftEngine game: a Vite and TypeScript project, its instructions for a coding agent, and the engine's skill.
- `@driftengine/drft`: The .drft container: a streaming format for baked 3D scenes.
- `@driftengine/editor`: The DriftEngine editor on your own computer: `npx @driftengine/editor@latest <folder>` opens it in any browser on a folder of games. And the model of a scene editor beside it: a tree, an inspector, play-in-editor.
- `@driftengine/entities`: Entities with generational identity, component storage, systems and scenes.
- `@driftengine/game`: A game as files, and the player that runs them: scenes, components, rules, scripts and timelines.
- `@driftengine/hair`: Hair drawn hair by hair with WebGPU: grown out of locks, swinging, shaded by itself, fewer and thicker as it is farther.
- `@driftengine/light`: The light of a DriftEngine level baked with no other program: laid out, path traced, cleaned and made into pages.
- `@driftengine/mcp`: A local MCP server for a coding agent working on a DriftEngine game: the manual and the API of the installed version, and the game itself to look at, play and measure.
- `@driftengine/media`: Clip encoding and frame delivery for recording what the engine draws.
- `@driftengine/native-host`: The engine on a native window and a native WebGPU device, with no browser between them.
- `@driftengine/nav`: A navigation mesh: geometry to walkable convex polygons, and a straight line across them.
- `@driftengine/network`: A transport seam, rewind and replay, lockstep and an authoritative host, on the fixed-step loop.
- `@driftengine/package`: Builds an installable application from a game built on the engine.
- `@driftengine/physics`: Collision shapes, spatial queries and swept kinematic collision.
- `@driftengine/script`: The drift/* capability bindings: what this engine provides to DriftScript, and the only place the two are coupled.
- `@driftengine/splats`: Gaussian splat captures: readers, an off-frame sort, and a pass that composes into the scene.
- `@driftengine/terrain`: Heightfields: a query that answers the surface that is drawn, and patches that meet without cracks.
- `@driftengine/texture`: DriftTexture: a texture as a compiled, sampled field rather than an image.
- `@driftengine/tools`: The editor panels a shipped game can carry, and the command stack that makes their edits undoable.
- `@driftengine/ui2d`: The 2D layer: batched sprites, sheets, tilemaps, and a retained interface tree over them.
- `@driftengine/xr`: WebXR sessions, stereo views, controller input and hand joints, over both backends.
