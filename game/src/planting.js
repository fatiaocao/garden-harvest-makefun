// Planting and harvesting: putting seeds in beds and picking ripe crops.
// A bed holds one crop. Planting spends one seed from the inventory; a crop
// only grows on days its soil stays moist (see watering.js). Harvesting a
// ripe crop adds it to the harvest backpack and grows the same-day streak,
// which pays a small combo bonus when sold.
import { cropById, growthStage } from './crops.js';
import { seasonMultiplier } from './seasons.js';
import { refreshScore } from './state.js';

/** Is this bed empty and ready for a seed? */
export function canPlant(state, bedIndex) {
  const bed = state.beds[bedIndex];
  return bed && !bed.withered && bed.cropId === null;
}

/**
 * Plant the selected seed in a bed. Returns true when a seed went in.
 * Fails (false) with a message when the bed is busy or the seed bag is empty.
 */
export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (bed.withered) {
    state.message = 'That bed withered — clear it first by clicking it.';
    return false;
  }
  if (bed.cropId !== null) {
    state.message = 'That bed is already planted.';
    return false;
  }
  const crop = cropById(state.selectedSeed);
  if (!crop) return false;
  if ((state.seeds[crop.id] ?? 0) <= 0) {
    state.message = `No ${crop.name} seeds left — buy more in the seed shop.`;
    return false;
  }
  state.seeds[crop.id] -= 1;
  bed.cropId = crop.id;
  bed.daysGrown = 0;
  bed.dryDays = 0;
  state.gardenerBed = bedIndex;
  state.message = `Planted ${crop.name} — water it so it grows!`;
  return true;
}

/** Clear a withered bed so it can be planted again. */
export function clearWithered(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.withered) return false;
  bed.cropId = null;
  bed.withered = false;
  bed.daysGrown = 0;
  bed.dryDays = 0;
  bed.moisture = 20;
  state.message = 'Cleared the withered bed. Fresh soil, ready to plant.';
  return true;
}

/** Is the crop in this bed ripe for harvest? */
export function isRipe(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.cropId) return false;
  return growthStage(cropById(bed.cropId), bed.daysGrown) === 3;
}

/**
 * Harvest a ripe crop into the backpack. Returns the crop, or null when the
 * bed holds nothing ripe. Harvesting also banks the season bonus into the
 * sale value the crop will fetch (see economy.js).
 */
export function harvestCrop(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.cropId) return null;
  const crop = cropById(bed.cropId);
  if (growthStage(crop, bed.daysGrown) !== 3) {
    state.message = `${crop.name} is not ripe yet — ${crop.growDays - bed.daysGrown} day(s) to go.`;
    return null;
  }
  state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + 1;
  state.harvestedCount += 1;
  state.harvestStreak += 1;
  const mult = seasonMultiplier(crop, state.day);
  bed.cropId = null;
  bed.daysGrown = 0;
  bed.dryDays = 0;
  bed.moisture = 35;
  state.gardenerBed = bedIndex;
  refreshScore(state);
  state.message = mult > 1
    ? `Harvested ${crop.name}! In-season bonus — sells for more.`
    : `Harvested ${crop.name}! Sell it from the backpack.`;
  return crop;
}
