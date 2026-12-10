// World: the seeded mountain pass — nine connected regions, terrain, gear,
// enemies, hazards, the quest site, and the turn rules. One keyboard press is
// one turn: the player moves, the pass answers (cold, dark, patrols), and the
// run's outcome is recorded.
import { MAP, PLAYER_MAX_HP, REGION_NAMES, TORCH_START, QUEST_REGIONS, CLUE_REGIONS } from './config.js';
import { createRandom, randInt, randPick } from './random.js';
import { emptyGear, hasGear } from './gear.js';
import { buildQuest } from './quest.js';
import { startEncounter } from './combat.js';

const COLS = MAP.cols;
const ROWS = MAP.rows;

// Region rectangles: the 3x3 partition of the grid. Region i sits at
// column band (i % 3) and row band Math.floor(i / 3).
export function regionRect(i) {
  const rx = i % 3;
  const ry = Math.floor(i / 3);
  const x0 = rx === 0 ? 0 : rx === 1 ? 21 : 41;
  const x1 = rx === 0 ? 21 : rx === 1 ? 41 : COLS;
  const y0 = ry === 0 ? 0 : ry === 1 ? 12 : 24;
  const y1 = ry === 0 ? 12 : ry === 1 ? 24 : ROWS;
  return { x0, y0, x1, y1, cx: Math.floor((x0 + x1) / 2), cy: Math.floor((y0 + y1) / 2) };
}

export function regionAt(x, y) {
  const rx = x < 21 ? 0 : x < 41 ? 1 : 2;
  const ry = y < 12 ? 0 : y < 24 ? 1 : 2;
  return ry * 3 + rx;
}

function blankTiles() {
  const tiles = [];
  for (let y = 0; y < ROWS; y += 1) tiles.push(new Array(COLS).fill('.'));
  return tiles;
}

function carveTrail(tiles, x0, y0, x1, y1) {
  let x = x0;
  let y = y0;
  while (x !== x1) {
    if (tiles[y][x] === '.') tiles[y][x] = ',';
    x += Math.sign(x1 - x);
  }
  while (y !== y1) {
    if (tiles[y][x] === '.') tiles[y][x] = ',';
    y += Math.sign(y1 - y);
  }
}

