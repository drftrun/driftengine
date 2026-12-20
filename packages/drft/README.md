# @driftengine/drft

The `.drft` container: read and write a baked scene. Declares no runtime dependency.

**Cost: 17.8 KB gzipped.** Measured by `scripts/size-gate.test.mjs`, which fails if it drifts more than
3% — the number is a fact about the build rather than a claim in a document.

`writeDrft({ ..., pack: packChunk })` carries quantised meshes, shapes and clips packed, about a third of the
bytes, and both readers give back exactly the plain ones. `decodeMeshopt` and `encodeMeshopt` are what it
packs with, the streams `EXT_meshopt_compression` carries in a glTF, with no WebAssembly in either.

Part of [DriftEngine](../../README.md). See [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md)
for how the packages divide, and why some features are compiled into core on demand instead.
