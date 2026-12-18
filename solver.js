// The word search solver: the visitor pastes a grid (a row a line, with or without spaces between the letters) and
// the words (separated by commas or lines), and every word is marked where it is, in any of the eight straight
// directions; without words, it looks for the words of the game's 50 topics. All in the browser: nothing is sent.
import { boardText, escape } from "/wsboard.js";

const form = document.getElementById("solver");
const config = JSON.parse(form.getAttribute("data-config"));
const result = document.getElementById("solver-result");
const WAYS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
const ARROWS = "→↓↘↗←↑↖↙";
const MIN_KNOWN = 4;       // the shortest word of the topics looked for without a list
const MOST_KNOWN = 80;     // and how many of them are shown at most

/**
 * A text as it goes on a board: capitals without accents (but Ñ), letters and digits only. In German, Ä, Ö and Ü stay
 * if `umlauts` (a grid that has them), or become AE, OE and UE as in the game (ß, SS).
 */
function normalize(text, umlauts = false) {
  let t = text.toUpperCase().replace(/ẞ/g, "SS").replace(/ß/g, "SS");
  if (!umlauts) t = t.replace(/Ä/g, "AE").replace(/Ö/g, "OE").replace(/Ü/g, "UE");
  t = t.replace(/Ñ/g, "\u0001").replace(/[ÄÖÜ]/g, (c) => ({ "Ä": "\u0002", "Ö": "\u0003", "Ü": "\u0004" })[c]).normalize("NFD");
  let out = "";
  for (const c of t) {
    if (c === "\u0001") out += "Ñ";
    else if (c === "\u0002") out += "Ä";
    else if (c === "\u0003") out += "Ö";
    else if (c === "\u0004") out += "Ü";
    else if ((c >= "A" && c <= "Z") || (c >= "0" && c <= "9")) out += c;
  }
  return out;
}

/** The grid's rows: each line's letters (spaces, commas, tabs and bars between them don't count); empty lines skipped. */
function readGrid(text) {
  const umlauts = /[äöüÄÖÜ]/.test(text);
  const rows = text.split(/\r?\n/).map((line) => [...normalize(line, umlauts)]).filter((row) => row.length);
  return { rows, umlauts };
}

function readWords(text, umlauts) {
  const seen = new Set();
  const words = [];
  for (const part of text.split(/[,;\n\r]+/)) {
    const shown = part.trim();
    const letters = normalize(shown, umlauts);
    if (letters.length < 2 || seen.has(letters)) continue;
    seen.add(letters);
    words.push({ text: shown, letters });
  }
  return words;
}

/** Every place of `letters` on the grid: [{ cells, way }], a palindrome's only once. */
function find(rows, letters) {
  const height = rows.length;
  const found = [];
  const seen = new Set();
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (rows[r][c] !== letters[0]) continue;
      WAYS.forEach(([dr, dc], way) => {
        const cells = [];
        for (let i = 0; i < letters.length; i++) {
          const y = r + dr * i, x = c + dc * i;
          if (y < 0 || y >= height || x < 0 || x >= rows[y].length || rows[y][x] !== letters[i]) return;
          cells.push([y, x]);
        }
        const key = cells.map(String).sort().join(";");
        if (seen.has(key)) return;
        seen.add(key);
        found.push({ cells, way });
      });
    }
  }
  return found;
}

let known = null;   // the topics' words, loaded the first time they are needed
async function knownWords(umlauts) {
  if (!known) {
    const data = await (await fetch(`/play/content/words-${config.lang}.json`)).json();
    known = [...data.categories, ...(data.more || [])].flatMap((category) => category.words);
  }
  const seen = new Set();
  return known.map((text) => ({ text, letters: normalize(text, umlauts) }))
    .filter((w) => w.letters.length >= MIN_KNOWN && !seen.has(w.letters) && seen.add(w.letters));
}

const format = (text, ...values) => values.reduce((t, v, i) => t.replace(`{${i}}`, v), text);

async function solve() {
  const { rows, umlauts } = readGrid(form.grid.value);
  if (!rows.length) {
    result.innerHTML = `<p class="solver-note">${escape(config.noGrid)}</p>`;
    return;
  }
  const width = Math.max(...rows.map((row) => row.length));
  const uneven = rows.some((row) => row.length !== width);
  const listed = readWords(form.words.value, umlauts);
  const guessing = listed.length === 0;
  let words = guessing ? await knownWords(umlauts) : listed;
  const results = words.map((word) => ({ ...word, places: find(rows, word.letters) }));
  let found = results.filter((w) => w.places.length);
  const missing = results.filter((w) => !w.places.length);
  if (guessing) found = found.sort((a, b) => b.letters.length - a.letters.length).slice(0, MOST_KNOWN);

  // The grid, each word's cells in its colour (a cell of two words, the later one's).
  const marks = new Map();
  found.forEach((word, i) => word.places.forEach((place) => place.cells.forEach(([r, c]) => marks.set(`${r},${c}`, i % 6))));
  let cells = "";
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < width; c++) {
      const letter = rows[r][c] ?? "";
      const mark = marks.get(`${r},${c}`);
      cells += mark === undefined ? `<span>${boardText(letter)}</span>` : `<span data-s="${mark}">${boardText(letter)}</span>`;
    }
    cells += "\n";
  }
  const where = (place) => {
    const [r, c] = place.cells[0];
    return format(config.where, r + 1, c + 1, ARROWS[place.way]);
  };
  const list = found.map((word, i) => `<li data-s="${i % 6}"><b>${escape(word.text)}</b> <small>${word.places.map(where).map(escape).join(" · ")}</small></li>`).join("");
  const summary = guessing ? format(config.foundKnown, found.length)
    : format(config.found, found.length, listed.length);
  result.innerHTML = `
    ${uneven ? `<p class="solver-note">${escape(config.uneven)}</p>` : ""}
    <p class="solver-summary">${escape(summary)}</p>
    <div class="ws solved">
      <div class="ws-board">
        <div class="ws-grid" style="--n: ${width}">${cells}</div>
        <div class="ws-list">
          <h2>${escape(config.foundHeading)}</h2>
          <ul class="ws-words solver-words">${list || `<li>${escape(config.none)}</li>`}</ul>
          ${missing.length && !guessing ? `<h2>${escape(config.missingHeading)}</h2><ul class="solver-missing">${missing.map((w) => `<li>${escape(w.text)}</li>`).join("")}</ul><p class="solver-note">${escape(config.missingHint)}</p>` : ""}
        </div>
      </div>
    </div>`;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  solve().then(() => result.scrollIntoView({ behavior: "smooth", block: "start" }));
});
form.querySelector("[data-solver=example]").addEventListener("click", () => {
  form.grid.value = config.example.rows.map((row) => [...row].join(" ")).join("\n");
  form.words.value = config.example.words.join(", ");
  solve();
});
form.querySelector("[data-solver=clear]").addEventListener("click", () => {
  form.grid.value = "";
  form.words.value = "";
  result.innerHTML = "";
  form.grid.focus();
});
