// The casual mode's feed (the game's Model/FeedDeck.cs, FeedCard.cs and FeedProgress.cs): an endless run of small boards of
// several kinds, the XP, levels, streak and coins they give, and the last ones kept to go back to. A card is its kind,
// level and seed (with the language), and those make the same card as in the game (tools/check-generator.sh checks it).
// «Paint by words» is not in the web version, so from the level it opens at (10) a feed deals other cards than the app's.
import * as core from "./core.js";

const { DotNetRandom, Grid, Shape, STEPS, BoardKind, LETTERS } = core;

export const Kind = {
  QuickSearch: "QuickSearch", Count: "Count", Numbers: "Numbers", Duel: "Duel", Emoji: "Emoji",
  Hidden: "Hidden", Timed: "Timed", Guess: "Guess", Symbols: "Symbols",
};

// ---- FeedDeck ----

const SEED_ATTEMPTS = 20;
const BOARD_CHOICES = 8;
const TOPIC_TRIES = 8;
const NEXT_SALT = 0x4fee;
const COUNT_SALT = 0x0c47;
const RIVAL_SALT = 0x2c47;
const KITTEN_SALT = 0x51a9;
const NEW_KIND_LEVELS = 5;
const SHORTEST_TIME_LIMIT = 20;
const MOST_TO_COUNT = 10;
const WORDS_PER_PLACE = 4;
const KITTENS_BEFORE_30 = 27;
const KITTEN_LAST_LEVEL = 30;
const MIN_LETTERS = 3;
const LONG_MIN_LETTERS = 4;

// Each kind with the level it opens at and how much it weighs in the draw.
const KINDS = [
  [Kind.QuickSearch, 1, 4], [Kind.Count, 2, 2], [Kind.Numbers, 3, 2], [Kind.Duel, 4, 2], [Kind.Emoji, 5, 2],
  [Kind.Hidden, 6, 2], [Kind.Timed, 7, 2], [Kind.Guess, 8, 2], [Kind.Symbols, 9, 2],
];

export const SNAKES = Shape.SnakeOrthogonal | Shape.Snake;
const ALL_SHAPES = Shape.AllStraight | SNAKES;
const SHAPES_BY_LEVEL = [
  [5, Shape.Straight],
  [9, Shape.Straight | Shape.DiagonalDown],
  [13, Shape.Straight | Shape.Diagonals],
  [17, Shape.Straight | Shape.Diagonals | Shape.HorizontalReverse],
  [21, Shape.Straight | Shape.Diagonals | Shape.HorizontalReverse | Shape.VerticalReverse],
  [25, Shape.AllStraight & ~Shape.DiagonalUpReverse],
  [29, Shape.AllStraight],
  [33, Shape.AllStraight | Shape.SnakeOrthogonal],
  [Infinity, ALL_SHAPES],
];

const entryOf = (kind) => KINDS.find(([k]) => k === kind);
const takesSnakes = (kind) => [Kind.QuickSearch, Kind.Timed, Kind.Hidden, Kind.Guess].includes(kind);
export const opensAt = (kind) => entryOf(kind)[1];
export const openKinds = (level) => KINDS.filter(([, opens]) => opens <= level).map(([kind]) => kind);
const openedAt = (level) => KINDS.filter(([, opens]) => opens === level).map(([kind]) => kind);

function weight(kind, level) {
  const [, opens, w] = entryOf(kind);
  if (level < opens) return 0;
  return level < opens + NEW_KIND_LEVELS && opens > 1 ? w + 1 : w;
}

/** The directions of the words at a level, and the ones that come in at it. */
export const levelShapes = (level) => SHAPES_BY_LEVEL.find(([last]) => Math.max(level, 1) <= last)[1];
export const newShapes = (level) => (level <= 1 ? 0 : levelShapes(level) & ~levelShapes(level - 1));

const cardShapes = ({ kind, level }) => (takesSnakes(kind) ? levelShapes(level) : levelShapes(level) & ~SNAKES);

