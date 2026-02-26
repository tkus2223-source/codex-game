const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const timerEl = document.getElementById('timer');
const messageEl = document.getElementById('message');

const GRAVITY = 0.8;
const MOVE_SPEED = 4;
const JUMP_SPEED = -14;
const LEVEL_TIME = 60;

const keys = {
  left: false,
  right: false,
  jumpPressed: false
};

const images = {
  player: new Image(),
  platform: new Image(),
  coin: new Image(),
  enemy: new Image(),
  background: new Image()
};

images.player.src = '/assets/player.svg';
images.platform.src = '/assets/platform.svg';
images.coin.src = '/assets/coin.svg';
images.enemy.src = '/assets/enemy.svg';
images.background.src = '/assets/background.svg';

function createInitialState() {
  return {
    gameOver: false,
    win: false,
    score: 0,
    lives: 3,
    timeRemaining: LEVEL_TIME,
    elapsedAccumulator: 0,
    player: {
      x: 40,
      y: 420,
      width: 42,
      height: 48,
      vx: 0,
      vy: 0,
      onGround: false
    },
    platforms: [
      { x: 0, y: 500, width: 960, height: 40 },
      { x: 120, y: 420, width: 180, height: 24 },
      { x: 360, y: 360, width: 160, height: 24 },
      { x: 600, y: 300, width: 150, height: 24 },
      { x: 780, y: 240, width: 120, height: 24 }
    ],
    coins: [
      { x: 170, y: 380, size: 24, collected: false },
      { x: 420, y: 320, size: 24, collected: false },
      { x: 655, y: 260, size: 24, collected: false },
      { x: 820, y: 200, size: 24, collected: false }
    ],
    enemies: [
      { x: 270, y: 470, width: 36, height: 30, vx: 1.4, minX: 220, maxX: 340 },
      { x: 650, y: 270, width: 36, height: 30, vx: 1.6, minX: 610, maxX: 710 }
    ],
    goal: { x: 905, y: 180, width: 24, height: 60 }
  };
}

let state = createInitialState();

function intersects(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function resetPlayerPosition() {
  state.player.x = 40;
  state.player.y = 420;
  state.player.vx = 0;
  state.player.vy = 0;
}

function restartGame() {
  state = createInitialState();
  messageEl.textContent = '';
  updateHud();
}

function updateHud() {
  scoreEl.textContent = String(state.score);
  livesEl.textContent = String(state.lives);
  timerEl.textContent = String(Math.max(0, Math.ceil(state.timeRemaining)));
}

function update(deltaSeconds) {
  if (state.gameOver) return;

  state.elapsedAccumulator += deltaSeconds;
  if (state.elapsedAccumulator >= 1) {
    state.timeRemaining -= Math.floor(state.elapsedAccumulator);
    state.elapsedAccumulator %= 1;
  }

  if (state.timeRemaining <= 0) {
    state.timeRemaining = 0;
    state.gameOver = true;
    messageEl.textContent = 'Time is up! Press R to try again.';
    updateHud();
    return;
  }

  const player = state.player;

  player.vx = 0;
  if (keys.left) player.vx = -MOVE_SPEED;
  if (keys.right) player.vx = MOVE_SPEED;

  if (keys.jumpPressed && player.onGround) {
    player.vy = JUMP_SPEED;
    player.onGround = false;
  }
  keys.jumpPressed = false;

  player.vy += GRAVITY;

  player.x += player.vx;
  if (player.x < 0) player.x = 0;
  if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

  player.y += player.vy;
  player.onGround = false;

  for (const platform of state.platforms) {
    if (intersects(player, platform)) {
      const previousBottom = player.y + player.height - player.vy;
      const previousTop = player.y - player.vy;

      if (previousBottom <= platform.y + 8) {
        player.y = platform.y - player.height;
        player.vy = 0;
        player.onGround = true;
      } else if (previousTop >= platform.y + platform.height - 8) {
        player.y = platform.y + platform.height;
        player.vy = 0;
      }
    }
  }

  if (player.y > canvas.height + 120) {
    state.lives -= 1;
    if (state.lives <= 0) {
      state.gameOver = true;
      messageEl.textContent = 'You are out of lives! Press R to restart.';
    }
    resetPlayerPosition();
  }

  for (const coin of state.coins) {
    if (coin.collected) continue;
    const coinRect = { x: coin.x, y: coin.y, width: coin.size, height: coin.size };
    if (intersects(player, coinRect)) {
      coin.collected = true;
      state.score += 100;
    }
  }

  for (const enemy of state.enemies) {
    enemy.x += enemy.vx;
    if (enemy.x < enemy.minX || enemy.x + enemy.width > enemy.maxX) {
      enemy.vx *= -1;
    }

    if (intersects(player, enemy)) {
      state.lives -= 1;
      if (state.lives <= 0) {
        state.gameOver = true;
        messageEl.textContent = 'Enemy got you! Press R to restart.';
      }
      resetPlayerPosition();
      break;
    }
  }

  const allCoinsCollected = state.coins.every((coin) => coin.collected);
  if (allCoinsCollected && intersects(player, state.goal)) {
    state.win = true;
    state.gameOver = true;
    state.score += Math.max(0, Math.floor(state.timeRemaining) * 10);
    messageEl.textContent = 'You win! Press R to play again.';
  }

  updateHud();
}

function drawSpriteOrFallback(image, x, y, width, height, fallbackColor) {
  if (image.complete && image.naturalWidth > 0) {
    ctx.drawImage(image, x, y, width, height);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(x, y, width, height);
  }
}

function render() {
  drawSpriteOrFallback(images.background, 0, 0, canvas.width, canvas.height, '#6cb6ff');

  for (const platform of state.platforms) {
    drawSpriteOrFallback(images.platform, platform.x, platform.y, platform.width, platform.height, '#69563a');
  }

  for (const coin of state.coins) {
    if (coin.collected) continue;
    drawSpriteOrFallback(images.coin, coin.x, coin.y, coin.size, coin.size, '#ffd700');
  }

  for (const enemy of state.enemies) {
    drawSpriteOrFallback(images.enemy, enemy.x, enemy.y, enemy.width, enemy.height, '#c94b4b');
  }

  const goalColor = state.coins.every((coin) => coin.collected) ? '#2bef85' : '#7f97c0';
  ctx.fillStyle = goalColor;
  ctx.fillRect(state.goal.x, state.goal.y, state.goal.width, state.goal.height);

  drawSpriteOrFallback(
    images.player,
    state.player.x,
    state.player.y,
    state.player.width,
    state.player.height,
    '#2d55ff'
  );

  if (!state.coins.every((coin) => coin.collected)) {
    ctx.fillStyle = '#102447';
    ctx.font = '18px sans-serif';
    ctx.fillText('Collect all coins before reaching the goal!', 18, 34);
  }
}

let lastTimestamp = performance.now();
function gameLoop(timestamp) {
  const deltaSeconds = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  update(deltaSeconds);
  render();
  requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (event.key === 'a' || event.key === 'ArrowLeft') keys.left = true;
  if (event.key === 'd' || event.key === 'ArrowRight') keys.right = true;
  if (event.key === 'w' || event.key === 'ArrowUp' || event.key === ' ') keys.jumpPressed = true;
  if (event.key === 'r' || event.key === 'R') restartGame();
});

window.addEventListener('keyup', (event) => {
  if (event.key === 'a' || event.key === 'ArrowLeft') keys.left = false;
  if (event.key === 'd' || event.key === 'ArrowRight') keys.right = false;
});

updateHud();
requestAnimationFrame(gameLoop);
