// «Guess» (the game's Model/GuessBoard.cs, GuessLevels.cs, GuessCatalog.cs and GuessProgress.cs' points): countries to
// guess one after another with four hints (continent, two about the country, first letter), each found on a board
// that shows the countries already found, the one of the turn and random letters, different every turn. The same
// level, seed, language and countries give the same boards as the game (tools/check-guess.sh checks it).
import { DotNetRandom, Grid, EMPTY, Shape, LETTERS, wordEntry, generate, frequentLetter, cleanBlocked, orderBy } from "./core.js";

// GuessLevels
const LEVELS_PER_STEP = 10;
const FIRST_SIZE = 8;
const MAX_SIZE = 11;
const ALL_SHAPES_LEVEL = 81;
const FIRST_LEVELS = 10;
const FIRST_COUNTRIES = 3;
const SHAPES_BY_LEVEL = [
  [10, Shape.Horizontal | Shape.Vertical],
  [20, Shape.Horizontal | Shape.Vertical | Shape.DiagonalDown],
  [30, Shape.Straight | Shape.Diagonals],
  [40, Shape.Straight | Shape.Diagonals | Shape.HorizontalReverse],
  [50, Shape.Straight | Shape.Diagonals | Shape.HorizontalReverse | Shape.VerticalReverse],
  [60, Shape.Straight | Shape.Diagonals | Shape.HorizontalReverse | Shape.VerticalReverse | Shape.DiagonalDownReverse],
  [70, Shape.AllStraight],
  [80, Shape.AllStraight | Shape.SnakeOrthogonal],
  [Infinity, Shape.AllStraight | Shape.SnakeOrthogonal | Shape.Snake],
];

const step = (level) => Math.floor((Math.max(level, 1) - 1) / LEVELS_PER_STEP);
export const guessSize = (level) => Math.min(MAX_SIZE, FIRST_SIZE + Math.max(0, step(level) - step(ALL_SHAPES_LEVEL)));
export const guessShapes = (level) => SHAPES_BY_LEVEL.find(([last]) => Math.max(level, 1) <= last)[1];
export const guessCountries = (level) => (level <= FIRST_LEVELS ? FIRST_COUNTRIES : guessSize(level) - 4);

// GuessProgress: a country found with no hint, and what each hint shown takes.
export const HINTS = 4;
export const POINTS_PER_COUNTRY = 100;
export const POINTS_PER_HINT = 20;
export const countryPoints = (shown) => POINTS_PER_COUNTRY - POINTS_PER_HINT * Math.min(Math.max(shown, 0), HINTS);

// GuessBoard
const SEED_ATTEMPTS = 20;
const ORDER_SALT = 0x3a11;
const FILL_SALT = 0x5e9d;
const HINT_SALT = 0x71c3;
const PICK_SALT = 0x2b07;

/** The countries of guess-countries.json: { continents: {id: {lang: name}}, countries: [...], byId: Map }. */
export function makeGuessCatalog(data) {
  const countries = data.countries.map((country) => ({
    ...country,
    name: (language) => wordEntry(country[language].name, country.id, language),
    hints: (language) => country[language].hints,
  }));
  return { continents: data.continents, countries, byId: new Map(countries.map((country) => [country.id, country])) };
}

/** The countries of a new board of `level`, chosen with `random` among those that fit it, the `avoid` ones last. */
export function pickCountries(level, random, catalog, language, avoid = []) {
  const size = guessSize(level);
  const fitting = catalog.countries.filter((country) => country.name(language).letters.length <= size).map((country) => country.id);
  const avoided = new Set(avoid);
  const fresh = orderBy(fitting.filter((id) => !avoided.has(id)), () => random.next());
  const others = orderBy(fitting.filter((id) => avoided.has(id)), () => random.next());
  return [...fresh, ...others].slice(0, guessCountries(level));
}

/** C#'s unchecked(seed * 31 + turn). */
const turnSeed = (seed, turn) => (Math.imul(seed, 31) + turn) | 0;

/**
 * The board of `level` and `seed` in `language` with `countries` (their ids; null: chosen with the seed), placed with
 * the first of the seeds from `seed` on that places them all.
 */
export function guessBoard(level, seed, catalog, language, countries = null) {
  countries ??= pickCountries(level, new DotNetRandom(seed ^ PICK_SALT), catalog, language);
  const size = guessSize(level);
  const words = countries.filter((id) => catalog.byId.has(id)).map((id) => catalog.byId.get(id).name(language));
  const bank = {
    language,
    wordsOf() {
      const seen = new Set();
      return words.filter((word) => !seen.has(word.letters) && seen.add(word.letters));
    },
  };
  const spec = { width: size, height: size, wordCount: Math.max(1, words.length), categories: ["guess"],
                 shapes: guessShapes(level), alphabet: LETTERS, maxLetters: size };
  let puzzle = null;
  for (let attempt = 0; attempt < SEED_ATTEMPTS; attempt++) {
    puzzle = generate(spec, bank, seed + attempt);
    if (puzzle.words.length === spec.wordCount) break;
  }
  const orderRandom = new DotNetRandom(puzzle.seed ^ ORDER_SALT);
  const order = orderBy(puzzle.words, () => orderRandom.next());
  return {
    level, seed, language, countries, puzzle, order, size,
    turns: order.length,
    /** The country to guess in `turn` (from 0). */
    country: (turn) => catalog.byId.get(order[turn].word.category),
    /** The board of `turn` (`turns`: once every country is found): those found and the turn's, random letters around. */
    grid(turn) {
      const grid = new Grid(size, size);
      for (let i = 0; i <= turn && i < order.length; i++) {
        const { word, cells } = order[i];
        cells.forEach((cell, letter) => grid.set(cell, word.letters[letter]));
      }
      const random = new DotNetRandom(turnSeed(puzzle.seed, turn) ^ FILL_SALT);
      const filled = new Set();
      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          if (grid.at(row, col) !== EMPTY) continue;
          grid.set({ row, col }, frequentLetter(random, language));
          filled.add(row * size + col);
        }
      }
      cleanBlocked(grid, (cell) => filled.has(cell.row * size + cell.col), () => frequentLetter(random, language));
      return grid;
    },
    /** The places in its list of the turn's two hints about its country (none given before: at random). */
    chooseHints(turn, timesGiven = () => 0) {
      const count = this.country(turn).hints(language).length;
      const random = new DotNetRandom(turnSeed(puzzle.seed, turn) ^ HINT_SALT);
      const hints = Array.from({ length: count }, (_, index) => ({ index, times: timesGiven(index), draw: random.next() }));
      const chosen = orderBy(hints, (hint) => hint.times, (hint) => hint.draw).slice(0, 2).map((hint) => hint.index);
      return [chosen[0], chosen[1]];
    },
    /** The four hints of `turn`: its continents, the two `chosen` about it and its first letter. */
    hints(turn, chosen) {
      const country = this.country(turn);
      const list = country.hints(language);
      return {
        continents: country.continents.map((id) => catalog.continents[id][language]),
        first: list[chosen[0]],
        second: list[chosen[1]],
        letter: country.name(language).text[0].toUpperCase(),
      };
    },
  };
}