function sizes(kind, level) {
  switch (kind) {
    case Kind.QuickSearch: return [5, level < 5 ? 7 : 8];
    case Kind.Count: return level < 15 ? [8, 8] : [9, 9];
    case Kind.Numbers: case Kind.Emoji: case Kind.Symbols: return [6, level < 20 ? 7 : 8];
    case Kind.Guess: return [8, 8];
    case Kind.Duel: return level < 20 ? [7, 7] : [8, 8];
    case Kind.Hidden: return level < 20 ? [6, 7] : [7, 8];
    default: return [7, 8];
  }
}

function wordCount(kind, size) {
  switch (kind) {
    case Kind.QuickSearch: return size - 2;
    case Kind.Numbers: case Kind.Emoji: case Kind.Symbols: return size - 3;
    case Kind.Timed: return 4;
    default: return 1;
  }
}

const countTarget = (level) => Math.min(MOST_TO_COUNT, 5 + Math.floor(Math.max(0, level - opensAt(Kind.Count)) / 6));
const timeLimit = (level) => Math.max(SHORTEST_TIME_LIMIT, 30 - Math.floor(Math.max(0, level - opensAt(Kind.Timed)) / 5));
const kittenLevel = (level) => Math.max(1, level - opensAt(Kind.Duel) + 1);

/** The kitten of a duel ({ sticker, name }), chosen with its seed: a sweet one at first, never a boss. */
export function duelRival(spec) {
  const kittens = kittenLevel(spec.level) < KITTEN_LAST_LEVEL ? KITTENS_BEFORE_30 : core.KITTENS.length;
  return core.KITTENS[new DotNetRandom(spec.seed ^ RIVAL_SALT).next(kittens)];
}

/** The kitten looking for a duel's word, from the start. */
export function duelKitten(card) {
  const random = new DotNetRandom(card.spec.seed ^ KITTEN_SALT);
  const difficulty = core.kittenDifficulty(kittenLevel(card.spec.level));
  const strategy = difficulty.strategies[random.next(difficulty.strategies.length)];
  return new core.KittenSearch(card.grid, card.targets[0].word, card.shapes, strategy, difficulty, random);
}

/**
 * The card after `index` cards of the feed of `feedSeed` at `level`: a kind open at the level, drawn by weight, never
 * `previous` while another is open, or `forced` if it is; its topic none of `recentTopics`, if a few tries find one.
 * Only the kinds `playable` allows. `content`: { bank, emoji, countries (guess.js's catalog; null: no guess cards) }.
 */
export function nextSpec(feedSeed, index, level, content, { previous = null, recentTopics = [], playable = () => true, forced = null } = {}) {
  const random = new DotNetRandom(((Math.imul(feedSeed, 7919) + index) | 0) ^ NEXT_SALT);
  let kinds = openKinds(level).filter((kind) => playable(kind) && (kind !== Kind.Guess || content.countries));
  if (kinds.length === 0) kinds = [Kind.QuickSearch];
  if (forced && kinds.includes(forced)) kinds = [forced];
  if (kinds.length > 1) kinds = kinds.filter((kind) => kind !== previous);
  let draw = random.next(kinds.reduce((sum, kind) => sum + weight(kind, level), 0));
  let chosen = kinds[kinds.length - 1];
  for (const kind of kinds) {
    draw -= weight(kind, level);
    if (draw < 0) {
      chosen = kind;
      break;
    }
  }
  const first = { kind: chosen, level, seed: random.next() };
  if (recentTopics.length === 0) return first;
  let spec = first;
  for (let attempt = 0; attempt < TOPIC_TRIES; attempt++) {
    if (attempt > 0) spec = { kind: chosen, level, seed: random.next() };
    if (!recentTopics.includes(makeCard(spec, content).topic)) return spec;
  }
  return first;
}

/**
 * The card of a spec: { spec, kind, level, grid, targets (the placed words to find), shapes, alphabet, topic, hints,
 * countryId, timeLimit }.
 */
export function makeCard(spec, content) {
  const random = new DotNetRandom(spec.seed);
  const [min, max] = sizes(spec.kind, spec.level);
  const size = random.next(min, max + 1);
  switch (spec.kind) {
    case Kind.QuickSearch: case Kind.Duel: case Kind.Timed: return wordsCard(spec, content, size, random);
    case Kind.Hidden: return hiddenCard(spec, content, size, random);
    case Kind.Count: return countCard(spec, content, size, random);
    case Kind.Guess: return guessCard(spec, content, size, random);
    default: return inventedCard(spec, content, size, random);
  }
}

