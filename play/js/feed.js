// The casual mode's feed (the game's Model/FeedDeck.cs, FeedCard.cs and FeedProgress.cs): an endless run of small boards of
// several kinds, the XP, levels, streak and coins they give, and the last ones kept to go back to. A card is its kind,
// level and seed (with the language), and those make the same card as in the game (tools/check-generator.sh checks it).
import * as core from "./core.js";
import * as boards from "./feed-boards.js";

const { DotNetRandom, Grid, Shape, STEPS, BoardKind, LETTERS } = core;

export const Kind = {
  QuickSearch: "QuickSearch", Count: "Count", Numbers: "Numbers", Duel: "Duel", Emoji: "Emoji",
  Hidden: "Hidden", Timed: "Timed", Guess: "Guess", Symbols: "Symbols",
  Paint: "Paint", Maze: "Maze", Paths: "Paths", PathFinder: "PathFinder", Tangle: "Tangle", Memory: "Memory",
};

// ---- FeedDeck ----

const SEED_ATTEMPTS = 20;
const BOARD_CHOICES = 8;
const TOPIC_TRIES = 8;
const NEXT_SALT = 0x4fee;
const COUNT_SALT = 0x0c47;
const RIVAL_SALT = 0x2c47;
const KITTEN_SALT = 0x51a9;
const MAZE_SALT = 0x3a2e;
const CHAIN_SALT = 0x7a1f;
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
  [Kind.QuickSearch, 1, 4], [Kind.Count, 2, 2], [Kind.Numbers, 4, 2], [Kind.Duel, 6, 2], [Kind.Emoji, 8, 2],
  [Kind.Hidden, 10, 2], [Kind.Timed, 12, 2], [Kind.Guess, 14, 2], [Kind.Symbols, 16, 2], [Kind.Paint, 18, 2],
  [Kind.Maze, 19, 2], [Kind.Paths, 20, 2], [Kind.PathFinder, 21, 2], [Kind.Tangle, 22, 2], [Kind.Memory, 23, 2],
];

export const SNAKES = Shape.SnakeOrthogonal | Shape.Snake;
const ALL_SHAPES = Shape.AllStraight | SNAKES;
const SHAPES_BY_LEVEL = [
  [2, Shape.Straight],
  [4, Shape.Straight | Shape.DiagonalDown],
  [6, Shape.Straight | Shape.Diagonals],
  [8, Shape.Straight | Shape.Diagonals | Shape.HorizontalReverse],
  [10, Shape.Straight | Shape.Diagonals | Shape.HorizontalReverse | Shape.VerticalReverse],
  [12, Shape.AllStraight & ~Shape.DiagonalUpReverse],
  [14, Shape.AllStraight],
  [16, Shape.AllStraight | Shape.SnakeOrthogonal],
  [Infinity, ALL_SHAPES],
];
// The kinds whose boards grow from SMALLEST_GROWING, a cell every SIZE_LEVELS levels, up to so many.
const GROWING = { QuickSearch: 8, Count: 9, Numbers: 8, Emoji: 8, Symbols: 8 };
const SMALLEST_GROWING = 4, SIZE_LEVELS = 5;
const BIG_PICTURES_LEVEL = 20;
const PATHS_SMALLEST = 6, PATHS_BIGGEST = 11;
// Boards tried, with the next seeds, if one is not made.
const TRIES = 6;
const LEAST_INTEREST = 0.4;
const SNAKE_ORTHOGONAL_SECONDS = 5, SNAKE_SECONDS = 7;
const MAZE_CATEGORIES = ["frutas", "verduras", "animales", "paises", "deportes"];
/** A Tangle's help shows a letter: the word's place times this, plus the letter's. */
export const TANGLE_LETTERS = 64;
/** What a maze's first help points at: no word, but what its path's words have in common. */
export const MAZE_LINK_HELP = -1;

