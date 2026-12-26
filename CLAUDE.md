# The House: notes for a new session

A first-person browser game in the style of a PlayStation 1 game. README.md has the controls, the commands and the main files. The reasons behind the design are in `docs/superpowers/specs/2026-12-13-ps1-house-design.md`, above all its last section, "Decided while building". The plan next to it is history: where it and the code disagree, the code is right.

## Status

- Live, playable and still being developed. No work is half done (26 December 2026). Suggest things freely, but build a new feature only when the owner has said yes.
- **The current house has no ending.** You wake on the sofa and explore. The ending described in the design document (12 fragments, evening, lying down in a bed) belongs to the first house.
- The front door, the porch door and the green cellar door are locked. What they are for is undecided.
- The current house has its own journal, with fewer notes than the first house had. `game/js/story/fragments.js` holds both, with the rules for writing more at the top.
- The repository was renamed to `BB-0.2` (December 2026). The game is at https://eriksperic.github.io/BB-0.2/ and its title is still "The House". See "Renaming" below.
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

## Ideas suggested, none chosen or built

The owner has begun to sense a direction for the game but has not described it yet. Ask about it before choosing from these:

1. A light in one window on the title screen, in a different room each time you come back
2. The locked front door as the goal: finding the key, or deciding not to leave
3. The cellar changes the house: one small thing is different each time you come back up
4. An ending in the big bed: you lie down, and wake on the sofa again
5. Going out into the moonlit garden, much of which already exists
6. Night sounds: wind in the trees, the house creaking, the fire ticking
7. Vertex jitter that grows when something is wrong

## Renaming

- **The game's title, "The House",** is in `index.html`, `game/index.html`, `game/manifest.webmanifest`, `game/js/ui/screens.js` (twice) and `README.md`. The title screen has its own pixel font, so check that a new title fits on a phone.
- **The repository's name** can only be changed by the owner, in GitHub under Settings, General. Pages then moves to a new address and the old one stops working. Afterwards update the Play link in `README.md`, the name in `package.json` and `package-lock.json`, and this file. Keep the name discreet: it must not point to where the real house is.
- **Leave the save names alone** (`the-house/home`, `the-house/save`, `the-house.settings`). Players never see them, and changing them erases journals and settings. They belong to the web address before the first slash, so they survive a new repository name.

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

- The bathroom door has a round knob; it should be a brass lever. All the older doors share one handle.
- The tall floor lamp in the dining room is made up: a thin black stem and a pale shade. The owner meant to send a picture of the real one, but it never arrived.
- Nothing has been measured on the owner's phone. The living room, dining room and title screen draw the most, so ask about those if something stutters.
- The smaller bedroom is invented, and its far end reaches further than the outside of the house does.
- The dining room and the larger bedroom come from photos only, so sizes there are estimates. The owner plans to scan the whole house again, which will settle them.
