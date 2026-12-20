# @driftengine/audio

Layered stems that go round between two places of their song and say where in it they are, sounds
that can be stopped, faded and asked how loud they are now, synthesis, rhythm and kick detection,
distance and stereo placement, HRTF-panned sources, reverb zones a **source** can be inside as well
as the listener, and first-order ambisonic soundfields decoded through six virtual speakers.

**Cost: 10.4 KB gzipped on top of core.** Measured by `scripts/size-gate.test.mjs`, which fails if it drifts more than
3% — the number is a fact about the build rather than a claim in a document.

Part of [DriftEngine](../../README.md). See [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md)
for how the packages divide, and why some features are compiled into core on demand instead.
