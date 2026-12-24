# British accent coach

Practise a modern southern British accent, on a phone or laptop, with or without internet. No account and no subscription.

Listen to a British voice, say the word back, and the app measures your recording on your own device. Recordings never leave it.

**Open it:** https://otimileyin.github.io/british-accent-coach/ (then choose Install app or Add to Home Screen, and it works offline)

## What it does

- 12 lessons, 33 words and 60 sentences, spoken by two British voices in southern British pronunciation.
- Records you and plays your voice next to the British one.
- Draws the tune of your sentence over the British voice's.
- Scores two sounds: the crisp T, and the long ah of bath (after you say four set-up words).

## Status

Early version. The two scores were tested on 16 computer voices (8 British, 8 American), not on real people: fewer than 1 verdict in 20 was wrong, and it says so when it cannot tell. Checks for the silent R, the short O and the gliding oh were tried and left out because they were not accurate enough. The offline mode is tested in Chrome on every release.

## How it is built

`tools/gen.mjs` makes the recordings with the open Kokoro voice model on GitHub Actions. `app/coach.js` holds the sound measurements. `tools/accuracy.js` measures the checks, and `tools/e2e.js` tests the app with the network cut.
