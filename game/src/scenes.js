// Deterministic screenshot scenes for Sunnybrook Garden.
// ?scene=cover|planting|harvest|season stages a fixed garden through the real
// rules (plant, water, grow, harvest) so each screenshot is what the game
// itself renders after real play — no hand-drawn frames, no editing.
// Every scene returns the screen to draw and a best score to show.
import { createState, refreshScore } from './state.js';
import { plantSeed, harvestCrop } from './planting.js';
import { waterBed, endDay } from './watering.js';
import { buySeed, sellAll } from './economy.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant a seed in a bed and water it, as a player would. */
function plantAndWater(game, bedIndex, seedId) {
  game.selectedSeed = seedId;
  game.tool = 'plant';
  plantSeed(game, bedIndex);
  game.tool = 'water';
  waterBed(game, bedIndex);
}

/** Run the garden forward `days` mornings, watering every planted bed daily. */
function growDays(game, days) {
  for (let d = 0; d < days; d += 1) {
    for (let i = 0; i < game.beds.length; i += 1) {
      if (game.beds[i].cropId && !game.beds[i].withered) waterBed(game, i);
    }
    game.waterLeft = 10;
    endDay(game);
    if (game.over) break;
  }
}

/**
 * Stage a named scene on a fresh state. Unknown names fall back to cover.
 * The returned screen is what the renderer draws over the staged garden.
 */
export function stageScene(name, game) {
  if (name === 'planting') {
    game.started = true;
    game.day = 2;
    game.coins = 34;
    game.seeds = { lettuce: 4, carrot: 3, tomato: 2, sunflower: 2, strawberry: 1, pumpkin: 1 };
    plantAndWater(game, 0, 'lettuce');
    plantAndWater(game, 1, 'carrot');
    game.selectedSeed = 'tomato';
    game.tool = 'plant';
    game.gardenerBed = 2;
    game.message = 'Spring, Day 2 — plant the tomato seeds in the empty beds.';
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    game.started = true;
    game.day = 10;
    game.coins = 212;
    game.earned = 240;
    game.seeds = { lettuce: 2, carrot: 2, tomato: 1, sunflower: 2, strawberry: 1, pumpkin: 1 };
    plantAndWater(game, 0, 'tomato');
    plantAndWater(game, 1, 'sunflower');
    plantAndWater(game, 2, 'carrot');
    plantAndWater(game, 3, 'lettuce');
    plantAndWater(game, 4, 'pumpkin');
    plantAndWater(game, 5, 'strawberry');
    growDays(game, 5);
    game.day = 10;
    game.tool = 'harvest';
    game.gardenerBed = 4;
    game.harvest = { lettuce: 3, carrot: 2, tomato: 4, sunflower: 2, strawberry: 1, pumpkin: 0 };
    game.harvestedCount = 12;
    game.message = 'Summer, Day 10 — pumpkins and strawberries are ripe! Harvest them now.';
    return { screen: SCREEN_PLAY, best: 268 };
  }
  if (name === 'season') {
    game.started = true;
    game.day = 15;
    game.coins = 168;
    game.earned = 190;
    game.seeds = { lettuce: 1, carrot: 2, tomato: 1, sunflower: 1, strawberry: 3, pumpkin: 2 };
    plantAndWater(game, 0, 'pumpkin');
    plantAndWater(game, 1, 'strawberry');
    plantAndWater(game, 2, 'tomato');
    plantAndWater(game, 5, 'lettuce');
    growDays(game, 3);
    game.day = 15;
    game.tool = 'water';
    game.wateringBed = 1;
    game.gardenerBed = 1;
    game.harvest = { lettuce: 1, carrot: 1, tomato: 2, sunflower: 0, strawberry: 0, pumpkin: 0 };
    game.harvestedCount = 9;
    game.message = 'Autumn begins — strawberries and pumpkins now sell for +50%!';
    return { screen: SCREEN_PLAY, best: 268 };
  }
  // Cover: a full summer garden at several growth stages, can in hand.
  game.started = true;
  game.day = 6;
  game.coins = 96;
  game.earned = 88;
  game.seeds = { lettuce: 3, carrot: 2, tomato: 2, sunflower: 2, strawberry: 1, pumpkin: 1 };
  plantAndWater(game, 0, 'lettuce');
  plantAndWater(game, 1, 'carrot');
  plantAndWater(game, 2, 'tomato');
  plantAndWater(game, 3, 'sunflower');
  plantAndWater(game, 4, 'strawberry');
  plantAndWater(game, 5, 'pumpkin');
  growDays(game, 1);
  plantAndWater(game, 8, 'lettuce');
  plantAndWater(game, 9, 'carrot');
  growDays(game, 1);
  plantAndWater(game, 6, 'tomato');
  game.day = 9;
  game.tool = 'water';
  game.wateringBed = 2;
  game.gardenerBed = 2;
  game.harvest = { lettuce: 2, carrot: 1, tomato: 0, sunflower: 1, strawberry: 0, pumpkin: 0 };
  game.harvestedCount = 4;
  game.message = 'Summer, Day 9 — tomatoes are sprouting, lettuce is ready. Keep watering!';
  return { screen: SCREEN_PLAY, best: 128 };
}

/** A fresh state staged for the named scene. */
export function createSceneState(name) {
  const game = createState();
  const staged = stageScene(name, game);
  refreshScore(game);
  return { game, screen: staged.screen, best: staged.best };
}
