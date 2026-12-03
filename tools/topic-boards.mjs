// Generates the boards of the topic pages (tools/build-pages.py) with play/js/core.js, as the custom game
// of a shared link would: prints them as JSON. Runs in JavaScriptCore's jsc (macOS), from the repository's root:
//   jsc -m tools/topic-boards.mjs -- en:animales:1234 es:frutas:99 es:-:2026:60 …
// Each board is a custom game of one category («-»: words of them all), «normal» words, horizontal, vertical and
// diagonal, 20×20 unless a size (40, 60, 80) follows the seed.
import * as core from "../play/js/core.js";

export const TOPIC_CUSTOM = { size: 0, amount: 1, horizontal: true, vertical: true, diagonal: true };

const banks = {};
const bankOf = (language) =>
  (banks[language] ??= core.makeWordBank(JSON.parse(read(`play/content/words-${language}.json`)), (name) => name));

const boards = globalThis.arguments.map((argument) => {
  const [language, category, seedText, sizeText = "20"] = argument.split(":");
  const bank = bankOf(language);
  const custom = {
    ...core.defaultCustom(), ...TOPIC_CUSTOM,
    size: core.CUSTOM_SIZES.indexOf(Number(sizeText)),
    categories: category === "-" ? [] : [category],
  };
  const seed = Number(seedText);
  const puzzle = core.generate(core.customSpec(custom, bank, seed, null), bank, seed);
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
  };
});
print(JSON.stringify(boards));
