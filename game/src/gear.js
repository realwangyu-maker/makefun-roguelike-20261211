// Gear: the five items found in the pass. Each one gates a danger or transforms
// an encounter, so carrying the right gear is the game's central decision.
// An item is { id, name, glyph, blurb } and lives on the map until picked up.
export const GEAR = {
  rope: {
    id: 'rope', name: 'Rope', glyph: 'r',
    blurb: 'Rope — cross the chasm. Without it the gap is impassable.',
  },
  lantern: {
    id: 'lantern', name: 'Lantern', glyph: 'l',
    blurb: 'Lantern — lights the Cursed Hollow; needed to break the curse.',
  },
  cloak: {
    id: 'cloak', name: 'Warm Cloak', glyph: 'c',
    blurb: 'Warm Cloak — the freezing Heights drain 1 HP every 4 turns without it.',
  },
  pickaxe: {
    id: 'pickaxe', name: 'Pickaxe', glyph: 'p',
    blurb: 'Pickaxe — clears rubble that blocks the trail.',
  },
  torch: {
    id: 'torch', name: 'Torch', glyph: 't',
    blurb: 'Torch (xN) — throw it to scare a beast off; but then you are lightless.',
  },
};

export const GEAR_ORDER = ['rope', 'lantern', 'cloak', 'pickaxe', 'torch'];

/** Fresh, empty gear pouch. Torches are counted; every other item is one-off. */
export function emptyGear() {
  return { rope: false, lantern: false, cloak: false, pickaxe: false, torch: 0 };
}

export function hasGear(gear, id) {
  return id === 'torch' ? gear.torch > 0 : !!gear[id];
}

export function gearCount(gear) {
  let n = 0;
  for (const id of GEAR_ORDER) if (hasGear(gear, id)) n += 1;
  return n;
}

/** One line per carried item, for the HUD gear panel. */
export function gearLines(gear) {
  const lines = [];
  for (const id of GEAR_ORDER) {
    if (id === 'torch') {
      if (gear.torch > 0) lines.push(`t  Torch x${gear.torch}`);
    } else if (gear[id]) {
      lines.push(`${GEAR[id].glyph}  ${GEAR[id].name}`);
    }
  }
  return lines.length > 0 ? lines : ['(empty — search the pass)'];
}