const cardOf = (spec, puzzle, topic, more = {}) => ({
  spec, kind: spec.kind, level: spec.level, grid: puzzle.grid, targets: puzzle.words, shapes: puzzle.spec.shapes,
  alphabet: puzzle.spec.alphabet, topic, hints: [], countryId: null, timeLimit: 0, ...more,
});

function wordsCard(spec, { bank }, size, random) {
  const shortest = spec.kind === Kind.Duel ? LONG_MIN_LETTERS : MIN_LETTERS;
  const count = wordCount(spec.kind, size);
  const category = pickCategory(bank, shortest, size, count, random);
  const puzzle = generate({
    width: size, height: size, wordCount: count, categories: [category.id], shapes: cardShapes(spec), alphabet: LETTERS,
    minLetters: shortest, maxLetters: size,
  }, bank, random.next());
  return cardOf(spec, puzzle, category.id, { timeLimit: spec.kind === Kind.Timed ? timeLimit(spec.level) : 0 });
}

function hiddenCard(spec, { bank }, size, random) {
  const category = pickCategory(bank, LONG_MIN_LETTERS, size, 1, random);
  const puzzle = generate({
    width: size, height: size, wordCount: 1, categories: [category.id], shapes: cardShapes(spec), alphabet: LETTERS,
    minLetters: LONG_MIN_LETTERS, maxLetters: size,
  }, bank, random.next());
  const hints = puzzle.words.length > 0 ? [category.hint, ...hiddenMasks(puzzle.words[0].word.letters, random)] : [];
  return cardOf(spec, puzzle, category.id, { hints });
}

/** A hidden word's letters as they are shown: one at random ("??N??"), then one more each time, up to half of them. */
function hiddenMasks(letters, random) {
  const order = core.orderBy([...letters].map((_, i) => i), () => random.next());
  const mask = [...letters].map(() => "?");
  return order.slice(0, Math.floor((letters.length + 1) / 2)).map((at) => {
    mask[at] = letters[at];
    return mask.join("");
  });
}

function inventedCard(spec, { bank, emoji }, size, random) {
  let alphabet, topic;
  if (spec.kind === Kind.Emoji) {
    const theme = emoji.themes[random.next(emoji.themes.length)];
    alphabet = { kind: BoardKind.Emoji, characters: theme.characters };
    topic = `emoji:${theme.id}`;
  } else {
    const [kind, sets] = spec.kind === Kind.Numbers ? [BoardKind.Numbers, core.NUMBER_SETS] : [BoardKind.Symbols, core.SYMBOL_SETS];
    alphabet = { kind, characters: sets[random.next(sets.length)] };
    topic = `${kind}:${alphabet.characters}`;
  }
  const puzzle = generate({
    width: size, height: size, wordCount: wordCount(spec.kind, size), categories: [], shapes: cardShapes(spec), alphabet,
  }, bank, random.next());
  return cardOf(spec, puzzle, topic);
}

/** A board of three letters and a word of them, there about countTarget times; every time it is there is a target. */
function countCard(spec, content, size, random) {
  const letters = core.FEW_LETTER_SETS[random.next(core.FEW_LETTER_SETS.length)];
  const shapes = cardShapes(spec);
  const target = countTarget(spec.level);
  const words = [];
  for (const a of letters) for (const b of letters) for (const c of letters) if (a !== c) words.push(a + b + c);
  let best = null, bestWord = null, bestPlaces = null, bestOff = Infinity;
  const boardSeed = random.next();
  for (let attempt = 0; attempt < SEED_ATTEMPTS && bestOff > 1; attempt++) {
    const fill = new DotNetRandom(((boardSeed + attempt) | 0) ^ COUNT_SALT);
    const grid = new Grid(size, size);
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) grid.set({ row, col }, letters[fill.next(letters.length)]);
    for (const word of words) {
      const places = occurrences(grid, word, shapes);
      const off = Math.abs(places.length - target);
      if (places.length === 0 || off >= bestOff) continue;
      [best, bestWord, bestPlaces, bestOff] = [grid, word, places, off];
    }
  }
  const word = core.inventedWord(bestWord);
  const puzzle = {
    spec: { shapes, alphabet: { kind: BoardKind.FewLetters, characters: letters } },
    grid: best, words: bestPlaces.map((cells) => ({ word, cells })),
  };
  return cardOf(spec, puzzle, `few:${letters}`);
}

