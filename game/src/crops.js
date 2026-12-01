// Crop catalogue for Sunnybrook Garden: every crop is an original entry with
// its own grow time, seed price, sell price, favourite season and colours.
// Prices are in garden coins; the sell price is what one harvested crop pays.
export const CROPS = {
  lettuce: {
    id: 'lettuce',
    name: 'Lettuce',
    emoji: '🥬',
    seedCost: 2,
    growDays: 2,
    sellPrice: 5,
    favouriteSeason: 'spring',
    leaf: '#7ec850',
    fruit: '#a8e063',
    blurb: 'Quick and steady, loves spring rain.',
  },
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    emoji: '🥕',
    seedCost: 3,
    growDays: 3,
    sellPrice: 8,
    favouriteSeason: 'spring',
    leaf: '#4da34d',
    fruit: '#ff8c2e',
    blurb: 'Sweet roots, ready in three days.',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    emoji: '🍅',
    seedCost: 5,
    growDays: 4,
    sellPrice: 14,
    favouriteSeason: 'summer',
    leaf: '#3e8e41',
    fruit: '#e63946',
    blurb: 'Sun-lover, pays best in summer.',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Sunflower',
    emoji: '🌻',
    seedCost: 4,
    growDays: 3,
    sellPrice: 11,
    favouriteSeason: 'summer',
    leaf: '#5a9e4b',
    fruit: '#ffc300',
    blurb: 'Tall and cheerful, a summer star.',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    emoji: '🍓',
    seedCost: 6,
    growDays: 4,
    sellPrice: 16,
    favouriteSeason: 'autumn',
    leaf: '#2f7d32',
    fruit: '#ff4d6d',
    blurb: 'Sweet autumn berries, worth the wait.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    emoji: '🎃',
    seedCost: 8,
    growDays: 5,
    sellPrice: 24,
    favouriteSeason: 'autumn',
    leaf: '#3a7d44',
    fruit: '#ff7b00',
    blurb: 'Slow giant, the autumn jackpot.',
  },
};

/** The order seeds appear in the shop panel. */
export const SEED_ORDER = ['lettuce', 'carrot', 'tomato', 'sunflower', 'strawberry', 'pumpkin'];

/** Look a crop up by id; returns undefined for unknown ids. */
export function cropById(id) {
  return CROPS[id];
}

/**
 * Growth stage of a planted crop: 0 seed, 1 sprout, 2 growing, 3 mature.
 * Stage boundaries split the crop's grow days into three even parts.
 */
export function growthStage(crop, daysGrown) {
  if (daysGrown >= crop.growDays) return 3;
  if (daysGrown <= 0) return 0;
  const third = crop.growDays / 3;
  if (daysGrown < third) return 1;
  if (daysGrown < third * 2) return 2;
  return 2;
}

/** Stage names shown in the bed tooltip line. */
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Ready!'];
