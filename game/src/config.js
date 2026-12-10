// Tuning numbers, colours and names for When the Mountain Calls.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const VIEW = { width: 1280, height: 720 };
export const CELL = 16;
export const MAP = { cols: 62, rows: 36, x: 8, y: 44 };
export const HUD = { x: 1008, width: 264 };
export const LOG_ROWS = 5;

export const PLAYER_MAX_HP = 20;
export const TORCH_START = 1;

export const REGION_NAMES = [
  'Trailhead Meadow', 'Whispering Pines', 'The Old Cairns',
  'Lantern Hollow', 'The Chasm', 'Goatherd Terraces',
  'The Frozen Stair', 'The Cursed Hollow', 'The Summit',
];
export const REGION_TINTS = [
  '#1d2b1e', '#16241c', '#232320',
  '#1c2226', '#26221c', '#26231a',
  '#1e2833', '#241c2b', '#2b2b30',
];
export const REGION_EDGE = [
  '#5d8a52', '#4d7a5a', '#8a7d52',
  '#5a7a8a', '#a07a3a', '#8a8a4d',
  '#7a9aba', '#9a6aba', '#b0b6c0',
];

// Which region (0-based) holds each feature. The quest site always sits in a
// high region (7, 8 or 9 by seed); the clue cairn sits low, in region 2 or 3.
export const QUEST_REGIONS = [6, 7, 8];
export const CLUE_REGIONS = [1, 2];

export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#161a22',
  panelEdge: '#39415a',
  text: '#e8e6da',
  muted: '#9aa0b0',
  dim: '#6a7080',
  gold: '#f2c94c',
  red: '#e5534b',
  green: '#7ac74f',
  cyan: '#4fc3f7',
  orange: '#f08a3c',
  purple: '#b08ae8',
  white: '#ffffff',
};

export const FONT = '"Courier New", ui-monospace, monospace';
export const FONT_BOLD = 'bold 16px "Courier New", ui-monospace, monospace';
export const FONT_MAP = '16px "Courier New", ui-monospace, monospace';
export const FONT_HUD = '13px "Courier New", ui-monospace, monospace';
export const FONT_HUD_BOLD = 'bold 13px "Courier New", ui-monospace, monospace';
export const FONT_BIG = 'bold 34px "Courier New", ui-monospace, monospace';
export const FONT_TITLE = 'bold 22px "Courier New", ui-monospace, monospace';
