// A trial of the word search maker with a single step: the visitor only writes (or pastes) the words. The size is the
// smallest all the words fit in, the directions across, down and diagonal, the paper the size's; once the board is made,
// a line above it says so, and «Change» opens those options, each change making the board again at once.
// Like maker.js: made in the browser, nothing sent anywhere, the words in the page's link and the game's.
import * as core from "/play/js/core.js";
import * as own from "/play/js/own-words.js";
import { boardMarkup, escape } from "/wsboard.js";

const form = document.getElementById("maker");
const config = JSON.parse(form.getAttribute("data-config"));
const $ = (selector) => form.querySelector(selector);
const fields = {
  words: $("[name=words]"),
  topic: $("[name=topic]"),
  title: $("[name=title]"),
  paper: $("[name=paper]"),
  count: $(".maker-count"),
  copied: $(".maker-copied"),
  settings: $(".maker-settings"),
  summary: $(".maker-summary span"),
  options: $(".maker-options"),
  toggle: $("[data-maker=toggle]"),
  message: document.getElementById("maker-message"),
  result: document.getElementById("maker-result"),
};
const SHAPES = [["h", "horizontal"], ["v", "vertical"], ["d", "diagonal"], ["r", "reversed"]];
const SIZES = [20, 40, 60, 80];
const SUGGESTED_PAPER = { 20: "A4", 40: "A3", 60: "A3", 80: "A2" };
const PROMPT_WORDS = { 20: 15, 40: 30, 60: 50, 80: 70 };
const PAGE_SIZES = { A4: "A4 portrait", A3: "A3 portrait", A2: "A2 portrait", letter: "letter portrait", tabloid: "11in 17in" };
const pageStyle = document.head.appendChild(document.createElement("style"));

let seed = null;
let chosenSize = false; // the visitor picked the size (or «make it bigger»): it no longer follows the words
let chosenPaper = false;

const newSeed = () => 100000 + Math.floor(Math.random() * 900000);
const size = () => Number($("[name=size]:checked").value);
const setSize = (side) => ($(`[name=size][value="${side}"]`).checked = true);
const shapeLetters = () => SHAPES.filter(([letter]) => $(`[name=shape][value=${letter}]`).checked).map(([letter]) => letter).join("");

function updatePaper() {
  if (!chosenPaper) fields.paper.value = SUGGESTED_PAPER[size()];
  const page = PAGE_SIZES[fields.paper.value];
  pageStyle.textContent = page ? `@page { size: ${page}; }` : "";
}

function updateCount() {
  const { words } = own.parseOwnWords(fields.words.value, config.lang);
  fields.count.textContent = config.count.replace("{0}", words.length).replace("{1}", own.MAX_OWN_WORDS);
}

function summary() {
  const shapes = SHAPES.map(([letter], i) => (shapeLetters().includes(letter) ? config.shapeNames[i] : null)).filter(Boolean);
  return `${size()}×${size()} · ${shapes.join(", ") || "—"} · ${config.papers[fields.paper.value]}`;
}

/** The board at the size picked: { words, rejected, puzzle, missing } (puzzle null without words or directions). */
function attempt(side, shapes, title) {
  const { words, rejected } = own.parseOwnWords(fields.words.value, config.lang, side);
  if (!words.length || !shapes) return { words, rejected, puzzle: null, missing: [] };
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
  return { words, rejected, puzzle, missing: words.filter((word) => !placed.has(word)) };
}

