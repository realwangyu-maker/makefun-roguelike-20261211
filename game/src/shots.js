// The screenshot scenes behind ?shot=start|encounter|return|end. Each one is
// staged through the game's own state and verbs — a fresh seeded pass, then
// the real encounter starter, the real quest completion (which fires the real
// pass-change), or the real win — so every frame is what the game itself
// draws, and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { startEncounter } from './combat.js';
import { completeQuest } from './world.js';

function giveAllGear(state) {
  state.gear.rope = true;
  state.gear.lantern = true;
  state.gear.cloak = true;
  state.gear.pickaxe = true;
  state.gear.torch = 2;
}

/** The quest-done line, matching the seed's own quest type. */
function questDoneLine(state) {
  if (state.quest.type === 'relic') return 'The SUN RELIC is warm in your hands. Now get down, alive.';
  if (state.quest.type === 'curse') return 'Lantern light floods the shrine — the curse breaks like ice.';
  return 'The GREY BEAST is driven from its lair. Now get down, alive.';
}

/** Set `state` to the named scene and return the screen to draw over it. */
export function stageShot(name, state) {
  if (name === 'encounter') {
    // Put the adventurer beside the first wolf and open the real choice.
    const wolf = state.enemies.find((e) => e.kind === 'wolf');
    const spots = [
      [wolf.x - 1, wolf.y], [wolf.x + 1, wolf.y],
      [wolf.x, wolf.y - 1], [wolf.x, wolf.y + 1],
    ];
    for (const [x, y] of spots) {
      if (state.isWalkable(x, y) && !state.enemyAt(x, y)) {
        state.player.x = x;
        state.player.y = y;
        break;
      }
    }
    state.encounter = startEncounter(state, wolf);
    state.log.push(state.encounter.message + ' [A]ttack [F]lee [T]orch [W]ait');
    state.log.push('The trail narrows — there is no way past without choosing.');
    return { screen: SCREEN_PLAY };
  }

  if (name === 'return') {
    // A geared adventurer, quest done, on the way home through the changed pass.
    giveAllGear(state);
    state.quest.clueFound = true;
    state.quest.progress = 'Complete — return to the trailhead';
    state.turns = 64;
    state.kills = 2;
    state.hp = 15;
    for (let r = 0; r < 9; r += 1) state.visited.add(r);
    completeQuest(state, questDoneLine(state));
    state.player.x = 55;
    state.player.y = 20;
    state.log.push('The way down is not the way up. Head for the trailhead (<), region 1.');
    return { screen: SCREEN_PLAY };
  }

  if (name === 'end') {
    // The run's end, won: quest complete, home at the trailhead, outcome shown.
    giveAllGear(state);
    state.quest.clueFound = true;
    state.turns = 87;
    state.kills = 3;
    state.hp = 14;
    for (let r = 0; r < 9; r += 1) state.visited.add(r);
    completeQuest(state, questDoneLine(state));
    state.player.x = state.start.x;
    state.player.y = state.start.y;
    state.over = 'win';
    state.log.push('You made it down. The mountain releases you.');
    return { screen: SCREEN_OVER };
  }

  // start (and any unknown name): a fresh run on its title screen.
  return { screen: SCREEN_TITLE };
}
