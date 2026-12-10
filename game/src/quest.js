// Quests: each seed sets exactly ONE quest. A true clue exists in the pass — a
// cairn inscription or a frozen traveller's note — that names the real target
// and exposes the decoys. The clue is the only way to know which of the three
// shrines / relics / beasts is the true one; guessing wrong wastes the climb.
export const QUEST_TYPES = {
  relic: {
    id: 'relic',
    name: 'Recover the Relic',
    goal: 'Carry the Sun Relic down from the summit shrine.',
    siteLabel: 'SUMMIT SHRINE',
    siteGlyph: '!',
    decoys: ['a cracked clay idol', 'a tarnished brass bell'],
  },
  curse: {
    id: 'curse',
    name: 'Break the Curse',
    goal: 'Break the curse at the hollow shrine — bring light.',
    siteLabel: 'CURSED SHRINE',
    siteGlyph: '!',
    decoys: ['a whispering well', 'a black standing stone'],
  },
  beast: {
    id: 'beast',
    name: 'Drive Out the Beast',
    goal: 'Drive the grey beast from its lair at the summit.',
    siteLabel: 'BEAST LAIR',
    siteGlyph: 'B',
    decoys: ['a wounded goat', 'a nesting raven'],
  },
};

/**
 * Build the quest for a seed: the type, which high region holds the site, and
 * the true clue text. The clue names the real target; the two decoys are
 * scattered as false shrines so a player who never reads the clue can be fooled.
 */
export function buildQuest(rng, seed) {
  const types = ['relic', 'curse', 'beast'];
  const type = types[seed % 3];
  const def = QUEST_TYPES[type];
  const siteRegion = [6, 7, 8][Math.floor(rng() * 3)];
  const trueTarget = {
    relic: 'the SUN RELIC, gold, warm to the touch',
    curse: 'the HOLLOW SHRINE, where the cold light burns',
    beast: 'the GREY BEAST, scarred, lairing at the summit',
  }[type];
  const clueText = `CAIRN: "${trueTarget} is the true mark. ` +
    `Beware ${def.decoys[0]} and ${def.decoys[1]} — decoys, both."`;
  return {
    type, name: def.name, goal: def.goal,
    siteLabel: def.siteLabel, siteGlyph: def.siteGlyph,
    siteRegion, clueText, clueFound: false,
    done: false, progress: 'Not started',
  };
}

/** Short quest line for the HUD. */
export function questLine(quest) {
  return `${quest.name} — ${quest.done ? 'DONE: return to the trailhead' : quest.progress}`;
}
