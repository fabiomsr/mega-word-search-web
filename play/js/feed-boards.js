// The boards only the casual mode's feed has, made as in the game (the same with the same seed): word mazes
// (Generation/MazeGenerator.cs, but for the Mega maze's long ones), «Paths» (PathfinderGenerator.cs), «PathFinder»
// (ChainGenerator.cs), «Tangle» (TangleGenerator.cs), «Memory» (MemoryGenerator.cs) and the small pictures of «Paint
// by words» (PaintGenerator.cs). A board is { grid, words: [{ word, cells }], spec: { shapes, alphabet } } and what is
// its own.
import * as core from "./core.js";

const { DotNetRandom, Grid, Shape, STEPS, EMPTY, LETTERS } = core;

const CROSS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const AROUND = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
/** Straight across or down, either way, or snakes at right angles. */
export const CROSS_SHAPES = Shape.Straight | Shape.HorizontalReverse | Shape.VerticalReverse | Shape.SnakeOrthogonal;

/** Shuffles by hand, as the game does. */
export function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = random.next(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
}

const range = (count, make = (i) => i) => Array.from({ length: count }, (_, i) => make(i));
const same = (a, b) => a.row === b.row && a.col === b.col;
const includes = (cells, cell) => cells.some((other) => same(other, cell));
const step = (cell, [row, col]) => ({ row: cell.row + row, col: cell.col + col });
const last = (items) => items[items.length - 1];
const spell = (grid, word, cells) => cells.forEach((cell, i) => grid.set(cell, word.letters[i]));
const boardSpec = (shapes, categories) => ({ shapes, alphabet: LETTERS, categories });

/** Words of a few lengths, each once (by its letters), in their order. */
function candidates(words, min, max) {
  const seen = new Set();
  return words.filter(({ letters }) => letters.length >= min && letters.length <= max && !seen.has(letters) && seen.add(letters));
}

/** Whether a rude word reads across two words of the board (inside one, it is the word's own). */
const rude = (grid, pieces) => core.findBlocked(grid).some((hit) => !pieces.some(({ cells }) => hit.cells.every((cell) => includes(cells, cell))));

// ---- Paths ----

const PATHS = { min: 4, max: 9, movesPerCell: 12, attempts: 60, swaps: 60 };

/** Whether a category has words enough for a «Paths» board of `size`. */
export const pathsFit = (category, size) =>
  candidates(category.words, PATHS.min, PATHS.max).reduce((sum, word) => sum + word.letters.length, 0) >= 2 * size * size;

/** A path through every cell of a square, each beside the one before: a serpentine shuffled by «backbite» moves. */
export function hamiltonianPath(size, random) {
  let path = [];
  for (let row = 0; row < size; row++) for (let i = 0; i < size; i++) path.push(row * size + (row % 2 === 0 ? i : size - 1 - i));
  const at = new Int32Array(size * size);
  const index = (from = 0) => { for (let i = from; i < path.length; i++) at[path[i]] = i; };
  index();
  for (let move = PATHS.movesPerCell * size * size; move > 0; move--) {
    if (random.next(2) === 0) {
      path.reverse();
      index();
    }
    const end = last(path), [stepRow, stepCol] = CROSS[random.next(CROSS.length)];
    const row = Math.floor(end / size) + stepRow, col = (end % size) + stepCol;
    if (row < 0 || row >= size || col < 0 || col >= size) continue;
    const i = at[row * size + col];
    if (i === path.length - 2) continue;
    for (let a = i + 1, b = path.length - 1; a < b; a++, b--) [path[a], path[b]] = [path[b], path[a]];
    index(i + 1);
  }
  return path.map((cell) => ({ row: Math.floor(cell / size), col: cell % size }));
}

/** The path cut into pieces with a word each, none twice; null if the words do not add up. */
function cut(path, words, random) {
  const lengths = [...new Set(words.map((word) => word.letters.length))];
  const makes = [true];
  for (let total = 1; total <= path.length; total++) makes[total] = lengths.some((length) => length <= total && makes[total - length]);
  if (!makes[path.length]) return null;
  const pieces = [], used = new Set();
  for (let start = 0; start < path.length;) {
    const left = path.length - start;
    const fitting = words.filter(({ letters }) => !used.has(letters) && letters.length <= left && makes[left - letters.length]);
    if (fitting.length === 0) return null;
    const word = fitting[random.next(fitting.length)];
    used.add(word.letters);
    pieces.push({ word, cells: path.slice(start, start + word.letters.length) });
    start += word.letters.length;
  }
  return pieces;
}