function guessCard(spec, { bank, countries }, size, random) {
  const language = bank.language;
  const fitting = countries.countries.filter((country) => country.name(language).letters.length <= size);
  const country = fitting[random.next(fitting.length)];
  const name = country.name(language);
  const puzzle = generate({
    width: size, height: size, wordCount: 1, categories: ["guess"], shapes: cardShapes(spec), alphabet: LETTERS, maxLetters: size,
  }, { language, wordsOf: () => [name] }, random.next());
  const own = country.hints(language);
  const first = random.next(own.length);
  let second = random.next(own.length - 1);
  if (second >= first) second++;
  const hints = [country.continents.map((id) => countries.continents[id][language]).join(", "), own[first], own[second], name.text[0].toUpperCase()];
  return cardOf(spec, puzzle, `country:${country.id}`, { hints, countryId: country.id });
}

function pickCategory(bank, shortest, longest, count, random) {
  const fits = (word) => word.letters.length >= shortest && word.letters.length <= longest;
  const fitting = bank.allCategories.filter((category) => category.words.filter(fits).length >= count * WORDS_PER_PLACE);
  const from = fitting.length > 0 ? fitting : bank.allCategories;
  return from[random.next(from.length)];
}

/** Of the first boards that place every word, the one whose words go in the most directions. */
function generate(spec, bank, seed) {
  const snakes = spec.shapes & SNAKES;
  const ways = STEPS.filter(([shape]) => spec.shapes & shape).length + (snakes === 0 ? 0 : snakes === SNAKES ? 2 : 1);
  const most = Math.min(spec.wordCount, ways);
  let puzzle = null, best = null, bestWays = 0, complete = 0;
  for (let attempt = 0; attempt < SEED_ATTEMPTS && complete < BOARD_CHOICES; attempt++) {
    puzzle = core.generate(spec, bank, (seed + attempt) | 0);
    if (puzzle.words.length < spec.wordCount) continue;
    complete++;
    const found = new Set(puzzle.words.map((placed) => core.pathShapes(placed.cells))).size;
    if (found > bestWays) [best, bestWays] = [puzzle, found];
    if (found >= most) break;
  }
  return best ?? puzzle;
}

const STRAIGHT_ORDER = [
  Shape.Horizontal, Shape.HorizontalReverse, Shape.Vertical, Shape.VerticalReverse,
  Shape.DiagonalDown, Shape.DiagonalDownReverse, Shape.DiagonalUp, Shape.DiagonalUpReverse,
];

/** Every time a word is on a grid in one of the straight shapes: its cells, from its first letter. */
function occurrences(grid, word, shapes) {
  const found = [];
  for (const shape of STRAIGHT_ORDER) {
    if (!(shapes & shape)) continue;
    const [, stepRow, stepCol] = STEPS.find(([s]) => s === shape);
    for (let row = 0; row < grid.height; row++) {
      for (let col = 0; col < grid.width; col++) {
        const cells = [...word].map((_, i) => ({ row: row + i * stepRow, col: col + i * stepCol }));
        if (cells.every((cell, i) => grid.contains(cell) && grid.get(cell) === word[i])) found.push(cells);
      }
    }
  }
  return found;
}

/** The hints of a hidden word there are to show, a letter more each. */
export const hiddenHints = (card) => (card.kind === Kind.Hidden ? Math.max(0, card.hints.length - 2) : 0);

/** What a help bought now points at: the first target neither found nor helped; null if none, or in a duel. */
export function helpTarget(card, found, helped) {
  if (card.kind === Kind.Duel) return null;
  const at = card.targets.findIndex((_, i) => !found.includes(i) && !helped.includes(i));
  return at < 0 ? null : at;
}