// The worlds behind the cards, each won with a challenge (Model/FeedWorlds.cs): so many cards solved before it comes,
// and then the odds of coming back once it is left behind.
export const WORLDS = ["forest", "candy", "cotton", "cushions", "beach", "snow", "mushrooms", "space"];
const CARDS_BEFORE_CHALLENGE = 30, FIRST_ODDS = 20, BEST_ODDS = 10, CHALLENGE_TRIES = 40;
export const worldOf = (won) => won % WORLDS.length;
const challengeSize = (challenge) => Math.min(8, 4 + Math.floor((challenge - 1) / 2));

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

// The draw is by a hundred times the weights, less for the kinds often skipped (from 1 down to LEAST_INTEREST).
const interest = (skipped) => Math.max(LEAST_INTEREST, 1 / (1 + 0.25 * Math.max(0, skipped)));
const drawWeight = (kind, level, skipped) => core.roundHalfEven(weight(kind, level) * 100 * interest(skipped(kind)));

/** The directions of the words at a level, and the ones that come in at it. */
export const levelShapes = (level) => SHAPES_BY_LEVEL.find(([last]) => Math.max(level, 1) <= last)[1];
export const newShapes = (level) => (level <= 1 ? 0 : levelShapes(level) & ~levelShapes(level - 1));

const cardShapes = ({ kind, level }) => (takesSnakes(kind) ? levelShapes(level) : levelShapes(level) & ~SNAKES);

function sizes(kind, level) {
  const since = Math.max(0, level - opensAt(kind));
  if (GROWING[kind]) return [SMALLEST_GROWING, Math.min(GROWING[kind], SMALLEST_GROWING + 1 + Math.floor(since / SIZE_LEVELS))];
  switch (kind) {
    case Kind.Guess: return [8, 8];
    case Kind.Duel: return level < 20 ? [7, 7] : [8, 8];
    case Kind.Hidden: return level < 20 ? [6, 7] : [7, 8];
    case Kind.Paint: return [8, level < BIG_PICTURES_LEVEL ? 8 : 11];
    case Kind.Paths: case Kind.PathFinder: return [PATHS_SMALLEST, Math.min(PATHS_BIGGEST, PATHS_SMALLEST + Math.floor(since / 3))];
    case Kind.Memory: return [boards.MEMORY_SMALLEST, Math.min(boards.MEMORY_BIGGEST, boards.MEMORY_SMALLEST + Math.floor(since / 3))];
    default: return [7, 8];
  }
}

function wordCount(kind, size) {
  switch (kind) {
    case Kind.QuickSearch: return size - 2;
    case Kind.Numbers: case Kind.Emoji: case Kind.Symbols: return Math.max(2, size - 3);
    case Kind.Timed: return 4;
    default: return 1;
  }
}

const countTarget = (level) => Math.min(MOST_TO_COUNT, 5 + Math.floor(Math.max(0, level - opensAt(Kind.Count)) / 6));
/** A timed card's seconds: fewer at each level, and more for each word that only goes as a snake. */
const timeLimit = (level, words) => Math.max(SHORTEST_TIME_LIMIT, 30 - Math.floor(Math.max(0, level - opensAt(Kind.Timed)) / 5)) +
  words.reduce((sum, { cells }) => {
    const shapes = core.pathShapes(cells);
    return sum + (shapes & Shape.AllStraight ? 0 : shapes & Shape.SnakeOrthogonal ? SNAKE_ORTHOGONAL_SECONDS : SNAKE_SECONDS);
  }, 0);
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
 * The card after `index` cards of the feed of `feedSeed` at `level`: a kind open at the level, drawn by weight (less the
 * more it is `skipped`), never `previous` while another is open, or `forced` if it is; its topic none of `recentTopics`,
 * if a few tries find one. Only the kinds `playable` allows. `painted`: the pictures painted, the last one last.
 * `content`: { bank, emoji, countries (guess.js's catalog), paintings, groups (feed-boards.js's; null: none of those cards) }.
 */