/** Build the whole pass for a seed. Pure generation: same seed, same pass. */
export function generateWorld(seed) {
  const rng = createRandom(seed);
  const tiles = blankTiles();
  const quest = buildQuest(rng, seed);

  // Rock border around the pass.
  for (let x = 0; x < COLS; x += 1) { tiles[0][x] = '#'; tiles[ROWS - 1][x] = '#'; }
  for (let y = 0; y < ROWS; y += 1) { tiles[y][0] = '#'; tiles[y][COLS - 1] = '#'; }

  // Region flavour, scattered by the seeded rng.
  const scatter = (region, glyph, count) => {
    const r = regionRect(region);
    for (let i = 0; i < count; i += 1) {
      const x = randInt(rng, r.x0 + 1, r.x1 - 2);
      const y = randInt(rng, r.y0 + 1, r.y1 - 2);
      if (tiles[y][x] === '.') tiles[y][x] = glyph;
    }
  };
  scatter(0, ',', 26); scatter(1, 'T', 14); scatter(2, '^', 8);
  scatter(3, ',', 18); scatter(5, '^', 10); scatter(5, ',', 12);
  scatter(6, '*', 16); scatter(6, '^', 8); scatter(7, ',', 12);
  scatter(8, '*', 20); scatter(8, '^', 10);

  // The Chasm (region 4): a band of '~' the pass must cross. Without a rope
  // it is impassable; with one, any tile of it can be crossed.
  for (let y = 13; y <= 22; y += 1) { tiles[y][30] = '~'; tiles[y][31] = '~'; }

  // Trails between region centres, so the nine regions read as one pass.
  const centres = [];
  for (let i = 0; i < 9; i += 1) centres.push(regionRect(i));
  for (let i = 0; i < 9; i += 1) {
    const c = centres[i];
    if (i % 3 < 2) carveTrail(tiles, c.cx, c.cy, centres[i + 1].cx, centres[i + 1].cy);
    if (i < 6) carveTrail(tiles, c.cx, c.cy, centres[i + 3].cx, centres[i + 3].cy);
  }
  // The chasm cuts the east-west trail through region 4: the trail stays, the
  // water stays — the crossing is the rope's job.
  for (let y = 13; y <= 22; y += 1) { tiles[y][30] = '~'; tiles[y][31] = '~'; }

  // Rubble chokes the stair between the Terraces and the Frozen Stair: only a
  // pickaxe clears it.
  tiles[24][50] = 'o'; tiles[24][51] = 'o'; tiles[23][50] = 'o';

  // The trailhead, where every run starts and where a finished run must return.
  const start = { x: 5, y: 5 };
  tiles[start.y][start.x] = '<';

  // The clue cairn, low in the pass; the quest site, high.
  const clueRegion = randPick(rng, CLUE_REGIONS);
  const cr = regionRect(clueRegion);
  const cluePos = { x: cr.cx + 2, y: cr.cy };
  tiles[cluePos.y][cluePos.x] = '?';
  const sr = regionRect(quest.siteRegion);
  const sitePos = { x: sr.cx, y: sr.cy };
  tiles[sitePos.y][sitePos.x] = quest.siteGlyph;

  // Decoys: false shrines in the other high regions, for players who skip the clue.
  const decoys = [];
  for (const r of QUEST_REGIONS) {
    if (r === quest.siteRegion) continue;
    const dr = regionRect(r);
    const d = { x: dr.cx - 3, y: dr.cy + 2 };
    tiles[d.y][d.x] = 'i';
    decoys.push(d);
  }

  // Gear, placed where the pass demands it: rope before the chasm, lantern
  // before the Hollow, cloak before the Heights, pickaxe at the rubble.
  const items = [];
  const placeGear = (id, glyph, region, dx, dy) => {
    const r = regionRect(region);
    const p = { x: r.cx + dx, y: r.cy + dy };
    if (tiles[p.y][p.x] === '~' || tiles[p.y][p.x] === 'o') tiles[p.y][p.x] = '.';
    items.push({ id, glyph, x: p.x, y: p.y });
  };
  placeGear('rope', 'r', 2, -4, 1);
  placeGear('lantern', 'l', 3, 3, -2);
  placeGear('cloak', 'c', 5, -3, 2);
  placeGear('pickaxe', 'p', 4, -6, -3);
  placeGear('torch', 't', 0, 6, 2);
  placeGear('torch', 't', 1, 4, -3);
  placeGear('torch', 't', 6, 5, 1);

  // Patrols: wolves through the middle regions, bats in the dark places.
  const enemies = [];
  const placeEnemy = (kind, glyph, region) => {
    const r = regionRect(region);
    for (let tries = 0; tries < 20; tries += 1) {
      const x = randInt(rng, r.x0 + 1, r.x1 - 2);
      const y = randInt(rng, r.y0 + 1, r.y1 - 2);
      const t = tiles[y][x];
      if ((t === '.' || t === ',') && !(x === start.x && y === start.y) && !enemies.some((e) => e.x === x && e.y === y)) {
        enemies.push({ kind, glyph, x, y });
        return;
      }
    }
  };
  placeEnemy('wolf', 'w', 1); placeEnemy('wolf', 'w', 2); placeEnemy('wolf', 'w', 4);
  placeEnemy('wolf', 'w', 5); placeEnemy('wolf', 'w', 6); placeEnemy('wolf', 'w', 7);
  placeEnemy('bat', 'v', 3); placeEnemy('bat', 'v', 7); placeEnemy('bat', 'v', 8);
  if (quest.type === 'beast') {
    enemies.push({ kind: 'beast', glyph: 'B', x: sitePos.x + 1, y: sitePos.y });
  }

  return {
    seed, rng, tiles, quest, items, enemies, decoys,
    start, cluePos, sitePos,
    player: { x: start.x, y: start.y },
    hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP,
    turns: 0, kills: 0,
    gear: (() => { const g = emptyGear(); g.torch = TORCH_START; return g; })(),
    visited: new Set([0]),
    log: [
      'The mountain calls. Find the cairn, read the clue, mind your gear.',
      `Quest: ${quest.name} — ${quest.goal}`,
    ],
    encounter: null,
    changed: false,
    over: null, // 'win' | 'dead' | null
    cause: '',
    banner: '',
    coldClock: 0,
  };
}

