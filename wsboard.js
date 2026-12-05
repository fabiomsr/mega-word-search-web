// The markup of a printable word search made in the browser (daily.js, maker.js), as tools/build-pages.py writes
// it in the topic pages: buttons, grid with its solution marked (hidden until asked) and word list.
// Its buttons work with wordsearch.js.

export const escape = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * A board's text for HTML: its emoji (chars of the private use area, U+E000 + their place in the atlas) as pictures of
 * the atlas, laid out as `emoji` says ({ columns, rows }), as tools/build-pages.py writes them.
 */
export function boardText(text, emoji = null) {
  return [...text].map((c) => {
    const index = c.charCodeAt(0) - 0xe000;
    if (!emoji || index < 0 || index > 0x18ff) return escape(c);
    const x = ((index % emoji.columns) / (emoji.columns - 1)) * 100;
    const y = (Math.floor(index / emoji.columns) / Math.max(1, emoji.rows - 1)) * 100;
    return `<i class="emo" style="background-position:${+x.toFixed(3)}% ${+y.toFixed(3)}%;background-size:${emoji.columns * 100}% ${emoji.rows * 100}%"></i>`;
  }).join("");
}

/**
 * puzzle: core.generate's; labels: { words, play, print, printSolution, solutionTitle, solution, hide };
 * title: shown above the board (and printed), or ""; emoji: the atlas's layout, for a board of emoji ({ columns, rows }).
 */
export function boardMarkup(puzzle, labels, playUrl, title = "", emoji = null) {
  const marks = new Map();
  puzzle.words.forEach((placed, i) => placed.cells.forEach((c) => marks.set(c.row * puzzle.grid.width + c.col, i % 6)));
  let cells = "";
  for (let row = 0; row < puzzle.grid.height; row++) {
    for (let col = 0; col < puzzle.grid.width; col++) {
      const mark = marks.get(row * puzzle.grid.width + col);
      const letter = boardText(puzzle.grid.at(row, col), emoji);
      cells += mark === undefined ? `<span>${letter}</span>` : `<span data-s="${mark}">${letter}</span>`;
    }
    cells += "\n";
  }
  const words = puzzle.words.map((placed, i) => `<li data-s="${i % 6}">${boardText(placed.word.text, emoji)}</li>`).join("");
  const symbols = puzzle.spec.alphabet?.kind === "symbols" ? " sym" : "";
  return `
    <div class="ws">
      <div class="buttons ws-actions">
        <a class="button play" href="${escape(playUrl)}">${escape(labels.play)}</a>
        <button class="button secondary" type="button" data-ws="print">${escape(labels.print)}</button>
        <button class="button secondary" type="button" data-ws="print-solution" data-title="${escape(labels.solutionTitle)}">${escape(labels.printSolution)}</button>
        <button class="button secondary" type="button" data-ws="solution" data-hide="${escape(labels.hide)}">${escape(labels.solution)}</button>
      </div>
      ${title ? `<h2 class="ws-title">${escape(title)}</h2>` : ""}
      <div class="ws-board">
        <div class="ws-grid${symbols}" style="--n: ${puzzle.grid.width}">${cells}</div>
        <div class="ws-list">
          <h2>${escape(labels.words)}</h2>
          <ul class="ws-words${symbols}">${words}</ul>
        </div>
      </div>
    </div>`;
}
