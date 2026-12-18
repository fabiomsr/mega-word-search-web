// The word search maker, in a single step: the visitor only writes (or pastes, from an AI) the words. The size is the
// smallest all the words fit in, the directions across, down and diagonal, the paper the size's; once the board is made,
// the «Options» drop-down above the button says so; changing any of them makes the board again at once.
// Made in the browser with the web game's generator (play/js/own-words.js); nothing is sent anywhere: the page's link
// (?seed=…&size=…&shapes=…&w=…&title=…&paper=…) and the «play» link carry the words, so both give the same board again.
// «For a class?» prints several versions of it: the same words on other boards (the next seeds), one a sheet.
// A hidden message (?msg=…) goes in dotted cells no word uses (and dotted decoys in words), with blanks to write it.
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
  secret: $("[name=secret]"),
  count: $(".maker-count"),
  copied: $(".maker-copied"),
  summary: $(".maker-summary"),
  options: $(".maker-options"),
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
function attempt(side, shapes, title, boardSeed = seed) {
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
  const puzzle = core.generate(own.ownSpec(custom, bank, boardSeed), bank, boardSeed);
  const placed = new Set(puzzle.words.map((p) => p.word.text));
  return { words, rejected, puzzle, missing: words.filter((word) => !placed.has(word)) };
}

/**
 * Writes the hidden message in cells no word uses, spread over the board in reading order, each with a dot; as many
 * cells of words get a dot too (half as many), so that reading the dots spells nothing until the words are found.
 * Returns what boardMarkup needs to show it ({ cells, dots, words, label, hint }), { tooLong, free } when it doesn't
 * fit, or null without one. The same board and message always give the same cells.
 */
function hideMessage(puzzle) {
  const words = fields.secret.value.trim().split(/\s+/).map((word) => core.normalize(word, config.lang)).filter(Boolean);
  const total = words.reduce((n, word) => n + word.length, 0);
  if (!total) return null;
  const used = new Set(puzzle.words.flatMap((placed) => placed.cells.map((c) => c.row * puzzle.grid.width + c.col)));
  const free = [...puzzle.grid.letters.keys()].filter((i) => !used.has(i));
  if (total > free.length) return { tooLong: true, free: free.length };
  const spread = (list, count) => Array.from({ length: count }, (_, k) => list[Math.floor(((k + 0.5) * list.length) / count)]);
  const cells = spread(free, total);
  const letters = words.join("");
  cells.forEach((i, k) => (puzzle.grid.letters[i] = letters[k]));
  const decoys = spread([...used].sort((a, b) => a - b), Math.min(used.size, Math.ceil(total / 2)));
  return { cells: new Set(cells), dots: new Set([...cells, ...decoys]), words, label: config.messageLabel,
           hint: config.messageHint.replace("{0}", total) };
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
  classForm.hidden = !puzzle;
  if (!puzzle) {
    fields.message.innerHTML = [escape(words.length ? config.noShapes : config.noWords), ...notes].map((n) => `<p>${n}</p>`).join("");
    fields.result.innerHTML = "";
    return;
  }

  if (missing.length) notes.push(`${escape(config.missing)} ${missing.map(escape).join(", ")}`);
  let hidden = hideMessage(puzzle);
  if (hidden?.tooLong) {
    notes.push(escape(config.messageLong.replace("{0}", hidden.free)));
    hidden = null;
  }
  // Words left out for the size: one button makes it bigger.
  const tooBig = missing.length || rejected.some((word) => word.reason === "long");
  fields.message.innerHTML = notes.map((n) => `<p>${n}</p>`).join("")
    + (tooBig && side < 80 ? `<button class="button secondary" type="button" data-maker="bigger">${escape(config.bigger)}</button>` : "");

  const params = new URLSearchParams({ seed: String(seed), size: String(side), shapes, w: words.join(",") });
  if (title) params.set("title", title);
  if (hidden) params.set("msg", fields.secret.value.trim());
  const query = String(params).replace(/%2C/g, ",");
  // With a hidden message, no «play» link: the game's board wouldn't have it.
  const playUrl = hidden ? "" : `/play/?${query}&lang=${config.lang}`;
  fields.result.innerHTML = boardMarkup(puzzle, config.labels, playUrl, title || config.yourWords, null, hidden);
  history.replaceState(null, "", `${location.pathname}?${query}${chosenPaper ? `&paper=${fields.paper.value}` : ""}`);
  fields.summary.textContent = summary();
}

// ---- «For a class?»: versions to print, one a student ----

const classForm = document.getElementById("maker-class");
const versionsBox = document.getElementById("maker-versions");
const versionCount = () => Math.max(2, Math.min(40, Math.round(Number(classForm.versions.value)) || 25));
const updateClassButton = () => {
  classForm.querySelector("button").textContent = config.classPrint.replace("{0}", versionCount());
};
classForm.versions.addEventListener("input", updateClassButton);

/**
 * The versions: the board shown first, then boards of the next seeds that place every word the shown one does
 * (a seed that leaves one out is skipped).
 */
function versions(count) {
  const shapes = shapeLetters();
  const title = own.cleanTitle(fields.title.value || fields.topic.value, config.lang);
  const wanted = attempt(size(), shapes, title).puzzle.words.length;
  const found = [];
  for (let next = seed; found.length < count && next < seed + count * 5; next++) {
    const { puzzle } = attempt(size(), shapes, title, next);
    if (puzzle && puzzle.words.length === wanted) found.push({ puzzle, hidden: hideMessage(puzzle) });
  }
  return { title: title || config.yourWords, puzzles: found };
}

classForm.addEventListener("submit", (e) => {
  e.preventDefault();
  classForm.versions.value = versionCount();
  updateClassButton();
  const { title, puzzles } = versions(versionCount());
  const sheet = ({ puzzle, hidden }, i, solved) => {
    const heading = solved ? config.classKey.replace("{0}", i + 1) : config.classVersion.replace("{0}", title).replace("{1}", i + 1);
    return boardMarkup(puzzle, config.labels, "", heading, null, hidden?.tooLong ? null : hidden)
      .replace('<div class="ws">', `<div class="ws ws-version${solved ? " solved" : ""}">`)
      .replace('<div class="ws-board">', solved ? '<div class="ws-board">' : `<p class="ws-name">${escape(config.className)}</p>\n      <div class="ws-board">`);
  };
  versionsBox.innerHTML = puzzles.map((p, i) => sheet(p, i, false)).join("")
    + (classForm.keys.checked ? puzzles.map((p, i) => sheet(p, i, true)).join("") : "");
  document.body.classList.add("ws-versions-printing");
  window.print();
});
window.addEventListener("afterprint", () => {
  document.body.classList.remove("ws-versions-printing");
  versionsBox.innerHTML = "";
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  seed = newSeed();
  make();
  fields.result.scrollIntoView({ behavior: "smooth", block: "start" });
});
fields.words.addEventListener("input", updateCount);

// Every option makes the board again at once (with the same seed).
fields.options.addEventListener("change", (e) => {
  if (e.target.name === "size") chosenSize = true;
  if (e.target.name === "paper") chosenPaper = true;
  if (seed !== null) make();
});
fields.title.addEventListener("input", () => { if (seed !== null) make(); });
fields.secret.addEventListener("input", () => { if (seed !== null) make(); });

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
  if (params.get("msg")) {
    fields.secret.value = params.get("msg");
    fields.secret.closest("details").open = true;
  }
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