/** Create the live state object, with its helper methods attached. */
export function createState(seed) {
  const s = generateWorld(seed);

  s.isWalkable = (x, y) => {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    const t = s.tiles[y][x];
    if (t === '#' || t === 'T' || t === '^') return false;
    if (t === '~' && !hasGear(s.gear, 'rope')) return false;
    if (t === 'o' && !hasGear(s.gear, 'pickaxe')) return false;
    return true;
  };
  s.tileAt = (x, y) => s.tiles[y][x];
  s.enemyAt = (x, y) => s.enemies.find((e) => e.x === x && e.y === y) || null;
  s.itemAt = (x, y) => s.items.find((it) => it.x === x && it.y === y) || null;
  s.region = () => regionAt(s.player.x, s.player.y);
  s.regionName = () => REGION_NAMES[s.region()];
  return s;
}

function tileBlockedReason(s, x, y) {
  const t = s.tiles[y][x];
  if (t === '#' || t === 'T' || t === '^') return 'Rock and pine — no way through.';
  if (t === '~') return 'The chasm yawns below — you need a ROPE to cross.';
  if (t === 'o') return 'Rubble blocks the trail — you need a PICKAXE to clear it.';
  return 'Blocked.';
}

function afterStep(s) {
  const region = s.region();
  if (!s.visited.has(region)) {
    s.visited.add(region);
    s.log.push(`Region ${region + 1}/9 — ${REGION_NAMES[region]}.`);
  }
  // Pick up gear lying on the trail.
  const item = s.itemAt(s.player.x, s.player.y);
  if (item) {
    s.items.splice(s.items.indexOf(item), 1);
    if (item.id === 'torch') {
      s.gear.torch += 1;
      s.log.push(`Picked up a TORCH. (x${s.gear.torch})`);
    } else {
      s.gear[item.id] = true;
      const names = { rope: 'ROPE', lantern: 'LANTERN', cloak: 'WARM CLOAK', pickaxe: 'PICKAXE' };
      s.log.push(`Picked up the ${names[item.id]}.`);
    }
  }
  // The clue cairn, read once.
  if (!s.quest.clueFound && s.player.x === s.cluePos.x && s.player.y === s.cluePos.y) {
    s.quest.clueFound = true;
    s.quest.progress = 'Clue found — the true mark is known';
    s.log.push(s.quest.clueText);
  }
  // A decoy shrine, for the player who never read the clue.
  const decoy = s.decoys.find((d) => d.x === s.player.x && d.y === s.player.y);
  if (decoy) s.log.push('A false shrine — cold stone, no mark. The cairn warned of decoys.');
  // Hazards of the high pass.
  hazardTick(s);
  if (s.over) return;
  // The quest site, reached.
  if (s.player.x === s.sitePos.x && s.player.y === s.sitePos.y && !s.quest.done) {
    if (s.quest.type === 'beast') {
      const beast = s.enemies.find((e) => e.kind === 'beast');
      if (!beast) s.log.push('The lair is empty — press E to claim the summit.');
      else s.log.push('The GREY BEAST guards the lair. Press E to face it.');
    } else {
      s.log.push(`You stand at the ${s.quest.siteLabel}. Press E.`);
    }
  }
  // Winning: quest done, back at the trailhead.
  if (s.quest.done && s.player.x === s.start.x && s.player.y === s.start.y) {
    s.over = 'win';
    s.log.push('You made it down. The mountain releases you.');
  }
}

