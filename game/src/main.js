// Boot and the one loop for Sunnybrook Garden.
// ?scene=cover|planting|harvest|season stages a fixed scene through the real
// rules and paints it, setting window.__shotReady for screenshots. Without a
// scene the game runs live: title screen, play, and game over, with the best
// score kept in localStorage for the visit.
import { createState } from './state.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, VIEW_H, VIEW_W } from './render.js';
import { createInput } from './input.js';
import { createSceneState } from './scenes.js';

const BEST_KEY = 'sunnybrook-garden-best';
const params = new URLSearchParams(window.location.search);
const sceneName = params.get('scene');

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function announce(game, screen) {
  const text = screen === SCREEN_TITLE
    ? 'Sunnybrook Garden. Press Enter to play.'
    : game.over
      ? `${game.won ? 'You won!' : 'Game over.'} ${game.endReason} Score ${game.score}.`
      : `Day ${game.day}, ${game.coins} coins, score ${game.score}. ${game.message}`;
  if (status.textContent !== text) status.textContent = text;
}

if (sceneName) {
  // Screenshot mode: stage the scene, paint it twice, signal readiness.
  const staged = createSceneState(sceneName);
  let painted = 0;
  const best = Math.max(staged.best, readBest());
  function paint() {
    renderer.draw(staged.game, staged.screen);
    announce(staged.game, staged.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  // Live game.
  let game = createState();
  let screen = SCREEN_TITLE;
  let best = readBest();

  const hooks = {
    isTitle: () => screen === SCREEN_TITLE,
    isPlaying: () => screen === SCREEN_PLAY && !game.over,
    start: () => {
      game.started = true;
      screen = SCREEN_PLAY;
      game.message = 'Pick a seed, click a bed to plant it.';
    },
    restart: () => {
      game = createState();
      screen = SCREEN_PLAY;
      game.message = 'A fresh garden! Pick a seed, click a bed to plant it.';
    },
    afterAction: () => {
      if (game.over) {
        screen = SCREEN_OVER;
        if (game.score > best) {
          best = game.score;
          saveBest(best);
        }
      }
    },
    setHover: (bedIndex) => renderer.setHoverBed(bedIndex),
  };
  createInput(canvas, game, hooks);
  // Input captured `game` by reference at creation; keep the live object the
  // same one across restarts by swapping its fields instead of rebinding.
  const liveGame = game;
  const originalRestart = hooks.restart;
  hooks.restart = () => {
    const fresh = createState();
    for (const key of Object.keys(fresh)) liveGame[key] = fresh[key];
    screen = SCREEN_PLAY;
    liveGame.message = 'A fresh garden! Pick a seed, click a bed to plant it.';
  };
  void originalRestart;

  canvas.addEventListener('click', () => {
    if (screen === SCREEN_TITLE) hooks.start();
  });

  let last = performance.now();
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    void elapsed;
    if (game.over && screen !== SCREEN_OVER) {
      screen = SCREEN_OVER;
      if (game.score > best) {
        best = game.score;
        saveBest(best);
      }
    }
    renderer.draw(game, screen);
    announce(game, screen);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
