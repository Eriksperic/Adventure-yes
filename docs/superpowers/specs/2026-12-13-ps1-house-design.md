# PS1 House: Design

Status: built 2026-12-21. Plan: `docs/superpowers/plans/2026-12-21-ps1-house.md`.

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
- Played on an Android phone with a Bluetooth game controller (NVIDIA SHIELD controller as the reference device).
- Developed and reviewed from a phone.

## Non-goals

- No combat, enemies, death, or fail states.
- No inventory puzzles or locked-door key hunts.
- No music. Audio is only appliance hum, fan noise, water, and ambient room tone.
- No final answer to who the player is. The game never confirms it.
- No iPhone support for now.
- No native app or APK install. The game runs in the browser.

## Anti-goals

- Must not feel like a horror game. No jump scares, no chase, no screaming.
  The feeling is loneliness and warmth gone slightly wrong.
- Must not explain itself. If a clue needs a paragraph, it's too blunt.

## Constraints

- Runs in Android Chrome from a static page (`game/index.html`), with no build step.
- Three.js vendored in `game/vendor`, so the game makes no third-party requests and cannot break if a CDN does.
- Input is a Bluetooth gamepad through the browser Gamepad API:
  - Left stick: move
  - Right stick: look
  - A: interact
  - B: close journal or back out of a close-up
  - Start: pause and open journal
- Touch fallback: if no gamepad is connected, on-screen controls appear. A virtual stick on the lower left moves the player. Dragging on the right half looks around. An on-screen button in the lower right interacts, and another opens the journal. A connected controller always takes priority over touch.
- Mouse and keyboard may work on desktop as a secondary path, but are not the target.
- Pointer lock is not used. It does not exist on phones.
- Audio starts only after the first button press, because mobile browsers block audio until a user gesture.
- Target: 60 fps on a mid-range Android phone, at a low internal render resolution.

## Development workflow

- Work happens in cloud sessions driven from the Claude app on the phone. Changes are committed and pushed to `claude/friendly-cannon-qi47zz`.
- Review happens on the phone through a GitHub Pages preview of `game/` from that branch. The repository owner has to enable Pages in the repo settings before the preview works.
- Automated checks run in a headless browser, and the controller can be simulated in code.
- Feel and comfort (stick dead zones, camera speed, fog density) can only be judged with the real controller on the real phone.

## Approaches

1. **Three.js single page (chosen).** Runs in Android Chrome with no install, can be previewed on a phone from a URL, and is easy to iterate on from a phone-driven session. The PS1 look comes from a low-resolution render target, nearest-neighbour upscaling, vertex snapping in the shader, fog, and dithering.
2. Three.js with Vite. Same result, more setup than a game this size needs, and an extra build step to check from a phone.
3. Godot 4 with an Android export. Rejected. The Godot editor doesn't run on Android, so development from a phone wouldn't work. It also needs a build step and an APK install on the phone.

## The house (my proposal)

Six connected spaces. Walking in a loop is possible, but the hallway runs
slightly longer than it should, and one doorway returns you to a room you've
just left.

- **Hallway.** Repeated wallpaper with small differences. Photos on the wall, most with the faces scratched out.
- **Kitchen.** A faucet over the sink that runs. Turning it off makes the house go quiet for a moment. The fridge hums and its door opens to a shelf of notes.
- **Living room.** A ceiling fan, a TV showing static, a couch with two dents.
- **Bathroom.** An exhaust fan. The mirror moves exactly with you, but whoever is in it has no face.
- **Bedroom.** Two beds, one made, one not. A calendar stuck on a single date.
- **Stairwell.** Leads up to a room that is only the hallway again, with the lights changed.

## Interaction

- A reticle at screen centre. Objects within reach glow softly and show an on-screen prompt.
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
- Starts on the first button press.

## What's left to the builder

- Exact room layout and dimensions.
- Shader details for vertex snapping and dithering.
- Wording of the journal lines.
- Which fragment sits in which room.
- Stick dead zones and camera speed defaults.

## Decided while building

- **The ending:** once 12 fragments are noticed, evening falls. Upstairs at night you can lie down in the unmade bed. You wake on the couch again with your journal kept and small things changed.
- **An extra room:** behind the bedroom closet is the living room with nothing in it.
- **The other kitchen** (`old`): a white door in the empty living room leads to a kitchen rebuilt from a 3D scan. The scan was only a blueprint: every shape and texture is made by hand, and the scan itself is not in the repo. Behind it are the dim corridor and the lit cloakroom from the same scan; the pine front door there is the way in. The portraits in the corridor are empty on purpose. `?room=old` starts there directly.
- **Highlight:** objects in reach glow softly instead of getting a dithered outline, which was hard to read at 240 lines.
- **Upstairs, the player's eyes are lower.** The game never mentions it directly.
- **Quiet rooms:** the hall, the stairs and the night upstairs have no hum of their own, and lamps are silent. (The first version had a tone everywhere.)
- **Hums are not waveforms.** They are rows of slightly uneven knocks ringing a body (`machine()` in `dsp.js`), because a repeated waveform sounds like a synth.
- **When everything that hums is off,** something is still humming.