export function nextSpec(feedSeed, index, level, content, options = {}) {
  const { previous = null, recentTopics = [], playable = () => true, forced = null, painted = [], skipped = () => 0 } = options;
  const random = new DotNetRandom(((Math.imul(feedSeed, 7919) + index) | 0) ^ NEXT_SALT);
  const can = (kind) => playable(kind) && (kind !== Kind.Guess || content.countries) && (kind !== Kind.Maze || content.groups) &&
    (kind !== Kind.Paint || content.paintings);
  let kinds = openKinds(level).filter(can);
  if (kinds.length === 0) kinds = [Kind.QuickSearch];
  if (forced && kinds.includes(forced)) kinds = [forced];
  if (kinds.length > 1) kinds = kinds.filter((kind) => kind !== previous);
  let draw = random.next(kinds.reduce((sum, kind) => sum + drawWeight(kind, level, skipped), 0));
  let chosen = kinds[kinds.length - 1];
  for (const kind of kinds) {
    draw -= drawWeight(kind, level, skipped);
    if (draw < 0) {
      chosen = kind;
      break;
    }
  }
  if (chosen === Kind.Paint) return { kind: chosen, level, seed: paintSeed(random.next(), pictures(content.paintings, level), painted, recentTopics, random) };
  const first = { kind: chosen, level, seed: random.next() };
  if (recentTopics.length === 0) return first;
  let spec = first;
  for (let attempt = 0; attempt < TOPIC_TRIES; attempt++) {
    if (attempt > 0) spec = { kind: chosen, level, seed: random.next() };
    if (!recentTopics.includes(topicOf(spec, content))) return spec;
  }
  return first;
}

/** A card's topic, without making the boards that take a moment (a maze's may turn out to be another, if none of its category fits). */
function topicOf(spec, content) {
  if (spec.kind === Kind.Paint) return `paint:${pictureOf(spec, content.paintings).id}`;
  if (spec.kind === Kind.Maze) return mazeCategory(spec, content.groups);
  if (spec.kind === Kind.PathFinder) return chainCategories(spec, content.bank)[0].id;
  if (spec.kind === Kind.Tangle) return tangleCategory(spec, content.bank).id;
  return makeCard(spec, content).topic;
}

// The last cards made, for the ones asked for more than once (to know their topic, to deal them, to show them).
const CARDS_KEPT = 12;
const made = new Map();
const cardKey = ({ kind, level, seed, challenge }, language) => [language, kind, level, seed, challenge ?? 0].join();

/** The kinds whose boards take a moment to make: better made ahead, elsewhere (see keepCard). */
export const SLOW_KINDS = [Kind.Paint, Kind.Maze, Kind.PathFinder, Kind.Tangle];
export const isCardMade = (spec, language) => made.has(cardKey(spec, language));

/** Keeps a card made elsewhere (its grid as plain data), for makeCard to give it. */
export function keepCard(spec, language, card) {
  if (!(card.grid instanceof Grid)) card.grid = Object.assign(new Grid(card.grid.width, card.grid.height), { letters: card.grid.letters });
  made.set(cardKey(spec, language), card);
  if (made.size > CARDS_KEPT) made.delete(made.keys().next().value);
}

/** The card of a spec (see newCard). */
export function makeCard(spec, content) {
  const { language } = content.bank, key = cardKey(spec, language);
  if (!made.has(key)) keepCard(spec, language, newCard(spec, content));
  return made.get(key);
}

/**
 * The card of a spec: { spec, kind, level, grid, targets (the placed words to find), shapes, alphabet, topic, hints,
 * countryId, timeLimit, triesAllowed, categories, paint, maze }. `spec.challenge`: the card is the challenge for that world.
 */
