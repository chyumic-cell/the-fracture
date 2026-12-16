# The Fracture: itch.io build

This branch holds only the files for the itch.io upload of The Fracture (141 files). The full game, with everything, is on the `main` branch.

- **Left out:** the unit voice lines (`assets/audio`, 9,612 small files). itch.io accepts at most 1,000 files in an HTML game. Without them units are silent when selected or ordered; sound effects, music, campaign narration and everything else are unchanged.
- **To upload:** itch.io needs `index.html` at the top of the zip. GitHub's "Download ZIP" wraps everything in one folder, so unzip it and zip the *contents* of that folder. Or, on the computer with the game, run `node tools/build-itch.cjs`, which writes a ready zip to `dist/the-fracture-itch.zip`.
- On itch.io: Kind of project → HTML, upload the zip, tick "This file will be played in the browser".
