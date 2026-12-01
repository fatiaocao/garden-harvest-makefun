// Seasons and the calendar for Sunnybrook Garden.
// A year is four seasons of seven days each (28 days). Every crop has one
// favourite season: harvests in that season pay a 50% bonus, harvests in the
// opposite season pay half. The calendar strip in the side panel shows the
// current week so the player can plan what to plant and when.
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

export const SEASON_INFO = {
  spring: { name: 'Spring', color: '#8fce6e', sky: '#bfe8a8', opposite: 'autumn', tip: 'Lettuce & carrots thrive.' },
  summer: { name: 'Summer', color: '#f4b942', sky: '#ffe9a8', opposite: 'winter', tip: 'Tomatoes & sunflowers thrive.' },
  autumn: { name: 'Autumn', color: '#e07b39', sky: '#f7c9a0', opposite: 'spring', tip: 'Strawberries & pumpkins thrive.' },
  winter: { name: 'Winter', color: '#7fb3d5', sky: '#d6e9f5', opposite: 'summer', tip: 'Cold days: harvests pay half.' },
};

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
/** Win the game by banking this many coins before the end of autumn (day 21). */
export const GOAL_COINS = 300;
/** The last day the goal can still be met. */
export const GOAL_DAY = 21;

/** Season of an absolute day number (1-based). */
export function seasonOfDay(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[index];
}

/** Day within its season (1..7). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/**
 * Price multiplier for harvesting `crop` on `day`: 1.5 in its favourite
 * season, 0.5 in the opposite season, 1.0 otherwise.
 */
export function seasonMultiplier(crop, day) {
  const season = seasonOfDay(day);
  if (season === crop.favouriteSeason) return 1.5;
  if (season === SEASON_INFO[crop.favouriteSeason].opposite) return 0.5;
  return 1;
}

/** Human label for the multiplier, e.g. "+50%". */
export function multiplierLabel(multiplier) {
  if (multiplier > 1) return `+${Math.round((multiplier - 1) * 100)}%`;
  if (multiplier < 1) return `-${Math.round((1 - multiplier) * 100)}%`;
  return '±0%';
}
