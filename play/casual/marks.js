// What the kinds of card with more than letters draw on the board, with the canvas's context, where the board starts and
// a cell's side (the game's UI/BoardCard.cs): a maze's start, end, junctions and dead ends, a PathFinder's start, the
// squares of a Tangle's shared cells, the numbers of the letters tapped face down and the picture painted.
import { hexColor, letterOn } from "../js/board.js";

const TAU = Math.PI * 2;
const START = "#3cb371", END = "#e5484d", JUNCTION = "#ff982e", DEAD_END = "#4a4a55", SHARE_INK = "#4a4a5a", GOLD = "#ffd966", PATH_LIGHT = "rgba(245,197,66,0.8)";
const SQUARE = 0.86;
const COVERED = "#3d5a9e";

const center = (cell, origin, z) => ({ x: origin.x + (cell.col + 0.5) * z, y: origin.y + (cell.row + 0.5) * z });
const badgeRadius = (z) => Math.max(5, SQUARE * z * 0.19);

function disc(ctx, { x, y }, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

/** A round badge with a white edge, and what `inside` draws in it, one unit its radius. */
function badge(ctx, at, radius, color, inside, edge = radius) {
  disc(ctx, at, edge + 1.5, "#fff");
  disc(ctx, at, radius, color);
  if (!inside) return;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(radius, radius);
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  ctx.lineWidth = 0.25;
  ctx.lineCap = "round";
  ctx.beginPath();
  inside();
  ctx.restore();
}

const corner = (cell, across, origin, z) => {
  const { x, y } = center(cell, origin, z);
  return { x: x + across * SQUARE * z * 0.4, y: y - SQUARE * z * 0.4 };
};

const play = (ctx) => () => {
  ctx.moveTo(-0.35, -0.5);
  ctx.lineTo(-0.35, 0.5);
  ctx.lineTo(0.5, 0);
  ctx.fill();
};

/** Where a PathFinder's next word starts. */
export function chainStart(ctx, cell, origin, z, time) {
  const radius = badgeRadius(z);
  badge(ctx, corner(cell, -1, origin, z), radius * (0.9 + 0.1 * Math.sin(time * 5)), START, play(ctx));
}

/** A maze's circles, by cell: the start, the end and the junctions of the words found. */
export function mazeCircles({ words, start, end }, found) {
  const circles = [[start, START], [end, END]];
  for (const { cells: [first], from } of words) {
    if (found.includes(from) && !circles.some(([cell]) => cell.row === first.row && cell.col === first.col)) circles.push([first, JUNCTION]);
  }
  return circles;
}

export function drawMazeCircles(ctx, circles, isSelected, origin, z) {
  for (const [cell, color] of circles) {
    ctx.globalAlpha = isSelected(cell) ? 1 : 0.45;
    disc(ctx, center(cell, origin, z), 0.475 * z, color);
  }
  ctx.globalAlpha = 1;
}

/** The path from the start to the end, lit up to so many cells. */
export function drawMazePath(ctx, { words, path }, lit, origin, z) {
  const cells = path.flatMap((word, i) => {
    const own = words[word].cells, next = words[path[i + 1]]?.cells[0];
    return next ? own.slice(0, own.findIndex((cell) => cell.row === next.row && cell.col === next.col)) : own;
  }).slice(0, lit);
  if (cells.length === 0) return;
  ctx.strokeStyle = PATH_LIGHT;
  ctx.lineWidth = 0.42 * z;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  cells.map((cell) => center(cell, origin, z)).forEach(({ x, y }, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.lineTo(center(cells[cells.length - 1], origin, z).x + 0.001, center(cells[cells.length - 1], origin, z).y);
  ctx.stroke();
}

/** A maze's badges: the start's and the end's, a dot where each word leaves that can be found, and the dead ends' crosses. */
export function drawMazeMarks(ctx, { words, start, end }, found, isDeadEnd, origin, z, time) {
  const radius = badgeRadius(z);
  badge(ctx, corner(start, -1, origin, z), radius, START, play(ctx));
  badge(ctx, corner(end, -1, origin, z), radius, END, () => {
    ctx.lineWidth = 0.18;
    ctx.moveTo(-0.3, 0.5);
    ctx.lineTo(-0.3, -0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.3, -0.5);
    ctx.lineTo(0.45, -0.22);
    ctx.lineTo(-0.3, 0.05);
    ctx.fill();
  });
  words.forEach(({ cells: [first, second], from }) => {
    if (from >= 0 && !found.includes(from)) return;
    const { x, y } = center(first, origin, z), reach = SQUARE * z * 0.46;
    const dot = { x: x + (second.col - first.col) * reach, y: y + (second.row - first.row) * reach };
    badge(ctx, dot, radius * 0.7 * (0.85 + 0.15 * Math.sin(time * 5)), from < 0 ? START : GOLD, null, radius * 0.7);
  });
  for (const i of found) {
    if (!isDeadEnd(i)) continue;
    const { cells } = words[i];
    badge(ctx, corner(cells[cells.length - 1], 1, origin, z), radius, DEAD_END, () => {
      for (const way of [1, -1]) {
        ctx.moveTo(-0.45, -0.45 * way);
        ctx.lineTo(0.45, 0.45 * way);
      }
      ctx.stroke();
    });
  }
}

/** On each cell of several words, a little square for each, filled when it is found. */
export function drawShares(ctx, shares, found, origin, z) {
  const side = SQUARE * z, square = Math.max(4, side * 0.12), gap = Math.max(1.5, square * 0.3);
  for (const { cell, all, words } of shares) {
    if (all < 2) continue;
    const { x, y } = center(cell, origin, z), done = words.filter((word) => found.includes(word)).length;
    for (let i = 0; i < all; i++) {
      const left = x + side * 0.46 - (i + 1) * square - i * gap, top = y - side * 0.46;
      ctx.fillStyle = SHARE_INK;
      ctx.fillRect(left, top, square, square);
      ctx.fillStyle = i < done ? START : "#fff";
      ctx.fillRect(left + 1, top + 1, square - 2, square - 2);
    }
  }
}

/** The letters face down. */
export function drawCovered(ctx, cells, origin, z) {
  ctx.fillStyle = COVERED;
  ctx.beginPath();
  for (const cell of cells) {
    const { x, y } = center(cell, origin, z), side = SQUARE * z;
    ctx.roundRect(x - side / 2, y - side / 2, side, side, side * 0.22);
  }
  ctx.fill();
}

/** On each letter tapped face down, how many could be tapped with it: 5, 4, 3… */
export function drawCountdown(ctx, cells, letters, color, origin, z) {
  const [r, g, b] = letterOn(color);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.font = `700 ${z * 0.5}px "Baloo 2", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  cells.forEach((cell, i) => {
    const { x, y } = center(cell, origin, z);
    ctx.fillText(String(letters - i), x, y + z * 0.035);
  });
}

/** The picture painted, whole, over the board (within its round corners). */
export function drawPicture(ctx, { width, height, cells, colors }, alpha, origin, z) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(origin.x, origin.y, width * z, height * z, 0.3 * z);
  ctx.clip();
  ctx.globalAlpha = alpha;
  cells.forEach((color, i) => {
    if (color < 0) return;
    ctx.fillStyle = `rgb(${colors[color].join(",")})`;
    ctx.fillRect(origin.x + ((i % width) - 0.01) * z, origin.y + (Math.floor(i / width) - 0.01) * z, 1.02 * z, 1.02 * z);
  });
  ctx.restore();
}

/** The colours of a challenge for a world: its confetti. */
export const CHALLENGE_COLORS = ["#ffd15c", "#ff6fb5", "#9a5cff", "#ffeeb8"];
/** The colours of the covers of the kinds that have their own. */
export const KIND_COLORS = Object.fromEntries(Object.entries({
  Paint: 0xff7eb6, Maze: 0x4cc9b0, Paths: 0x5b9bff, PathFinder: 0x3cb371, Tangle: 0xe07a3c, Memory: 0x3d5a9e,
}).map(([kind, color]) => [kind, hexColor(color)]));