/** How many times letters read on the grid going by `steps`, no cell twice, up to `most`. */
function readings(grid, letters, steps, most) {
  let count = 0;
  const on = new Uint8Array(grid.width * grid.height);
  const follow = (row, col, i) => {
    if (count >= most) return;
    if (i === letters.length - 1) {
      count++;
      return;
    }
    on[row * grid.width + col] = 1;
    for (const [stepRow, stepCol] of steps) {
      const r = row + stepRow, c = col + stepCol;
      if (r < 0 || r >= grid.height || c < 0 || c >= grid.width || on[r * grid.width + c] || grid.at(r, c) !== letters[i + 1]) continue;
      follow(r, c, i + 1);
    }
    on[row * grid.width + col] = 0;
  };
  for (let row = 0; row < grid.height; row++) for (let col = 0; col < grid.width; col++) if (grid.at(row, col) === letters[0]) follow(row, col, 0);
  return count;
}

/** Swaps the words that read somewhere else too for others (`fits` says which), until each reads once; false if it could not. */
function makeUnique(grid, pieces, words, fits, swaps, random) {
  for (let round = 0; round < swaps; round++) {
    const wrong = pieces.find(({ word }) => readings(grid, word.letters, CROSS, 2) > 1);
    if (!wrong) return true;
    const onBoard = new Set(pieces.map(({ word }) => word.letters));
    const others = words.filter((other) => fits(other, wrong.word) && !onBoard.has(other.letters));
    if (others.length === 0) return false;
    wrong.word = others[random.next(others.length)];
    spell(grid, wrong.word, wrong.cells);
  }
  return false;
}

/** A board filled with words of a category, each a snake at right angles; null if none was made. */
export function pathsBoard(size, category, seed) {
  const random = new DotNetRandom(seed), words = candidates(category.words, PATHS.min, PATHS.max);
  for (let attempt = 0; attempt < PATHS.attempts; attempt++) {
    const pieces = cut(hamiltonianPath(size, random), words, random);
    if (!pieces) continue;
    const grid = new Grid(size, size);
    for (const { word, cells } of pieces) spell(grid, word, cells);
    if (!makeUnique(grid, pieces, words, (other, word) => other.letters.length === word.letters.length, PATHS.swaps, random)) continue;
    if (rude(grid, pieces)) continue;
    shuffle(pieces, random);
    return { grid, words: pieces, spec: boardSpec(CROSS_SHAPES, [category.id]) };
  }
  return null;
}

// ---- PathFinder: words one after another along one path ----

const CHAIN = { min: 4, max: 9, categories: 5, pathTries: 4, budget: 4000 };

/** Words that chain (each starts with the last letter of the one before) and take so many cells; null if none soon. */
function chainWords(cells, words, random, holds) {
  const chain = [], used = new Set();
  let steps = 0;
  const extend = (left, letter) => {
    if (left === 0) return true;
    if (++steps > CHAIN.budget) return false;
    const after = (word) => left - (word.letters.length - (letter === null ? 0 : 1));
    const next = words.filter((word) => !used.has(word.letters) && (letter === null || word.letters[0] === letter) &&
      (after(word) === 0 || after(word) >= CHAIN.min - 1));
    shuffle(next, random);
    for (const word of next) {
      used.add(word.letters);
      chain.push(word);
      if (holds(chain) && extend(after(word), last(word.letters))) return true;
      chain.pop();
      used.delete(word.letters);
      if (steps > CHAIN.budget) return false;
    }
    return false;
  };
  return extend(cells, null) ? chain : null;
}

/**
 * Whether the letters spelled so far along a path hold: from each word's first cell, over the cells from there on, the
 * word reads only on its own cells and no other of the board reads.
 */
function chainChecker(size, path) {
  const index = path.map((cell) => cell.row * size + cell.col);
  const order = new Int32Array(size * size), letters = new Array(size * size).fill(EMPTY), on = new Uint8Array(size * size);
  index.forEach((cell, i) => (order[cell] = i));
  let filled = -1;
  const reads = (word, first, from) => {
    let count = 0;
    const follow = (cell, i) => {
      if (count >= 2) return;
      if (i === word.length - 1) {
        count++;
        return;
      }
      on[cell] = 1;
      const row = Math.floor(cell / size), col = cell % size;
      for (const [stepRow, stepCol] of CROSS) {
        const r = row + stepRow, c = col + stepCol;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const next = r * size + c;
        if (!on[next] && letters[next] === word[i + 1] && order[next] >= from) follow(next, i + 1);
      }
      on[cell] = 0;
    };
    follow(first, 0);
    return count;
  };
  return (chain) => {
    const starts = [];
    let at = 0;
    for (const word of chain) {
      starts.push(at);
      at += word.letters.length - 1;
    }
    const added = last(chain).letters, start = last(starts), end = start + added.length - 1;
    for (let i = end + 1; i <= filled; i++) letters[index[i]] = EMPTY;
    for (let i = 0; i < added.length; i++) letters[index[start + i]] = added[i];
    filled = end;
    return chain.every((word, j) => {
      const first = index[starts[j]];
      return chain.every((other) => other.letters[0] !== letters[first] || reads(other.letters, first, starts[j]) <= (other.letters === word.letters ? 1 : 0));
    });
  };
}

