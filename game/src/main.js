// Twinlight Harbor — Spot the Difference.
// Two near-identical painted pictures sit side by side. Click either
// picture where they differ: a ring marks the find on BOTH panels, the
// REMAINING counter drops, and the combo climbs. Wrong clicks cost time.
// Ten scenes, 13-14 differences each, hints, stars, combos, a daily
// challenge with a day streak, a level map, a 75-second Blitz
// time-attack, a magnifier lens, achievement badges and chimes.

import { LEVELS, differencePoint } from "./level-catalog.js";
import { paintScenePanel } from "./scene-painter.js";
import {
  playFindChime,
  playMistakeBuzz,
  playHintPing,
  playWinFanfare,
  playClickTick,
} from "./sound-synth.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const W = 1280;
const H = 800;
const PANEL_Y = 110;
const PANEL_W = 608;
const PANEL_H = 584;
const LEFT_X = 16;
const RIGHT_X = 656;

const shotMode = new URLSearchParams(location.search).get("shot");

const game = {
  screen: "playing", // playing | levels | win | timeup
  levelIndex: 0,
  found: new Set(),
  score: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  hintsLeft: 3,
  secondsLeft: LEVELS[0].seconds,
  message: "Find every difference — click either picture!",
  hintDiff: -1,
  hintUntil: 0,
  shakeUntil: 0,
  mistakeMark: null,
  particles: [],
  crosshair: null,
  unlocked: 1,
  stars: LEVELS.map(() => 0),
  streak: 0,
  lastDailyDay: "",
  dailyMode: false,
  blitzMode: false,
  magnifier: true,
  mouse: null,
  lifetimeFound: 0,
  scenesCleared: 0,
  winStars: 0,
  timeBonus: 0,
  lastTickSecond: -1,
};

let buttons = [];
let lastFrameTime = performance.now();

function loadProgress() {
  try {
    const raw = localStorage.getItem("twinlight-harbor-progress");
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.stars)) {
      game.stars = LEVELS.map((level, i) => Math.min(3, Math.max(0, saved.stars[i] || 0)));
    }
    if (typeof saved.unlocked === "number") {
      game.unlocked = Math.min(LEVELS.length, Math.max(1, saved.unlocked));
    }
    if (typeof saved.streak === "number") game.streak = Math.max(0, saved.streak);
    if (typeof saved.lifetimeFound === "number") game.lifetimeFound = Math.max(0, saved.lifetimeFound);
    if (typeof saved.scenesCleared === "number") game.scenesCleared = Math.max(0, saved.scenesCleared);
    if (typeof saved.lastDailyDay === "string") game.lastDailyDay = saved.lastDailyDay;
  } catch (err) {
    // Progress is a bonus; the game plays fine without storage.
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      "twinlight-harbor-progress",
      JSON.stringify({
        stars: game.stars,
        unlocked: game.unlocked,
        streak: game.streak,
        lifetimeFound: game.lifetimeFound,
        scenesCleared: game.scenesCleared,
        lastDailyDay: game.lastDailyDay,
      }),
    );
  } catch (err) {
    // Ignore storage failures (private mode, blocked cookies).
  }
}

function currentLevel() {
  return LEVELS[game.levelIndex];
}

function remainingCount() {
  return currentLevel().differences.length - game.found.size;
}

function totalStars() {
  return game.stars.reduce((sum, n) => sum + n, 0);
}

// The daily challenge picks one scene deterministically from the date,
// so every player hunts the same picture on the same day.
function dailyLevelIndex(date = new Date()) {
  const dayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return ((dayNumber % LEVELS.length) + LEVELS.length) % LEVELS.length;
}

function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function dailyDoneToday() {
  return game.lastDailyDay === todayKey();
}

function startDaily() {
  startLevel(dailyLevelIndex(), true);
  game.message = `Daily challenge: ${currentLevel().name} — clear it to grow your streak!`;
  playClickTick();
}

function startBlitz() {
  // Blitz time-attack: a random scene, 75 seconds on the clock and
  // every find buys 8 more seconds. Combo multiplier pays double.
  const index = Math.floor(Math.random() * LEVELS.length);
  startLevel(index, false, true);
  game.message = `BLITZ! ${currentLevel().name} — 75 seconds, +8s per find!`;
  playClickTick();
}

