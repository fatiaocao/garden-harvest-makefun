// Inventory helpers: the seed bag and the harvest backpack.
// Both are plain counts per crop id; the renderer reads them to draw the
// shop and backpack panels, and planting/economy change them.
import { SEED_ORDER, cropById } from './crops.js';

/** Total seeds in the bag. */
export function seedCount(state) {
  return Object.values(state.seeds).reduce((sum, n) => sum + (n ?? 0), 0);
}

/** Seed shop rows in display order: { crop, owned, affordable }. */
export function seedShopRows(state) {
  return SEED_ORDER.map((id) => {
    const crop = cropById(id);
    return { crop, owned: state.seeds[id] ?? 0, affordable: state.coins >= crop.seedCost };
  });
}

/** Backpack rows with a non-zero count, in display order. */
export function backpackRows(state) {
  return SEED_ORDER
    .map((id) => ({ crop: cropById(id), count: state.harvest[id] ?? 0 }))
    .filter((row) => row.count > 0);
}
