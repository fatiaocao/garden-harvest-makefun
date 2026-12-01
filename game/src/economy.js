// The garden economy: buying seeds and selling the harvest.
// Selling applies the season multiplier of the day the crop was harvested
// (stored per crop in the backpack), and a same-day harvest streak of three
// or more adds a +2 coin combo bonus per crop sold.
import { cropById } from './crops.js';
import { seasonMultiplier } from './seasons.js';
import { refreshScore } from './state.js';

/** Sale value of one harvested crop of this kind today. */
export function saleValue(crop, day) {
  return Math.round(crop.sellPrice * seasonMultiplier(crop, day));
}

/** Buy one seed of a crop; returns false when the player cannot afford it. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    state.message = `Not enough coins for ${crop.name} seeds (${crop.seedCost} coins).`;
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[crop.id] = (state.seeds[crop.id] ?? 0) + 1;
  state.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
  return true;
}

/**
 * Sell everything in the harvest backpack. Returns the coins earned.
 * The combo bonus pays +2 per crop when the same-day streak reached 3.
 */
export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const cropId of Object.keys(state.harvest)) {
    const amount = state.harvest[cropId] ?? 0;
    if (amount <= 0) continue;
    const crop = cropById(cropId);
    total += saleValue(crop, state.day) * amount;
    count += amount;
    state.harvest[cropId] = 0;
  }
  if (count === 0) {
    state.message = 'The harvest backpack is empty — nothing to sell yet.';
    return 0;
  }
  const combo = state.harvestStreak >= 3 ? 2 * count : 0;
  total += combo;
  state.coins += total;
  state.earned += total;
  refreshScore(state);
  state.message = combo > 0
    ? `Sold ${count} harvests for ${total} coins (includes +${combo} harvest combo)!`
    : `Sold ${count} harvests for ${total} coins.`;
  return total;
}

/** Total number of crops sitting in the backpack right now. */
export function backpackCount(state) {
  return Object.values(state.harvest).reduce((sum, n) => sum + (n ?? 0), 0);
}