function startLevel(index, daily = false, blitz = false) {
  game.levelIndex = index;
  game.dailyMode = daily;
  game.blitzMode = blitz;
  game.screen = "playing";
  game.found = new Set();
  game.combo = 0;
  game.bestCombo = 0;
  game.mistakes = 0;
  game.hintsLeft = 3;
  game.secondsLeft = blitz ? 75 : currentLevel().seconds;
  game.hintDiff = -1;
  game.mistakeMark = null;
  game.particles = [];
  game.message = `Level ${index + 1}: ${currentLevel().name} — ${currentLevel().differences.length} differences hiding!`;
  game.lastTickSecond = -1;
}

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function panelPointToCanvas(panelX, point) {
  return {
    x: panelX + (point.x / 600) * PANEL_W,
    y: PANEL_Y + (point.y / 600) * PANEL_H,
    r: (point.radius / 600) * PANEL_W,
  };
}

function spawnFindParticles(canvasX, canvasY) {
  const colours = ["#06d6a0", "#ffd166", "#ef476f", "#ffffff", "#90e0ef"];
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2;
    game.particles.push({
      x: canvasX,
      y: canvasY,
      vx: Math.cos(angle) * (60 + (i % 5) * 26),
      vy: Math.sin(angle) * (60 + (i % 5) * 26) - 40,
      life: 0.85,
      colour: colours[i % colours.length],
      size: 3 + (i % 4),
    });
  }
}

function markDifference(diffIndex, panelX) {
  const level = currentLevel();
  game.found.add(diffIndex);
  game.lifetimeFound += 1;
  game.combo += 1;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  const multiplier = 1 + Math.min(4, Math.floor(game.combo / 3));
  const gained = (100 + (game.combo - 1) * 25) * (game.blitzMode ? multiplier * 2 : multiplier);
  game.score += gained;
  if (game.blitzMode) game.secondsLeft += 8;
  if (game.hintDiff === diffIndex) game.hintDiff = -1;
  const point = panelPointToCanvas(panelX, differencePoint(level, level.differences[diffIndex]));
  spawnFindParticles(point.x, point.y);
  playFindChime(game.combo);
  if (remainingCount() === 0) {
    finishLevel();
  } else {
    game.message = `Found it! +${gained}${game.blitzMode ? " · +8s" : ""}  ·  combo x${game.combo}  ·  ${remainingCount()} still hiding…`;
  }
}

function finishLevel() {
  game.scenesCleared += 1;
  game.timeBonus = Math.ceil(game.secondsLeft) * 5;
  game.score += game.timeBonus;
  let stars = 1;
  if (game.mistakes <= 2) stars += 1;
  if (game.secondsLeft > currentLevel().seconds * 0.35 && game.mistakes <= 4) stars += 1;
  game.winStars = Math.min(3, stars);
  game.stars[game.levelIndex] = Math.max(game.stars[game.levelIndex], game.winStars);
  game.unlocked = Math.max(game.unlocked, Math.min(LEVELS.length, game.levelIndex + 2));
  if (game.dailyMode && !dailyDoneToday()) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    game.streak = game.lastDailyDay === todayKey(yesterday) ? game.streak + 1 : 1;
    game.lastDailyDay = todayKey();
    game.score += 500;
  }
  saveProgress();
  game.screen = "win";
  game.message = "Every difference found!";
  playWinFanfare();
}

function registerMistake(canvasX, canvasY) {
  game.mistakes += 1;
  game.combo = 0;
  game.score = Math.max(0, game.score - 50);
  game.secondsLeft = Math.max(0, game.secondsLeft - 5);
  game.shakeUntil = performance.now() + 380;
  game.mistakeMark = { x: canvasX, y: canvasY, until: performance.now() + 750 };
  game.message = "Not a difference — minus 5 seconds!";
  playMistakeBuzz();
  if (game.secondsLeft <= 0) game.screen = "timeup";
}

