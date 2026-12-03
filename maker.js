// The word search maker: a board with the visitor's own words (written, or pasted from an AI's list), to print or
// play. Made in the browser with the web game's generator (play/js/own-words.js); nothing is sent anywhere.
// The page's own link (?seed=…&size=…&shapes=…&w=…&title=…) and the «play» link carry the words, so both give
// the same board again.
import * as core from "/play/js/core.js";
import * as own from "/play/js/own-words.js";
import { boardMarkup, escape } from "/wsboard.js";

const form = document.getElementById("maker");
const config = JSON.parse(form.getAttribute("data-config"));
const fields = {
  title: form.querySelector("[name=title]"),
  words: form.querySelector("[name=words]"),
  count: form.querySelector(".maker-count"),
  message: document.getElementById("maker-message"),
  result: document.getElementById("maker-result"),
  copied: form.querySelector(".maker-copied"),
};
const SHAPES = [["h", "horizontal"], ["v", "vertical"], ["d", "diagonal"], ["r", "reversed"]];
// The paper each size is suggested on (about 0.5 cm a letter), and how many words to ask an AI for.
const SUGGESTED_PAPER = { 20: "A4", 40: "A3", 60: "A3", 80: "A2" };
const PROMPT_WORDS = { 20: 15, 40: 30, 60: 50, 80: 70 };
// @page sizes: the print dialog starts with that paper (on printers and PDFs that have it).
const PAGE_SIZES = { A4: "A4 portrait", A3: "A3 portrait", A2: "A2 portrait", letter: "letter portrait", tabloid: "11in 17in" };
const pageStyle = document.head.appendChild(document.createElement("style"));

const newSeed = () => 100000 + Math.floor(Math.random() * 900000);
const size = () => Number(form.querySelector("[name=size]:checked").value);
const paper = form.querySelector("[name=paper]");

function updatePaper() {
  const page = PAGE_SIZES[paper.value];
  pageStyle.textContent = page ? `@page { size: ${page}; }` : "";
}
const shapeLetters = () => SHAPES.filter(([letter]) => form.querySelector(`[name=shape][value=${letter}]`).checked)
  .map(([letter]) => letter).join("");

function updateCount() {
  const { words } = own.parseOwnWords(fields.words.value, config.lang, size());
  fields.count.textContent = config.count.replace("{0}", words.length).replace("{1}", own.MAX_OWN_WORDS);
}

function make(seed) {
  const side = size();
  const shapes = shapeLetters();
  const { words, rejected } = own.parseOwnWords(fields.words.value, config.lang, side);
  const title = own.cleanTitle(fields.title.value, config.lang);
  const notes = [];
  for (const [reason, text] of Object.entries(config.reasons)) {
    const list = rejected.filter((word) => word.reason === reason).map((word) => word.text);
    if (list.length) notes.push(`${text} ${list.map(escape).join(", ")}`);
  }
  if (fields.title.value.trim() && !title) notes.push(escape(config.reasons.blocked) + " " + escape(fields.title.value.trim()));
  if (!words.length || !shapes) {
    fields.message.innerHTML = [escape(words.length ? config.noShapes : config.noWords), ...notes].map((n) => `<p>${n}</p>`).join("");
    fields.result.innerHTML = "";
    return;
  }

  const custom = {
    ...core.defaultCustom(),
    size: core.CUSTOM_SIZES.indexOf(side),
    amount: 1,
    ...Object.fromEntries(SHAPES.map(([letter, field]) => [field, shapes.includes(letter)])),
    own: { words, title, lang: config.lang },
  };
  const bank = own.ownWordsBank(custom.own, config.lang, config.yourWords);
  const puzzle = core.generate(own.ownSpec(custom, bank, seed), bank, seed);
  const placed = new Set(puzzle.words.map((p) => p.word.text));
  const missing = words.filter((word) => !placed.has(word));
  if (missing.length) notes.push(`${config.missing} ${missing.map(escape).join(", ")}`);
  fields.message.innerHTML = notes.map((n) => `<p>${n}</p>`).join("");

  const params = new URLSearchParams({ seed: String(seed), size: String(side), shapes, w: words.join(",") });
  if (title) params.set("title", title);
  const query = String(params).replace(/%2C/g, ",");
  const play = `/play/?${query}&lang=${config.lang}`;
  fields.result.innerHTML = boardMarkup(puzzle, config.labels, play, title || config.yourWords);
  history.replaceState(null, "", `${location.pathname}?${query}${paper.value !== "auto" ? `&paper=${paper.value}` : ""}`);
  fields.result.scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  make(newSeed());
});
fields.words.addEventListener("input", updateCount);
form.querySelectorAll("[name=size]").forEach((radio) => radio.addEventListener("change", () => {
  paper.value = SUGGESTED_PAPER[size()];
  updatePaper();
  updateCount();
}));
paper.addEventListener("change", updatePaper);

form.querySelector("[data-maker=prompt]").addEventListener("click", async () => {
  const topic = fields.title.value.trim() || config.topicPlaceholder;
  const prompt = config.prompt.replace("{0}", topic).replace("{1}", PROMPT_WORDS[size()]);
  try {
    await navigator.clipboard.writeText(prompt);
    fields.copied.textContent = config.copied;
  } catch (err) {
    // No clipboard: the instruction to copy by hand.
    fields.copied.textContent = prompt;
  }
  fields.copied.hidden = false;
});

// A maker link: the same board again.
const params = new URLSearchParams(location.search);
if (params.get("w")) {
  fields.words.value = params.get("w").split(",").join(", ");
  fields.title.value = params.get("title") || "";
  const side = form.querySelector(`[name=size][value="${Number(params.get("size"))}"]`);
  if (side) side.checked = true;
  paper.value = PAGE_SIZES[params.get("paper")] ? params.get("paper") : SUGGESTED_PAPER[size()];
  const shapes = params.get("shapes");
  if (shapes) for (const [letter] of SHAPES) form.querySelector(`[name=shape][value=${letter}]`).checked = shapes.includes(letter);
  const seed = Number(params.get("seed"));
  make(Number.isInteger(seed) && seed > 0 && seed < 2147483647 ? seed : newSeed());
}
if (!params.get("w")) paper.value = SUGGESTED_PAPER[size()];
updatePaper();
updateCount();
