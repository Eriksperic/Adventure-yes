# The House: notes for a new session

A finished first-person browser game in the style of a PlayStation 1 game. README.md has the controls, the commands and the main files. The reasons behind the design are in `docs/superpowers/specs/2026-12-13-ps1-house-design.md`, above all its last section, "Decided while building". The plan next to it is history: where it and the code disagree, the code is right.

## Status

- Finished for now (December 2026). Nothing is half done, and new features wait until the owner asks.
- GitHub Pages serves the default branch, `claude/friendly-cannon-qi47zz`, so **a push there goes live**. The other `claude/house-*` branches are old and already merged.
- The owner develops from an Android phone and plays with a Bluetooth controller. They judge feel on the phone, so explain changes in plain words and say what to look at.

## This repository is public

The current house (`?room=old…` in the code) is modelled on private reference material. Never commit:

- scans, photos, or textures or screenshots made from them
- addresses, place names, or map images
- faces, readable papers, or brand names seen in the reference material
- links to or names of private files and documents

Every shape and texture in the game is made by hand in code, and stays that way. The pictures in the frames are deliberately anonymous. The same rules cover commit messages, comments and pull requests.

A second, private game set in the same house is made elsewhere. Its material does not belong here.

## Decided by the owner

- No music, only things that hum. Hums must not sound like synth tones, and not every room should hum.
- The game never explains who you are.
- You start in the living room. Only the newer house is part of the game; the first one is kept behind `?house=first`.
- Vertex jitter stays at 1 by default and can be changed in the settings.
- It must work with a controller in Android Chrome, with touch as the fallback.

## Before pushing

Run `npm test`, `node tools/playtest.mjs` and `node tools/ui-check.mjs`. Run `node tools/audio-check.mjs` too if sound changed. The browser checks need Playwright and take several minutes. After pushing, open the live page and check that it has the change.

One unit test, "update() does not allocate", counts memory and now and then fails on a single prop without any change to the code (2 of the last 8 runs or so). Run it again: a real problem fails every time.

## Where things are

- `game/js/house/layout.js` is the source of truth for every position: metres, +X east, +Z south, +Y up. "North" is north on the plan, not on a compass.
- The ids of the current house start with `old`, because it began as "the other kitchen". Its rooms are `old`, `old_living`, `old_bath`, `old_bedroom`, `old_small` and `old_cellar`.
- Its objects are in `game/js/props/old.js` and `home.js`, their surfaces in `game/js/ps1/art-old.js` and `art-home.js`. The garden is in `game/js/house/outside.js` and `outbuildings.js`.
- `game/dev/*.html` shows one prop, room, texture, screen or sound at a time.

## Easy to get wrong

- Vertex jitter moves every corner a little. Flat things lying on the floor need the rug treatment (a polygon offset) or the floor shows through them, and walls must run behind the trim by `TUCK` or gaps open. Look at new geometry with jitter at 4 as well.
- Seen from outside, the house is a separate model from the rooms. A changed window or door has to be changed in both.

## Known leftovers

- The bathroom door has a round knob; it should be a brass lever.
- The smaller bedroom is invented, and its far end reaches further than the outside of the house does.
- The dining room and the larger bedroom come from photos only, so sizes there are estimates.
