# @driftengine/media

Clip encoding and frame delivery, and the frames of a film: `FilmFrames` runs a game's own loop picture after picture at
any rate, however long each one takes. Carries the `mp4-muxer` dependency so core does not.

A running page is filmed from outside by `scripts/film.mjs`, picture by picture and with its sound, without the page knowing:

```sh
node node_modules/@driftengine/media/scripts/film.mjs http://localhost:5173/ --seconds=10 --fps=60 --size=1920x1080 --out=film.mp4
```

**Not size-gated, and this once claim it was.** There is no media fixture, so no floor moves when
this package does. The encoder it carries — `mp4-muxer`, behind a dynamic import — is only fetched by
a consumer that records a clip, which is the whole reason it lives here rather than in core.

A claim to be measured is worth less than no claim when nothing measures it: a reader trusts the
number precisely because the sentence says something checks it. `scripts/packages.test.mjs` now
refuses that sentence in a package with no fixture.

Part of [DriftEngine](../../README.md). See [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md)
for how the packages divide, and why some features are compiled into core on demand instead.
