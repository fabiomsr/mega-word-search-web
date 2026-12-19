// Party word searches to print (es/sopa-de-letras-baby-shower/…): a decorated A4 sheet with a small board of the
// party's words, its pictures (img/party, tools/party-pictures.py), a colour theme and a name at the bottom. The
// page's form changes the name, the theme and the board, and prints it (with its answer key on a second sheet).
// partyPuzzle is also what tools/topic-boards.mjs makes the page's own board with, so search engines read it.
import * as core from "./play/js/core.js";

export const PARTY_SIZE = 14;
export const PARTY_WORDS = 15;
const SEED_ATTEMPTS = 20;

/** `count` of the words, picked by the seed (as shuffle.js picks a seasonal page's). */
function pick(words, count, seed) {
  const random = new core.DotNetRandom(seed);
  const list = [...words];
  for (let i = list.length - 1; i > 0; i--) {
    const j = random.next(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, count);
}

/**
 * A board of PARTY_WORDS of the party's `words` (texts), PARTY_SIZE a side, across, down and diagonally down: easy
 * enough for a party. The first seed from `seed` on that places them all.
 */
export function partyPuzzle(words, seed, language) {
  const entries = pick(words, PARTY_WORDS, seed).map((text) => core.wordEntry(text, "party", language));
  const bank = { language, wordsOf: () => entries };
  const spec = { width: PARTY_SIZE, height: PARTY_SIZE, wordCount: entries.length, categories: ["party"],
                 shapes: core.Shape.Horizontal | core.Shape.Vertical | core.Shape.DiagonalDown, alphabet: core.LETTERS,
                 maxLetters: PARTY_SIZE };
  let puzzle = null;
  for (let attempt = 0; attempt < SEED_ATTEMPTS; attempt++) {
    puzzle = core.generate(spec, bank, seed + attempt);
    if (puzzle.words.length === spec.wordCount) break;
  }
  return puzzle;
}

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * The sheet: { party, puzzle, theme: { id, colors: [ink, soft, line], mirror, pictures: { corner1, corner2, main, side1,
 * side2 } }, title, subtitle, name }; a mirrored theme has its corner flowers on the other sides. side1 may be left out.
 * Its cells carry data-s (the word they're in), shown when the sheet is .solved.
 */
export function sheetMarkup({ party, puzzle, theme, title, subtitle, name }) {
  const marks = new Map();
  puzzle.words.forEach((placed, i) => placed.cells.forEach((c) => marks.set(c.row * puzzle.grid.width + c.col, i % 6)));
  let cells = "";
  for (let row = 0; row < puzzle.grid.height; row++) {
    for (let col = 0; col < puzzle.grid.width; col++) {
      const mark = marks.get(row * puzzle.grid.width + col);
      cells += mark === undefined ? `<span>${puzzle.grid.at(row, col)}</span>` : `<span data-s="${mark}">${puzzle.grid.at(row, col)}</span>`;
    }
  }
  const words = [...puzzle.words].sort((a, b) => a.word.text.localeCompare(b.word.text)).map((p) => `<li>${esc(p.word.text)}</li>`).join("");
  const p = theme.pictures;
  const img = (src, cls) => !src ? "" : `<img class="${cls}" src="/img/party/${src}.webp" alt="" loading="lazy">`;
  const [ink, soft, line] = theme.colors;
  return `<div class="party-sheet party-${party} theme-${theme.id}${theme.mirror ? " mirror" : ""}" style="--ink:${ink};--soft:${soft};--line:${line}">
  ${img(p.corner1, "corner1")}${img(p.corner2, "corner2")}
  <header>${img(p.main, "main")}<div><p class="party-title">${esc(title)}</p><p class="party-subtitle">${esc(subtitle)}</p></div>${img(p.side1, "side1")}</header>
  <ul class="party-words">${words}</ul>
  <div class="party-grid" style="--n:${puzzle.grid.width}">${cells}</div>
  <p class="party-name">${esc(name)}</p>
  ${img(p.side2, "side2")}
</div>`;
}

// ---- The page ----

const box = typeof document !== "undefined" && document.getElementById("party");
if (box) {
  const config = JSON.parse(box.getAttribute("data-config"));
  const form = document.getElementById("party-options");
  let seed = config.seed;
  let solved = false;

  const state = () => ({
    party: config.party,
    puzzle: partyPuzzle(config.words, seed, config.lang),
    theme: config.themes.find((t) => t.id === form.theme.value) || config.themes[0],
    title: config.title,
    subtitle: config.subtitle,
    name: form.name.value.trim(),
  });

  const make = () => {
    box.innerHTML = sheetMarkup(state());
    box.querySelector(".party-sheet").classList.toggle("solved", solved);
    const params = new URLSearchParams({ theme: form.theme.value, seed });
    if (form.name.value.trim()) params.set("name", form.name.value.trim());
    history.replaceState(null, "", `?${params}`);
  };

  const params = new URLSearchParams(location.search);
  if (params.has("theme") && config.themes.some((t) => t.id === params.get("theme"))) form.theme.value = params.get("theme");
  if (params.has("name")) form.name.value = params.get("name");
  if (params.has("seed")) seed = Number(params.get("seed")) || seed;
  if ([...params.keys()].length) make();

  form.addEventListener("input", make);
  form.addEventListener("submit", (e) => e.preventDefault());

  const print = (withSolution) => {
    const sheet = box.querySelector(".party-sheet");
    sheet.classList.remove("solved");
    let key = null;
    if (withSolution) {
      key = sheet.cloneNode(true);
      key.classList.add("solved", "party-key");
      sheet.after(key);
    }
    const done = () => {
      key?.remove();
      sheet.classList.toggle("solved", solved);
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };

  document.addEventListener("click", (e) => {
    const act = e.target.closest("[data-party]")?.dataset.party;
    if (act === "another") {
      seed = 100000 + Math.floor(Math.random() * 900000);
      make();
    } else if (act === "print") print(false);
    else if (act === "print-solution") print(true);
    else if (act === "solution") {
      solved = !solved;
      box.querySelector(".party-sheet").classList.toggle("solved", solved);
      e.target.textContent = solved ? config.hide : config.show;
    }
  });
}