/** A board whose path through every cell spells words of the first of some categories (and of as few more as it takes); null if none. */
export function chainBoard(size, categories, seed) {
  const random = new DotNetRandom(seed);
  for (let count = 1; count <= Math.min(CHAIN.categories, categories.length); count++) {
    const words = candidates(categories.slice(0, count).flatMap((category) => category.words), CHAIN.min, CHAIN.max);
    for (let pathTry = 0; pathTry < CHAIN.pathTries; pathTry++) {
      const path = hamiltonianPath(size, random);
      const chain = chainWords(size * size, words, random, chainChecker(size, path));
      if (!chain) continue;
      const grid = new Grid(size, size);
      let at = 0;
      const placed = chain.map((word) => {
        const cells = path.slice(at, at + word.letters.length);
        spell(grid, word, cells);
        at += word.letters.length - 1;
        return { word, cells };
      });
      if (rude(grid, placed)) continue;
      return { grid, words: placed, spec: boardSpec(CROSS_SHAPES, [...new Set(chain.map((word) => word.category))]) };
    }
  }
  return null;
}

// ---- Tangle: words that snake any way and share cells ----

export const TANGLE_SIZE = 5;
const TANGLE = { min: 4, max: 8, minWords: 5, maxWords: 9, minShared: 4, attempts: 300, looked: 12, budget: 2500 };

export const tangleFits = (category) => candidates(category.words, TANGLE.min, TANGLE.max).length >= 12;

/** Where a word can go on what is spelled so far (snakes over empty cells or its own letters), each with its score. */
function tanglePlaces(grid, word, shares, random) {
  const size = TANGLE_SIZE, found = [], path = [], on = new Uint8Array(size * size);
  let steps = 0;
  const follow = (row, col, i, empty, shared) => {
    if (++steps > TANGLE.budget) return;
    const letter = grid.at(row, col);
    if (letter === EMPTY) empty++;
    else if (letter === word[i]) shared++;
    else return;
    on[row * size + col] = 1;
    path.push({ row, col });
    if (i === word.length - 1) {
      if (empty > 0 && (!shares || shared > 0)) found.push({ cells: path.slice(), score: Math.min(empty, 4) + 2 * shared + random.nextDouble() });
    } else {
      const turn = random.next(AROUND.length);
      for (let k = 0; k < AROUND.length; k++) {
        const [stepRow, stepCol] = AROUND[(k + turn) % AROUND.length], r = row + stepRow, c = col + stepCol;
        if (r >= 0 && r < size && c >= 0 && c < size && !on[r * size + c]) follow(r, c, i + 1, empty, shared);
      }
    }
    path.pop();
    on[row * size + col] = 0;
  };
  const starts = range(size * size);
  shuffle(starts, random);
  for (const start of starts) follow(Math.floor(start / size), start % size, 0, 0, 0);
  return found;
}

function tangleFill(grid, words, random) {
  const placed = [], used = new Set(), order = words.slice();
  const once = ({ letters }) => readings(grid, letters, AROUND, 2) === 1;
  while (grid.letters.includes(EMPTY)) {
    if (placed.length === TANGLE.maxWords) return null;
    shuffle(order, random);
    let best = null, looked = 0;
    for (const word of order) {
      if (used.has(word.letters)) continue;
      if (++looked > TANGLE.looked) break;
      for (const { cells, score } of tanglePlaces(grid, word.letters, placed.length > 0, random)) {
        if (best && score <= best.score) continue;
        const before = grid.letters.slice();
        spell(grid, word, cells);
        const unique = once(word) && placed.every((piece) => once(piece.word));
        grid.letters = before;
        if (unique) best = { word, cells, score };
      }
    }
    if (!best) return null;
    spell(grid, best.word, best.cells);
    placed.push({ word: best.word, cells: best.cells });
    used.add(best.word.letters);
  }
  if (placed.length < TANGLE.minWords) return null;
  return tangleShares(placed).filter(({ all }) => all > 1).length >= TANGLE.minShared ? placed : null;
}

/** How many of the words go through each cell: [{ cell, all, words (their places) }]. */
export function tangleShares(words) {
  const shares = new Map();
  words.forEach(({ cells }, i) => {
    for (const cell of cells) {
      const key = cell.row * 100 + cell.col;
      if (!shares.has(key)) shares.set(key, { cell, all: 0, words: [] });
      shares.get(key).all++;
      shares.get(key).words.push(i);
    }
  });
  return [...shares.values()];
}

export function tangleBoard(category, seed) {
  const random = new DotNetRandom(seed), words = candidates(category.words, TANGLE.min, TANGLE.max);
  for (let attempt = 0; attempt < TANGLE.attempts; attempt++) {
    const grid = new Grid(TANGLE_SIZE, TANGLE_SIZE), placed = tangleFill(grid, words, random);
    if (!placed || rude(grid, placed)) continue;
    return { grid, words: placed.sort((a, b) => b.cells.length - a.cells.length), spec: boardSpec(Shape.All, [category.id]) };
  }
  return null;
}

