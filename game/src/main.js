// Boot and the one loop: the game is turn-based, so the loop only repaints
// when something happened (a keypress, a shot staged) — one keypress, one
// turn, one repaint. Screens: title, play, over.
//
// ?seed=N fixes the pass. ?shot=start|encounter|return|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createState, tryMove, interact } from './world.js';
import { resolveEncounter } from './combat.js';
import { ACTION_CONFIRM, ACTION_USE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let state = createState(seed);
const renderer = createRenderer(canvas);
const input = createInput();

function announce(message) {
  status.textContent = message;
}

// Test and debug hook: the live state and its verbs, so a scripted playtest
// can drive the real game (move, use, choose) and read the real outcome.
window.__game = {
  get state() { return state; },
  move(dx, dy) { return tryMove(state, dx, dy); },
  use() { interact(state); },
  choose(key) {
    if (state.encounter && state.encounter.active) return resolveEncounter(state, state.rng, key);
    return 'No encounter.';
  },
  restart(newSeed) {
    state = createState(newSeed === undefined ? Math.floor(Math.random() * 4294967296) : newSeed);
    return state;
  },
};

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;

  function startGame() {
    screen = SCREEN_PLAY;
    announce(`Playing. Seed ${state.seed}. Quest: ${state.quest.name}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    announce(state.over === 'win' ? 'Quest complete. You came home.' : `Run over. ${state.cause}`);
  }

  function repaint() {
    renderer.draw(state, screen);
  }

  function frame() {
    requestAnimationFrame(frame);
    input.setEncounter(!!(state.encounter && state.encounter.active));
    // The run can end outside a keypress (a hazard's last bite, a scripted
    // move): notice it here so the end screen always appears.
    if (state.over && screen === SCREEN_PLAY) {
      endGame();
      repaint();
      return;
    }
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE && (actions & ACTION_CONFIRM)) {
      startGame();
      repaint();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_RESTART) {
        state = createState(Math.floor(Math.random() * 4294967296));
        screen = SCREEN_TITLE;
        announce('New run. Press Enter to begin.');
      }
      repaint();
      return;
    }
    if (screen !== SCREEN_PLAY) {
      repaint();
      return;
    }
    // An open encounter eats A/F/T/W; movement waits.
    if (state.encounter && state.encounter.active) {
      const key = input.takeEncounterKey();
      if (key) {
        resolveEncounter(state, state.rng, key);
        if (state.hp <= 0 && !state.over) {
          state.over = 'dead';
          state.cause = state.cause || 'Slain by a wolf on the trail';
        }
        if (state.over) endGame();
        repaint();
      }
      return;
    }
    let moved = false;
    if (actions & ACTION_USE) {
      interact(state);
      moved = true;
    }
    const step = input.takeMove();
    if (step) {
      tryMove(state, step[0], step[1]);
      moved = true;
    }
    if (moved) {
      if (state.over) endGame();
      repaint();
    }
  }

  announce('When the Mountain Calls. Press Enter to begin.');
  repaint();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