function newCard(spec, content) {
  if (spec.challenge) return challengeCard(spec, content);
  switch (spec.kind) {
    case Kind.Paint: return paintCard(spec, content);
    case Kind.Maze: return mazeCard(spec, content);
    case Kind.Tangle: return tangleCard(spec, content);
  }
  const random = new DotNetRandom(spec.seed);
  const [min, max] = sizes(spec.kind, spec.level);
  const size = random.next(min, max + 1);
  switch (spec.kind) {
    case Kind.QuickSearch: case Kind.Duel: case Kind.Timed: return wordsCard(spec, content, size, random);
    case Kind.Hidden: return hiddenCard(spec, content, size, random);
    case Kind.Count: return countCard(spec, content, size, random);
    case Kind.Guess: return guessCard(spec, content, size, random);
    case Kind.Paths: return pathsCard(spec, content, size, random);
    case Kind.PathFinder: return pathFinderCard(spec, content, size);
    case Kind.Memory: return memoryCard(spec, content, size);
    default: return inventedCard(spec, content, size, random);
  }
}

const cardOf = (spec, puzzle, topic, more = {}) => ({
  spec, kind: spec.kind, level: spec.level, grid: puzzle.grid, targets: puzzle.words, shapes: puzzle.spec.shapes,
  alphabet: puzzle.spec.alphabet, topic, hints: [], countryId: null, timeLimit: 0, triesAllowed: 0,
  categories: puzzle.spec.categories ?? [], paint: null, maze: null, ...more,
});

// ---- The kinds of feed-boards.js ----

/** The first board made of a few seeds from the card's on. */
function firstBoard(spec, make) {
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const board = make((spec.seed + attempt) | 0, attempt);
    if (board) return board;
  }
  throw new Error(`no board for ${JSON.stringify(spec)}`);
}

/** The pictures small enough for a level. */
const pictures = (paintings, level) => {
  const biggest = sizes(Kind.Paint, level)[1];
  return paintings.filter(({ width, height }) => width <= biggest && height <= biggest);
};

/** A picture card's seed: the first picture not painted yet nor recent; with all painted, one of the ones painted longest ago. */
function paintSeed(seed, all, painted, recentTopics, random) {
  const isRecent = ({ id }) => recentTopics.includes(`paint:${id}`);
  let next = all.find((picture) => !painted.includes(picture.id) && !isRecent(picture));
  if (!next) {
    const oldest = core.orderBy(all, ({ id }) => painted.indexOf(id));
    let pool = oldest.slice(0, Math.max(1, Math.floor((all.length + 1) / 2))).filter((picture) => !isRecent(picture));
    if (pool.length === 0) pool = oldest.filter((picture) => !isRecent(picture)).slice(0, 1);
    if (pool.length === 0) pool = oldest.slice(0, 1);
    next = pool[random.next(pool.length)];
  }
  const moved = seed - (seed % all.length) + all.indexOf(next);
  return moved > 0x7fffffff ? moved - all.length : moved;
}

function pictureOf(spec, paintings) {
  const all = pictures(paintings, spec.level);
  return all[(spec.seed & 0x7fffffff) % all.length];
}

function paintCard(spec, { bank, paintings }) {
  const paint = boards.paintBoard(pictureOf(spec, paintings), bank);
  return cardOf(spec, paint, `paint:${paint.picture.id}`, { paint });
}

function mazeCategory(spec, groups) {
  const categories = MAZE_CATEGORIES.filter((category) => groups[category]?.length);
  return categories[new DotNetRandom(spec.seed ^ MAZE_SALT).next(categories.length)];
}

/** What a maze is like at a level (Model/MazeLevels.cs). */
export const mazeSpec = (level, categories = MAZE_CATEGORIES) => ({
  size: level >= 40 ? 9 : 8, pathWords: level >= 40 ? 5 : level >= 20 ? 4 : 3, wrongTurns: level >= 30 ? 3 : level >= 20 ? 2 : 1, categories,
});

function mazeCard(spec, { bank, groups }) {
  const make = (categories) => boards.mazeBoard(mazeSpec(spec.level, categories), bank, groups, spec.seed);
  const maze = make([mazeCategory(spec, groups)]) ?? make();
  return cardOf(spec, maze, maze.group.category, { maze });
}

