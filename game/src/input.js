// Keyboard and pointer state for the Maw. Movement is read as two axes every frame
// (never as events), so a held key answers in the same frame it is pressed; the
// one-shot actions (pulse, confirm) are latched until the world consumes them.

const MOVE_KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export function createInput() {
  const held = { left: false, right: false, up: false, down: false };
  const input = {
    pointer: { down: false, x: 0, y: 0 },
    pulseQueued: false,
    confirmQueued: false,
    axes() {
      return {
        x: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        y: (held.down ? 1 : 0) - (held.up ? 1 : 0),
      };
    },
    takePulse() {
      const was = input.pulseQueued;
      input.pulseQueued = false;
      return was;
    },
    takeConfirm() {
      const was = input.confirmQueued;
      input.confirmQueued = false;
      return was;
    },
  };

  window.addEventListener('keydown', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) {
      held[move] = true;
      event.preventDefault();
    } else if (event.code === 'Space') {
      input.pulseQueued = true;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      input.confirmQueued = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    const move = MOVE_KEYS[event.code];
    if (move) held[move] = false;
  });
  window.addEventListener('blur', () => {
    held.left = held.right = held.up = held.down = false;
  });
  return input;
}

/** Pointer steering: while the pointer is down the Maw swims toward it, and a click fires the pulse. */
export function bindPointer(input, canvas, toField) {
  const set = (event) => {
    const p = toField(event.clientX, event.clientY);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
  };
  canvas.addEventListener('pointerdown', (event) => {
    input.pointer.down = true;
    set(event);
    input.pulseQueued = true;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (input.pointer.down) set(event);
  });
  const release = () => { input.pointer.down = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
}