// ---- Memory: as many words of as many letters as the board's side ----

export const MEMORY_SMALLEST = 5, MEMORY_BIGGEST = 8;
const MEMORY = { tries: [8, 10, 13, 17], choice: 3, attempts: 60, swaps: 60 };

/** The wrong tries a board of that side allows. */
export const memoryTries = (size) => MEMORY.tries[Math.min(Math.max(size, MEMORY_SMALLEST), MEMORY_BIGGEST) - MEMORY_SMALLEST];

export function memoryBoard(size, categories, seed) {
  const random = new DotNetRandom(seed), seen = new Set(), words = [];
  for (const category of categories) {
    words.push(...category.words.filter(({ letters }) => letters.length === size && !seen.has(letters) && seen.add(letters)));
    if (words.length >= MEMORY.choice * size) break;
  }
  if (words.length < size) return null;
  for (let attempt = 0; attempt < MEMORY.attempts; attempt++) {
    const path = hamiltonianPath(size, random), chosen = words.slice();
    shuffle(chosen, random);
    const pieces = range(size, (i) => ({ word: chosen[i], cells: path.slice(i * size, (i + 1) * size) }));
    const grid = new Grid(size, size);
    for (const { word, cells } of pieces) spell(grid, word, cells);
    if (!makeUnique(grid, pieces, words, () => true, MEMORY.swaps, random) || rude(grid, pieces)) continue;
    shuffle(pieces, random);
    return { grid, words: pieces, spec: boardSpec(CROSS_SHAPES, [...new Set(pieces.map(({ word }) => word.category))]) };
  }
  return null;
}

// ---- Mazes ----

const MAZE = { attempts: 400, fills: 10, turnTries: 100, snakeBudget: 200, chainBudget: 400, pathBudget: 60, startCells: 12, placesPerWord: 4, shortTurn: 5 };
const MAZE_STEPS = STEPS.filter(([shape]) => shape & CROSS_SHAPES);

/** A language's groups of words with something in common, by category, from groups-<lang>.json. */
export function makeWordGroups(data, bank) {
  const groups = {};
  for (const [category, list] of Object.entries(data)) {
    const entries = new Map(bank.get(category).words.map((word) => [word.text, word]));
    groups[category] = list.map(({ id, name, words, doubtful = [] }) => {
      const own = words.map((text) => entries.get(text)), letters = new Set(own.map((word) => word.letters));
      const unsure = new Set(doubtful.map((text) => entries.get(text).letters));
      return { id, category, name, words: own, isWrongTurn: (word) => !letters.has(word.letters) && !unsure.has(word.letters) };
    });
  }
  return groups;
}

/**
 * A word maze: { grid, words: [{ word, cells, from (the place of the word it leaves from, or -1), onPath }], group, path (its
 * words' places), start, end, spec }. `spec`: { size, pathWords, wrongTurns, categories }. Null if none fits.
 */
export function mazeBoard(spec, bank, groups, seed) {
  const all = spec.categories.flatMap((category) => groups[category] ?? []), random = new DotNetRandom(seed);
  for (let attempt = 0; attempt < MAZE.attempts; attempt++) {
    const maze = tryMaze(spec, bank, all[random.next(all.length)], random);
    if (maze) return maze;
  }
  return null;
}

function tryMaze({ size, pathWords, wrongTurns }, bank, group, random) {
  const fits = ({ letters }) => letters.length >= 3 && letters.length <= size + 2;
  const category = bank.get(group.category);
  const wrong = category.words.filter((word) => fits(word) && group.isWrongTurn(word));
  const chain = mazeChain(group.words.filter((word) => fits(word) && wrong.some((turn) => turn.letters[0] === word.letters[0])), pathWords, random);
  if (!chain) return null;

  const maze = new MazeMaker(new Grid(size, size), wrong, random);
  let budget = MAZE.pathBudget;
  const placePath = (i) => {
    if (i === chain.length) return true;
    let starts;
    if (i === 0) {
      starts = range(size * size, (n) => ({ row: Math.floor(n / size), col: n % size }))
        .filter(({ row, col }) => row === 0 || col === 0 || row === size - 1 || col === size - 1);
      shuffle(starts, random);
      starts = starts.slice(0, MAZE.startCells);
    } else {
      const before = last(maze.words);
      starts = before.cells.filter((_, k) => k > 0 && before.word.letters[k] === chain[i].letters[0]);
      shuffle(starts, random);
    }
    const from = i === 0 ? -1 : maze.words.length - 1;
    for (const start of starts) {
      for (let tries = 0; tries < MAZE.placesPerWord; tries++) {
        if (--budget < 0) return false;
        const cells = maze.place(chain[i].letters, start);
        if (!cells) break;
        maze.add(chain[i], cells, from, true);
        if (maze.addTurn(start, from)) {
          // The word goes after its wrong turn, last, for the next one to leave from it.
          maze.swapLast();
          if (placePath(i + 1)) return true;
          maze.removeLast();
        }
        maze.removeLast();
      }
    }
    return false;
  };
  if (!placePath(0)) return null;
  const { grid, words } = maze, end = last(last(words.filter((word) => word.onPath)).cells);

  for (let turn = 0; turn < wrongTurns; turn++) {
    let added = false;
    for (let tries = 0; tries < MAZE.turnTries && !added; tries++) {
      const from = random.next(words.length);
      if (maze.depth(from) > 1) continue;
      const { cells } = words[from], cell = cells[1 + random.next(cells.length - 1)];
      if (same(cell, end)) continue;
      added = maze.addTurn(cell, from);
    }
    if (!added) return null;
  }
  if (!mazeFill(grid, words, bank, category, random)) return null;
  const path = range(words.length).filter((i) => words[i].onPath);
  return { grid, words, group, path, start: words[path[0]].cells[0], end, spec: boardSpec(CROSS_SHAPES, [group.category]) };
}

