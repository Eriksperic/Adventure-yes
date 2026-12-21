// Fake pads, windows and elements for the input tests. (No tests in here.)
export const fakePad = ({ axes = [0, 0, 0, 0], pressed = [], buttons = 17, mapping = 'standard', id = 'NVIDIA Corporation NVIDIA Controller v01.04', index = 0, connected = true, ...rest } = {}) => ({
  id, index, connected, mapping, timestamp: 1, axes: [...axes],
  buttons: Array.from({ length: buttons }, (_, i) => ({ pressed: pressed.includes(i), touched: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })),
  ...rest,
});

export const setButtons = (pad, ...pressed) => pad.buttons.forEach((b, i) => { b.pressed = pressed.includes(i); b.value = b.pressed ? 1 : 0; });

/** An event with the fields the input code reads. */
export const ev = (type, fields = {}) => Object.assign(new Event(type, { cancelable: true }), fields);

export const touch = (identifier, clientX, clientY) => ({ identifier, clientX, clientY });

/** Just enough window for Input under node: event targets, a pad list and a size. */
export function fakeWindow({ touchPoints = 0, coarse = touchPoints > 0, width = 900, height = 400 } = {}) {
  const win = new EventTarget();
  win.document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  win.pads = [null, null, null, null];
  win.navigator = { maxTouchPoints: touchPoints, getGamepads: () => win.pads, vibrations: [], vibrate(ms) { this.vibrations.push(ms); return true; }, userActivation: { hasBeenActive: true } };
  win.matchMedia = (q) => ({ matches: coarse && /coarse/.test(q) });
  win.now = 0;
  win.performance = { now: () => win.now };
  win.innerWidth = width; win.innerHeight = height;
  return win;
}
export const fakeSurface = (win) => Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0, width: win.innerWidth, height: win.innerHeight }) });