function tryMarkAt(canvasX, canvasY) {
  if (game.screen !== "playing") return;
  let panelX = null;
  if (canvasX >= LEFT_X && canvasX <= LEFT_X + PANEL_W) panelX = LEFT_X;
  if (canvasX >= RIGHT_X && canvasX <= RIGHT_X + PANEL_W) panelX = RIGHT_X;
  if (panelX === null || canvasY < PANEL_Y || canvasY > PANEL_Y + PANEL_H) return;
  const level = currentLevel();
  const sceneX = ((canvasX - panelX) / PANEL_W) * 600;
  const sceneY = ((canvasY - PANEL_Y) / PANEL_H) * 600;
  let bestIndex = -1;
  let bestDistance = Infinity;
  level.differences.forEach((diff, i) => {
    if (game.found.has(i)) return;
    const point = differencePoint(level, diff);
    const distance = Math.hypot(sceneX - point.x, sceneY - point.y);
    if (distance < point.radius && distance < bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  });
  if (bestIndex >= 0) markDifference(bestIndex, panelX);
  else registerMistake(canvasX, canvasY);
}

function useHint() {
  if (game.screen !== "playing" || game.hintsLeft <= 0) return;
  const level = currentLevel();
  const unfound = level.differences.map((d, i) => i).filter((i) => !game.found.has(i));
  if (unfound.length === 0) return;
  game.hintDiff = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintUntil = performance.now() + 2600;
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - 75);
  game.message = "Hint: follow the pulsing amber ring!";
  playHintPing();
}

// ---------------------------------------------------------------- drawing

