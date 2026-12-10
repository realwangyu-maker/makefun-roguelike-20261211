// Encounters: an ORDINARY wolf (or the quest beast) blocks the trail and the
// game stops for a real choice. Each option has a visible price, and the
// outcome is decided by the seeded rng, never by fiat.
//   [A]ttack — risk HP to kill it.   [F]lee — lose a turn, maybe drop a torch,
//   and the noise may draw another wolf.   [T]hrow torch — spend a torch, the
//   beast flees, but you are lightless afterwards.   [W]ait — it may wander off,
//   or it may bite.
// The beast at the quest site is the same choice, but tougher: it takes three
// solid hits to drive off, so Attack alone is a long gamble.

/** Start an encounter with the enemy at (x, y). Returns the encounter object. */
export function startEncounter(state, enemy) {
  const isBeast = enemy.kind === 'beast';
  return {
    active: true,
    enemy,
    isBeast,
    hits: 0,
    hitsNeeded: isBeast ? 3 : 1,
    message: isBeast
      ? 'The GREY BEAST bars the lair — it will not move for shouting.'
      : 'A grey WOLF blocks the narrow trail, teeth bared.',
  };
}

/** The four options, with the stakes the menu prints. */
export function encounterOptions(state) {
  const hasTorch = state.gear.torch > 0;
  return [
    {
      key: 'A', label: 'Attack',
      stake: 'Risk HP — 60% kill it (beast: 1 of 3 hits)',
      enabled: true,
    },
    {
      key: 'F', label: 'Flee',
      stake: 'Lose a turn, step back; 25% drop a torch, noise may draw a wolf',
      enabled: true,
    },
    {
      key: 'T', label: 'Throw torch',
      stake: hasTorch
        ? 'Spend 1 torch — it flees at once, but you are lightless'
        : 'NO TORCH — you carry none',
      enabled: hasTorch,
    },
    {
      key: 'W', label: 'Wait it out',
      stake: '50% it wanders off — 50% it bites you (2 HP)',
      enabled: true,
    },
  ];
}

function chance(rng, p) {
  return rng() < p;
}

/**
 * Resolve one choice. Mutates state (HP, gear, enemies, log, encounter) and
 * returns a short outcome line for the log. The encounter ends when the enemy
 * is gone, driven off, or the player fled; it stays open after a failed attack
 * or a bite, so the player must choose again.
 */
export function resolveEncounter(state, rng, key) {
  const enc = state.encounter;
  if (!enc || !enc.active) return 'No encounter.';
  const enemy = enc.enemy;
  const log = (line) => state.log.push(line);

  if (key === 'A') {
    if (chance(rng, 0.6)) {
      enc.hits += 1;
      if (enc.hits >= enc.hitsNeeded) {
        removeEnemy(state, enemy);
        enc.active = false;
        state.kills += 1;
        const line = enc.isBeast
          ? 'You drive the GREY BEAST off! The lair is yours.'
          : 'Your blow lands — the wolf yelps and flees into the pines.';
        log(line);
        if (enc.isBeast) state.quest.progress = 'Beast driven out';
        return line;
      }
      const line = `Hit! The beast staggers (${enc.hits}/${enc.hitsNeeded} hits). It snarls.`;
      log(line);
      return line;
    }
    const dmg = enc.isBeast ? 4 : 3;
    state.hp -= dmg;
    const line = `It dodges and bites — ${dmg} HP lost. (HP ${Math.max(0, state.hp)})`;
    log(line);
    return line;
  }

  if (key === 'F') {
    // Step back two tiles away from the enemy, if the ground allows.
    stepAway(state, enemy);
    enc.active = false;
    state.turns += 1; // the lost turn: the pass moves while you run
    let line = 'You fall back, heart hammering. A turn is lost.';
    if (state.gear.torch > 0 && chance(rng, 0.25)) {
      state.gear.torch -= 1;
      line += ' A torch slips from your pack!';
    }
    if (chance(rng, 0.3)) {
      spawnWolfNear(state, rng);
      line += ' The noise draws another wolf!';
    }
    log(line);
    return line;
  }

  if (key === 'T') {
    if (state.gear.torch <= 0) return 'You have no torch to throw.';
    state.gear.torch -= 1;
    removeEnemy(state, enemy);
    enc.active = false;
    state.kills += 1;
    const line = enc.isBeast
      ? 'The torch bursts at its feet — the BEAST flees, shrieking. You are lightless now.'
      : 'The torch arcs past its nose — the wolf flees, yelping. You are lightless now.';
    log(line);
    if (enc.isBeast) state.quest.progress = 'Beast driven out';
    return line;
  }

  if (key === 'W') {
    if (chance(rng, 0.5)) {
      removeEnemy(state, enemy);
      enc.active = false;
      const line = 'You hold still… the wolf loses interest and melts away.';
      log(line);
      return line;
    }
    state.hp -= 2;
    const line = 'It lunges while you wait — 2 HP lost. Choose again.';
    log(line);
    return line;
  }

  return 'Choose A, F, T or W.';
}

function removeEnemy(state, enemy) {
  const i = state.enemies.indexOf(enemy);
  if (i !== -1) state.enemies.splice(i, 1);
}

function stepAway(state, enemy) {
  const dx = Math.sign(state.player.x - enemy.x);
  const dy = Math.sign(state.player.y - enemy.y);
  for (let step = 0; step < 2; step += 1) {
    const nx = state.player.x + dx;
    const ny = state.player.y + dy;
    if (state.isWalkable(nx, ny)) {
      state.player.x = nx;
      state.player.y = ny;
    } else break;
  }
}

function spawnWolfNear(state, rng) {
  for (let tries = 0; tries < 12; tries += 1) {
    const x = state.player.x + Math.floor(rng() * 9) - 4;
    const y = state.player.y + Math.floor(rng() * 9) - 4;
    if (state.isWalkable(x, y) && !state.enemyAt(x, y) && !(x === state.player.x && y === state.player.y)) {
      state.enemies.push({ kind: 'wolf', x, y, glyph: 'w' });
      return;
    }
  }
}
