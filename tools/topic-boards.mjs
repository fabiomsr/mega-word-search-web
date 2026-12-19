// Generates the boards of the topic pages (tools/build-pages.py) with play/js/core.js, as the custom game
// of a shared link would: prints them as JSON. Runs in JavaScriptCore's jsc (macOS), from the repository's root:
//   jsc -m tools/topic-boards.mjs -- en:animales:1234 es:frutas:99 es:-:2026:60 …
// Each board is a custom game of one category («-»: words of them all), «normal» words, horizontal, vertical and
// diagonal, 20×20 unless a size (40, 60, 80) follows the seed.
// An argument in JSON, {"language", "seed", "size", "title", "words": [...]}, is a board of own words instead (the seasonal
// pages), made as the word search maker and a shared link with w=… make it.
// {"special": "few" | "symbols" | "emoji" | "numbers" | "letters", "language", "seed", "shapes": "hvd"…} is a special board
// (a shared link's board=… and shapes=…; "letters" of every category, for the snakes), 20×20 with «normal» words; and
// {"count": "few" | "numbers", "seed", "labels"} a count puzzle (count.js), as its markup; and
// {"large": category, "language", "seed", "size"} a large print board (large-print.js); and
// {"party": id, "language", "seed", "words", "theme", "title", "subtitle"} a party sheet (party.js), as its markup.
// JSON arguments go in ASCII (\u escapes): jsc misreads UTF-8 ones.
import * as core from "../play/js/core.js";
import * as own from "../play/js/own-words.js";
import { countPuzzle, countMarkup } from "../count.js";
import { largePuzzle } from "../large-print.js";
import { partyPuzzle, sheetMarkup } from "../party.js";

export const TOPIC_CUSTOM = { size: 0, amount: 1, horizontal: true, vertical: true, diagonal: true };

const banks = {};
const bankOf = (language) =>
  (banks[language] ??= core.makeWordBank(JSON.parse(read(`play/content/words-${language}.json`)), (name) => name));

function ownBoard({ language, seed, size, title, words }) {
  const custom = {
    ...core.defaultCustom(), ...TOPIC_CUSTOM,
    size: core.CUSTOM_SIZES.indexOf(size),
    own: { words: own.parseOwnWords(words.join(","), language).words, title: own.cleanTitle(title, language), lang: language },
  };
  const bank = own.ownWordsBank(custom.own, language, title);
  return { category: "own", seed, custom, puzzle: core.generate(own.ownSpec(custom, bank, seed), bank, seed) };
}

const SHAPE_LETTERS = [["h", "horizontal"], ["v", "vertical"], ["d", "diagonal"], ["r", "reversed"], ["o", "snakeOrthogonal"],
                       ["s", "snake"]];
let emoji = null;

function specialBoard({ special, language, seed, shapes }) {
  emoji ??= core.makeEmojiCatalog(JSON.parse(read("play/content/emoji.json")));
  const bank = bankOf(language);
  const custom = {
    ...core.defaultCustom(), size: 0, amount: 1, board: special,
    ...Object.fromEntries(SHAPE_LETTERS.map(([letter, field]) => [field, shapes.includes(letter)])),
  };
  return describe(language, special, seed, core.generate(core.customSpec(custom, bank, seed, emoji), bank, seed));
}

const boards = globalThis.arguments.map((argument) => {
  if (argument.startsWith("{")) {
    const options = JSON.parse(argument);
    if (options.count) {
      const puzzle = countPuzzle(options.count, options.seed);
      return { category: "count", seed: options.seed, html: countMarkup(puzzle, options.labels) };
    }
    if (options.special) return specialBoard(options);
    if (options.party) {
      const puzzle = partyPuzzle(options.words, options.seed, options.language);
      return { category: options.party, seed: options.seed, count: puzzle.words.length,
               html: sheetMarkup({ party: options.party, puzzle, theme: options.theme, title: options.title, subtitle: options.subtitle, name: "" }) };
    }
    if (options.large) {
      const puzzle = largePuzzle(bankOf(options.language), options.large, options.seed, options.size);
      return { ...describe(options.language, options.large, options.seed, puzzle), large: true };
    }
    const { category, seed, custom, puzzle } = ownBoard(options);
    return describe(custom.own.lang, category, seed, puzzle, custom.own);
  }
  const [language, category, seedText, sizeText = "20"] = argument.split(":");
  const bank = bankOf(language);
  const custom = {
    ...core.defaultCustom(), ...TOPIC_CUSTOM,
    size: core.CUSTOM_SIZES.indexOf(Number(sizeText)),
    categories: category === "-" ? [] : [category],
  };
  const seed = Number(seedText);
  const puzzle = core.generate(core.customSpec(custom, bank, seed, null), bank, seed);
  return describe(language, category, seed, puzzle);
});

function describe(language, category, seed, puzzle, own = null) {
  const rows = [];
  for (let row = 0; row < puzzle.grid.height; row++) {
    let line = "";
    for (let col = 0; col < puzzle.grid.width; col++) line += puzzle.grid.at(row, col);
    rows.push(line);
  }
  return {
    language, category, seed, size: puzzle.grid.width,
    wanted: puzzle.spec.wordCount,
    rows,
    words: puzzle.words.map((placed) => ({ text: placed.word.text, cells: placed.cells.map((c) => [c.row, c.col]) })),
    ...(own ? { own: own.words, title: own.title } : {}),
  };
}
print(JSON.stringify(boards));