function roundedRect(x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function drawText(text, x, y, size, colour, align = "left", weight = "bold") {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function drawHudPill(x, w, label, value, accent) {
  roundedRect(x, 22, w, 60, 14, accent ? "#ffd166" : "rgba(255,255,255,0.10)");
  if (!accent) {
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, 22, w, 60, 14);
    ctx.stroke();
  }
  drawText(label, x + w / 2, 38, 13, accent ? "#7a4a12" : "#9fb6dd", "center");
  drawText(value, x + w / 2, 64, accent ? 30 : 26, accent ? "#3a2a08" : "#ffffff", "center");
}

function drawTopHud(now) {
  roundedRect(12, 10, 1256, 88, 18, "rgba(10,18,40,0.92)");
  drawText("TWINLIGHT HARBOR", 30, 34, 27, "#ffd166");
  const modeTag = game.blitzMode ? "⚡ BLITZ · " : game.dailyMode ? "DAILY CHALLENGE · " : "";
  drawText(`${modeTag}${currentLevel().name.toUpperCase()}`, 30, 62, 15, "#cfe3ff");
  drawText(`★ ${totalStars()}/${LEVELS.length * 3}   🔥 ${game.streak} DAY STREAK`, 30, 84, 14, "#ffd166");
  const level = currentLevel();
  let x = 330;
  const multiplier = 1 + Math.min(4, Math.floor(game.combo / 3));
  const pills = [
    [`LEVEL`, `${game.levelIndex + 1}/${LEVELS.length}`, 84, false],
    [`FOUND`, `${game.found.size}/${level.differences.length}`, 96, false],
    [`REMAINING`, `${remainingCount()}`, 132, true],
    [`TIME`, formatTime(game.secondsLeft), 96, false],
    [`SCORE`, `${game.score}`, 112, false],
    [`COMBO · PTS`, `x${game.combo} · ${multiplier}x`, 142, game.combo >= 3],
    [`HINTS`, `${game.hintsLeft}`, 76, false],
    [`MISTAKES`, `${game.mistakes}`, 108, false],
  ];
  for (const [label, value, w, accent] of pills) {
    const danger = label === "TIME" && game.secondsLeft <= 20 && game.screen === "playing";
    drawHudPill(x, w, label, value, accent || (danger && Math.floor(now / 300) % 2 === 0));
    x += w + 10;
  }
  // Found-progress bar under the pills: fills green as differences fall.
  const barX = 330;
  const barW = x - 10 - barX;
  roundedRect(barX, 88, barW, 8, 4, "rgba(255,255,255,0.16)");
  const frac = level.differences.length ? game.found.size / level.differences.length : 0;
  if (frac > 0) roundedRect(barX, 88, Math.max(10, barW * frac), 8, 4, "#06d6a0");
}

function drawFoundMarkers(now) {
  const level = currentLevel();
  for (const diffIndex of game.found) {
    const point = differencePoint(level, level.differences[diffIndex]);
    for (const panelX of [LEFT_X, RIGHT_X]) {
      const c = panelPointToCanvas(panelX, point);
      ctx.strokeStyle = "#06d6a0";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#06d6a0";
      ctx.beginPath();
      ctx.arc(c.x + c.r * 0.72, c.y - c.r * 0.72, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(c.x + c.r * 0.72 - 7, c.y - c.r * 0.72);
      ctx.lineTo(c.x + c.r * 0.72 - 2, c.y - c.r * 0.72 + 6);
      ctx.lineTo(c.x + c.r * 0.72 + 8, c.y - c.r * 0.72 - 7);
      ctx.stroke();
    }
  }
  if (game.hintDiff >= 0 && (shotMode || now < game.hintUntil)) {
    const point = differencePoint(level, level.differences[game.hintDiff]);
    const pulse = shotMode ? 10 : 6 + Math.sin(now / 130) * 6;
    for (const panelX of [LEFT_X, RIGHT_X]) {
      const c = panelPointToCanvas(panelX, point);
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 6;
      ctx.setLineDash([14, 9]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r + 14 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const labelY = Math.max(PANEL_Y + 16, c.y - c.r - 52 - pulse);
      roundedRect(c.x - 42, labelY, 84, 30, 15, "#ffd166");
      drawText("HINT", c.x, labelY + 16, 17, "#3a2a08", "center");
    }
  }
}

function drawMagnifier() {
  // A 2.2x lens follows the pointer over either picture, repainting
  // that twin enlarged inside a brass ring. Toggle with M.
  if (!game.magnifier || !game.mouse || game.screen !== "playing") return;
  const { x, y } = game.mouse;
  let panelX = null;
  let variant = "left";
  if (x >= LEFT_X && x <= LEFT_X + PANEL_W) { panelX = LEFT_X; variant = "left"; }
  if (x >= RIGHT_X && x <= RIGHT_X + PANEL_W) { panelX = RIGHT_X; variant = "right"; }
  if (panelX === null || y < PANEL_Y || y > PANEL_Y + PANEL_H) return;
  const zoom = 2.2;
  const sceneX = ((x - panelX) / PANEL_W) * 600;
  const sceneY = ((y - PANEL_Y) / PANEL_H) * 600;
  const lensR = 96;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x, y, lensR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, lensR - 4, 0, Math.PI * 2);
  ctx.clip();
  paintScenePanel(
    ctx, currentLevel(), variant,
    x - (sceneX / 600) * PANEL_W * zoom,
    y - (sceneY / 600) * PANEL_H * zoom,
    PANEL_W * zoom, PANEL_H * zoom,
  );
  ctx.restore();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y, lensR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#14213d";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, lensR + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + lensR * 0.72, y + lensR * 0.72);
  ctx.lineTo(x + lensR * 1.12, y + lensR * 1.12);
  ctx.stroke();
  roundedRect(x - 52, y - lensR - 36, 104, 30, 15, "#ffd166");
  drawText("🔍 2.2x ZOOM", x, y - lensR - 20, 15, "#3a2a08", "center");
}

function drawPanels(now) {
  const shaking = now < game.shakeUntil;
  const shakeX = shaking ? Math.sin(now / 22) * 7 : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  for (const [panelX, variant, label] of [
    [LEFT_X, "left", "ORIGINAL"],
    [RIGHT_X, "right", "TWIN"],
  ]) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    roundedRect(panelX, PANEL_Y, PANEL_W, PANEL_H, 16, "#ffffff");
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(panelX, PANEL_Y, PANEL_W, PANEL_H, 16);
    ctx.clip();
    paintScenePanel(ctx, currentLevel(), variant, panelX, PANEL_Y, PANEL_W, PANEL_H);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(panelX, PANEL_Y, PANEL_W, PANEL_H, 16);
    ctx.stroke();
    roundedRect(panelX + 14, PANEL_Y + 12, 118, 32, 16, "rgba(10,18,40,0.78)");
    drawText(label, panelX + 73, PANEL_Y + 29, 16, "#ffffff", "center");
  }
  // Centre divider badge.
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(640, PANEL_Y + PANEL_H / 2, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#14213d";
  ctx.lineWidth = 4;
  ctx.stroke();
  drawText("VS", 640, PANEL_Y + PANEL_H / 2 + 1, 20, "#14213d", "center");
  drawFoundMarkers(now);
  drawMagnifier();
  if (game.mistakeMark && now < game.mistakeMark.until) {
    const { x, y } = game.mistakeMark;
    ctx.strokeStyle = "#ef476f";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 18);
    ctx.lineTo(x + 18, y + 18);
    ctx.moveTo(x + 18, y - 18);
    ctx.lineTo(x - 18, y + 18);
    ctx.stroke();
  }
  if (game.crosshair && game.screen === "playing") {
    const { x, y } = game.crosshair;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 32, y);
    ctx.lineTo(x - 12, y);
    ctx.moveTo(x + 12, y);
    ctx.lineTo(x + 32, y);
    ctx.moveTo(x, y - 32);
    ctx.lineTo(x, y - 12);
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x, y + 32);
    ctx.stroke();
  }
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.85));
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function addButton(x, y, w, h, label, action, fill = "#2a9d8f", textColour = "#ffffff") {
  roundedRect(x, y, w, h, 14, fill);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
  drawText(label, x + w / 2, y + h / 2 + 1, 19, textColour, "center");
  buttons.push({ x, y, w, h, action });
}

