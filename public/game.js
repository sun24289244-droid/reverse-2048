"use strict";

const $ = id => document.getElementById(id);
const home = $("home"), game = $("game"), grid = $("grid"), slots = $("slots"), tiles = $("tiles");
const directions = ["up", "down", "left", "right"];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let size = 4, initial = 2048, nextValue = 1024;
let board = [], score = 0, best = 0, history = [], ended = false, busy = false;
let serial = 0, generation = 0, nodes = new Map();
let achievement = false, emptyAchievement = false, toastTimer;
try { achievement = localStorage.getItem("reverse2048-half-achievement") === "1"; } catch (_) {}
try { emptyAchievement = localStorage.getItem("reverse2048-empty-achievement") === "1"; } catch (_) {}

function formatTile(value) { return value === 0.5 ? "1/2" : String(value); }
for (let power = -1; power <= 40; power++) {
  const option = document.createElement("option");
  option.value = String(2 ** power);
  option.textContent = power === -1 ? "1/2" : (2 ** power).toLocaleString("en-US");
  option.selected = power === 11;
  $("max-tile").appendChild(option);
}

function tile(value) { return { id: ++serial, value }; }
function rollNext() { return initial === 0.5 || Math.random() < 0.9 ? initial : initial / 2; }
function updateAchievement() {
  $("achievement-state").textContent = t(achievement ? "unlocked" : "locked");
  $("achievement-state").classList.toggle("unlocked", achievement);
  $("empty-state").textContent = t(emptyAchievement ? "unlocked" : "locked");
  $("empty-state").classList.toggle("unlocked", emptyAchievement);
}
function showAchievementToast(key) {
  $("toast").textContent = t(key);
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 3200);
}
function unlockAchievement() {
  if (achievement) return;
  achievement = true;
  try { localStorage.setItem("reverse2048-half-achievement", "1"); } catch (_) {}
  updateAchievement();
  showAchievementToast("achievementUnlocked");
}
function unlockEmptyAchievement() {
  if (emptyAchievement) return;
  emptyAchievement = true;
  try { localStorage.setItem("reverse2048-empty-achievement", "1"); } catch (_) {}
  updateAchievement();
  showAchievementToast("emptyUnlocked");
}
function storageKey() { return `reverse2048-best-${size}-${initial}`; }
function readBest() {
  try { return Number(localStorage.getItem(storageKey())) || 0; } catch (_) { return 0; }
}
function saveBest() {
  if (score <= best) return;
  best = score;
  try { localStorage.setItem(storageKey(), String(best)); } catch (_) {}
}
function spawn(value) {
  const empty = [];
  board.forEach((v, i) => { if (!v) empty.push(i); });
  if (empty.length) {
    const index = empty[Math.floor(Math.random() * empty.length)];
    const added = tile(value);
    board[index] = added;
    return added.id;
  }
  return null;
}
function lineIndices(direction, line) {
  return Array.from({ length: size }, (_, n) => {
    if (direction === "left") return line * size + n;
    if (direction === "right") return line * size + size - 1 - n;
    if (direction === "up") return n * size + line;
    return (size - 1 - n) * size + line;
  });
}

function slide(source, direction) {
  const result = Array(size * size).fill(null), motions = new Map();
  const vanished = [], mergedIds = new Set();
  let gained = 0, changed = false;
  for (let line = 0; line < size; line++) {
    const indices = lineIndices(direction, line);
    const items = indices.filter(i => source[i]).map(i => ({ from: i, tile: source[i] }));
    let out = 0;
    for (let k = 0; k < items.length; k++) {
      const item = items[k], target = indices[out];
      if (k + 1 < items.length && item.tile.value === items[k + 1].tile.value) {
        const other = items[++k];
        motions.set(item.tile.id, target);
        motions.set(other.tile.id, target);
        const value = item.tile.value / 2;
        if (item.tile.value === 0.5) {
          vanished.push(target);
          gained += 1;
        } else {
          const merged = tile(value);
          result[target] = merged;
          mergedIds.add(merged.id);
          gained += value;
          out++;
        }
        changed = true;
      } else {
        motions.set(item.tile.id, target);
        result[target] = item.tile;
        if (item.from !== target) changed = true;
        out++;
      }
    }
  }
  return { board: result, motions, vanished, mergedIds, gained, changed };
}

function buildGrid() {
  grid.style.setProperty("--n", size);
  slots.replaceChildren();
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < size * size; i++) {
    const slot = document.createElement("div");
    slot.className = "slot";
    fragment.appendChild(slot);
  }
  slots.appendChild(fragment);
}
function position(node, index) {
  const slot = slots.children[index];
  const width = slot.getBoundingClientRect().width;
  const height = slot.getBoundingClientRect().height;
  node.style.width = `${width}px`;
  node.style.height = `${height}px`;
  node.style.transform = `translate(${slot.offsetLeft}px, ${slot.offsetTop}px)`;
  const face = node.firstElementChild;
  const digits = face.textContent.length;
  face.style.fontSize = `${Math.max(5, Math.min(width * .46, width * 1.48 / digits))}px`;
}
function makeNode(value, className = "") {
  const node = document.createElement("div"), face = document.createElement("div");
  node.className = `tile ${className}`;
  face.className = "face";
  face.dataset.power = String(Math.log2(value) % 11);
  face.textContent = formatTile(value);
  node.appendChild(face);
  return node;
}
function draw(popIds = new Set()) {
  tiles.replaceChildren();
  nodes = new Map();
  const fragment = document.createDocumentFragment();
  board.forEach((item, i) => {
    if (!item) return;
    const node = makeNode(item.value, popIds.has(item.id) ? "pop" : "");
    node.setAttribute("aria-label", `${t("cell")} ${Math.floor(i / size) + 1}, ${i % size + 1}: ${formatTile(item.value)}`);
    position(node, i);
    nodes.set(item.id, node);
    fragment.appendChild(node);
  });
  tiles.appendChild(fragment);
}
function stats(message) {
  $("score").textContent = score;
  $("best").textContent = best;
  $("next").textContent = nextValue === 0.5 ? "1/2" : nextValue.toLocaleString("en-US");
  $("undo").disabled = busy || !history.length;
  if (message) $("status").textContent = message;
}
function delay(ms) { return new Promise(resolve => setTimeout(resolve, reducedMotion.matches ? 1 : ms)); }
function canMove() { return directions.some(d => slide(board, d).changed); }

