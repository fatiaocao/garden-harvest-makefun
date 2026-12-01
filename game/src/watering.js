// Watering and the day cycle: the watering can, soil moisture, overnight
// growth and withering. A crop only grows on a night its bed is moist; a bed
// left dry two nights in a row withers the crop in it. Water is limited to
// one can per day, so the player must choose which beds to keep alive.
import { cropById, growthStage } from './crops.js';
import { GOAL_COINS, GOAL_DAY, TOTAL_DAYS, seasonOfDay } from './seasons.js';
import { CAN_CAPACITY, DRY_PER_DAY, THIRSTY_BELOW, WITHER_AFTER_DRY_DAYS, refreshScore } from './state.js';

/** Water one bed: +60 moisture, one unit from the can. Returns false if dry. */
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (state.waterLeft <= 0) {
    state.message = 'The watering can is empty — it refills tomorrow morning.';
    return false;
  }
  state.waterLeft -= 1;
  bed.moisture = Math.min(100, bed.moisture + 60);
  bed.dryDays = 0;
  state.gardenerBed = bedIndex;
  state.wateringBed = bedIndex;
  state.message = `Watered bed ${bedIndex + 1}. Moisture ${bed.moisture}%.`;
  return true;
}

/**
 * End the day: grow every moist crop one day, dry the soil, wither crops
 * left dry too long, refill the can, and advance the calendar. Sets the
 * win/lose flags when the goal day or the final day is reached.
 */
export function endDay(state) {
  if (state.over) return;
  let grew = 0;
  let witheredToday = 0;
  for (const bed of state.beds) {
    if (!bed.cropId || bed.withered) continue;
    const crop = cropById(bed.cropId);
    if (bed.moisture >= THIRSTY_BELOW) {
      bed.daysGrown += 1;
      grew += 1;
    } else {
      bed.dryDays += 1;
      if (bed.dryDays >= WITHER_AFTER_DRY_DAYS) {
        bed.withered = true;
        state.witheredCount += 1;
        witheredToday += 1;
      }
    }
    bed.moisture = Math.max(0, bed.moisture - DRY_PER_DAY);
  }
  state.day += 1;
  state.waterLeft = CAN_CAPACITY;
  state.wateringBed = -1;
  state.harvestStreak = 0;
  refreshScore(state);
  const season = seasonOfDay(Math.min(state.day, TOTAL_DAYS));
  if (state.day > TOTAL_DAYS) {
    finishRun(state, false, 'The year is over.');
    return;
  }
  if (state.day === GOAL_DAY + 1) {
    if (state.coins >= GOAL_COINS) finishRun(state, true, `Goal reached: ${state.coins} coins banked!`);
    else finishRun(state, false, `Autumn ended with ${state.coins} of ${GOAL_COINS} coins.`);
    return;
  }
  const seasonChanged = state.day > 1 && seasonOfDay(state.day) !== seasonOfDay(state.day - 1);
  state.message = seasonChanged
    ? `A new season begins: ${season}! Crops in season pay +50%.`
    : witheredToday > 0
      ? `Day ${state.day}: ${grew} crop(s) grew, ${witheredToday} withered from thirst.`
      : `Day ${state.day}: ${grew} crop(s) grew overnight. Water what is thirsty!`;
}

/** Close the run with a win or a loss and a reason line. */
export function finishRun(state, won, reason) {
  state.over = true;
  state.won = won;
  state.endReason = reason;
  state.message = won
    ? `Harvest Festival! You won with ${state.coins} coins and ${state.harvestedCount} harvests.`
    : `Game over — ${reason} Score ${state.score}. Press R to play again.`;
}

/** Growth progress of a bed as 0..1 for the progress bar under each bed. */
export function growthProgress(bed) {
  if (!bed.cropId) return 0;
  const crop = cropById(bed.cropId);
  return Math.min(1, bed.daysGrown / crop.growDays);
}