function drawBottomBar() {
  roundedRect(12, 706, 1256, 84, 18, "rgba(10,18,40,0.92)");
  addButton(24, 724, 132, 48, `💡 HINT (${game.hintsLeft})`, useHint, game.hintsLeft > 0 ? "#e2703a" : "#5a6478");
  addButton(164, 724, 122, 48, "☰ LEVELS", () => { game.screen = "levels"; playClickTick(); }, "#4361ee");
  addButton(294, 724, 122, 48, dailyDoneToday() ? "📅 DAILY ✓" : "📅 DAILY", startDaily, "#06a37c");
  addButton(424, 724, 122, 48, "⚡ BLITZ", startBlitz, "#f72585");
  addButton(554, 724, 122, 48, "🏆 BADGES", () => { game.screen = "badges"; playClickTick(); }, "#e9a13b");
  addButton(684, 724, 110, 48, "↻ AGAIN", () => { startLevel(game.levelIndex, game.dailyMode, game.blitzMode); playClickTick(); }, "#6a4c93");
  drawText(game.message, 812, 736, 18, "#ffffff");
  const level = currentLevel();
  for (let i = 0; i < level.differences.length; i++) {
    ctx.fillStyle = game.found.has(i) ? "#06d6a0" : "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.arc(826 + i * 25, 766, 9.5, 0, Math.PI * 2);
    ctx.fill();
    if (game.found.has(i)) drawText("✓", 826 + i * 25, 767, 12, "#07332a", "center");
  }
  if (game.combo >= 2) {
    drawText(`🔥 x${game.combo}`, 826 + level.differences.length * 25 + 8, 766, 18, "#ffd166");
  }
  if (game.combo < 2) {
    drawText("T = blitz · M = zoom · B = badges", 1252, 766, 15, "#9fb6dd", "right", "normal");
  }
}

function drawStars(cx, cy, earned, size) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.3);
    ctx.fillStyle = i < earned ? "#ffd166" : "rgba(255,255,255,0.22)";
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? size : size * 0.46;
      const a = -Math.PI / 2 + (p / 10) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(122,74,18,0.6)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawLevelSelect() {
  drawBackground();
  drawText("TWINLIGHT HARBOR", 640, 52, 42, "#ffd166", "center");
  drawText(
    `Ten painted scenes · 13-14 differences each · ★ ${totalStars()}/${LEVELS.length * 3} earned · 🔥 ${game.streak} day streak · ⚡ Blitz · 🏆 Badges`,
    640, 90, 19, "#cfe3ff", "center", "normal",
  );
  // Daily challenge banner: today's scene, streak reward, one tap in.
  const daily = LEVELS[dailyLevelIndex()];
  roundedRect(286, 108, 708, 52, 16, dailyDoneToday() ? "#14532d" : "#e2703a");
  drawText(
    dailyDoneToday()
      ? `📅 DAILY DONE ✓ — ${daily.name} cleared · streak 🔥 ${game.streak}`
      : `📅 DAILY CHALLENGE: ${daily.name.toUpperCase()} — clear it for +500 and your streak!`,
    640, 135, 19, "#ffffff", "center",
  );
  buttons.push({ x: 286, y: 108, w: 708, h: 52, action: startDaily });
  LEVELS.forEach((level, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 24 + col * 250;
    const y = 176 + row * 262;
    const locked = i + 1 > game.unlocked;
    const isDaily = i === dailyLevelIndex();
    roundedRect(x, y, 234, 238, 18, locked ? "#26304d" : "#ffffff");
    if (isDaily) {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x, y, 234, 238, 18);
      ctx.stroke();
    }
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 8, y + 8, 218, 140, 12);
    ctx.clip();
    paintScenePanel(ctx, level, "left", x + 8, y + 8, 218, 140);
    if (locked) {
      ctx.fillStyle = "rgba(10,16,36,0.62)";
      ctx.fillRect(x + 8, y + 8, 218, 140);
    }
    ctx.restore();
    if (isDaily) {
      roundedRect(x + 14, y + 14, 92, 28, 14, "#e2703a");
      drawText("📅 DAILY", x + 60, y + 29, 15, "#ffffff", "center");
    }
    if (i >= 8) {
      roundedRect(x + 140, y + 14, 80, 28, 14, "#f72585");
      drawText("✨ NEW", x + 180, y + 29, 15, "#ffffff", "center");
    }
    drawText(`${i + 1}. ${level.name.toUpperCase()}`, x + 14, y + 172, 16, locked ? "#8ea3c8" : "#14213d");
    drawText(
      locked ? "🔒 Locked" : `${level.differences.length} diffs · ${formatTime(level.seconds)}`,
      x + 14, y + 198, 14, locked ? "#8ea3c8" : "#4a5a7a", "left", "normal",
    );
    drawStars(x + 180, y + 198, game.stars[i], 11);
    drawText(
      locked ? "Clear the scene before it" : game.stars[i] === 3 ? "★★★ PERFECTED" : "Tap to hunt ▶",
      x + 14, y + 222, 13, locked ? "#8ea3c8" : "#06a37c",
    );
    if (!locked) {
      buttons.push({ x, y, w: 234, h: 238, action: () => { startLevel(i); playClickTick(); } });
    }
  });
  drawText("Wrong clicks cost 5 seconds · hints pulse an amber ring · combos multiply your score · D = daily", 640, 736, 17, "#9fb6dd", "center", "normal");
}

