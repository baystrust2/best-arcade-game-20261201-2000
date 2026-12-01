// VOLT VAULT — input.js
// One job: keyboard + mouse state. The game reads this, never the DOM
// events directly, so controls answer in the same frame they are pressed.

export function makeInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered: consumed once by the game
  let mouse = { x: 0, y: 0, down: false, clicked: false };
  let anyKey = false;

  // Normalise every key to lowercase: 'Enter' -> 'enter',
  // 'ArrowLeft' -> 'arrowleft', ' ' -> 'space'.
  const keyName = (e) => {
    const k = e.key.toLowerCase();
    return k === ' ' ? 'space' : k;
  };

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) || k === 'space') {
      e.preventDefault();
    }
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    anyKey = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  window.addEventListener('blur', () => keys.clear());

  // Mouse position in arena coordinates (canvas is letterboxed, so map it).
  function toArena(e) {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / 1280, r.height / 800);
    const ox = (r.width - 1280 * scale) / 2;
    const oy = (r.height - 800 * scale) / 2;
    return {
      x: ((e.clientX - r.left - ox) / scale - (1280 - 960) / 2),
      y: ((e.clientY - r.top - oy) / scale - (800 - 600) / 2),
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = toArena(e);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toArena(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  return {
    keys,
    mouse,
    // Held movement vector, normalised: WASD or arrows.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    // True once for the frame the key went down; the game consumes it.
    wasPressed(k) {
      return pressed.has(k);
    },
    dashPressed() {
      return pressed.has('space') || pressed.has('shift') || mouse.clicked;
    },
    confirmPressed() {
      return pressed.has('enter') || pressed.has('space') || mouse.clicked;
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
      anyKey = false;
    },
  };
}