function make() {
  const shapes = shapeLetters();
  const title = own.cleanTitle(fields.title.value || fields.topic.value, config.lang);
  let result;
  if (chosenSize) {
    result = attempt(size(), shapes, title);
  } else {
    // The smallest size every word fits in (generating is quick: up to four tries).
    for (const side of SIZES) {
      setSize(side);
      result = attempt(side, shapes, title);
      if (!result.missing.length && !result.rejected.some((word) => word.reason === "long")) break;
    }
  }
  updatePaper();
  const side = size();
  const { words, rejected, puzzle, missing } = result;
  const notes = [];
  for (const [reason, text] of Object.entries(config.reasons)) {
    const list = rejected.filter((word) => word.reason === reason).map((word) => word.text);
    if (list.length) notes.push(`${escape(text)} ${list.map(escape).join(", ")}`);
  }
  if (!puzzle) {
    fields.message.innerHTML = [escape(words.length ? config.noShapes : config.noWords), ...notes].map((n) => `<p>${n}</p>`).join("");
    fields.result.innerHTML = "";
    return;
  }

  if (missing.length) notes.push(`${escape(config.missing)} ${missing.map(escape).join(", ")}`);
  // Words left out for the size: one button makes it bigger.
  const tooBig = missing.length || rejected.some((word) => word.reason === "long");
  fields.message.innerHTML = notes.map((n) => `<p>${n}</p>`).join("")
    + (tooBig && side < 80 ? `<button class="button secondary" type="button" data-maker="bigger">${escape(config.bigger)}</button>` : "");

  const params = new URLSearchParams({ seed: String(seed), size: String(side), shapes, w: words.join(",") });
  if (title) params.set("title", title);
  const query = String(params).replace(/%2C/g, ",");
  fields.result.innerHTML = boardMarkup(puzzle, config.labels, `/play/?${query}&lang=${config.lang}`, title || config.yourWords);
  history.replaceState(null, "", `${location.pathname}?${query}${chosenPaper ? `&paper=${fields.paper.value}` : ""}`);
  fields.settings.hidden = false;
  fields.summary.textContent = summary();
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  seed = newSeed();
  make();
  fields.settings.scrollIntoView({ behavior: "smooth", block: "start" });
});
fields.words.addEventListener("input", updateCount);

// Every option makes the board again at once (with the same seed).
fields.options.addEventListener("change", (e) => {
  if (e.target.name === "size") chosenSize = true;
  if (e.target.name === "paper") chosenPaper = true;
  if (seed !== null) make();
});
fields.title.addEventListener("input", () => { if (seed !== null) make(); });

fields.toggle.addEventListener("click", () => {
  const open = fields.options.hidden;
  fields.options.hidden = !open;
  if (!fields.toggle.hasAttribute("data-show")) fields.toggle.setAttribute("data-show", fields.toggle.textContent);
  fields.toggle.textContent = fields.toggle.getAttribute(open ? "data-hide" : "data-show");
});

fields.message.addEventListener("click", (e) => {
  if (!e.target.closest("[data-maker=bigger]")) return;
  chosenSize = true;
  setSize(SIZES[SIZES.indexOf(size()) + 1]);
  make();
});

$("[data-maker=prompt]").addEventListener("click", async () => {
  const topic = fields.topic.value.trim() || config.topicPlaceholder;
  const prompt = config.prompt.replace("{0}", topic).replace("{1}", PROMPT_WORDS[20] + 5);
  try {
    await navigator.clipboard.writeText(prompt);
    fields.copied.textContent = config.copied;
  } catch (err) {
    fields.copied.textContent = prompt;
  }
  fields.copied.hidden = false;
});

// A maker link: the same board again, with its options.
const params = new URLSearchParams(location.search);
if (params.get("w")) {
  fields.words.value = params.get("w").split(",").join(", ");
  fields.title.value = params.get("title") || "";
  if (SIZES.includes(Number(params.get("size")))) {
    setSize(Number(params.get("size")));
    chosenSize = true;
  }
  const shapes = params.get("shapes");
  if (shapes) for (const [letter] of SHAPES) $(`[name=shape][value=${letter}]`).checked = shapes.includes(letter);
  if (PAGE_SIZES[params.get("paper")]) {
    fields.paper.value = params.get("paper");
    chosenPaper = true;
  }
  const linked = Number(params.get("seed"));
  seed = Number.isInteger(linked) && linked > 0 && linked < 2147483647 ? linked : newSeed();
  make();
}
updatePaper();
updateCount();