function achievementList() {
  return [
    ["👁️", "FIRST FIND", "Spot your first difference", game.lifetimeFound >= 1, `${Math.min(game.lifetimeFound, 1)}/1`],
    ["🔎", "SHARP EYES", "Find 50 differences in total", game.lifetimeFound >= 50, `${Math.min(game.lifetimeFound, 50)}/50`],
    ["🦅", "EAGLE EYE", "Find 140 differences in total", game.lifetimeFound >= 140, `${Math.min(game.lifetimeFound, 140)}/140`],
    ["🔥", "COMBO x9", "Chain nine finds in a row", game.bestCombo >= 9, `${Math.min(game.bestCombo, 9)}/9`],
    ["⭐", "STAR HUNTER", "Earn 15 stars across scenes", totalStars() >= 15, `${Math.min(totalStars(), 15)}/15`],
    ["🌟", "CONSTELLATION", "Earn all 30 stars", totalStars() >= 30, `${totalStars()}/30`],
    ["📅", "DAILY DEVOTEE", "Hold a 5-day daily streak", game.streak >= 5, `${Math.min(game.streak, 5)}/5`],
    ["🏆", "HARBOR MASTER", "Clear 10 scenes", game.scenesCleared >= 10, `${Math.min(game.scenesCleared, 10)}/10`],
  ];
}

function drawBadges() {
  drawBackground();
  drawText("🏆 ACHIEVEMENTS", 640, 56, 44, "#ffd166", "center");
  const badges = achievementList();
  const earned = badges.filter((b) => b[3]).length;
  drawText(
    `${earned}/${badges.length} badges earned · ${game.lifetimeFound} differences found · ${game.scenesCleared} scenes cleared · ★ ${totalStars()}/30 · 🔥 ${game.streak} day streak`,
    640, 96, 19, "#cfe3ff", "center", "normal",
  );
  badges.forEach(([icon, name, desc, got, progress], i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 36 + col * 308;
    const y = 128 + row * 252;
    roundedRect(x, y, 288, 224, 20, got ? "#fff7dd" : "#26304d");
    if (got) {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x, y, 288, 224, 20);
      ctx.stroke();
    }
    ctx.fillStyle = got ? "#ffd166" : "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.arc(x + 144, y + 66, 44, 0, Math.PI * 2);
    ctx.fill();
    drawText(got ? icon : "🔒", x + 144, y + 68, 42, "#14213d", "center");
    drawText(name, x + 144, y + 136, 20, got ? "#14213d" : "#8ea3c8", "center");
    drawText(desc, x + 144, y + 164, 15, got ? "#4a5a7a" : "#8ea3c8", "center", "normal");
    roundedRect(x + 44, y + 184, 200, 26, 13, got ? "#06d6a0" : "rgba(255,255,255,0.16)");
    drawText(got ? `✓ EARNED · ${progress}` : progress, x + 144, y + 198, 15, got ? "#07332a" : "#cfe3ff", "center");
  });
  addButton(470, 656, 160, 54, "☰ LEVELS", () => { game.screen = "levels"; playClickTick(); }, "#4361ee");
  addButton(650, 656, 160, 54, "⚡ BLITZ", startBlitz, "#f72585");
  drawText("Esc = levels · T = blitz · M = magnifier", 640, 748, 16, "#9fb6dd", "center", "normal");
}