// ---- FeedProgress ----

export const Outcome = { Solved: "Solved", Lost: "Lost", GaveUp: "GaveUp", TimedOut: "TimedOut" };

const FIRST_LEVEL_XP = 100, LEVEL_XP_STEP = 10, MAX_LEVEL_XP = 600;
const HISTORY_KEPT = 20, RECENT_TOPICS_KEPT = 3, RECENT_COUNTRIES_KEPT = 15;
export const HELP_PRICE = 5;
const START_COINS = 10;
const LEAST_RECORD = 3;
const STREAK_STEP = 5;
const STREAK_FACTORS = [1, 1.2, 1.5, 2];
const QUICK_BONUS = 5;
const HIDDEN_HINT_XP = 8;
const GUESS_HINTS = 4;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** The XP from a level to the next: 100, 110, 120… and 600 from level 51 on. */
export const levelXp = (level) => Math.min(MAX_LEVEL_XP, FIRST_LEVEL_XP + LEVEL_XP_STEP * (Math.max(1, level) - 1));
/** The level of some XP and the XP within it. */
export function levelOf(xp) {
  let level = 1, start = 0;
  for (; start + levelXp(level) <= xp; level++) start += levelXp(level);
  return { level, xp: xp - start };
}
const coinsFor = (level) => 10 + 5 * Math.floor(level / 10);
export const streakFactor = (streak) => STREAK_FACTORS[clamp(Math.floor(streak / STREAK_STEP), 0, STREAK_FACTORS.length - 1)];
const levelFactor = (level) => 1 + 0.025 * clamp(level - 1, 0, 40);

function quickSeconds(card) {
  switch (card.kind) {
    case Kind.Count: return 3 * card.targets.length;
    case Kind.Guess: case Kind.Hidden: return 30;
    case Kind.Duel: case Kind.Timed: return 0;
    default: return 6 * card.targets.length;
  }
}

function baseXp(card, outcome, shown, seconds) {
  if (outcome === Outcome.GaveUp) return 0;
  if (outcome === Outcome.Lost) return 10;
  if (outcome === Outcome.TimedOut) return 15;
  let xp = 25;
  if (card.kind === Kind.QuickSearch) xp = 20 + 5 * Math.max(0, card.targets.length - 3);
  else if (card.kind === Kind.Guess) xp = 40 - 8 * clamp(shown, 0, GUESS_HINTS);
  else if (card.kind === Kind.Duel) xp = 30;
  else if (card.kind === Kind.Hidden) xp = 35 - HIDDEN_HINT_XP * clamp(shown, 0, hiddenHints(card));
  else if (card.kind === Kind.Timed) xp = 30 + Math.max(0, Math.trunc(card.timeLimit - seconds));
  return seconds < quickSeconds(card) ? xp + QUICK_BONUS : xp;
}

export function xpFor(card, outcome, shown, seconds, streak) {
  const factor = levelFactor(card.level) * (outcome === Outcome.Solved ? streakFactor(streak) : 1);
  return core.roundHalfEven(baseXp(card, outcome, shown, seconds) * factor);
}

/**
 * The player's progress: XP (and the level), coins, the streak of cards solved in a row, and the feed (its seed, the cards
 * dealt, the last ones as they were left and which is on screen). `data` is what it was saved as (JSON of this object).
 * An entry of the history: { spec, language, found: [target…], shown, helped: [target…], seconds, outcome, xp }.
 */
export class FeedProgress {
  constructor(data = {}) {
    const count = (value) => (Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0);
    const list = (value) => (Array.isArray(value) ? value : []);
    this.xp = count(data.xp);
    this.coins = count(data.coins);
    this.seed = count(data.seed);
    this.dealt = count(data.dealt);
    this.streak = count(data.streak);
    this.bestStreak = Math.max(this.streak, count(data.bestStreak));
    this.recordSet = this.streak > 0 && this.streak === this.bestStreak;
    this.solved = data.solved && typeof data.solved === "object" ? data.solved : {};
    this.recentTopics = list(data.recentTopics);
    this.recentCountries = list(data.recentCountries);
    this.newKinds = list(data.newKinds).filter((kind) => Kind[kind]);
    this.history = list(data.history).filter((entry) => entry?.spec && Kind[entry.spec.kind] && Array.isArray(entry.found) && Array.isArray(entry.helped));
    this.position = Number.isInteger(data.position) && this.history[data.position] ? data.position : this.history.length - 1;
  }

