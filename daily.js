// The daily word search: makes today's board (by the visitor's date) with the web game's generator, as the topic
// pages are made (tools/build-pages.py), with a link that opens the same board in the game.
// Each day has its own seed (YYYYMMDD) and the topics take turns, one a day.
import * as core from "/play/js/core.js";

const box = document.getElementById("daily");
const config = JSON.parse(box.getAttribute("data-config"));

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function show() {
  const now = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const [category, title] = config.topics[day % config.topics.length];

  const data = await (await fetch(`/play/content/words-${config.lang}.json`)).json();
  const bank = core.makeWordBank(data, (name) => name);
  const custom = { ...core.defaultCustom(), size: 0, amount: 1, horizontal: true, vertical: true, diagonal: true, categories: [category] };
  const puzzle = core.generate(core.customSpec(custom, bank, seed, null), bank, seed);

  const marks = new Map();
  puzzle.words.forEach((placed, i) => placed.cells.forEach((c) => marks.set(c.row * puzzle.grid.width + c.col, i % 6)));
  let cells = "";
  for (let row = 0; row < puzzle.grid.height; row++) {
    for (let col = 0; col < puzzle.grid.width; col++) {
      const mark = marks.get(row * puzzle.grid.width + col);
      cells += mark === undefined ? `<span>${puzzle.grid.at(row, col)}</span>` : `<span data-s="${mark}">${puzzle.grid.at(row, col)}</span>`;
    }
    cells += "\n";
  }
  const words = puzzle.words.map((placed, i) => `<li data-s="${i % 6}">${escape(placed.word.text)}</li>`).join("");
  const play = `/play/?seed=${seed}&lang=${config.lang}&${config.options}&cats=${category}`;

  box.innerHTML = `
    <h2 class="ws-today">${escape(config.today.replace("{name}", title))} · ${now.toLocaleDateString(config.lang, { day: "numeric", month: "long", year: "numeric" })}</h2>
    <div class="ws">
      <div class="buttons ws-actions">
        <a class="button" href="${escape(play)}">${escape(config.play)}</a>
        <button class="button secondary" type="button" data-ws="print">${escape(config.print)}</button>
        <button class="button secondary" type="button" data-ws="solution" data-hide="${escape(config.hide)}">${escape(config.solution)}</button>
      </div>
      <div class="ws-board">
        <div class="ws-grid" style="--n: ${puzzle.grid.width}">${cells}</div>
        <div class="ws-list">
          <h2>${escape(config.words)}</h2>
          <ul class="ws-words">${words}</ul>
        </div>
      </div>
    </div>`;
}

show().catch((error) => console.error(error));
