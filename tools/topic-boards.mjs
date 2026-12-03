// Generates the boards of the topic pages (tools/build-pages.py) with play/js/core.js, as the custom game
// of a shared link would: prints them as JSON. Runs in JavaScriptCore's jsc (macOS), from the repository's root:
//   jsc -m tools/topic-boards.mjs -- en:animales:1234 es:frutas:99 …
// Each board is a 20×20 custom game of one category, «normal» words, horizontal, vertical and diagonal.
import * as core from "../play/js/core.js";

export const TOPIC_CUSTOM = { size: 0, amount: 1, horizontal: true, vertical: true, diagonal: true };

const banks = {};
const bankOf = (language) =>
  (banks[language] ??= core.makeWordBank(JSON.parse(read(`play/content/words-${language}.json`)), (name) => name));

const boards = globalThis.arguments.map((argument) => {
  const [language, category, seedText] = argument.split(":");
  const bank = bankOf(language);
  const custom = { ...core.defaultCustom(), ...TOPIC_CUSTOM, categories: [category] };
  const seed = Number(seedText);
  const puzzle = core.generate(core.customSpec(custom, bank, seed, null), bank, seed);
  const rows = [];
  for (let row = 0; row < puzzle.grid.height; row++) {
    let line = "";
    for (let col = 0; col < puzzle.grid.width; col++) line += puzzle.grid.at(row, col);
    rows.push(line);
  }
  return {
    language, category, seed,
    wanted: puzzle.spec.wordCount,
    rows,
    words: puzzle.words.map((placed) => ({ text: placed.word.text, cells: placed.cells.map((c) => [c.row, c.col]) })),
  };
});
print(JSON.stringify(boards));