function mazeChain(words, length, random) {
  const order = words.slice(), chain = [];
  shuffle(order, random);
  let budget = MAZE.chainBudget;
  const extend = () => {
    if (chain.length === length) return true;
    if (--budget < 0) return false;
    let next = order;
    if (chain.length > 0) {
      const { letters } = last(chain);
      next = order.filter((word) => !chain.includes(word) && word.letters !== letters && letters.indexOf(word.letters[0], 1) >= 0);
      shuffle(next, random);
    }
    for (const word of next) {
      chain.push(word);
      if (extend()) return true;
      chain.pop();
    }
    return false;
  };
  return extend() ? chain : null;
}

/** A maze as it is made: its words, and the cells each filled, to take it back. */
class MazeMaker {
  constructor(grid, wrong, random) {
    Object.assign(this, { grid, wrong, random, words: [], owned: [], used: new Set() });
  }

  add(word, cells, from, onPath) {
    this.owned.push(cells.filter((cell) => this.grid.get(cell) === EMPTY));
    spell(this.grid, word, cells);
    this.used.add(word.letters);
    this.words.push({ word, cells, from, onPath });
  }

  removeLast() {
    for (const cell of this.owned.pop()) this.grid.set(cell, EMPTY);
    this.used.delete(this.words.pop().word.letters);
  }

  swapLast() {
    for (const list of [this.words, this.owned]) list.push(...list.splice(-2).reverse());
  }

  /** A wrong word not used yet with the letter of the cell, placed from it: the short ones first. */
  addTurn(cell, from) {
    let turns = this.wrong.filter(({ letters }) => letters[0] === this.grid.get(cell) && !this.used.has(letters));
    shuffle(turns, this.random);
    turns = core.orderBy(turns, ({ letters }) => Math.max(letters.length, MAZE.shortTurn));
    for (const word of turns) {
      const cells = this.place(word.letters, cell);
      if (!cells) continue;
      this.add(word, cells, from, false);
      return true;
    }
    return false;
  }

  /** How far a word is from the path. */
  depth(at) {
    let depth = 0;
    for (; at >= 0 && !this.words[at].onPath; at = this.words[at].from) depth++;
    return depth;
  }

  place(letters, start) {
    const there = this.grid.get(start);
    if (there !== EMPTY && there !== letters[0]) return null;
    if (this.random.next(2) === 0) return this.snake(letters, start) ?? this.straight(letters, start);
    return this.straight(letters, start) ?? this.snake(letters, start);
  }

  isFree(cell) { return this.grid.contains(cell) && this.grid.get(cell) === EMPTY; }

  straight(letters, start) {
    const order = MAZE_STEPS.slice();
    shuffle(order, this.random);
    for (const [, row, col] of order) {
      const cells = range(letters.length, (i) => ({ row: start.row + row * i, col: start.col + col * i }));
      if (cells.every((cell, i) => i === 0 || this.isFree(cell)) && this.readOnce(letters, cells)) return cells;
    }
    return null;
  }

  snake(letters, start) {
    const path = [start];
    let budget = MAZE.snakeBudget;
    const extend = () => {
      if (path.length === letters.length) return this.readOnce(letters, path);
      if (--budget < 0) return false;
      const order = CROSS.slice();
      shuffle(order, this.random);
      for (const way of order) {
        const next = step(last(path), way);
        if (!this.isFree(next) || includes(path, next)) continue;
        path.push(next);
        if (extend()) return true;
        path.pop();
      }
      return false;
    };
    return extend() ? path : null;
  }

  /** Whether, with a word on those cells, it and every word placed near read once from where they leave. */
  readOnce(letters, cells) {
    const { grid } = this, before = cells.map((cell) => grid.get(cell));
    cells.forEach((cell, i) => grid.set(cell, letters[i]));
    const near = (word) => word.cells.some((cell) => cells.some((other) => Math.abs(other.row - cell.row) + Math.abs(other.col - cell.col) <= 1));
    const once = mazeReadings(grid, cells[0], letters, 2).length === 1 &&
      this.words.every((word) => !near(word) || mazeReadings(grid, word.cells[0], word.word.letters, 2).length === 1);
    cells.forEach((cell, i) => grid.set(cell, before[i]));
    return once;
  }
}

