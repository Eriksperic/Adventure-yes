// Small DOM pieces shared by the screens.
import { sprite } from './pixelart.js';

/** el('div.name.other', { attributes }, ...children) */
export function el(spec, attrs = {}, ...children) {
  const [tag, ...classes] = spec.split('.'), e = document.createElement(tag || 'div');
  if (classes.length) e.className = classes.join(' ');
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) e.setAttribute(k, v);
  e.append(...children.filter((c) => c !== null && c !== undefined));
  return e;
}

const FACE = { interact: ['A', 'E'], back: ['B', 'Esc'], journal: ['Start', 'J'] };
/** The button to press, drawn for the controller, the keyboard or a finger. CSS shows the one that fits the device in use. */
export function glyph(action) {
  const [pad, key] = FACE[action];
  const p = el(`span.glyph-pad${pad.length > 1 ? '.is-wide' : ''}`, {}, pad), k = el('span.glyph-key', {}, key), t = el('span.glyph-touch');
  if (pad.length === 1) p.style.backgroundImage = sprite('pad');
  t.style.backgroundImage = sprite(action === 'interact' ? 'hand' : 'book');
  return el('span.glyph', { 'aria-hidden': 'true' }, p, k, action === 'back' ? null : t);
}

/** Something that can be chosen with a finger or a mouse. Focus for pads and keys is drawn by the screen itself. */
export function choice(spec, onTap, ...children) {
  const b = el(spec.replace(/^/, 'button.choice.'), { type: 'button', tabindex: '-1' }, ...children);
  b.addEventListener('click', onTap);
  return b;
}
export const focusOn = (items, index) => items.forEach((e, i) => { e.classList.toggle('is-focus', i === index); if (i === index) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); });

/** Shows a small arrow on `frame` while `scroller` has more below or above. @returns {() => void} call it when the contents change */
export function scrollCue(frame, scroller) {
  const mark = () => {
    const max = scroller.scrollHeight - scroller.clientHeight;
    frame.classList.toggle('has-more', scroller.scrollTop < max - 4); frame.classList.toggle('has-less', scroller.scrollTop > 4);
  };
  frame.classList.add('scrolls'); scroller.addEventListener('scroll', mark, { passive: true });
  return mark;
}
