// Keyboard layout, by physical key so that WASD is in the same place on every keyboard.

/** code -> [action or null, walk x, walk y, look x, look y] */
export const KEYS = {
  KeyW: ['up', 0, 1, 0, 0], KeyS: ['down', 0, -1, 0, 0], KeyA: ['left', -1, 0, 0, 0], KeyD: ['right', 1, 0, 0, 0],
  ArrowUp: ['up', 0, 0, 0, 1], ArrowDown: ['down', 0, 0, 0, -1], ArrowLeft: ['left', 0, 0, -1, 0], ArrowRight: ['right', 0, 0, 1, 0],
  KeyE: ['interact', 0, 0, 0, 0], Enter: ['interact', 0, 0, 0, 0], NumpadEnter: ['interact', 0, 0, 0, 0], Space: ['interact', 0, 0, 0, 0],
  KeyB: ['back', 0, 0, 0, 0], Escape: ['back', 0, 0, 0, 0], Backspace: ['back', 0, 0, 0, 0],
  KeyJ: ['journal', 0, 0, 0, 0], Tab: ['journal', 0, 0, 0, 0],
};

export class Keys {
  constructor() { this.down = new Set(); this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; }

  /** @returns {boolean} whether any held key still means `action` */
  holds(action) { for (const c of this.down) if (KEYS[c][0] === action) return true; return false; }

  set(code, on) { if (on) this.down.add(code); else this.down.delete(code); this._sum(); }
  clear() { this.down.clear(); this._sum(); }

  _sum() {
    let mx = 0, my = 0, lx = 0, ly = 0;
    for (const c of this.down) { const k = KEYS[c]; mx += k[1]; my += k[2]; lx += k[3]; ly += k[4]; }
    const m = Math.hypot(mx, my) || 1;
    this.move.x = mx / m; this.move.y = my / m;
    this.look.x = Math.sign(lx); this.look.y = Math.sign(ly);
  }
}