/** The ways letters read from a cell, in a cross, at most `most`. */
function mazeReadings(grid, start, letters, most) {
  const found = [];
  if (grid.get(start) !== letters[0]) return found;
  const path = [start];
  const walk = () => {
    if (path.length === letters.length) {
      found.push(path.slice());
      return;
    }
    for (const way of CROSS) {
      if (found.length >= most) return;
      const next = step(last(path), way);
      if (!grid.contains(next) || grid.get(next) !== letters[path.length] || includes(path, next)) continue;
      path.push(next);
      walk();
      path.pop();
    }
  };
  walk();
  return found;
}

/** Random letters in between, drawn again if they make a word of the category read where it should not. */
function mazeFill(grid, words, bank, category, random) {
  if (!mazeReadsAsPlaced(grid, words, category)) return false;
  const kept = grid.letters.map((letter) => letter !== EMPTY), letter = () => core.frequentLetter(random, bank.language);
  for (let fill = 0; fill < MAZE.fills; fill++) {
    kept.forEach((is, i) => { if (!is) grid.letters[i] = letter(); });
    core.cleanBlocked(grid, (cell) => !kept[cell.row * grid.width + cell.col], letter);
    if (mazeReadsAsPlaced(grid, words, category)) return true;
  }
  return false;
}

function mazeReadsAsPlaced(grid, words, category) {
  const starts = words.map((word) => word.cells[0]).filter((cell, i, cells) => cells.findIndex((other) => same(other, cell)) === i);
  return starts.every((start) => category.words.every(({ letters }) => {
    if (letters[0] !== grid.get(start)) return true;
    const placed = words.find((other) => same(other.cells[0], start) && other.word.letters === letters), found = mazeReadings(grid, start, letters, 2);
    return placed ? found.length === 1 && found[0].every((cell, i) => same(cell, placed.cells[i])) : found.length === 0;
  }));
}

// ---- Paint by words: the small pictures (no straight words apart nor sectors, which only the big ones have) ----

const PAINT = { min: 4, max: 12, budget: 40000, uniqueRounds: 3000, orderSalt: 0x0de5a1, cleanRounds: 4, worseOneIn: 25 };
const FREE = -1, TAKEN = -2, PREPAINTED = -3;

/** The small pictures, in the order they open, from paint.json: `cells` has each cell's colour, or -1. */
export const makePaintCatalog = (data) => data.map((picture) => {
  const keys = Object.keys(picture.colors);
  return {
    ...picture, width: picture.rows[0].length, height: picture.rows.length,
    colors: Object.values(picture.colors).map((hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))),
    cells: [...picture.rows.join("")].map((c) => (c === "." ? -1 : keys.indexOf(c))),
    shapes: picture.shapes.reduce((all, name) => all | Shape[name], 0),
  };
});

/** A picture's board in the bank's language: its words, in the order they are asked for, have a `color`; `prepainted`, the cells of none. */
export const paintBoard = (picture, bank) => new Painter(picture, bank).make();

class Painter {
  constructor(picture, bank) {
    Object.assign(this, { picture, bank, shapes: picture.shapes, seed: picture.seeds[bank.language], paths: [], zones: [] });
    this.random = new DotNetRandom(this.seed);
    this.owner = new Array(picture.cells.length).fill(FREE);
    const ids = picture.categories.length > 0 ? picture.categories : bank.categories.map((category) => category.id);
    const pool = bank.wordsOf(ids).filter(({ letters }) => letters.length >= PAINT.min && letters.length <= PAINT.max);
    shuffle(pool, this.random);
    // The words not used, by their length.
    this.words = range(PAINT.max + 1, (length) => pool.filter(({ letters }) => letters.length === length));
  }

  index(cell) { return cell.row * this.picture.width + cell.col; }
  cell(i) { return { row: Math.floor(i / this.picture.width), col: i % this.picture.width }; }
  isFree({ row, col }, zone) {
    const { width, height, cells } = this.picture;
    return row >= 0 && row < height && col >= 0 && col < width && cells[row * width + col] === zone && this.owner[row * width + col] === FREE;
  }
  mark(cells, value) { for (const cell of cells) this.owner[this.index(cell)] = value; }
  has(shape) { return (this.shapes & shape) !== 0; }
  letter() { return core.frequentLetter(this.random, this.bank.language); }