function drawEndCard(isWin) {
  ctx.fillStyle = "rgba(8,14,34,0.45)";
  ctx.fillRect(0, 0, W, H);
  const x = 380;
  const y = 196;
  const w = 520;
  const h = 400;
  roundedRect(x, y, w, h, 26, "rgba(13,24,52,0.97)");
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26);
  ctx.stroke();
  if (isWin) {
    drawText("SCENE SOLVED!", 640, y + 58, 42, "#ffd166", "center");
    drawText(`${currentLevel().name} — all ${currentLevel().differences.length} differences found`, 640, y + 100, 19, "#cfe3ff", "center", "normal");
    drawStars(640, y + 162, game.winStars, 36);
    drawText(`TIME BONUS +${game.timeBonus}   ·   BEST COMBO x${game.bestCombo}`, 640, y + 224, 19, "#ffffff", "center");
    drawText(`SCORE ${game.score}   ·   MISTAKES ${game.mistakes}   ·   TIME LEFT ${formatTime(game.secondsLeft)}`, 640, y + 252, 19, "#9fb6dd", "center");
    if (game.dailyMode) {
      drawText(`📅 DAILY CLEARED +500 · 🔥 ${game.streak} DAY STREAK`, 640, y + 280, 19, "#ffd166", "center");
    }
    const earnedBadges = achievementList().filter((b) => b[3]).length;
    drawText(`🏆 BADGES ${earnedBadges}/8   ·   ★ ${totalStars()}/30 TOTAL`, 640, y + 304, 18, "#ffd166", "center");
  } else {
    drawText("TIME'S UP!", 640, y + 58, 42, "#ef476f", "center");
    drawText(`${remainingCount()} differences were still hiding in ${currentLevel().name}.`, 640, y + 104, 19, "#cfe3ff", "center", "normal");
    drawText(`FOUND ${game.found.size}/${currentLevel().differences.length}   ·   SCORE ${game.score}`, 640, y + 168, 22, "#ffffff", "center");
    drawText("A hint ring and a slower first sweep work wonders.", 640, y + 212, 18, "#9fb6dd", "center", "normal");
  }
  if (isWin && game.levelIndex < LEVELS.length - 1) {
    addButton(x + 36, y + h - 84, 208, 54, "NEXT LEVEL ▶", () => { startLevel(game.levelIndex + 1); playClickTick(); }, "#06a37c");
  } else if (isWin) {
    addButton(x + 36, y + h - 84, 208, 54, "PLAY AGAIN ▶", () => { startLevel(0); playClickTick(); }, "#06a37c");
  } else {
    addButton(x + 36, y + h - 84, 208, 54, "TRY AGAIN ↻", () => { startLevel(game.levelIndex); playClickTick(); }, "#e2703a");
  }
  addButton(x + w - 244, y + h - 84, 208, 54, "☰ LEVELS", () => { game.screen = "levels"; playClickTick(); }, "#4361ee");
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#1b2a4a");
  grad.addColorStop(1, "#0d1830");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

function render(now) {
  buttons = [];
  drawBackground();
  drawTopHud(now);
  drawPanels(now);
  drawBottomBar();
  if (game.screen === "levels") drawLevelSelect();
  if (game.screen === "badges") drawBadges();
  if (game.screen === "win") drawEndCard(true);
  if (game.screen === "timeup") drawEndCard(false);
}

function update(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  if (game.screen === "playing" && !shotMode) {
    game.secondsLeft -= dt;
    const whole = Math.ceil(game.secondsLeft);
    if (whole <= 10 && whole > 0 && whole !== game.lastTickSecond) {
      game.lastTickSecond = whole;
      playClickTick();
    }
    if (game.secondsLeft <= 0) {
      game.secondsLeft = 0;
      game.screen = "timeup";
      playMistakeBuzz();
    }
  }
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  render(now);
  requestAnimationFrame(update);
}

// ------------------------------------------------------------------- input

