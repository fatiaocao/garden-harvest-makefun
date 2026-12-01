// Canvas renderer for Sunnybrook Garden: every pixel of the game, drawn with
// the 2D canvas API and the game's own palette. The beds are the visual
// centre: soil colour shows moisture, each crop has a distinct shape at each
// growth stage, and the gardener stands below the beds holding a watering can.
// The side panel carries the seed shop, the harvest backpack and the season
// calendar, so one frame shows the whole gardening loop.
import { STAGE_NAMES, cropById, growthStage } from './crops.js';
import { SEASON_INFO, SEASONS, TOTAL_DAYS, dayInSeason, seasonMultiplier, seasonOfDay, multiplierLabel, GOAL_COINS, GOAL_DAY } from './seasons.js';
import { BED_COLS, BED_ROWS, goalProgress } from './state.js';
import { growthProgress } from './watering.js';
import { backpackCount, saleValue } from './economy.js';
import { backpackRows, seedShopRows } from './inventory.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
const BED_X = 24;
const BED_Y = 76;
const BED_W = 200;
const BED_H = 150;
const BED_GAP_X = 14;
const BED_GAP_Y = 12;
const PANEL_X = 884;
const PANEL_W = 372;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: BED_X + col * (BED_W + BED_GAP_X),
    y: BED_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
    cx: BED_X + col * (BED_W + BED_GAP_X) + BED_W / 2,
    cy: BED_Y + row * (BED_H + BED_GAP_Y) + BED_H / 2,
  };
}