  make() {
    const { picture, random, owner, paths, zones } = this;
    picture.colors.forEach((_, zone) => {
      for (const patch of this.patches(zone, this.has(Shape.Snake) ? AROUND : CROSS)) this.fillPatch(patch, zone);
    });
    const grid = new Grid(picture.width, picture.height);
    const chosen = paths.map((path) => this.words[path.length].pop());
    paths.forEach((path, i) => spell(grid, chosen[i], path));
    const drawn = new Set(), prepainted = [];
    grid.letters.forEach((letter, i) => {
      if (owner[i] === PREPAINTED) prepainted.push(this.cell(i));
      if (letter !== EMPTY) return;
      grid.letters[i] = this.letter();
      drawn.add(i);
    });
    const order = this.order(new DotNetRandom(this.seed ^ PAINT.orderSalt));
    this.makeUnique(grid, chosen, order, drawn);
    for (let round = 0; round < PAINT.cleanRounds; round++) {
      const before = grid.letters.join("");
      core.cleanBlocked(grid, (cell) => drawn.has(this.index(cell)), () => this.letter());
      if (grid.letters.join("") === before) break;
      this.makeUnique(grid, chosen, order, drawn);
    }
    return { grid, picture, prepainted, words: order.map((i) => ({ word: chosen[i], cells: paths[i], color: zones[i] })), spec: boardSpec(this.shapes, picture.categories) };
  }

  /** The order the words are asked for in: never two of a colour in a row while another is left, of the one with most left. */
  order(random) {
    const left = range(this.paths.length), order = [];
    let lastColor = -1;
    while (left.length > 0) {
      random.next(1); // The sector, of the only one there is.
      let open = left;
      if (open.some((i) => this.zones[i] !== lastColor)) open = open.filter((i) => this.zones[i] !== lastColor);
      const more = (i) => left.filter((other) => this.zones[other] === this.zones[i]).length, most = Math.max(...open.map(more));
      open = open.filter((i) => more(i) === most);
      const next = open[random.next(open.length)];
      order.push(next);
      left.splice(left.indexOf(next), 1);
      lastColor = this.zones[next];
    }
    return order;
  }

  /** Until each word, at its turn, reads only on its own path over the cells not painted yet. */
  makeUnique(grid, chosen, order, drawn) {
    const { random } = this;
    let twice = this.readTwice(grid, chosen, order);
    for (let round = 0; round < PAINT.uniqueRounds && twice.length > 0; round++) {
      const { at, elsewhere } = twice[random.next(twice.length)];
      const filler = elsewhere.filter((cell) => drawn.has(this.index(cell)));
      const before = { letters: grid.letters.slice(), chosen: chosen.slice(), words: this.words.map((list) => list.slice()) };
      if (filler.length > 0) {
        const cell = filler[random.next(filler.length)], letter = grid.get(cell);
        while (grid.get(cell) === letter) grid.set(cell, this.letter());
      } else {
        const paths = [...new Set([...elsewhere.map((cell) => this.owner[this.index(cell)]), at])];
        shuffle(paths, random);
        if (!paths.some((path) => this.swap(grid, chosen, path))) return;
      }
      const now = this.readTwice(grid, chosen, order);
      if (now.length <= twice.length || random.next(PAINT.worseOneIn) === 0) {
        twice = now;
        continue;
      }
      grid.letters = before.letters;
      chosen.splice(0, chosen.length, ...before.chosen);
      this.words = before.words;
    }
  }

  readTwice(grid, chosen, order) {
    const painted = new Set(), twice = [];
    for (const at of order) {
      const elsewhere = this.readsElsewhere(grid, chosen[at].letters, this.paths[at], (i) => this.owner[i] !== PREPAINTED && !painted.has(i));
      if (elsewhere) twice.push({ at, elsewhere });
      for (const cell of this.paths[at]) painted.add(this.index(cell));
    }
    return twice;
  }

  swap(grid, chosen, at) {
    const { random, paths } = this, { length } = paths[at], list = this.words[length];
    const others = range(paths.length).filter((i) => i !== at && paths[i].length === length);
    if (list.length > 0 && (others.length === 0 || random.next(2) === 0)) {
      const swapped = list.pop();
      list.unshift(chosen[at]);
      chosen[at] = swapped;
    } else if (others.length > 0) {
      const other = others[random.next(others.length)];
      [chosen[at], chosen[other]] = [chosen[other], chosen[at]];
      spell(grid, chosen[other], paths[other]);
    } else return false;
    spell(grid, chosen[at], paths[at]);
    return true;
  }

  readsElsewhere(grid, letters, path, selectable) {
    const own = new Set(path.map((cell) => this.index(cell))), cells = [], used = new Set();
    const extend = () => {
      if (cells.length === letters.length) return !cells.every((cell) => own.has(this.index(cell))) && this.has(core.pathShapes(cells));
      for (const way of AROUND) {
        const next = step(last(cells), way), i = this.index(next);
        if (!grid.contains(next) || used.has(i) || grid.get(next) !== letters[cells.length] || !selectable(i)) continue;
        used.add(i);
        cells.push(next);
        if (extend()) return true;
        cells.pop();
        used.delete(i);
      }
      return false;
    };
    for (let i = 0; i < grid.letters.length; i++) {
      if (grid.letters[i] !== letters[0] || !selectable(i)) continue;
      used.add(i);
      cells.push(this.cell(i));
      if (extend()) return cells;
      cells.length = 0;
      used.delete(i);
    }
    return null;
  }

