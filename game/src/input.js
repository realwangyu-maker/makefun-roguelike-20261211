// Keyboard input: one keypress is one turn. Movement keys queue a single
// step each (repeats ignored, so holding a key never runs away with the run);
// one-shot keys (start, use, encounter choices, restart) queue as actions
// taken once by the loop.
//
// A/F/T/W double as encounter choices: while an encounter is open the game
// tells the input so (setEncounter), and those keys become choices instead of
// steps — a choice never also moves the adventurer.
export const ACTION_CONFIRM = 1;
export const ACTION_USE = 2;
export const ACTION_RESTART = 4;

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
  KeyH: [-1, 0], KeyJ: [0, 1], KeyK: [0, -1], KeyL: [1, 0],
  Numpad8: [0, -1], Numpad2: [0, 1], Numpad4: [-1, 0], Numpad6: [1, 0],
};
const CONFIRM = new Set(['Enter', 'Space']);
const USE = new Set(['KeyE']);
const RESTART = new Set(['KeyR']);
const ENCOUNTER_KEYS = new Set(['KeyA', 'KeyF', 'KeyT', 'KeyW']);

export function createInput() {
  const moveQueue = [];
  let actions = 0;
  let encounterKey = '';
  let encounterOpen = false;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (encounterOpen && ENCOUNTER_KEYS.has(event.code)) {
      encounterKey = event.code.slice(3);
      event.preventDefault();
      return;
    }
    if (encounterOpen) return; // movement waits while a choice is open
    if (MOVES[event.code]) {
      moveQueue.push(MOVES[event.code]);
      event.preventDefault();
    } else if (CONFIRM.has(event.code)) {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (USE.has(event.code)) {
      actions |= ACTION_USE;
      event.preventDefault();
    } else if (RESTART.has(event.code)) {
      actions |= ACTION_RESTART;
      event.preventDefault();
    }
  });

  return {
    /** Tell the input whether an encounter choice is open right now. */
    setEncounter(open) {
      if (open && !encounterOpen) {
        moveQueue.length = 0; // a step queued before the wolf appeared is lost
        encounterKey = '';
      }
      encounterOpen = open;
    },
    /** The next queued step, or null. */
    takeMove() {
      return moveQueue.shift() || null;
    },
    /** One-shot actions since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last encounter choice key pressed (A/F/T/W), or ''. */
    takeEncounterKey() {
      const key = encounterKey;
      encounterKey = '';
      return key;
    },
  };
}