/** Hit rectangles the input module uses: beds, shop rows, buttons. */
export function hitAreas(state) {
  const areas = { beds: [], shop: [], buttons: {} };
  for (let i = 0; i < BED_COLS * BED_ROWS; i += 1) {
    const r = bedRect(i);
    areas.beds.push({ x: r.x, y: r.y, w: r.w, h: r.h });
  }
  const rows = seedShopRows(state);
  rows.forEach((row, i) => {
    areas.shop.push({ x: PANEL_X + 8, y: 108 + i * 40, w: PANEL_W - 16, h: 36, cropId: row.crop.id });
  });
  areas.buttons.endDay = { x: 1060, y: 10, w: 120, h: 40 };
  areas.buttons.sell = { x: PANEL_X + 8, y: 486, w: 170, h: 30 };
  areas.buttons.toolPlant = { x: 24, y: 656, w: 120, h: 36 };
  areas.buttons.toolWater = { x: 152, y: 656, w: 120, h: 36 };
  areas.buttons.toolHarvest = { x: 280, y: 656, w: 120, h: 36 };
  return areas;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const state = { hoverBed: -1, hoverShop: -1 };

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(game) {
    const season = SEASON_INFO[seasonOfDay(game.day)];
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff8d6';
    ctx.beginPath();
    ctx.arc(1180, 46, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fce6e';
    ctx.fillRect(0, 60, VIEW_W, VIEW_H - 60);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, 60, VIEW_W, 6);
  }

  function drawHud(game) {
    ctx.fillStyle = '#2e5d33';
    ctx.fillRect(0, 0, VIEW_W, 60);
    ctx.fillStyle = '#fffbe8';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌻 Sunnybrook Garden', 16, 31);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`🪙 ${game.coins}`, 330, 31);
    ctx.fillStyle = '#fffbe8';
    const season = SEASON_INFO[seasonOfDay(game.day)];
    ctx.fillText(`${season.name} · Day ${game.day}/${TOTAL_DAYS}`, 470, 31);
    ctx.fillText(`Score ${game.score}`, 700, 31);
    ctx.font = '15px sans-serif';
    ctx.fillText(`Goal ${GOAL_COINS} coins by Day ${GOAL_DAY}`, 820, 24);
    const px = 820;
    const pw = 220;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(px, 36, pw, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    roundRect(px, 36, pw * goalProgress(game), 10, 5);
    ctx.fill();
    ctx.fillStyle = game.over ? '#9aa' : '#4caf50';
    roundRect(1060, 10, 120, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌙 End Day (E)', 1120, 31);
    ctx.textAlign = 'left';
  }

  function drawPlant(bed, rect) {
    const crop = cropById(bed.cropId);
    const stage = growthStage(crop, bed.daysGrown);
    const cx = rect.cx;
    const base = rect.y + rect.h - 34;
    if (bed.withered) {
      ctx.strokeStyle = '#6d4c2f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 14, base);
      ctx.lineTo(cx - 4, base - 34);
      ctx.moveTo(cx + 12, base);
      ctx.lineTo(cx + 2, base - 28);
      ctx.stroke();
      ctx.fillStyle = '#8d6e63';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WITHERED — click to clear', cx, rect.y + 18);
      return;
    }
    if (stage === 0) {
      ctx.fillStyle = '#5d4037';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.arc(cx + i * 22, base - 4, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fffbe8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('seeds sown', cx, rect.y + 18);
      return;
    }
    const height = stage === 1 ? 26 : stage === 2 ? 48 : 62;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - height);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 14, base - height * 0.55, 16, 8, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 1) {
      ctx.fillStyle = '#fffbe8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('sprout', cx, rect.y + 18);
      return;
    }
    if (stage === 2) {
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.arc(cx, base - height - 6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbe8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('growing', cx, rect.y + 18);
      return;
    }
    // Mature: a distinct fruit for every crop.
    if (crop.id === 'sunflower') {
      ctx.fillStyle = crop.fruit;
      for (let p = 0; p < 8; p += 1) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 16, base - height - 10 + Math.sin(a) * 16, 10, 6, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6d4c2f';
      ctx.beginPath();
      ctx.arc(cx, base - height - 10, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'pumpkin') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx, base - 22, 30, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c85a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, base - 44);
      ctx.lineTo(cx, base);
      ctx.stroke();
    } else if (crop.id === 'lettuce') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx, base - 18, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5da83f';
      ctx.beginPath();
      ctx.arc(cx - 8, base - 26, 10, 0, Math.PI * 2);
      ctx.arc(cx + 8, base - 26, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Tomato, strawberry, carrot: round fruit clustered on the plant.
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy, r] of [[-16, -30, 10], [14, -36, 10], [0, -52, 11]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, base + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (crop.id === 'carrot') {
        ctx.fillStyle = '#ff8c2e';
        ctx.beginPath();
        ctx.moveTo(cx - 8, base - 2);
        ctx.lineTo(cx + 8, base - 2);
        ctx.lineTo(cx, base + 14);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (stage === 3) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 10);
      ctx.stroke();
      ctx.fillStyle = '#3a2b00';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ READY — click to harvest ✦', cx, rect.y + 18);
    }
  }

  function drawBeds(game) {
    for (let i = 0; i < game.beds.length; i += 1) {
      const bed = game.beds[i];
      const r = bedRect(i);
      const moist = bed.moisture >= 30;
      ctx.fillStyle = bed.withered ? '#8d7b68' : moist ? '#6b4226' : '#a9805a';
      roundRect(r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      roundRect(r.x + 6, r.y + 26, r.w - 12, r.h - 52, 8);
      ctx.fill();
      if (i === state.hoverBed) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        roundRect(r.x, r.y, r.w, r.h, 12);
        ctx.stroke();
      }
      if (i === game.gardenerBed) {
        ctx.strokeStyle = 'rgba(255,217,77,0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        roundRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12, 10);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (bed.cropId) drawPlant(bed, r);
      else {
        ctx.fillStyle = 'rgba(255,251,232,0.75)';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty bed — click to plant', r.cx, r.cy + 4);
      }
      // Moisture + growth bars under each bed.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(r.x + 10, r.y + r.h - 22, r.w - 20, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#4db2ff';
      roundRect(r.x + 10, r.y + r.h - 22, (r.w - 20) * (bed.moisture / 100), 7, 3);
      ctx.fill();
      if (bed.cropId && !bed.withered) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        roundRect(r.x + 10, r.y + r.h - 12, r.w - 20, 6, 3);
        ctx.fill();
        ctx.fillStyle = '#8fce6e';
        roundRect(r.x + 10, r.y + r.h - 12, (r.w - 20) * growthProgress(bed), 6, 3);
        ctx.fill();
        const crop = cropById(bed.cropId);
        ctx.fillStyle = '#fffbe8';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${crop.emoji} ${crop.name} · ${STAGE_NAMES[growthStage(crop, bed.daysGrown)]}`, r.x + 10, r.y + r.h - 28);
        ctx.textAlign = 'right';
        ctx.fillText(`💧${Math.round(bed.moisture)}%`, r.x + r.w - 10, r.y + r.h - 28);
        ctx.textAlign = 'left';
      }
    }
  }

  function drawGardener(game) {
    // The gardener stands on the grass strip right of the tool buttons; a
    // dashed ring marks the bed they are standing at.
    const gx = 700;
    const gy = 700;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 2, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: green apron over a shirt.
    ctx.fillStyle = '#3f7d4e';
    roundRect(gx - 18, gy - 58, 36, 58, 10);
    ctx.fill();
    ctx.fillStyle = '#f2c184';
    ctx.beginPath();
    ctx.arc(gx, gy - 72, 16, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#e8c15a';
    ctx.beginPath();
    ctx.ellipse(gx, gy - 80, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx, gy - 84, 15, Math.PI, 0);
    ctx.fill();
    // Arm holding the watering can out to the side.
    ctx.strokeStyle = '#f2c184';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(gx + 14, gy - 48);
    ctx.lineTo(gx + 44, gy - 34);
    ctx.stroke();
    ctx.fillStyle = '#3a7bd5';
    roundRect(gx + 38, gy - 44, 34, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#2c5da0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx + 70, gy - 38);
    ctx.lineTo(gx + 86, gy - 26);
    ctx.stroke();
    ctx.fillStyle = '#2c5da0';
    ctx.beginPath();
    ctx.arc(gx + 88, gy - 24, 5, 0, Math.PI * 2);
    ctx.fill();
    // Water droplets when watering, and the can's water gauge.
    if (game.wateringBed >= 0) {
      const target = bedRect(game.wateringBed);
      ctx.fillStyle = '#4db2ff';
      for (let d = 0; d < 6; d += 1) {
        ctx.beginPath();
        ctx.arc(target.cx - 30 + d * 12, target.y + target.h - 30 - (d % 2) * 14, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#fffbe8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`💧 Can: ${game.waterLeft}/10 · Tool: ${game.tool} (keys 1/2/3)`, 560, 584);
    // Tool buttons.
    const tools = [['plant', '🌱 Plant', 24], ['water', '💧 Water', 152], ['harvest', '🧺 Harvest', 280]];
    for (const [tool, label, x] of tools) {
      ctx.fillStyle = game.tool === tool ? '#ffd94d' : '#fffbe8';
      roundRect(x, 656, 120, 36, 8);
      ctx.fill();
      ctx.fillStyle = '#2e5d33';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + 60, 675);
    }
    ctx.textAlign = 'left';
  }

  function drawSeedShop(game) {
    ctx.fillStyle = '#fffbe8';
    roundRect(PANEL_X, 76, PANEL_W, 288, 12);
    ctx.fill();
    ctx.fillStyle = '#2e5d33';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('🌱 Seed Shop — click a row to buy', PANEL_X + 12, 98);
    const rows = seedShopRows(game);
    rows.forEach((row, i) => {
      const y = 108 + i * 40;
      const selected = game.selectedSeed === row.crop.id;
      ctx.fillStyle = selected ? '#ffe9a8' : i % 2 ? '#f4ecd2' : '#fffbe8';
      roundRect(PANEL_X + 8, y, PANEL_W - 16, 36, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#e07b39';
        ctx.lineWidth = 2;
        roundRect(PANEL_X + 8, y, PANEL_W - 16, 36, 8);
        ctx.stroke();
      }
      const mult = seasonMultiplier(row.crop, game.day);
      ctx.fillStyle = '#2e5d33';
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${row.crop.emoji} ${row.crop.name} · ${row.crop.growDays}d · ${row.crop.seedCost}🪙`, PANEL_X + 16, y + 18);
      ctx.textAlign = 'right';
      ctx.fillStyle = mult > 1 ? '#c85a00' : mult < 1 ? '#888' : '#2e5d33';
      ctx.fillText(`own ${row.owned} · sell ${saleValue(row.crop, game.day)}🪙 ${multiplierLabel(mult)}`, PANEL_X + PANEL_W - 16, y + 18);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = '#5d4037';
    ctx.font = '12px sans-serif';
    ctx.fillText('Keys 4–9 pick a seed. In-season crops sell for +50%.', PANEL_X + 12, 352);
  }

  function drawBackpack(game) {
    ctx.fillStyle = '#fffbe8';
    roundRect(PANEL_X, 376, PANEL_W, 144, 12);
    ctx.fill();
    ctx.fillStyle = '#2e5d33';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`🧺 Harvest Backpack (${backpackCount(game)})`, PANEL_X + 12, 400);
    const rows = backpackRows(game);
    const shown = rows.slice(0, 3);
    ctx.font = '15px sans-serif';
    if (rows.length === 0) {
      ctx.fillStyle = '#8a7a5a';
      ctx.fillText('Empty — harvest ripe crops to fill it.', PANEL_X + 12, 428);
    } else {
      shown.forEach((row, i) => {
        ctx.fillStyle = '#2e5d33';
        ctx.fillText(`${row.crop.emoji} ${row.crop.name} × ${row.count}  →  ${saleValue(row.crop, game.day) * row.count}🪙`, PANEL_X + 12, 428 + i * 22);
      });
      if (rows.length > 3) {
        ctx.fillStyle = '#8a7a5a';
        ctx.font = '13px sans-serif';
        ctx.fillText(`…and ${rows.length - 3} more kind(s) in the pack.`, PANEL_X + 12, 428 + 3 * 22);
      }
    }
    ctx.fillStyle = game.coins >= 0 && backpackCount(game) > 0 ? '#4caf50' : '#9aa';
    roundRect(PANEL_X + 8, 486, 170, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💰 Sell All (S)', PANEL_X + 93, 501);
    ctx.fillStyle = '#5d4037';
    ctx.font = '11px sans-serif';
    ctx.fillText(`Streak ${game.harvestStreak} · 3+ a day = combo`, PANEL_X + 280, 501);
    ctx.textAlign = 'left';
  }

  function drawCalendar(game) {
    ctx.fillStyle = '#fffbe8';
    roundRect(PANEL_X, 532, PANEL_W, 260, 12);
    ctx.fill();
    const season = SEASON_INFO[seasonOfDay(game.day)];
    ctx.fillStyle = '#2e5d33';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`📅 ${season.name} — Day ${dayInSeason(game.day)} of 7`, PANEL_X + 12, 556);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#5d4037';
    ctx.fillText(season.tip, PANEL_X + 12, 576);
    // Week strip: seven day boxes, today highlighted.
    for (let d = 0; d < 7; d += 1) {
      const x = PANEL_X + 12 + d * 50;
      const isToday = d + 1 === dayInSeason(game.day);
      ctx.fillStyle = isToday ? season.color : '#e8e0c8';
      roundRect(x, 588, 44, 40, 8);
      ctx.fill();
      ctx.fillStyle = isToday ? '#fff' : '#5d4037';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(d + 1), x + 22, 613);
      ctx.textAlign = 'left';
    }
    // Season progress bar across the year.
    ctx.fillStyle = '#e8e0c8';
    roundRect(PANEL_X + 12, 644, PANEL_W - 24, 12, 6);
    ctx.fill();
    SEASONS.forEach((name, i) => {
      ctx.fillStyle = SEASON_INFO[name].color;
      const w = (PANEL_W - 24) / 4;
      roundRect(PANEL_X + 12 + i * w, 644, w - 2, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(SEASON_INFO[name].name, PANEL_X + 12 + i * w + w / 2, 674);
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2e5d33';
    ctx.font = '13px sans-serif';
    ctx.fillText('🌸 Spring  ☀️ Summer  🍂 Autumn  ❄️ Winter', PANEL_X + 12, 696);
    ctx.fillStyle = '#c85a00';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`🏆 Goal: ${GOAL_COINS} coins by end of Day ${GOAL_DAY} (autumn).`, PANEL_X + 12, 720);
    ctx.fillStyle = '#5d4037';
    ctx.font = '13px sans-serif';
    ctx.fillText('Crops left dry 2 days wither. Winter pays half.', PANEL_X + 12, 744);
    ctx.fillText('Arrow keys move the gardener · E ends the day.', PANEL_X + 12, 766);
  }

  function drawMessage(game) {
    ctx.fillStyle = '#2e5d33';
    ctx.fillRect(0, 712, VIEW_W, 88);
    ctx.fillStyle = '#fffbe8';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'left';
    const lines = [game.message];
    ctx.fillText(lines[0], 24, 742);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#cfe8c0';
    ctx.fillText('Click a bed to plant / water / harvest with the active tool · Click a seed row to select it · R restarts after game over', 24, 770);
  }

  function drawTitle(game) {
    ctx.fillStyle = 'rgba(20,40,20,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fffbe8';
    roundRect(290, 170, 700, 420, 20);
    ctx.fill();
    ctx.fillStyle = '#2e5d33';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌻 Sunnybrook Garden', 640, 250);
    ctx.font = '19px sans-serif';
    ctx.fillText('Grow a garden, beat the seasons, bank 300 coins', 640, 292);
    ctx.fillText('before autumn ends — Day 21.', 640, 320);
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'left';
    const tips = [
      '🌱 Pick a seed, click a bed to plant it.',
      '💧 Water beds every day — dry crops stop growing and wither.',
      '🧺 Harvest ripe crops, sell them from the backpack.',
      '📅 In-season crops sell for +50%. Pumpkins love autumn.',
      '⌨️  Keys: 1–3 tools · 4–9 seeds · E end day · S sell · R restart.',
    ];
    tips.forEach((tip, i) => ctx.fillText(tip, 360, 360 + i * 30));
    ctx.fillStyle = '#4caf50';
    roundRect(490, 520, 300, 48, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click or press Enter to play', 640, 550);
    ctx.textAlign = 'left';
  }

  function drawOver(game) {
    ctx.fillStyle = 'rgba(20,40,20,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fffbe8';
    roundRect(340, 220, 600, 320, 20);
    ctx.fill();
    ctx.fillStyle = game.won ? '#2e7d32' : '#b03a2e';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.won ? '🏆 Harvest Festival!' : '🥀 Season Over', 640, 300);
    ctx.fillStyle = '#2e5d33';
    ctx.font = '19px sans-serif';
    ctx.fillText(game.endReason, 640, 344);
    ctx.fillText(`Coins ${game.coins} · Harvests ${game.harvestedCount} · Score ${game.score}`, 640, 380);
    ctx.fillText(`Withered ${game.witheredCount} · Best score this visit is saved.`, 640, 410);
    ctx.fillStyle = '#4caf50';
    roundRect(490, 450, 300, 48, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press R to play again', 640, 480);
    ctx.textAlign = 'left';
  }

  function draw(game, screen) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    drawSky(game);
    drawHud(game);
    drawBeds(game);
    drawGardener(game);
    drawSeedShop(game);
    drawBackpack(game);
    drawCalendar(game);
    drawMessage(game);
    if (screen === SCREEN_TITLE) drawTitle(game);
    if (screen === SCREEN_OVER) drawOver(game);
  }

  return { draw, setHoverBed: (i) => { state.hoverBed = i; }, setHoverShop: (i) => { state.hoverShop = i; } };
}