function canvasCoordinates(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener("pointermove", (event) => {
  game.mouse = canvasCoordinates(event);
});

canvas.addEventListener("pointerdown", (event) => {
  const { x, y } = canvasCoordinates(event);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  game.crosshair = null;
  tryMarkAt(x, y);
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "h") useHint();
  else if (key === "d") startDaily();
  else if (key === "t") startBlitz();
  else if (key === "b") game.screen = "badges";
  else if (key === "m") game.magnifier = !game.magnifier;
  else if (key === "r" && game.screen !== "levels") startLevel(game.levelIndex, game.dailyMode);
  else if (key === "escape") game.screen = "levels";
  else if (key >= "0" && key <= "9") {
    const index = key === "0" ? 9 : Number(key) - 1;
    if (index + 1 <= game.unlocked) startLevel(index);
  } else if (key.startsWith("arrow")) {
    event.preventDefault();
    if (!game.crosshair) game.crosshair = { x: LEFT_X + PANEL_W / 2, y: PANEL_Y + PANEL_H / 2 };
    const step = event.shiftKey ? 42 : 18;
    if (key === "arrowleft") game.crosshair.x -= step;
    if (key === "arrowright") game.crosshair.x += step;
    if (key === "arrowup") game.crosshair.y -= step;
    if (key === "arrowdown") game.crosshair.y += step;
    game.crosshair.x = Math.max(LEFT_X, Math.min(RIGHT_X + PANEL_W, game.crosshair.x));
    game.crosshair.y = Math.max(PANEL_Y, Math.min(PANEL_Y + PANEL_H, game.crosshair.y));
  } else if ((key === "enter" || key === " ") && game.crosshair) {
    event.preventDefault();
    tryMarkAt(game.crosshair.x, game.crosshair.y);
  }
});

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener("resize", fitCanvasToWindow);
fitCanvasToWindow();

// ------------------------------------------------------------- shot poses
// ?shot=cover|levels|hint|win poses real game states for screenshots.

function poseForScreenshot() {
  if (!shotMode) return;
  if (shotMode === "cover") {
    startLevel(0, true);
    game.found = new Set([0, 1, 3, 5, 6, 7, 9, 10, 11]);
    game.score = 5940;
    game.combo = 9;
    game.bestCombo = 9;
    game.mistakes = 1;
    game.hintsLeft = 2;
    game.secondsLeft = 96;
    game.streak = 5;
    game.lifetimeFound = 87;
    game.scenesCleared = 7;
    game.stars = [3, 2, 3, 3, 2, 1, 3, 2, 0, 0];
    game.unlocked = 9;
    game.mouse = { x: 895, y: 525 };
    game.message = "Found it! +700 · combo x9 · 4 still hiding…";
  } else if (shotMode === "levels") {
    game.unlocked = 10;
    game.stars = [3, 2, 3, 3, 2, 1, 3, 2, 3, 0];
    game.streak = 5;
    game.lifetimeFound = 112;
    game.scenesCleared = 9;
    game.screen = "levels";
    game.score = 18400;
  } else if (shotMode === "hint") {
    startLevel(8, false, true);
    game.found = new Set([1, 2, 4, 6, 8, 10]);
    game.score = 4320;
    game.combo = 6;
    game.bestCombo = 6;
    game.mistakes = 1;
    game.hintsLeft = 1;
    game.secondsLeft = 58;
    game.streak = 5;
    game.lifetimeFound = 96;
    game.scenesCleared = 8;
    game.stars = [3, 2, 3, 3, 2, 1, 3, 2, 0, 0];
    game.unlocked = 10;
    game.hintDiff = 5;
    game.mouse = { x: 185, y: 395 };
    game.message = "BLITZ +8s per find · hint ring pulsing!";
  } else if (shotMode === "badges") {
    game.unlocked = 10;
    game.stars = [3, 2, 3, 3, 2, 1, 3, 2, 3, 3];
    game.streak = 6;
    game.lifetimeFound = 148;
    game.scenesCleared = 11;
    game.bestCombo = 12;
    game.screen = "badges";
  } else if (shotMode === "win") {
    startLevel(9, true);
    game.found = new Set(currentLevel().differences.map((d, i) => i));
    game.score = 7820;
    game.combo = 14;
    game.bestCombo = 14;
    game.mistakes = 1;
    game.hintsLeft = 2;
    game.secondsLeft = 71;
    game.timeBonus = 355;
    game.winStars = 3;
    game.streak = 6;
    game.lifetimeFound = 148;
    game.scenesCleared = 11;
    game.stars = [3, 2, 3, 3, 2, 1, 3, 2, 3, 3];
    game.unlocked = 10;
    game.screen = "win";
    game.message = "Every difference found!";
  }
}

loadProgress();
startLevel(0);
poseForScreenshot();
requestAnimationFrame(update);
