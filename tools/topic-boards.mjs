// Generates the boards of the topic pages (tools/build-pages.py) with play/js/core.js, as the custom game
// of a shared link would: prints them as JSON. Runs in JavaScriptCore's jsc (macOS), from the repository's root:
//   jsc -m tools/topic-boards.mjs -- en:animales:1234 es:frutas:99 es:-:2026:60 …
// Each board is a custom game of one category («-»: words of them all), «normal» words, horizontal, vertical and
// diagonal, 20×20 unless a size (40, 60, 80) follows the seed.
// An argument in JSON, {"language", "seed", "size", "title", "words": [...]}, is a board of own words instead (the seasonal
// pages), made as the word search maker and a shared link with w=… make it.
import * as core from "../play/js/core.js";
import * as own from "../play/js/own-words.js";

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

const boards = globalThis.arguments.map((argument) => {
  if (argument.startsWith("{")) {
    const { category, seed, custom, puzzle } = ownBoard(JSON.parse(argument));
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