function pathsCard(spec, { bank }, size, random) {
  const fitting = bank.allCategories.filter((category) => boards.pathsFit(category, size));
  boards.shuffle(fitting, random);
  const seed = random.next();
  for (const category of fitting) {
    const board = boards.pathsBoard(size, category, seed);
    if (board) return cardOf(spec, board, category.id);
  }
  throw new Error(`no board for ${JSON.stringify(spec)}`);
}

/** The categories a PathFinder or a Memory card takes its words from, in the order it does. */
function chainCategories(spec, bank) {
  const order = [...bank.allCategories].sort((a, b) => (a.id < b.id ? -1 : 1));
  boards.shuffle(order, new DotNetRandom(spec.seed ^ CHAIN_SALT));
  return order;
}

function pathFinderCard(spec, { bank }, size) {
  const categories = chainCategories(spec, bank);
  const board = firstBoard(spec, (seed, attempt) => boards.chainBoard(size, [...categories.slice(attempt), ...categories.slice(0, attempt)], seed));
  return cardOf(spec, board, categories[0].id);
}

function memoryCard(spec, { bank }, size) {
  const categories = chainCategories(spec, bank), board = firstBoard(spec, (seed) => boards.memoryBoard(size, categories, seed));
  return cardOf(spec, board, board.spec.categories[0], { triesAllowed: boards.memoryTries(size) });
}

function tangleCategory(spec, bank) {
  const fitting = bank.allCategories.filter(boards.tangleFits);
  return fitting[new DotNetRandom(spec.seed).next(fitting.length)];
}

function tangleCard(spec, { bank }) {
  const category = tangleCategory(spec, bank);
  return cardOf(spec, firstBoard(spec, (seed) => boards.tangleBoard(category, seed)), category.id);
}

/** The challenge for a world: a word hidden on a board where no other of its category reads, straight. */
function challengeCard(spec, { bank }) {
  const random = new DotNetRandom(spec.seed), size = challengeSize(spec.challenge);
  const category = pickCategory(bank, LONG_MIN_LETTERS, size, 1, random);
  const shapes = cardShapes(spec) & Shape.AllStraight;
  let puzzle = null;
  for (let attempt = 0; attempt < CHALLENGE_TRIES; attempt++) {
    puzzle = generate({
      width: size, height: size, wordCount: 1, categories: [category.id], shapes, alphabet: LETTERS, minLetters: LONG_MIN_LETTERS, maxLetters: size,
    }, bank, random.next());
    if (puzzle.words.length === 1 && !hasOtherWord(puzzle, category)) break;
  }
  return cardOf(spec, puzzle, category.id, { hints: [category.name] });
}

function hasOtherWord({ grid, words }, category) {
  const placed = words[0].word.letters;
  return category.words.some(({ letters }) => letters.length <= grid.width && !placed.includes(letters) && occurrences(grid, letters, Shape.AllStraight).length > 0);
}

// ---- The other kinds ----

