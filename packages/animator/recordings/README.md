# `karate.people`

Recorded movements of people: 207,501 frames at thirty a second in 3,368 unbroken stretches, 115 minutes.

They are from _Optical motion capture dataset of selected techniques in beginner and advanced Kyokushin karate athletes_ by
Agnieszka Szczęsna, Monika Błaszczyszyn and Magdalena Pawlyta (2021), [figshare 4981073](https://doi.org/10.6084/m9.figshare.c.4981073),
which its authors released under **CC0 1.0**. What is here was worked out from the recorded markers and is under CC0 1.0 as well. The
Apache licence of the package is for its code and says nothing about this file.

Nobody is named in it. Each frame is how a person's twenty segments lay and where their hips were, and nothing else.

Written by `tools/motion-recordings/pack.py`, which says the form, and packed with gzip. `openRecordings` reads it.
