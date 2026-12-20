# The recordings DriftAnimator reads

`pack.py` writes `packages/animator/recordings/karate.people` from the joints worked out of the recorded markers: every stretch that is
unbroken, at thirty frames a second, each joint as how its segment lies. The form is in the script.

The markers are the 2021 Kyokushin dataset on figshare (4981073, CC0). Working joints out of markers was done once, outside this
repository, on one body: frames where a joint's centre strays from its neighbour by more than a twenty-fifth of the bone were left out,
and so were stretches under twelve frames.

```sh
python3 tools/motion-recordings/pack.py moments.npz karate.raw 0
gzip -9 -n -c karate.raw > packages/animator/recordings/karate.people
```

Only recordings anybody may give away belong here. A set whose terms restrict selling or passing on the data cannot be shipped under
a licence that allows both, however free it is to use.
