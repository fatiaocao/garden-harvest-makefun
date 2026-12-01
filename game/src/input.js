// Mouse and keyboard input for Sunnybrook Garden.
// Clicks hit beds, seed rows, tool buttons and the End Day / Sell buttons;
// keys mirror every click so the game plays fully from the keyboard.
import { SEED_ORDER } from './crops.js';
import { buySeed, sellAll } from './economy.js';
import { clearWithered, harvestCrop, isRipe, plantSeed } from './planting.js';
import { endDay, waterBed } from './watering.js';
import { hitAreas } from './render.js';

function inside(area, x, y) {
  return area && x >= area.x && x < area.x + area.w && y >= area.y && y < area.y + area.h;
}

/** Act on one bed click with the currently active tool. */
function actOnBed(game, bedIndex) {
  const bed = game.beds[bedIndex];
  if (!bed) return;
  game.gardenerBed = bedIndex;
  if (bed.withered) {
    clearWithered(game, bedIndex);
    return;
  }
  if (game.tool === 'plant') {
    if (bed.cropId === null) plantSeed(game, bedIndex);
    else if (isRipe(game, bedIndex)) harvestCrop(game, bedIndex);
    else game.message = 'That bed is growing — water it or wait for it to ripen.';
  } else if (game.tool === 'water') {
    waterBed(game, bedIndex);
  } else if (game.tool === 'harvest') {
    if (bed.cropId === null) game.message = 'Nothing planted in that bed yet.';
    else harvestCrop(game, bedIndex);
  }
}

export function createInput(canvas, game, hooks) {
  const areas = () => hitAreas(game);

  function onClick(event) {
    if (!hooks.isPlaying()) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 800;
    const hit = areas();
    if (inside(hit.buttons.endDay, x, y)) {
      endDay(game);
      hooks.afterAction();
      return;
    }
    if (inside(hit.buttons.sell, x, y)) {
      sellAll(game);
      hooks.afterAction();
      return;
    }
    for (const [tool, area] of [['plant', hit.buttons.toolPlant], ['water', hit.buttons.toolWater], ['harvest', hit.buttons.toolHarvest]]) {
      if (inside(area, x, y)) {
        game.tool = tool;
        game.message = `Tool: ${tool}. Click a bed to ${tool === 'plant' ? 'plant a seed' : tool === 'water' ? 'water it' : 'harvest it'}.`;
        hooks.afterAction();
        return;
      }
    }
    for (let i = 0; i < hit.shop.length; i += 1) {
      if (inside(hit.shop[i], x, y)) {
        const cropId = hit.shop[i].cropId;
        if (game.selectedSeed === cropId) buySeed(game, cropId);
        else {
          game.selectedSeed = cropId;
          game.tool = 'plant';
          game.message = `Selected ${cropId} seeds — click an empty bed to plant.`;
        }
        hooks.afterAction();
        return;
      }
    }
    for (let i = 0; i < hit.beds.length; i += 1) {
      if (inside(hit.beds[i], x, y)) {
        actOnBed(game, i);
        hooks.afterAction();
        return;
      }
    }
  }

  function onKey(event) {
    const key = event.key.toLowerCase();
    if (hooks.isTitle() && (key === 'enter' || key === ' ')) {
      hooks.start();
      event.preventDefault();
      return;
    }
    if (game.over && key === 'r') {
      hooks.restart();
      return;
    }
    if (!hooks.isPlaying()) return;
    if (key === '1') game.tool = 'plant';
    else if (key === '2') game.tool = 'water';
    else if (key === '3') game.tool = 'harvest';
    else if (key === 'e') { endDay(game); hooks.afterAction(); return; }
    else if (key === 's') { sellAll(game); hooks.afterAction(); return; }
    else if (key === 'r') { hooks.restart(); return; }
    else if (key >= '4' && key <= '9') {
      const cropId = SEED_ORDER[Number(key) - 4];
      if (cropId) {
        game.selectedSeed = cropId;
        game.tool = 'plant';
        game.message = `Selected ${cropId} seeds — click an empty bed to plant.`;
      }
    } else if (key === 'arrowleft' || key === 'arrowright' || key === 'arrowup' || key === 'arrowdown') {
      const cols = 4;
      let bed = game.gardenerBed;
      if (key === 'arrowleft') bed = Math.max(0, bed - 1);
      if (key === 'arrowright') bed = Math.min(11, bed + 1);
      if (key === 'arrowup') bed = Math.max(0, bed - cols);
      if (key === 'arrowdown') bed = Math.min(11, bed + cols);
      game.gardenerBed = bed;
      event.preventDefault();
      return;
    } else if (key === ' ' || key === 'enter') {
      actOnBed(game, game.gardenerBed);
      hooks.afterAction();
      return;
    }
    hooks.afterAction();
  }

  function onMove(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 800;
    const hit = areas();
    let found = -1;
    hit.beds.forEach((bed, i) => { if (inside(bed, x, y)) found = i; });
    hooks.setHover(found);
  }

  canvas.addEventListener('click', onClick);
  canvas.addEventListener('mousemove', onMove);
  window.addEventListener('keydown', onKey);
}
