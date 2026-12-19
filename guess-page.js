// «Guess the country» of the day (guess-the-country/, es/adivina-el-pais/, de/errate-das-land/): the game's «Guess»
// (play/js/guess.js) on one page. Every day, the same four countries for everyone in a language, one after another:
// tap its hints (continent, two about it, first letter; each takes 20 of its 100 points) and find it on the board,
// dragging over it or tapping its letters. Then the points, a result to share, the streak, and other games to play.
// The day's game and the stats stay in the browser (localStorage); the day is the player's own (local midnight).
import * as core from "/play/js/core.js";
import { makeGuessCatalog, guessBoard, guessSize, guessCountries, countryPoints, HINTS, POINTS_PER_COUNTRY } from "/play/js/guess.js";

const root = document.getElementById("guess");
const config = JSON.parse(root.getAttribute("data-config"));
const t = config.texts;

// The board of every game: 8×8, across, down and diagonally down, 4 countries (the game's level 15).
const LEVEL = 15;
// The first day's number (#1), and the seed the days' order of countries is shuffled with.
const DAY_ONE = Date.UTC(2026, 11, 19);
const SCHEDULE_SEED = 0x6e55;
const FOUND_PAUSE = 1300;

const catalog = makeGuessCatalog(await (await fetch("/play/content/guess-countries.json")).json());

/** The day's number: 1 on DAY_ONE, by the player's own calendar. */
function dayNumber(date = new Date()) {
  return Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - DAY_ONE) / 86400000) + 1;
}

/**
 * The countries of a day: the fitting ones shuffled once, four a day in that order, so that none comes back until
 * all have been (then again, shuffled another way).
 */
function dayCountries(day) {
  const all = catalog.countries.filter((c) => c.name(config.lang).letters.length <= guessSize(LEVEL)).map((c) => c.id);
  const days = Math.floor(all.length / guessCountries(LEVEL));
  const random = new core.DotNetRandom(SCHEDULE_SEED + Math.floor((day - 1) / days));
  const at = ((day - 1) % days) * guessCountries(LEVEL);
  return core.orderBy(all, () => random.next()).slice(at, at + guessCountries(LEVEL));
}

// ---- Saved: the day's game and the stats ----

const KEY = `guess-${config.lang}`;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (data) => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ } };
let saved = load();
saved.stats ??= { played: 0, streak: 0, best: 0, lastDay: 0, total: 0 };

// ---- The game being played ----

let game;   // { day (null: a free game), board, turn, shown, points: [], hints: [i, j] }
let grid;   // the board of the turn
let selected = [];
let drag = null;
let busy = false;

function newGame(day, seed, countries, progress = null) {
  const board = guessBoard(LEVEL, seed, catalog, config.lang, countries);
  game = { day, board, turn: 0, shown: 0, points: [], ...(progress || {}) };
  startTurn();
}

function startTurn() {
  selected = [];
  if (game.turn < game.board.turns) {
    game.hints = game.board.chooseHints(game.turn);
    grid = game.board.grid(game.turn);
  } else {
    grid = game.board.grid(game.board.turns);
  }
  render();
}

function store() {
  if (game.day === null) return;
  saved.game = { day: game.day, turn: game.turn, shown: game.shown, points: game.points };
  save(saved);
}

function finish() {
  if (game.day !== null && saved.stats.lastDay !== game.day) {
    const s = saved.stats;
    s.streak = s.lastDay === game.day - 1 ? s.streak + 1 : 1;
    s.best = Math.max(s.best, s.streak);
    s.played += 1;
    s.total += game.points.reduce((a, p) => a + Math.max(p, 0), 0);  // -1: given up
    s.lastDay = game.day;
  }
  store();
}

// ---- Hints and finding the country ----

function showHint() {
  if (busy || game.shown >= HINTS) return;
  game.shown += 1;
  store();
  render();
}

function giveUp() {
  if (busy) return;
  endTurn(0, true);
}

function endTurn(points, gaveUp = false) {
  busy = true;
  const placed = game.board.order[game.turn];
  // The turn's hints stay where they were meanwhile, so that the board does not move.
  const hints = root.querySelector(".gd-hints")?.outerHTML.replace(/data-act="hint"/g, "disabled") || "";
  game.lastFound = { text: placed.word.text, points, gaveUp, hints };
  game.points.push(gaveUp ? -1 : points);
  game.turn += 1;
  game.shown = 0;
  if (game.turn >= game.board.turns) finish(); else store();
  render(placed.cells);
  setTimeout(() => { busy = false; game.lastFound = null; startTurn(); }, FOUND_PAUSE);
}

const pending = () => [game.board.order[game.turn].word];

function check(cells) {
  if (busy || game.turn >= game.board.turns) return false;
  const match = core.matchSelection(grid, cells, pending(), game.board.puzzle.spec.shapes);
  if (!match) return false;
  endTurn(countryPoints(game.shown));
  return true;
}

