// «How many can you find?»: the count puzzles of the TikTok videos (the game's tools/count-puzzle.sh and
// tools/count-video.sh), for the page of count word searches. Made the same in the browser («Another one») and by
// tools/build-pages.py (through tools/topic-boards.mjs), so it only imports relatively.
//   "few": a 9×9 board of three letters and a word of three of them (not the same backwards, so each one counts once),
//          the one there the number of times nearest 8, counted in all eight directions.
//   "numbers": a 9×9 board of five digits and a number of four of them hidden exactly 5 times, in any of the eight.
import * as core from "./play/js/core.js";
import { BLOCKED } from "./play/js/blocked-words.js";

export const COUNT_SIZE = 9;
const FEW_TARGET = 8;
const NUMBER_TIMES = 5;
const WAYS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
const ARROWS = "→↓↘↗←↑↖↙";
const MARKS = ["#f5c84b", "#7fd18b", "#7cb8f7", "#f59ac0", "#c3a3f5", "#f7a76c"];

const inside = (r, c) => r >= 0 && r < COUNT_SIZE && c >= 0 && c < COUNT_SIZE;

/** Every time the word is on the board: its cells, one way. */
export function places(grid, word) {
  const found = [];
  for (let r = 0; r < COUNT_SIZE; r++) {
    for (let c = 0; c < COUNT_SIZE; c++) {
      for (const [dr, dc] of WAYS) {
        const cells = [...word].map((_, i) => [r + i * dr, c + i * dc]);
        if (cells.every(([y, x], i) => inside(y, x) && grid[y][x] === word[i])) found.push(cells);
      }
    }
  }
  return found;
}

function fill(characters, random) {
  return Array.from({ length: COUNT_SIZE }, () =>
    Array.from({ length: COUNT_SIZE }, () => characters[random.next(characters.length)]));
}

/** Whether the board spells a blocked word (insults and slurs) in a straight line, either way. */
function rude(grid) {
  for (let r = 0; r < COUNT_SIZE; r++) {
    for (let c = 0; c < COUNT_SIZE; c++) {
      for (const [dr, dc] of WAYS) {
        let text = "";
        for (let i = 0; inside(r + i * dr, c + i * dc); i++) {
          text += grid[r + i * dr][c + i * dc];
          if (text.length >= 3 && BLOCKED.has(text)) return true;
        }
      }
    }
  }
  return false;
}

function fewPuzzle(seed) {
  const random = new core.DotNetRandom(seed);
  const letters = core.FEW_LETTER_SETS[random.next(core.FEW_LETTER_SETS.length)];
  const grid = fill(letters, random);
  if (rude(grid)) return null;
  let best = null;
  for (const a of letters) for (const b of letters) for (const c of letters) {
    const word = a + b + c;
    if (word === c + b + a) continue;
    const found = places(grid, word);
    const score = Math.abs(found.length - FEW_TARGET);
    if (!best || score < best.score) best = { word, found, score };
  }
  return best.score <= 2 ? { kind: "few", grid, word: best.word, found: best.found } : null;
}

/** The number hidden `times` times at random, over the board's other digits (crossing where they agree). */
function plant(grid, word, times, random) {
  const mine = new Map();
  let done = 0;
  for (let attempt = 0; attempt < 5000 && done < times; attempt++) {
    const [dr, dc] = WAYS[random.next(WAYS.length)];
    const r = random.next(COUNT_SIZE), c = random.next(COUNT_SIZE);
    const cells = [...word].map((_, i) => [r + i * dr, c + i * dc]);
    if (!cells.every(([y, x], i) => inside(y, x) && (mine.get(y * COUNT_SIZE + x) ?? word[i]) === word[i])) continue;
    if (places(grid, word).some((other) => String(other) === String(cells))) continue;
    cells.forEach(([y, x], i) => { grid[y][x] = word[i]; mine.set(y * COUNT_SIZE + x, word[i]); });
    done++;
  }
  return done === times;
}

function numberPuzzle(seed) {
  const random = new core.DotNetRandom(seed);
  const digits = [..."0123456789"];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = random.next(i + 1);
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  const set = digits.slice(0, 5);
  const grid = fill(set, random);
  const word = set.slice(0, 4).join("");
  if (!plant(grid, word, NUMBER_TIMES, random)) return null;
  const found = places(grid, word);
  return found.length === NUMBER_TIMES ? { kind: "numbers", grid, word, found } : null;
}

/** The puzzle of a kind and seed: { kind, seed, grid, word, found }; a seed that makes none goes on by 1000. */
export function countPuzzle(kind, seed) {
  for (let s = seed; ; s += 1000) {
    const puzzle = kind === "numbers" ? numberPuzzle(s) : fewPuzzle(s);
    if (puzzle) return { ...puzzle, seed };
  }
}

const escape = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * The puzzle's markup, with the buttons of wordsearch.js: the question, the board and, shown by «solution», every
 * time numbered. labels: { print, printSolution, solutionTitle, solution, hide, question: { few, numbers }, answer, ways }.
 */
export function countMarkup(puzzle, labels) {
  const question = labels.question[puzzle.kind].replace("{word}", puzzle.word).replace("{n}", puzzle.found.length);
  const cells = puzzle.grid.map((row) => row.map((ch) => `<span>${escape(ch)}</span>`).join("")).join("\n");
  const centre = ([r, c]) => [c + 0.5, r + 0.5];
  const bands = puzzle.found.map((cells, i) => {
    const [x0, y0] = centre(cells[0]), [x1, y1] = centre(cells[cells.length - 1]);
    return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${MARKS[i % MARKS.length]}"/>`;
  }).join("");
  const numbers = puzzle.found.map((cells, i) => {
    const [x, y] = centre(cells[0]);
    return `<circle cx="${x}" cy="${y}" r="0.24"/><text x="${x}" y="${y}">${i + 1}</text>`;
  }).join("");
  return `
    <div class="ws count">
      <div class="buttons ws-actions">
        <button class="button secondary" type="button" data-ws="print">${escape(labels.print)}</button>
        <button class="button secondary" type="button" data-ws="print-solution" data-title="${escape(labels.solutionTitle)}">${escape(labels.printSolution)}</button>
        <button class="button secondary" type="button" data-ws="solution" data-hide="${escape(labels.hide)}">${escape(labels.solution)}</button>
      </div>
      <h2 class="ws-title">${escape(question)}</h2>
      <div class="ws-grid count-grid" style="--n: ${COUNT_SIZE}">
        <div class="count-cells">
${cells}
          <svg class="count-key" viewBox="0 0 ${COUNT_SIZE} ${COUNT_SIZE}" aria-hidden="true"><g class="count-bands">${bands}</g><g class="count-numbers">${numbers}</g></svg>
        </div>
      </div>
      <p class="count-ways">${escape(labels.ways)} <span class="count-arrows">${[...ARROWS].map((a) => `<b>${a}</b>`).join("")}</span></p>
      <p class="count-answer">${escape(labels.answer.replace("{word}", puzzle.word).replace("{n}", puzzle.found.length))}</p>
    </div>`;
}