function wordsCard(spec, { bank }, size, random) {
  const shortest = spec.kind === Kind.Duel ? LONG_MIN_LETTERS : MIN_LETTERS;
  const count = wordCount(spec.kind, size);
  const category = pickCategory(bank, shortest, size, count, random);
  const puzzle = generate({
    width: size, height: size, wordCount: count, categories: [category.id], shapes: cardShapes(spec), alphabet: LETTERS,
    minLetters: shortest, maxLetters: size,
  }, bank, random.next());
  return cardOf(spec, puzzle, category.id, { timeLimit: spec.kind === Kind.Timed ? timeLimit(spec.level, puzzle.words) : 0 });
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

/** The letters of a Tangle's word that its helps showed. */
export const tangleShown = (helped, word) => helped.filter((help) => Math.floor(help / TANGLE_LETTERS) === word).map((help) => help % TANGLE_LETTERS);

/** What a help bought now points at: the first target neither found nor helped (see TANGLE_LETTERS and MAZE_LINK_HELP); null if none, or in a duel. */
export function helpTarget(card, { found, helped, helps }) {
  const open = (i) => (i !== undefined && i >= 0 && !helped.includes(i) ? i : null);
  if (card.kind === Kind.Duel || card.spec.challenge) return null;
  if (card.kind === Kind.Maze) return helps === 0 ? MAZE_LINK_HELP : open(card.maze.path.find((i) => !found.includes(i)));
  if (card.kind === Kind.Paint) return open(card.targets.findIndex((_, i) => !found.includes(i)));
  if (card.kind === Kind.Tangle) {
    const letters = card.targets.flatMap(({ word: { letters: { length } } }, i) => {
      if (found.includes(i) || tangleShown(helped, i).length >= Math.floor(length / 2)) return [];
      return Array.from({ length }, (_, letter) => i * TANGLE_LETTERS + letter).filter((help) => !helped.includes(help));
    });
    return letters.length === 0 ? null : letters[new DotNetRandom((Math.imul(card.spec.seed, 31) + helps) | 0).next(letters.length)];
  }
  return open(card.targets.findIndex((_, i) => !found.includes(i) && !helped.includes(i)));
}

// ---- FeedProgress ----

export const Outcome = { Solved: "Solved", Lost: "Lost", GaveUp: "GaveUp", TimedOut: "TimedOut", OutOfTries: "OutOfTries" };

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
// A card played makes up for so many of its kind skipped, and one is forgotten every so many cards.
const PLAYED_MENDS = 2, SKIPPED_FADE_CARDS = 20;
// Progress saved before the levels and sizes of version 2 keeps all but its cards, which would be others now.
const VERSION = 2;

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
    case Kind.Maze: return 10 * card.maze.path.length;
    case Kind.PathFinder: case Kind.Tangle: case Kind.Memory: return 10 * card.targets.length;
    case Kind.Duel: case Kind.Timed: return 0;
    default: return 6 * card.targets.length;
  }
}

function baseXp(card, outcome, shown, seconds) {
  if (outcome === Outcome.GaveUp) return 0;
  if (outcome === Outcome.Lost) return 10;
  if (outcome === Outcome.TimedOut || outcome === Outcome.OutOfTries) return 15;
  let xp = 25;
  if (card.kind === Kind.QuickSearch) xp = 20 + 5 * Math.max(0, card.targets.length - 3);
  else if (card.kind === Kind.Guess) xp = 40 - 8 * clamp(shown, 0, GUESS_HINTS);
  else if (card.kind === Kind.Duel) xp = 30;
  else if (card.kind === Kind.Hidden) xp = 35 - HIDDEN_HINT_XP * clamp(shown, 0, hiddenHints(card));
  else if (card.kind === Kind.Timed) xp = 30 + Math.max(0, Math.trunc(card.timeLimit - seconds));
  else if (card.kind === Kind.Paint) xp = 30 + 2 * card.targets.length;
  else if (card.kind === Kind.Maze) xp = 25 + 5 * card.maze.path.length;
  else if (card.kind === Kind.Paths) xp = 20 + 3 * card.targets.length;
  else if ([Kind.PathFinder, Kind.Tangle, Kind.Memory].includes(card.kind)) xp = 20 + 4 * card.targets.length;
  return seconds < quickSeconds(card) ? xp + QUICK_BONUS : xp;
}

export function xpFor(card, outcome, shown, seconds, streak) {
  const factor = levelFactor(card.level) * (outcome === Outcome.Solved ? streakFactor(streak) : 1);
  return core.roundHalfEven(baseXp(card, outcome, shown, seconds) * factor);
}

/**
 * The player's progress: XP (and the level), coins, the streak of cards solved in a row, and the feed (its seed, the cards
 * dealt, the last ones as they were left and which is on screen). `data` is what it was saved as (JSON of this object).
 * An entry of the history: { spec, language, found: [target…], shown, helps, helped: [target…], misses, seconds, outcome, xp }.
 */