/** The cells of a straight line from `a` towards `b` (snapped to the nearest of the 8 directions). */
function line(a, b) {
  const dr = b.row - a.row, dc = b.col - a.col;
  const length = Math.max(Math.abs(dr), Math.abs(dc));
  if (length === 0) return [a];
  const angle = Math.round(Math.atan2(dr, dc) / (Math.PI / 4)) * (Math.PI / 4);
  const sr = Math.round(Math.sin(angle)), sc = Math.round(Math.cos(angle));
  const cells = [];
  for (let i = 0; i <= length; i++) {
    const cell = { row: a.row + sr * i, col: a.col + sc * i };
    if (!grid.contains(cell)) break;
    cells.push(cell);
  }
  return cells;
}

const cellAt = (x, y) => {
  const el = document.elementFromPoint(x, y)?.closest(".gd-grid span");
  return el ? { row: Number(el.dataset.r), col: Number(el.dataset.c) } : null;
};
const same = (a, b) => a.row === b.row && a.col === b.col;

function onDown(e) {
  if (busy || game.turn >= game.board.turns) return;
  const cell = cellAt(e.clientX, e.clientY);
  if (!cell) return;
  e.preventDefault();
  drag = { start: cell, cells: [cell], moved: false };
  paintSelection();
}

function onMove(e) {
  if (!drag) return;
  const cell = cellAt(e.clientX, e.clientY);
  if (!cell) return;
  if (!same(cell, drag.start)) drag.moved = true;
  drag.cells = line(drag.start, cell);
  paintSelection();
}

function onUp() {
  if (!drag) return;
  const { cells, moved, start } = drag;
  drag = null;
  if (moved) {
    if (!check(cells)) wrong(cells);
    paintSelection();
    return;
  }
  // A tap: the cell in or out of the letters tapped, which count once they spell the country.
  const at = selected.findIndex((c) => same(c, start));
  if (at >= 0) selected.splice(at, 1); else selected.push(start);
  if (check(selected)) selected = [];
  paintSelection();
}

function wrong(cells) {
  for (const { row, col } of cells) {
    const el = root.querySelector(`.gd-grid span[data-r="${row}"][data-c="${col}"]`);
    el?.classList.add("wrong");
    setTimeout(() => el?.classList.remove("wrong"), 400);
  }
}

function paintSelection() {
  const on = new Set([...(drag ? drag.cells : []), ...selected].map((c) => `${c.row},${c.col}`));
  for (const el of root.querySelectorAll(".gd-grid span")) el.classList.toggle("on", on.has(`${el.dataset.r},${el.dataset.c}`));
}

// ---- Drawing it ----

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fmt = (text, ...values) => values.reduce((s, v, i) => s.replace(`{${i}}`, v), text);

function hintText(index, hints) {
  if (index === 0) return hints.continents.length > 1 ? fmt(t.between, ...hints.continents) : fmt(t.on, hints.continents[0]);
  if (index === 1) return hints.first;
  if (index === 2) return hints.second;
  return hints.letter;
}

function gridHtml(found = []) {
  const done = new Set();
  // The countries found before this turn, marked.
  for (let i = 0; i < Math.min(game.turn, game.board.turns); i++) {
    if (game.lastFound && i === game.turn - 1) continue;
    if (game.points[i] >= 0 || game.turn >= game.board.turns) for (const c of game.board.order[i].cells) done.add(`${c.row},${c.col}`);
  }
  const now = new Set(found.map((c) => `${c.row},${c.col}`));
  let cells = "";
  for (let row = 0; row < grid.height; row++) {
    for (let col = 0; col < grid.width; col++) {
      const key = `${row},${col}`;
      const cls = now.has(key) ? ' class="found"' : done.has(key) ? ' class="done"' : "";
      cells += `<span data-r="${row}" data-c="${col}"${cls}>${grid.at(row, col)}</span>`;
    }
  }
  return `<div class="gd-grid" style="--n:${grid.width}">${cells}</div>`;
}

function render(found = []) {
  const over = game.turn >= game.board.turns && !game.lastFound;
  const title = game.day !== null ? `${esc(t.title)} <span class="gd-day">#${game.day}</span>` : esc(t.freeTitle);
  let top;
  if (game.lastFound) {
    const f = game.lastFound;
    top = `<p class="gd-status ${f.gaveUp ? "lost" : "won"}">${esc(f.gaveUp ? fmt(t.was, f.text) : fmt(t.found, f.text, f.points))}</p>${f.hints}`;
  } else if (over) {
    top = "";
  } else {
    const hints = game.board.hints(game.turn, game.hints);
    const cards = Array.from({ length: HINTS }, (_, i) => {
      const label = esc(t.labels[i]);
      if (i < game.shown) return `<div class="gd-hint shown"><small>${label}</small><span>${esc(hintText(i, hints))}</span></div>`;
      const next = i === game.shown;
      return `<button type="button" class="gd-hint" ${next ? 'data-act="hint"' : "disabled"}><small>${label}</small>`
        + `<span>${next ? esc(fmt(t.tap, 20)) : "?"}</span></button>`;
    }).join("");
    // Giving up, once every hint is shown: on the turn's line, so that it takes no room of its own.
    const giveUp = game.shown >= HINTS ? `<button type="button" class="gd-giveup" data-act="giveup">${esc(t.giveUp)}</button>` : "";
    top = `<p class="gd-status"><span>${esc(fmt(t.country, game.turn + 1, game.board.turns))} · <strong>${esc(fmt(t.worth, countryPoints(game.shown)))}</strong></span>${giveUp}</p>
      <div class="gd-hints">${cards}</div>`;
  }
  root.innerHTML = `<div class="gd-head"><h2>${title}</h2><button type="button" class="gd-help-button" data-act="help" aria-label="${esc(t.helpTitle)}">?</button></div>
    <div class="gd-play">
      <div class="gd-side">${top}${over ? "" : `<p class="gd-how">${esc(t.how)}</p>`}</div>
      ${gridHtml(found)}
    </div>
    ${over ? summaryHtml() : ""}`;
  paintSelection();
}