function hazardTick(s) {
  const region = s.region();
  // The Cursed Hollow (region 7) without a lantern: the dark bites.
  if (region === 7 && !hasGear(s.gear, 'lantern')) {
    s.hp -= 1;
    s.log.push('The Hollow is lightless — the dark bites. (-1 HP, a LANTERN would end this)');
    if (s.hp <= 0) { s.over = 'dead'; s.cause = 'Lost in the lightless Cursed Hollow'; }
    return;
  }
  // The Heights (regions 6 and 8) without a cloak: the cold bites every 4th turn.
  if ((region === 6 || region === 8) && !hasGear(s.gear, 'cloak')) {
    s.coldClock += 1;
    if (s.coldClock % 4 === 0) {
      s.hp -= 1;
      s.log.push('The freezing Heights bite. (-1 HP, a WARM CLOAK would end this)');
      if (s.hp <= 0) { s.over = 'dead'; s.cause = 'Froze on the Heights without a warm cloak'; }
    }
  }
}

function moveEnemies(s) {
  for (const e of [...s.enemies]) {
    if (e.kind === 'beast') continue; // the beast holds its lair
    const dx = Math.sign(s.player.x - e.x);
    const dy = Math.sign(s.player.y - e.y);
    const dist = Math.abs(s.player.x - e.x) + Math.abs(s.player.y - e.y);
    let mx = 0;
    let my = 0;
    if (dist <= 6 && s.rng() < 0.55) {
      // Hunt: close the distance.
      if (Math.abs(dx) >= Math.abs(dy)) mx = dx; else my = dy;
    } else {
      const dir = Math.floor(s.rng() * 4);
      mx = [1, -1, 0, 0][dir];
      my = [0, 0, 1, -1][dir];
    }
    const nx = e.x + mx;
    const ny = e.y + my;
    const t = nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS ? s.tiles[ny][nx] : '#';
    const crossable = t !== '#' && t !== 'T' && t !== '^' && t !== 'o' &&
      (t !== '~' || e.kind === 'bat' || hasGear(s.gear, 'rope'));
    if (crossable && !(nx === s.player.x && ny === s.player.y) && !s.enemyAt(nx, ny)) {
      e.x = nx;
      e.y = ny;
    }
  }
}

function checkEncounter(s) {
  if (s.over || (s.encounter && s.encounter.active)) return;
  for (const e of s.enemies) {
    const d = Math.abs(e.x - s.player.x) + Math.abs(e.y - s.player.y);
    if (d === 1) {
      s.encounter = startEncounter(s, e);
      s.log.push(s.encounter.message + ' [A]ttack [F]lee [T]orch [W]ait');
      return;
    }
  }
}

/** One keyboard turn: move the adventurer by (dx, dy). */
export function tryMove(s, dx, dy) {
  if (s.over || (s.encounter && s.encounter.active)) return false;
  const nx = s.player.x + dx;
  const ny = s.player.y + dy;
  const enemy = s.enemyAt(nx, ny);
  if (enemy) {
    // Walking into a beast starts the choice, not a free hit.
    s.encounter = startEncounter(s, enemy);
    s.log.push(s.encounter.message + ' [A]ttack [F]lee [T]orch [W]ait');
    return true;
  }
  if (!s.isWalkable(nx, ny)) {
    // A pickaxe clears rubble by walking into it.
    if (s.tiles[ny] && s.tiles[ny][nx] === 'o' && hasGear(s.gear, 'pickaxe')) {
      s.tiles[ny][nx] = '.';
      s.turns += 1;
      s.log.push('Pickaxe rings — the rubble is cleared.');
      moveEnemies(s);
      checkEncounter(s);
      return true;
    }
    s.log.push(tileBlockedReason(s, nx, ny));
    return false;
  }
  s.player.x = nx;
  s.player.y = ny;
  s.turns += 1;
  afterStep(s);
  if (!s.over) {
    moveEnemies(s);
    checkEncounter(s);
  }
  if (s.hp <= 0 && !s.over) {
    s.over = 'dead';
    s.cause = s.cause || 'Slain on the pass';
  }
  return true;
}