  /** Snakes at right angles for the parts they can split, free ones for the rest, and what neither can, painted from the start. */
  fillPatch(patch, zone) {
    const free = this.has(Shape.Snake), cross = this.has(Shape.SnakeOrthogonal);
    if (!free && !cross) {
      this.mark(patch, PREPAINTED);
      return;
    }
    const parts = this.patches(zone, CROSS, patch);
    if (cross && (!free || parts.every((part) => part.length >= PAINT.min))) for (const part of parts) if (part.length >= PAINT.min) this.tryFill(part, zone, CROSS, false);
    const steps = free ? AROUND : CROSS;
    if (free) for (const part of this.patches(zone, steps, patch)) this.tryFill(part, zone, steps, false);
    for (const part of this.patches(zone, steps, patch)) this.tryFill(part, zone, steps, true);
  }

  tryFill(patch, zone, steps, lenient) {
    this.longestFirst = true;
    if (this.tryFillOnce(patch, zone, steps, lenient)) return true;
    this.longestFirst = false;
    return !lenient && this.tryFillOnce(patch, zone, steps, lenient);
  }

  tryFillOnce(patch, zone, steps, lenient) {
    this.budget = PAINT.budget;
    const first = this.paths.length;
    if (this.fill(patch, zone, steps, lenient)) return true;
    for (let i = this.paths.length - 1; i >= first; i--) this.mark(this.paths[i], FREE);
    this.paths.length = this.zones.length = first;
    for (const cell of patch) if ([PREPAINTED, TAKEN].includes(this.owner[this.index(cell)])) this.mark([cell], FREE);
    return false;
  }

  fill(patch, zone, steps, lenient) {
    const { random, paths, zones } = this;
    let start = null, fewest = Infinity;
    for (const cell of patch) {
      if (this.owner[this.index(cell)] !== FREE) continue;
      const degree = this.degree(cell, zone, steps);
      if (degree < fewest || (degree === fewest && random.next(3) === 0)) [fewest, start] = [degree, cell];
    }
    if (!start) return true;
    const used = (length) => paths.filter((path) => path.length === length).length;
    const lengths = range(PAINT.max - PAINT.min + 1, (i) => PAINT.max - i).filter((length) => this.words[length].length > used(length));
    if (!this.longestFirst) shuffle(lengths, random);
    for (const length of lengths) {
      const path = [start];
      this.mark(path, TAKEN);
      const done = this.walk(path, length, zone, steps, () => {
        const cells = path.slice();
        this.mark(cells, paths.length);
        paths.push(cells);
        zones.push(zone);
        if ((lenient || this.patches(zone, steps, patch).every((left) => left.length >= PAINT.min)) && this.fill(patch, zone, steps, lenient)) return true;
        paths.pop();
        zones.pop();
        this.mark(cells, TAKEN);
        return false;
      });
      if (done) return true;
      this.mark([start], FREE);
      if (this.budget <= 0) return false;
    }
    if (!lenient) return false;
    this.mark([start], PREPAINTED);
    return this.fill(patch, zone, steps, lenient);
  }

  walk(path, length, zone, steps, complete) {
    if (path.length === length) return complete();
    if (--this.budget <= 0) return false;
    const next = steps.map((way) => step(last(path), way)).filter((cell) => this.isFree(cell, zone))
      .map((cell) => ({ cell, degree: this.degree(cell, zone, steps), tie: this.random.next() }));
    for (const { cell } of core.orderBy(next, (n) => n.degree, (n) => n.tie)) {
      this.mark([cell], TAKEN);
      path.push(cell);
      if (this.walk(path, length, zone, steps, complete)) return true;
      path.pop();
      this.mark([cell], FREE);
      if (this.budget <= 0) return false;
    }
    return false;
  }

  /** The free cells of a zone (of `within`, if given) in connected patches. */
  patches(zone, steps, within = null) {
    const seen = new Set(), patches = [];
    for (const first of within ?? this.owner.map((_, i) => this.cell(i))) {
      if (seen.has(this.index(first)) || !this.isFree(first, zone)) continue;
      const patch = [], stack = [first];
      seen.add(this.index(first));
      while (stack.length > 0) {
        const cell = stack.pop();
        patch.push(cell);
        for (const way of steps) {
          const next = step(cell, way);
          if (!this.isFree(next, zone) || seen.has(this.index(next))) continue;
          seen.add(this.index(next));
          stack.push(next);
        }
      }
      patches.push(patch);
    }
    return patches;
  }

  degree(cell, zone, steps) { return steps.filter((way) => this.isFree(step(cell, way), zone)).length; }
}
