// Keyboard input for EMBERFALL VALE: held keys for movement, edge-triggered
// presses for one-shot actions. The game also reads mouse clicks on the HUD
// buttons (build menu, eat) through window events the main loop polls.
export const ACTION = {
  UP: 'up', DOWN: 'down', LEFT: 'left', RIGHT: 'right',
  INTERACT: 'interact', ATTACK: 'attack', BUILD: 'build', MAP: 'map',
  PAUSE: 'pause', CONFIRM: 'confirm', SPRINT: 'sprint', USE: 'use',
  SLOT_1: 'slot1', SLOT_2: 'slot2', SLOT_3: 'slot3', SLOT_4: 'slot4',
  SLOT_5: 'slot5', SLOT_6: 'slot6', SLOT_7: 'slot7', SLOT_8: 'slot8',
  RECIPE_1: 'recipe1', RECIPE_2: 'recipe2', RECIPE_3: 'recipe3', RECIPE_4: 'recipe4',
};

const KEY_TO_ACTION = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyE: 'interact', Space: 'attack', KeyQ: 'build', KeyB: 'build',
  KeyM: 'map', KeyP: 'pause', Escape: 'pause', Enter: 'confirm',
  ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyF: 'use',
  Digit1: 'slot1', Digit2: 'slot2', Digit3: 'slot3', Digit4: 'slot4',
  Digit5: 'slot5', Digit6: 'slot6', Digit7: 'slot7', Digit8: 'slot8',
};

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false };

  function onKeyDown(event) {
    const action = KEY_TO_ACTION[event.code];
    if (!action) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  }
  function onKeyUp(event) {
    const action = KEY_TO_ACTION[event.code];
    if (action) held.delete(action);
  }
  function onMouseMove(event) { mouse.x = event.clientX; mouse.y = event.clientY; }
  function onMouseDown(event) { mouse.x = event.clientX; mouse.y = event.clientY; mouse.clicked = true; }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);

  return {
    isHeld(action) { return held.has(action); },
    /**
     * Edge-triggered presses: true once per physical press. Consuming on read
     * matters because one frame can run several fixed world steps — without
     * this, a single Q would open and close the build menu in the same frame.
     */
    wasPressed(action) {
      if (!pressed.has(action)) return false;
      pressed.delete(action);
      return true;
    },
    /** Movement vector from held keys, normalised. */
    moveVector() {
      let x = 0; let y = 0;
      if (held.has('left')) x -= 1;
      if (held.has('right')) x += 1;
      if (held.has('up')) y -= 1;
      if (held.has('down')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    consumeMouseClick() {
      const c = mouse.clicked; mouse.clicked = false; return c ? { x: mouse.x, y: mouse.y } : null;
    },
    mousePosition() { return { x: mouse.x, y: mouse.y }; },
    /** Call at the end of each frame: pressed edges live for one frame only. */
    endFrame() { pressed.clear(); },
  };
}