  get level() { return levelOf(this.xp).level; }
  get current() { return this.history[this.position] ?? null; }
  get before() { return this.position > 0 ? this.history[this.position - 1] : null; }
  get after() { return this.position >= 0 ? this.history[this.position + 1] ?? null : null; }

  /** Starts the feed, if it has not started. `random` gives a whole number from 1 on. */
  begin(random) {
    if (this.seed !== 0) return;
    this.seed = random();
    this.coins += START_COINS;
  }

  /** Leaves out the cards of other languages. */
  keepLanguage(language) {
    const kept = this.history.filter((entry) => entry.language === language);
    if (kept.length === this.history.length) return;
    this.history = kept;
    this.position = kept.length - 1;
  }

  /** The spec of the next new card (nothing changes). */
  peekNew(content, playable = () => true) {
    return nextSpec(this.seed, this.dealt, this.level, content, {
      previous: this.history[this.history.length - 1]?.spec.kind ?? null,
      recentTopics: [...this.recentTopics, ...this.recentCountries.map((id) => `country:${id}`)],
      playable,
      forced: this.newKinds.find((kind) => playable(kind)) ?? null,
    });
  }

  /** Up to the next card, one gone back from or a new one; from a card that is not over, that breaks the streak. */
  forward(content, playable = () => true) {
    if (this.current && !this.current.outcome) this.breakStreak();
    if (this.after) return this.history[++this.position];
    const spec = this.peekNew(content, playable);
    this.dealt++;
    this.newKinds = this.newKinds.filter((kind) => kind !== spec.kind);
    const card = makeCard(spec, content);
    this.recentTopics = [...this.recentTopics, card.topic].slice(-RECENT_TOPICS_KEPT);
    if (card.countryId) this.recentCountries = [...this.recentCountries.filter((id) => id !== card.countryId), card.countryId].slice(-RECENT_COUNTRIES_KEPT);
    this.history = [...this.history, { spec, language: content.bank.language, found: [], shown: 0, helped: [], seconds: 0, outcome: null, xp: 0 }].slice(-HISTORY_KEPT);
    this.position = this.history.length - 1;
    return this.current;
  }

  back() {
    if (this.position > 0) this.position--;
    return this.current;
  }

  /** Buys a help for the card on screen: false without enough coins. */
  buyHelp(target) {
    if (!this.current || this.current.outcome || this.coins < HELP_PRICE) return false;
    this.coins -= HELP_PRICE;
    this.current.helped.push(target);
    return true;
  }

  /** The card on screen ended so: what it gives, { xp, levels, coins, recordBeaten (the best streak beaten, or 0) }. */
  finish(card, outcome, seconds) {
    const entry = this.current;
    if (!entry || entry.outcome) return { xp: 0, levels: 0, coins: 0, recordBeaten: 0 };
    let recordBeaten = 0;
    if (outcome === Outcome.Solved) {
      this.streak++;
      if (this.streak > this.bestStreak) {
        if (!this.recordSet && this.bestStreak >= LEAST_RECORD) recordBeaten = this.bestStreak;
        this.recordSet = true;
        this.bestStreak = this.streak;
      }
      this.solved[card.kind] = (this.solved[card.kind] ?? 0) + 1;
    } else if (outcome !== Outcome.Lost) this.breakStreak();
    const xp = xpFor(card, outcome, entry.shown, seconds, this.streak);
    const before = this.level;
    this.xp += xp;
    let coins = 0;
    for (let level = before + 1; level <= this.level; level++) {
      coins += coinsFor(level);
      this.newKinds.push(...openedAt(level).filter((kind) => !this.newKinds.includes(kind)));
    }
    this.coins += coins;
    Object.assign(entry, { outcome, xp, seconds });
    return { xp, levels: this.level - before, coins, recordBeaten };
  }

  breakStreak() {
    this.streak = 0;
    this.recordSet = false;
  }
}
