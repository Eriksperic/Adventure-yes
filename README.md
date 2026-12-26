# The House

A first-person walk through a house you may or may not remember, in the style of a PlayStation 1 game. Nothing chases you. There is no music, only the things that hum.

**Play:** https://eriksperic.github.io/Adventure-yes/ (Android Chrome in landscape, best with a controller and headphones)

| | Controller | Touch | Keyboard |
|---|---|---|---|
| Walk | Left stick | Left thumb | WASD |
| Look | Right stick | Drag on the right | Arrows or mouse drag |
| Use | A | Hand button | E |
| Back | B | On-screen button | Esc |
| Journal and settings | Start | Notebook button | J |

In Chrome, "Add to Home screen" gives you a full-screen version.

## Working on it

Plain ES modules, no build step. three.js is vendored in `game/vendor`.

```
npm ci                        # three.js for the node tests
npm run serve                 # http://127.0.0.1:8080/game/  (add ?debug for window.game, ?room=old to start in that room, ?house=first for the house the game began with)
npm test                      # unit tests
node tools/playtest.mjs       # plays the whole game headlessly (--only name, --shots)
node tools/ui-check.mjs       # controller, touch and keyboard through every screen
node tools/audio-check.mjs    # renders and measures every sound (slow; --fast)
```

- `game/js/house/layout.js`: the floor plan, furniture, lights and doors
- `game/js/story/fragments.js`: every line of text, and the rules for writing more
- `game/js/story/interactions.js`: what happens when you touch things
- `game/js/audio/placement.js`: how loud everything is
- `game/dev/`: pages for looking at one prop, room, texture, screen or sound at a time
- `CLAUDE.md`: status, decisions and pitfalls, for picking the work up again
- `docs/superpowers/`: design and plan

Third-party: three.js (MIT), DotGothic16 and a face derived from Nanum Pen Script (OFL). Licences sit next to the files.