function squares(points) {
  if (points < 0) return "🟥🟥🟥🟥";
  const used = (POINTS_PER_COUNTRY - points) / 20;
  return "🟨".repeat(used) + "🟩".repeat(HINTS - used);
}

function shareText() {
  const total = game.points.reduce((a, p) => a + Math.max(p, 0), 0);
  return `${t.shareTitle} #${game.day} 🌍 ${total}/${game.board.turns * POINTS_PER_COUNTRY}\n`
    + game.points.map(squares).join("\n") + `\n${location.origin}${location.pathname}`;
}

function summaryHtml() {
  const total = game.points.reduce((a, p) => a + Math.max(p, 0), 0);
  const rows = game.board.order.map((placed, i) => {
    const p = game.points[i];
    return `<li><span>${squares(p)}</span> <strong>${esc(placed.word.text)}</strong> <em>${p < 0 ? esc(t.gaveUpShort) : `+${p}`}</em></li>`;
  }).join("");
  const s = saved.stats;
  const daily = game.day !== null;
  const stats = daily ? `<div class="gd-stats">
      <div><strong>${s.played}</strong><small>${esc(t.played)}</small></div>
      <div><strong>${s.streak}</strong><small>${esc(t.streak)}</small></div>
      <div><strong>${s.best}</strong><small>${esc(t.best)}</small></div>
      <div><strong>${s.played ? Math.round(s.total / s.played) : 0}</strong><small>${esc(t.average)}</small></div>
    </div>
    <p class="gd-next">${esc(t.next)} <strong id="gd-countdown"></strong></p>` : "";
  return `<div class="gd-summary">
    <h3>${esc(fmt(t.total, total, game.board.turns * POINTS_PER_COUNTRY))}</h3>
    <ul class="gd-results">${rows}</ul>
    ${stats}
    <div class="buttons">
      ${daily ? `<button type="button" class="button" data-act="share">${esc(t.share)}</button>` : ""}
      <button type="button" class="button secondary" data-act="free">${esc(t.another)}</button>
      ${daily ? "" : `<button type="button" class="button secondary" data-act="daily">${esc(t.backToday)}</button>`}
    </div>
    <p class="gd-copied" hidden>${esc(t.copied)}</p>
  </div>`;
}

function countdown() {
  const el = document.getElementById("gd-countdown");
  if (!el) return;
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const left = Math.max(0, Math.floor((midnight - now) / 1000));
  const two = (n) => String(n).padStart(2, "0");
  el.textContent = `${two(Math.floor(left / 3600))}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}`;
  if (left === 0) startDaily();
}
setInterval(countdown, 1000);

async function share() {
  const text = shareText();
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      root.querySelector(".gd-copied").hidden = false;
    }
  } catch { /* cancelled */ }
}

function help(open) {
  document.getElementById("guess-help").hidden = !open;
  if (!open) {
    saved.seenHelp = true;
    save(saved);
  }
}

root.addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (act === "hint") showHint();
  else if (act === "giveup") giveUp();
  else if (act === "share") share();
  else if (act === "free") newGame(null, 100000 + Math.floor(Math.random() * 900000), null);
  else if (act === "daily") startDaily();
  else if (act === "help") help(true);
});
document.getElementById("guess-help").addEventListener("click", (e) => {
  if (e.target.closest("[data-act=close]") || e.target.id === "guess-help") help(false);
});
root.addEventListener("pointerdown", onDown);
window.addEventListener("pointermove", onMove);
window.addEventListener("pointerup", onUp);
window.addEventListener("pointercancel", () => { drag = null; paintSelection(); });

function startDaily() {
  const day = dayNumber();
  const progress = saved.game?.day === day ? { turn: saved.game.turn, shown: saved.game.shown, points: saved.game.points } : null;
  newGame(day, day * 7919 + SCHEDULE_SEED, dayCountries(day), progress);
  countdown();
}

startDaily();
if (!saved.seenHelp) help(true);