export class FeedProgress {
  constructor(data = {}) {
    const count = (value) => (Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0);
    const list = (value) => (Array.isArray(value) ? value : []);
    const counts = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
    this.version = VERSION;
    this.xp = count(data.xp);
    this.coins = count(data.coins);
    this.seed = count(data.seed);
    this.dealt = count(data.dealt);
    this.streak = count(data.streak);
    this.bestStreak = Math.max(this.streak, count(data.bestStreak));
    this.recordSet = this.streak > 0 && this.streak === this.bestStreak;
    this.solved = counts(data.solved);
    this.skipped = counts(data.skipped);
    this.painted = list(data.painted);
    this.worldsWon = count(data.worldsWon);
    this.worldCards = count(data.worldCards);
    this.worldMisses = count(data.worldMisses);
    this.recentTopics = list(data.recentTopics);
    this.recentCountries = list(data.recentCountries);
    this.newKinds = list(data.newKinds).filter((kind) => Kind[kind]);
    this.history = list(data.version === VERSION ? data.history : []).filter((entry) => entry?.spec && Kind[entry.spec.kind] && Array.isArray(entry.found) && Array.isArray(entry.helped));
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

  /** Whether the next new card is the challenge for a world: after enough cards solved, never twice in a row, and by luck once left behind. */
  get challengeNext() {
    const misses = this.worldMisses + (this.leaving.missed ? 1 : 0);
    if (this.worldCards < CARDS_BEFORE_CHALLENGE || this.history[this.history.length - 1]?.spec.challenge) return false;
    const odds = Math.max(BEST_ODDS, FIRST_ODDS + 1 - misses);
    return misses === 0 || new DotNetRandom((Math.imul(this.seed, 31) + Math.imul(this.dealt, 7919)) | 0).next(odds) === 0;
  }

  /** The topics of the last cards dealt, the newest's as it turned out once made. */
  topicsDealt({ bank }) {
    const newest = this.history[this.history.length - 1], card = newest && made.get(cardKey(newest.spec, bank.language));
    return card && this.recentTopics.length ? [...this.recentTopics.slice(0, -1), card.topic] : this.recentTopics;
  }

  /** The spec of the next new card, going on from the one on screen as it is (nothing changes). */
  peekNew(content, playable = () => true) {
    const { skipped } = this.leaving;
    if (this.challengeNext) {
      const seed = new DotNetRandom((Math.imul(this.seed, 17) + Math.imul(this.dealt, 104729)) | 0).next();
      return { kind: Kind.Hidden, level: this.level, seed, challenge: this.worldsWon + 1 };
    }
    return nextSpec(this.seed, this.dealt, this.level, content, {
      previous: this.history[this.history.length - 1]?.spec.kind ?? null,
      recentTopics: [...this.topicsDealt(content), ...this.recentCountries.map((id) => `country:${id}`)],
      playable,
      forced: this.newKinds.find((kind) => playable(kind)) ?? null,
      painted: this.painted,
      skipped: (kind) => (this.skipped[kind] ?? 0) + (kind === skipped ? 1 : 0),
    });
  }

  /** Up to the next card, one gone back from or a new one; from a card that is not over, that breaks the streak. */
  forward(content, playable = () => true) {
    const spec = this.after ? null : this.peekNew(content, playable);
    this.leave();
    if (!spec) return this.history[++this.position];
    this.dealt++;
    if (this.dealt % SKIPPED_FADE_CARDS === 0) for (const kind in this.skipped) this.skipped[kind] = Math.max(0, this.skipped[kind] - 1);
    if (!spec.challenge) this.newKinds = this.newKinds.filter((kind) => kind !== spec.kind);
    this.recentTopics = [...this.topicsDealt(content), topicOf(spec, content)].slice(-RECENT_TOPICS_KEPT);
    const country = spec.kind === Kind.Guess ? makeCard(spec, content).countryId : null;
    if (country) this.recentCountries = [...this.recentCountries.filter((id) => id !== country), country].slice(-RECENT_COUNTRIES_KEPT);
    this.history = [...this.history, { spec, language: content.bank.language, found: [], shown: 0, helps: 0, helped: [], misses: 0, seconds: 0, outcome: null, xp: 0 }].slice(-HISTORY_KEPT);
    this.position = this.history.length - 1;
    return this.current;
  }

  back() {
    if (this.position > 0) this.position--;
    return this.current;
  }

  /**
   * Going on from a card that is not over breaks the streak, and one untouched (the newest) counts as skipped for its kind;
   * but a challenge breaks nothing, and is likelier to come back.
   */
  leave() {
    if (!this.current || this.current.outcome) return;
    const { skipped, missed } = this.leaving;
    if (missed) this.worldMisses++;
    if (skipped) this.skipped[skipped] = (this.skipped[skipped] ?? 0) + 1;
    if (!this.current.spec.challenge) this.breakStreak();
  }

  /** What going on now would count: { skipped (a kind, or null), missed (whether a world's challenge is left behind) }. */
  get leaving() {
    const entry = this.current;
    if (!entry || entry.outcome || this.after) return { skipped: null, missed: false };
    const { kind, challenge } = entry.spec;
    if (challenge) return { skipped: null, missed: challenge === this.worldsWon + 1 };
    return { skipped: entry.found.length || entry.shown || entry.helps ? null : kind, missed: false };
  }

  /** A target of the card on screen found. */
  markFound(target) {
    const entry = this.current, { kind, challenge } = entry.spec;
    if (entry.outcome || entry.found.includes(target)) return;
    if (!entry.found.length && !challenge && this.skipped[kind]) this.skipped[kind] = Math.max(0, this.skipped[kind] - PLAYED_MENDS);
    entry.found.push(target);
  }

  /** Buys a help for the card on screen: false without enough coins. */
  buyHelp(target) {
    if (!this.current || this.current.outcome || this.coins < HELP_PRICE) return false;
    this.coins -= HELP_PRICE;
    this.current.helps++;
    if (target >= 0 && !this.current.helped.includes(target)) this.current.helped.push(target);
    return true;
  }

  /** The card on screen ended so: what it gives, { xp, levels, coins, recordBeaten (the best streak beaten, or 0), world (whether it won one) }. */
  finish(card, outcome, seconds) {
    const entry = this.current;
    if (!entry || entry.outcome) return { xp: 0, levels: 0, coins: 0, recordBeaten: 0, world: false };
    if (card.spec.challenge) {
      const world = outcome === Outcome.Solved && card.spec.challenge === this.worldsWon + 1;
      if (world) [this.worldsWon, this.worldCards, this.worldMisses] = [this.worldsWon + 1, 0, 0];
      Object.assign(entry, { outcome, seconds });
      return { xp: 0, levels: 0, coins: 0, recordBeaten: 0, world };
    }
    let recordBeaten = 0;
    if (outcome === Outcome.Solved) {
      this.worldCards++;
      this.streak++;
      if (this.streak > this.bestStreak) {
        if (!this.recordSet && this.bestStreak >= LEAST_RECORD) recordBeaten = this.bestStreak;
        this.recordSet = true;
        this.bestStreak = this.streak;
      }
      this.solved[card.kind] = (this.solved[card.kind] ?? 0) + 1;
      if (card.paint) this.painted = [...this.painted.filter((id) => id !== card.paint.picture.id), card.paint.picture.id];
    } else if (outcome !== Outcome.Lost) this.breakStreak();
    const xp = xpFor(card, outcome, entry.shown, seconds, this.streak);
    const before = this.level;
    this.xp += xp;
    let coins = 0;
    for (let level = before + 1; level <= this.level; level++) {
      coins += coinsFor(level);
      this.newKinds.push(...openedAt(level).filter((kind) => !this.newKinds.includes(kind)));
      // A level that brings a direction: a quick search next, which takes them all.
      if (newShapes(level) && !this.newKinds.includes(Kind.QuickSearch)) this.newKinds.push(Kind.QuickSearch);
    }
    this.coins += coins;
    Object.assign(entry, { outcome, xp, seconds });
    return { xp, levels: this.level - before, coins, recordBeaten, world: false };
  }

  breakStreak() {
    this.streak = 0;
    this.recordSet = false;
  }
}
