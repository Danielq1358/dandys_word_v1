// DOM elements
const game = document.getElementById("game");
const livesText = document.getElementById("lives");
const levelText = document.getElementById("level");
const menu = document.getElementById("menu");
const gameContainer = document.getElementById("gameContainer");
const loadingScreen = document.getElementById("loadingScreen");
const progressBar = document.getElementById("progress");

const collectSound = document.getElementById("collectSound");
const hitSound = document.getElementById("hitSound");

// Game state
const state = {
  playerX: 50,
  playerY: 180,
  lives: 3,
  level: 1,
  enemies: [],
  stars: [],
  lastHitAt: 0,
  hitCooldownMs: 500,
};

let player = null;

function setText() {
  livesText.textContent = state.lives;
  levelText.textContent = state.level;
}

function setPlayerPosition() {
  if (!player) return;

  const maxX = 760;
  const maxY = 360;

  state.playerX = Math.min(Math.max(0, state.playerX), maxX);
  state.playerY = Math.min(Math.max(0, state.playerY), maxY);

  player.style.left = `${state.playerX}px`;
  player.style.top = `${state.playerY}px`;
}

function createPlayer() {
  player = document.createElement("div");
  player.id = "player";
  game.appendChild(player);
  setPlayerPosition();
}

function clamp(v, min, max) {
  return Math.min(Math.max(v, min), max);
}

function updateLoading() {
  let progress = 0;
  const interval = setInterval(() => {
    progress += 10;
    progressBar.style.width = `${progress}%`;

    if (progress >= 100) {
      clearInterval(interval);
      loadingScreen.style.display = "none";
      menu.style.display = "block";
    }
  }, 200);
}

function startGame() {
  menu.style.display = "none";
  gameContainer.style.display = "block";
  state.playerX = 50;
  state.playerY = 180;
  state.lives = 3;
  state.level = 1;
  setText();
  setupLevel();
}

function setupLevel() {
  game.innerHTML = "";
  state.enemies = [];
  state.stars = [];

  createPlayer();

  const starsCount = state.level + 2;
  for (let i = 0; i < starsCount; i++) {
    const star = document.createElement("div");
    star.className = "star";
    star.style.top = `${Math.random() * 360}px`;
    star.style.left = `${Math.random() * 760}px`;
    game.appendChild(star);
    state.stars.push(star);
  }

  const enemiesCount = state.level;
  for (let i = 0; i < enemiesCount; i++) {
    const enemy = document.createElement("div");
    enemy.className = "enemy";
    enemy.style.top = `${Math.random() * 360}px`;
    enemy.style.left = `${Math.random() * 760}px`;
    game.appendChild(enemy);
    state.enemies.push(enemy);
  }
}

const keyState = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
  w: false,
  a: false,
  s: false,
  d: false,
  W: false,
  A: false,
  S: false,
  D: false,
};

function handlePlayerInput(dt) {
  if (!player || dt <= 0) return;

  let moveX = 0;
  let moveY = 0;

  if (keyState.ArrowUp || keyState.w || keyState.W) moveY -= 1;
  if (keyState.ArrowDown || keyState.s || keyState.S) moveY += 1;
  if (keyState.ArrowLeft || keyState.a || keyState.A) moveX -= 1;
  if (keyState.ArrowRight || keyState.d || keyState.D) moveX += 1;

  if (moveX === 0 && moveY === 0) return;

  const speed = 260; // px per second
  const magnitude = Math.hypot(moveX, moveY);
  moveX = (moveX / magnitude) * speed * dt;
  moveY = (moveY / magnitude) * speed * dt;

  state.playerX += moveX;
  state.playerY += moveY;

  setPlayerPosition();
}

document.addEventListener("keydown", event => {
  if (event.key in keyState) {
    keyState[event.key] = true;
  }
});

document.addEventListener("keyup", event => {
  if (event.key in keyState) {
    keyState[event.key] = false;
  }
});

function collision(a, b) {
  return !(
    a.right < b.left ||
    a.left > b.right ||
    a.bottom < b.top ||
    a.top > b.bottom
  );
}

function moveEnemies(dt) {
  if (dt <= 0) return;

  const baseSpeed = 70;
  const speedFactor = baseSpeed + state.level * 15;

  state.enemies.forEach(enemy => {
    const ex = parseFloat(enemy.style.left);
    const ey = parseFloat(enemy.style.top);

    const dx = state.playerX - ex;
    const dy = state.playerY - ey;
    const distance = Math.max(Math.hypot(dx, dy), 0.1);

    enemy.style.left = `${ex + (dx / distance) * speedFactor * dt}px`;
    enemy.style.top = `${ey + (dy / distance) * speedFactor * dt}px`;
  });
}

function checkCollisions() {
  const pRect = player.getBoundingClientRect();
  const now = Date.now();

  state.enemies.forEach(enemy => {
    if (collision(pRect, enemy.getBoundingClientRect())) {
      if (now - state.lastHitAt > state.hitCooldownMs) {
        state.lastHitAt = now;
        state.lives -= 1;
        hitSound.currentTime = 0;
        hitSound.play();
        setText();

        if (state.lives <= 0) {
          alert("Game Over");
          location.reload();
        }
      }
    }
  });

  state.stars.forEach(star => {
    if (star.style.display !== "none" && collision(pRect, star.getBoundingClientRect())) {
      star.style.display = "none";
      collectSound.currentTime = 0;
      collectSound.play();
    }
  });

  const allCollected = state.stars.every(star => star.style.display === "none");

  if (allCollected) {
    state.level += 1;
    setText();
    setupLevel();
  }
}

let lastFrameTime = 0;

function update(timestamp) {
  if (!lastFrameTime) lastFrameTime = timestamp;
  const deltaTime = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
  lastFrameTime = timestamp;

  if (gameContainer.style.display === "block") {
    handlePlayerInput(deltaTime);
    moveEnemies(deltaTime);
    checkCollisions();
  }

  requestAnimationFrame(update);
}

updateLoading();
setText();
requestAnimationFrame(update);
