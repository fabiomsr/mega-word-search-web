// Large print word searches: small boards (15×15 or 12×12) of one topic's words, across, down and diagonally, so
// that printed on A4 each letter is almost a centimetre high. The game has no boards this small, so no «play» link.
// largePuzzle is also what tools/topic-boards.mjs makes the page's own board with; in the page, the topic, size and
// «Another puzzle» make a new one in the browser, and the link keeps them (?topic=…&size=…&seed=…).
import * as core from "./play/js/core.js";

/** Words for each size of board. */
export const LARGE_SIZES = { 15: 12, 12: 10 };

export function largePuzzle(bank, category, seed, size = 15) {
  const custom = { ...core.defaultCustom(), size: 0, amount: 1, diagonal: true, categories: [category] };
  const spec = { ...core.customSpec(custom, bank, seed, null), width: size, height: size, wordCount: LARGE_SIZES[size] };
  return core.generate(spec, bank, seed);
}

const box = typeof document !== "undefined" && document.getElementById("large");
if (box) {
  const { boardMarkup } = await import("./wsboard.js");
  const config = JSON.parse(box.getAttribute("data-config"));
  const form = document.getElementById("large-options");
  const bank = core.makeWordBank(await (await fetch(`/play/content/words-${config.lang}.json`)).json(), (name) => name);
  let seed = config.seed;

  const make = () => {
    const size = Number(form.size.value), topic = form.topic.value;
    const puzzle = largePuzzle(bank, topic, seed, size);
    const title = form.topic.selectedOptions[0].textContent;
    box.innerHTML = boardMarkup(puzzle, config.labels, "", title);
    const params = new URLSearchParams({ topic, size, seed });
    history.replaceState(null, "", `?${params}`);
  };

  const params = new URLSearchParams(location.search);
  if (params.has("topic") && [...form.topic.options].some((o) => o.value === params.get("topic"))) form.topic.value = params.get("topic");
  if (params.get("size") in LARGE_SIZES) form.size.value = params.get("size");
  if (params.has("seed")) seed = Number(params.get("seed")) || seed;
  if ([...params.keys()].length) make();

  const newSeed = () => 100000 + Math.floor(Math.random() * 900000);
  form.topic.addEventListener("change", () => { seed = newSeed(); make(); });
  form.size.addEventListener("change", make);
  form.addEventListener("submit", (e) => { e.preventDefault(); seed = newSeed(); make(); });
}
