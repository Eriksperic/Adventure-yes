# PS1 House: Design (DRAFT)

Status: draft, awaiting approval. Nothing here is built yet.

## Intent

A first-person walk through a 1995 house that feels like a dream. The player
tries to work out who they are and what the house is really about, and never
fully does. Nothing is stated outright. Fragments come from small objects: a
faucet left running, a fridge door covered in notes, a calendar stuck on one date.

## Goals

- The player forms their own reading of who they are and what the house means.
- Every clue is found through a physical object in the house, not through text dumps.
- The look and sound feel like a half-remembered PS1 game and a half-remembered home.
- Ends on a quiet moment, not a reveal. The house stays unresolved.

## Non-goals

- No combat, enemies, death, or fail states.
- No inventory puzzles or locked-door key hunts.
- No music. Audio is only appliance hum, fan noise, water, and ambient room tone.
- No final answer to who the player is. The game never confirms it.

## Anti-goals

- Must not feel like a horror game. No jump scares, no chase, no screaming.
  The feeling is loneliness and warmth gone slightly wrong.
- Must not explain itself. If a clue needs a paragraph, it's too blunt.

## Constraints

- Runs in a modern browser from `game/index.html`, with no build step.
- Three.js loaded from a CDN import map.
- Keyboard and mouse: WASD to move, mouse look after clicking to capture
  the pointer, E to interact, Esc to release the pointer.
- Open: whether the game must also play on a phone with a Bluetooth controller.
  That would need gamepad input and a touch-free camera path. See Open questions.
- Target: 60 fps on an ordinary laptop, at a low internal render resolution.

## Approaches

1. **Three.js single page (chosen, my call).** Fast to iterate and runs
   straight from the repo. The PS1 look comes from a low-resolution render
   target, nearest-neighbour upscaling, vertex snapping in the shader, fog, and dithering.
2. Three.js with Vite. Same result, more setup than a game this size needs.
3. Godot 4 export to web. Built-in editor and scene system, and it can export
   for Android. It needs the Godot editor or a headless binary to build, and the
   project files are a larger, less readable diff than a few JS modules.

## The house (my proposal)

Six connected spaces. Walking in a loop is possible, but the hallway runs
slightly longer than it should, and one doorway returns you to a room you've
just left.

- **Hallway.** Repeated wallpaper with small differences. Photos on the wall, most with the faces scratched out.
- **Kitchen.** A faucet over the sink that runs. Turning it off makes the house go quiet for a moment. The fridge hums and its door opens to a shelf of notes.
- **Living room.** A ceiling fan, a TV showing static, a couch with two dents.
- **Bathroom.** An exhaust fan. The mirror lags a fraction behind your movement.
- **Bedroom.** Two beds, one made, one not. A calendar stuck on a single date.
- **Stairwell.** Leads up to a room that is only the hallway again, with the lights changed.

## Interaction

- Raycast from screen centre. Interactable objects get a dithered outline and a prompt.
- Interactions: faucet on/off, fridge door, drawer, light switch, fan switch, photo (pick up and turn over), calendar, TV.
- Each interaction plays a short, quiet sound and may add a line of handwritten-style text to a journal the player can reopen.

## The mystery (decided)

The player is never told who they are. The house holds fragments: photos,
notes, a made bed, a calendar date. Each fragment supports more than one
reading, and the player assembles their own. There is no final reveal. The
ending is a quiet moment in the house that the game does not resolve, and the
player can keep returning to it. A deeper layer can be added later.

## Audio

- Web Audio API. Oscillators and filtered noise, no samples.
- Positional hum from each appliance, which gets louder as you approach it.
- Fan, water, and room tone. No melody, no rhythm, no music at all.

## What's left to the builder

- Exact room layout and dimensions.
- Shader details for vertex snapping and dithering.
- Wording of the journal lines.
- Which fragment sits in which room.

## Open questions

- **Phone with a Bluetooth controller.** Does the game need to run on Android
  or iOS with a controller such as the NVIDIA SHIELD controller? If yes, the
  input layer needs gamepad support, and the browser build can use the
  Gamepad API. Android Chrome supports paired controllers. iOS support for
  generic Bluetooth controllers is limited, so it may not work there.