/** Interact (E): the quest site, or facing the beast at its lair. */
export function interact(s) {
  if (s.over || (s.encounter && s.encounter.active)) return;
  const onSite = s.player.x === s.sitePos.x && s.player.y === s.sitePos.y;
  if (!onSite) {
    s.log.push('Nothing to use here. The trail leads on.');
    return;
  }
  if (s.quest.done) {
    s.log.push('The quest is done — the trailhead waits below.');
    return;
  }
  if (s.quest.type === 'beast') {
    const beast = s.enemies.find((e) => e.kind === 'beast');
    if (beast) {
      s.encounter = startEncounter(s, beast);
      s.log.push(s.encounter.message + ' [A]ttack [F]lee [T]orch [W]ait');
      return;
    }
    completeQuest(s, 'Beast driven out — the lair is yours.');
    return;
  }
  if (s.quest.type === 'curse' && !hasGear(s.gear, 'lantern')) {
    s.log.push('Too dark — the curse will only break in LANTERN light. Find a lantern.');
    s.quest.progress = 'Curse found — needs lantern light';
    return;
  }
  completeQuest(s, s.quest.type === 'relic'
    ? 'The SUN RELIC is warm in your hands. Now get down, alive.'
    : 'Lantern light floods the shrine — the curse breaks like ice.');
}

/** The quest is done: the pass changes, and the way home is no longer the way up. */
export function completeQuest(s, line) {
  s.quest.done = true;
  s.quest.progress = 'Complete — return to the trailhead';
  s.log.push(line);
  triggerChange(s);
}

export function triggerChange(s) {
  s.changed = true;
  s.banner = 'THE PASS HAS CHANGED';
  // Avalanche: rubble seals the old trail home through the middle of the pass.
  const seals = [[17, 30], [18, 30], [17, 31], [6, 41], [6, 40]];
  for (const [y, x] of seals) {
    if (s.tiles[y][x] !== '<' && s.tiles[y][x] !== '?' && s.tiles[y][x] !== '!') s.tiles[y][x] = 'o';
  }
  // A new shortcut opens: a fresh goat-track along the east ridge.
  for (let y = 5; y <= 30; y += 1) {
    if (s.tiles[y][58] === '#' || s.tiles[y][58] === '^' || s.tiles[y][58] === 'T') s.tiles[y][58] = ',';
    if (s.tiles[y][58] === '.') s.tiles[y][58] = ',';
  }
  for (let x = 41; x <= 58; x += 1) {
    if (s.tiles[30][x] === '.') s.tiles[30][x] = ',';
  }
  // Stronger patrols: three fresh wolves move in.
  const spots = [[6, 45], [18, 20], [30, 35]];
  for (const [y, x] of spots) {
    if (!s.enemyAt(x, y)) s.enemies.push({ kind: 'wolf', glyph: 'w', x, y });
  }
  s.log.push('AVALANCHE! Rockfall seals the old trail. A fresh goat-track opens along the east ridge. Patrols thicken.');
}

/** Outcome lines for the end screen. */
export function outcomeLines(s) {
  const lines = [];
  lines.push(s.over === 'win' ? 'QUEST COMPLETE — the mountain releases you.' : `THE MOUNTAIN KEEPS YOU — ${s.cause || 'the pass proved too much'}.`);
  lines.push(`Turns taken: ${s.turns}    Regions visited: ${s.visited.size}/9    Foes driven off: ${s.kills}`);
  lines.push(`Quest: ${s.quest.name} — ${s.quest.done ? 'complete' : s.quest.progress}`);
  lines.push(`Clue: ${s.quest.clueFound ? 'found — the true mark was known' : 'never found'}`);
  const carried = ['rope', 'lantern', 'cloak', 'pickaxe'].filter((g) => s.gear[g]);
  if (s.gear.torch > 0) carried.push(`torch x${s.gear.torch}`);
  lines.push(`Gear carried home: ${carried.join(', ') || 'none'}`);
  return lines;
}
