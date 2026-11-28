// Keyboard and pointer input for two players on one keyboard.
// Held keys give each fighter a steering direction; one-shot presses (attacks,
// confirm, pause) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MODE_2P = 4;
export const ACTION_MODE_AI = 8;

const P1_LEFT = new Set(['KeyA']);
const P1_RIGHT = new Set(['KeyD']);
const P1_JUMP = new Set(['KeyW']);
const P1_CROUCH = new Set(['KeyS']);
const P1_PUNCH = new Set(['KeyF']);
const P1_KICK = new Set(['KeyG']);
const P1_SPECIAL = new Set(['KeyH']);

const P2_LEFT = new Set(['ArrowLeft']);
const P2_RIGHT = new Set(['ArrowRight']);
const P2_JUMP = new Set(['ArrowUp']);
const P2_CROUCH = new Set(['ArrowDown']);
const P2_PUNCH = new Set(['Comma']);
const P2_KICK = new Set(['Period']);
const P2_SPECIAL = new Set(['Slash']);

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MODE_2P = new Set(['Digit1']);
const MODE_AI = new Set(['Digit2']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  const held = new Set();
  let actions = 0;
  let attacks = 0; // bit flags, taken once per step: see takeAttacks
  let muted = false;

  window.addEventListener('keydown', (event) => {
    const c = event.code;
    if (P1_LEFT.has(c) || P1_RIGHT.has(c) || P1_JUMP.has(c) || P1_CROUCH.has(c)
      || P2_LEFT.has(c) || P2_RIGHT.has(c) || P2_JUMP.has(c) || P2_CROUCH.has(c)) {
      held.add(c);
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (P1_PUNCH.has(c)) attacks |= 1;
    else if (P1_KICK.has(c)) attacks |= 2;
    else if (P1_SPECIAL.has(c)) attacks |= 4;
    else if (P2_PUNCH.has(c)) attacks |= 16;
    else if (P2_KICK.has(c)) attacks |= 32;
    else if (P2_SPECIAL.has(c)) attacks |= 64;
    else if (CONFIRM.has(c)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(c)) actions |= ACTION_PAUSE;
    else if (MODE_2P.has(c)) actions |= ACTION_MODE_2P;
    else if (MODE_AI.has(c)) actions |= ACTION_MODE_AI;
    else if (MUTE.has(c)) muted = !muted;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  target.addEventListener('pointerdown', (event) => {
    actions |= ACTION_CONFIRM;
    // Clicking a mode button on the title screen is handled by main.js reading
    // the click position; the confirm flag just wakes the screen.
    event.preventDefault();
  });

  function dir(leftSet, rightSet) {
    const l = [...leftSet].some((c) => held.has(c));
    const r = [...rightSet].some((c) => held.has(c));
    return (r ? 1 : 0) - (l ? 1 : 0);
  }

  return {
    /** P1 steering: -1 left, 1 right, 0 neither/both. */
    p1Dir() { return dir(P1_LEFT, P1_RIGHT); },
    /** P2 steering. */
    p2Dir() { return dir(P2_LEFT, P2_RIGHT); },
    p1Jump() { return [...P1_JUMP].some((c) => held.has(c)); },
    p2Jump() { return [...P2_JUMP].some((c) => held.has(c)); },
    p1Crouch() { return [...P1_CROUCH].some((c) => held.has(c)); },
    p2Crouch() { return [...P2_CROUCH].some((c) => held.has(c)); },
    /** Attack bits since the last call: 1/2/4 = P1 punch/kick/special, 16/32/64 = P2. */
    takeAttacks() {
      const taken = attacks;
      attacks = 0;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    isMuted() { return muted; },
    /** For scripted play (screenshots / tests): press an attack as if a key fired. */
    injectAttack(bit) { attacks |= bit; },
    injectHeld(code) { held.add(code); },
    releaseHeld(code) { held.delete(code); },
  };
}