function begin(n, value) {
  generation++;
  if ($("fail").open) $("fail").close();
  size = n; initial = value;
  nextValue = rollNext();
  board = Array(size * size).fill(null);
  score = 0; best = readBest(); history = []; ended = false; busy = false;
  home.hidden = true; game.hidden = false;
  buildGrid();
  const a = spawn(initial), b = spawn(initial);
  draw(new Set([a, b]));
  stats(t("ready"));
  window.scrollTo(0, 0);
}

async function move(direction) {
  if (game.hidden || busy || ended) return;
  const result = slide(board, direction);
  if (!result.changed) return;
  busy = true;
  const current = generation;
  history.push({ board: board.slice(), score, nextValue });
  stats();
  for (const [id, target] of result.motions) {
    const node = nodes.get(id);
    if (node) position(node, target);
  }
  await delay(155);
  if (current !== generation) return;
  board = result.board;
  score += result.gained;
  saveBest();
  draw(result.mergedIds);
  if (result.vanished.length) unlockAchievement();
  for (const target of result.vanished) {
    const ghost = makeNode(0.5, "vanish");
    position(ghost, target);
    for (let i = 0; i < 12; i++) {
      const spark = document.createElement("i");
      const angle = i * Math.PI / 6, distance = 25 + Math.random() * 22;
      spark.className = "spark";
      spark.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
      spark.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
      spark.style.setProperty("--spark-color", i % 2 ? "#ffe083" : "#66e0c2");
      ghost.appendChild(spark);
    }
    tiles.appendChild(ghost);
  }
  if (result.vanished.length) {
    await delay(280);
    if (current !== generation) return;
  }
  const cleared = board.every(v => !v);
  if (cleared) unlockEmptyAchievement();
  const added = spawn(nextValue);
  nextValue = rollNext();
  ended = !canMove(); busy = false;
  draw(new Set([...result.mergedIds, added]));
  stats(ended ? t("stuck") : cleared ? t("cleared") : result.gained ? `${t("gained")} +${result.gained}` : t("moved"));
  if (ended) $("fail").showModal();
}

function undo() {
  if (busy || !history.length) return;
  const previous = history.pop();
  board = previous.board; score = previous.score; nextValue = previous.nextValue;
  ended = false;
  draw(); stats(t("undone"));
}
function showHome() {
  generation++; busy = false;
  game.hidden = true; home.hidden = false;
  window.scrollTo(0, 0);
}
$("start").addEventListener("click", () => begin(4, 2048));
const panels = [["custom-toggle", "custom"], ["ach-toggle", "achievements"], ["lang-toggle", "languages"]];
panels.forEach(([button, panel]) => $(button).addEventListener("click", () => {
  const open = $(panel).hidden;
  panels.forEach(([b, p]) => {
    $(p).hidden = !(p === panel && open);
    $(b).setAttribute("aria-expanded", String(!$(p).hidden));
  });
  updateAchievement();
}));
document.querySelectorAll("[data-lang]").forEach(button => button.addEventListener("click", () => {
  setLanguage(button.dataset.lang);
  updateAchievement();
}));
$("custom-start").addEventListener("click", () => {
  const n = Number(document.querySelector('input[name="size"]:checked').value);
  begin(n, Number($("max-tile").value));
});
$("menu").addEventListener("click", showHome);
$("restart").addEventListener("click", () => begin(size, initial));
$("fail-restart").addEventListener("click", () => begin(size, initial));
$("fail-close").addEventListener("click", () => $("fail").close());
$("undo").addEventListener("click", undo);

const keys = { ArrowUp:"up", ArrowDown:"down", ArrowLeft:"left", ArrowRight:"right", w:"up", s:"down", a:"left", d:"right" };
document.addEventListener("keydown", event => {
  if (game.hidden || $("fail").open || event.ctrlKey || event.metaKey || event.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
  const direction = keys[event.key] || keys[event.key.toLowerCase()];
  if (direction) { event.preventDefault(); if (!event.repeat) move(direction); }
});
let pointerStart = null;
$("board").addEventListener("pointerdown", event => {
  if (!event.isPrimary) return;
  pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  $("board").setPointerCapture(event.pointerId);
});
$("board").addEventListener("pointerup", event => {
  if (!pointerStart || pointerStart.id !== event.pointerId) return;
  const dx = event.clientX - pointerStart.x, dy = event.clientY - pointerStart.y;
  pointerStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
});
$("board").addEventListener("pointercancel", () => { pointerStart = null; });
new ResizeObserver(() => { if (!game.hidden && !busy) draw(); }).observe(grid);
applyLanguage();
updateAchievement();
