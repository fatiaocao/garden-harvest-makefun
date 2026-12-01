// The single source of truth for a Sunnybrook Garden run: the garden beds,
// the gardener, the wallet, the seed and harvest inventories, and the clock.
// Nothing here draws or reads input; other modules change the state through
// the small helpers below so every rule lives in exactly one place.
import { GOAL_COINS } from './seasons.js';

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;
/** Water units in the can each morning. */
export const CAN_CAPACITY = 10;
/** Moisture a bed loses overnight. */
export const DRY_PER_DAY = 45;
/** Moisture below which a crop stops growing. */
export const THIRSTY_BELOW = 30;
/** Dry days in a row that wither a planted crop. */
export const WITHER_AFTER_DRY_DAYS = 2;

/** One empty bed: no crop, dry soil, no dry-day streak. */
export function emptyBed() {
  return { cropId: null, daysGrown: 0, moisture: 20, dryDays: 0, withered: false };
}

/** A fresh run: 12 empty beds, 40 coins, a full can, day 1 of spring. */
export function createState() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) beds.push(emptyBed());
  return {
    day: 1,
    beds,
    coins: 40,
    earned: 0,
    waterLeft: CAN_CAPACITY,
    selectedSeed: 'lettuce',
    tool: 'plant', // 'plant' | 'water' | 'harvest'
    seeds: { lettuce: 3, carrot: 2, tomato: 1, sunflower: 1, strawberry: 0, pumpkin: 0 },
    harvest: { lettuce: 0, carrot: 0, tomato: 0, sunflower: 0, strawberry: 0, pumpkin: 0 },
    harvestedCount: 0,
    witheredCount: 0,
    harvestStreak: 0,
    score: 0,
    gardenerBed: 4,
    wateringBed: -1,
    message: 'Welcome to Sunnybrook Garden! Pick a seed, click a bed to plant.',
    over: false,
    won: false,
    endReason: '',
    started: false,
  };
}

/** Recompute the score from coins earned, harvests and withers. */
export function refreshScore(state) {
  state.score = state.earned + state.harvestedCount * 10 - state.witheredCount * 15;
  if (state.score < 0) state.score = 0;
}

/** Goal progress as a 0..1 fraction for the HUD bar. */
export function goalProgress(state) {
  return Math.min(1, state.coins / GOAL_COINS);
}
