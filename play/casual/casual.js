// The casual mode (the game's UI/Screens/FeedScreen) as a game of its own in the browser: an endless feed of small boards
// (js/feed.js deals them), one a page. Dragging along the letters of a word finds it, and so does tapping them one by
// one; swiping anywhere but on the board, the wheel, the arrows or the button go on to the next card. It looks as
// the app's: its worlds behind (scenery.js), its covers and the words found flying to their place under the board. Unlike in the app,
// a drag on the board does not move the feed until the card is over: in a browser people drag to select.
import * as core from "../js/core.js";
import * as feed from "../js/feed.js";
import { makeGuessCatalog } from "../js/guess.js";
import { BoardView, hexColor, letterOn } from "../js/board.js";
import { makePaintCatalog, makeWordGroups, tangleShares } from "../js/feed-boards.js";
import { play, sound } from "../js/sound.js";
import * as marks from "./marks.js";
import { Scenery } from "./scenery.js";

const { Kind, Outcome } = feed;
const CONTENT = "../content/";
const STORE = "mws.casual";

const COLORS = { board: [0xf7, 0xf3, 0xe9], edge: "rgb(210,198,181)", frame: "transparent", view: "transparent" };
const SELECTION = hexColor(0x346ed2);
const PALETTE = [0xe57373, 0x4caf50, 0x1ea8de, 0x9c59b6, 0xe07b00, 0x009688, 0xe9548c, 0x7986cb];
const KITTEN_COLOR = [0xf0, 0x8a, 0x24];
// What was left to find, shown when a card ends without it.
const MISSING_COLOR = [84, 96, 120];
// The colours a word found lands under the board in, one word after another, and those of the kinds' covers (UI/FoundTiles.cs).
const FINAL_COLORS = [0xff2e63, 0x08d9d6, 0xffd369, 0x5d0ced, 0xff5200, 0x92e601].map(hexColor);
const KIND_COLORS = { Count: SELECTION, Numbers: FINAL_COLORS[1], Emoji: FINAL_COLORS[2], Symbols: FINAL_COLORS[3], Guess: FINAL_COLORS[4], Hidden: FINAL_COLORS[5], ...marks.KIND_COLORS };
// The kitten that tells what each kind is about, in the order of their names.
const NEWS_KITTENS = [3, 1, 13, 4, 14, 8, 12, 15, 18, 9, 17, 25, 16, 11];
const kindColor = (kind) => KIND_COLORS[kind] ?? FINAL_COLORS[0];
const LETTER_HEIGHT = 0.74;
// The cover of a card holds, then shrinks away.
const INTRO_HOLD = 0.95;
const INTRO_SHRINK = 0.25;
// A word found: each tile lifts, flies and lands, a little after the one before; the word holds and goes (UI/FoundTiles.cs).
const TILE = { side: 44, gap: 4, lift: 120, fly: 500, bounce: 180, stagger: 60, all: 500, hold: 800, fade: 250 };
// The chips' size and room, in the game's units.
const CHIP = { gap: 6, row: 56, rows: 118, least: 0.3 };
// A challenge's cover has more to tell.
const CHALLENGE_HOLD = 4;
// The letters of a wrong try stay face up so long; and from so many tries left, the count warns.
const PEEK_SECONDS = 1.4;
const FEW_TRIES = 2;
// A picture finished: its last word is painted, then its letters go and it shows whole. A maze's path lights up a cell at a time.
const PAINT_SETTLE = 0.5, PICTURE_FADE = 0.6;
const PATH_LIGHT_STEP = 0.05;
const COUNTDOWN = 3;
const SWIPE_SLOP = 10;
const SWIPE_SHARE = 0.18;
const FLICK = 0.5; // pixels a millisecond
const MOVE_TIME = 290;
const WHEEL_REST = 650;
const HELP_FADE = 0.55;
const HURRY_SECONDS = 5;
// A finger going through letters freely (snakes) takes the ones it passes this close to the middle of, in cells.
const SNAKE_REACH = 0.4;
const GUESS_HINTS = 4;

const TEXTS = {
  es: {
    isIn: "Está en {0}", between: "Entre {0} y {1}", tapHint: "{0}: toca para verla (−{1})", hidden: "Busca la palabra escondida", look: "Busca",
    xp: "{0} XP", worth: "Vale {0}", hint: "Pista (−{0})", reveal: "Desvelar", revealNote: "Muestra el país, sin XP", guess: "Adivina el país",
    category: "Es de la categoría «{0}»", hintLabels: ["Continente", "Pista del país", "Pista del país", "Primera letra"], begins: "Empieza por {0}",
    timedWords: "{0} palabras", timedSeconds: "en {0} segundos", seconds: "{0} s",
    snakes: "¡Ahora también en serpiente! La palabra puede girar",
    title: "Sopa de letras sin fin", level: "Nivel {0}", next: "Siguiente", skip: "Saltar", help: "Ayuda", go: "¡Vamos!",
    find: "Busca las palabras", count: "¿Encuentras las {0}?", duel: "¡Encuéntrala antes que el gatito!", isNew: "¡Nueva tarjeta!",
    tip: "Arrastra sobre las letras de una palabra", swipe: "Desliza para la siguiente", coins: "monedas", streak: "Racha",
    record: "¡Nuevo récord! Racha de {0}", directions: "¡Nuevas direcciones!", soundOn: "Activar el sonido", soundOff: "Quitar el sonido",
    says: { ready: "¡A ver quién gana!", looking: "Buscando…", got: "¡La tengo!", won: "¡Qué rápido!", lost: "¡La encontré!" },
    covers: { Paint: "Pinta el dibujo", Maze: "Llega a la meta", Paths: "Todas las letras cuentan", PathFinder: "Sigue el camino", Tangle: "Palabras enredadas", Memory: "Destapa las palabras" },
    painted: "¡Dibujo terminado!", mazeGoal: "De la salida a la meta", pathGoal: "Sigue el camino desde ▶", tries: "Intentos: {0}", noTries: "Sin intentos",
    challenge: "Desafío", legendary: "Desafío legendario", challengeGoal: "Encuentra la palabra escondida", prize: "Premio: {0}", won: "¡{0} conseguido!",
    worlds: ["Bosque de noche", "Mundo de caramelo", "Mundo de algodón", "Mundo de cojines", "Playa al atardecer", "Aldea de nieve", "Bosque de setas", "Viaje al espacio"],
    names: { Count: "¿Cuántas hay?", Numbers: "Números", Duel: "Duelo relámpago", Emoji: "Emojis", Hidden: "Palabra escondida", Timed: "Contrarreloj", Guess: "Adivina", Symbols: "Símbolos",
      Paint: "Pintar", Maze: "Laberinto", Paths: "Caminos", PathFinder: "Sendero", Tangle: "Enredo", Memory: "Memoria" },
    rules: {
      Count: "La palabra está varias veces en el tablero. Encuéntralas todas: cada vez cuenta, aunque comparta letras con otra.",
      Numbers: "Las palabras son números inventados: búscalos cifra a cifra, como cualquier palabra.",
      Duel: "Un gatito busca la misma palabra que tú. Encuéntrala antes que él para ganar toda la XP.",
      Emoji: "Las palabras son filas de emojis: búscalas en el mismo orden, como si fueran letras.",
      Hidden: "La palabra no está en la lista: solo sabes de qué es, cuántas letras tiene y una de ellas. Si te atascas, cada pista enseña otra letra.",
      Timed: "Encuentra las palabras antes de que se acabe el tiempo: cada segundo que sobre da más XP. Si se acaba, solo ganas la mitad.",
      Guess: "Encuentra el país con sus pistas. Cada pista que destapas resta XP; con las cuatro, puedes desvelarlo, pero no da XP.",
      Symbols: "Las palabras son filas de símbolos. Fíjate bien: se parecen mucho.",
      Paint: "Busca la palabra en el tablero: al encontrarla, sus casillas se pintan de su color. Con la última, el dibujo queda terminado.",
      Maze: "Ve de la salida (▶) a la meta (la bandera) por palabras: cada una sale de la salida o de una letra de otra que ya encontraste. Las del camino bueno tienen algo en común; las demás acaban en un callejón (✕).",
      Paths: "Todas las letras son de alguna palabra, y las palabras van en serpiente: cada letra al lado de la anterior, sin diagonales.",
      PathFinder: "Un solo camino pasa por todas las letras, desde la casilla del ▶. Cada palabra empieza en la última letra de la anterior y va en serpiente, sin diagonales. No hay lista: solo sabes de qué son.",
      Tangle: "Todas las letras son de alguna palabra, en serpiente en cualquier dirección. Las palabras comparten letras: los cuadraditos de una casilla dicen cuántas pasan por ella. No hay lista: solo sabes de qué son y cuántas letras tiene cada una.",
      Memory: "Las letras están boca abajo. Toca tantas casillas como letras tienen las palabras y se dan la vuelta: si son una palabra de la lista, se quedan; si no, se tapan otra vez y gastas un intento. Las palabras van en serpiente, sin diagonales, y todas las casillas son de alguna.",
    },
  },
  en: {
    isIn: "It is in {0}", between: "Between {0} and {1}", tapHint: "{0}: tap to see it (−{1})", hidden: "Find the hidden word", look: "Find",
    xp: "{0} XP", worth: "Worth {0}", hint: "Hint (−{0})", reveal: "Reveal", revealNote: "Shows the country, no XP", guess: "Guess the country",
    category: "It is from «{0}»", hintLabels: ["Continent", "About the country", "About the country", "First letter"], begins: "It starts with {0}",
    timedWords: "{0} words", timedSeconds: "in {0} seconds", seconds: "{0} s",
    snakes: "Now as snakes too! A word may turn",
    title: "Endless Word Search", level: "Level {0}", next: "Next", skip: "Skip", help: "Help", go: "Let's go!",
    find: "Find the words", count: "Can you find all {0}?", duel: "Find it before the kitten!", isNew: "New card!",
    tip: "Drag across the letters of a word", swipe: "Swipe for the next one", coins: "coins", streak: "Streak",
    record: "New record! A streak of {0}", directions: "New directions!", soundOn: "Turn the sound on", soundOff: "Turn the sound off",
    says: { ready: "Let's see who wins!", looking: "Searching…", got: "I've got it!", won: "So fast!", lost: "Found it!" },
    covers: { Paint: "Paint the picture", Maze: "Reach the finish", Paths: "Every letter counts", PathFinder: "Follow the path", Tangle: "Tangled words", Memory: "Turn the words over" },
    painted: "Picture finished!", mazeGoal: "From the start to the finish", pathGoal: "Follow the path from ▶", tries: "Tries: {0}", noTries: "Out of tries",
    challenge: "Challenge", legendary: "Legendary challenge", challengeGoal: "Find the hidden word", prize: "Prize: {0}", won: "{0} unlocked!",
    worlds: ["Night forest", "Candy world", "Cotton world", "Cushion world", "Sunset beach", "Snowy village", "Mushroom forest", "Space trip"],
    names: { Count: "How many?", Numbers: "Numbers", Duel: "Lightning duel", Emoji: "Emoji", Hidden: "Hidden word", Timed: "Against the clock", Guess: "Guess It", Symbols: "Symbols",
      Paint: "Paint", Maze: "Maze", Paths: "Paths", PathFinder: "Pathfinder", Tangle: "Tangle", Memory: "Memory" },
    rules: {
      Count: "The word is on the board several times. Find them all: each one counts, even if it shares letters with another.",
      Numbers: "The words are made-up numbers: look for them digit by digit, like any word.",
      Duel: "A kitten is looking for the same word as you. Find it first to win all the XP.",
      Emoji: "The words are rows of emoji: look for them in the same order, as if they were letters.",
      Hidden: "The word is not listed: you only know what it is about, how many letters it has and one of them. If you get stuck, each hint shows another letter.",
      Timed: "Find the words before time runs out: every second left gives more XP. If it runs out, you only get half.",
      Guess: "Find the country from its hints. Each hint you open takes XP off; with all four, you can reveal it, but it gives no XP.",
      Symbols: "The words are rows of symbols. Look closely: they are very alike.",
      Paint: "Look for the word on the board: when you find it, its cells are painted in its colour. With the last one, the picture is finished.",
      Maze: "Go from the start (▶) to the finish (the flag) by words: each one leaves from the start or from a letter of one you already found. The words of the right path have something in common; the others end in a dead end (✕).",
      Paths: "Every letter belongs to a word, and the words snake: each letter next to the one before, never diagonally.",
      PathFinder: "A single path goes through every letter, from the square with the ▶. Each word starts on the last letter of the one before and snakes, never diagonally. There is no list: you only know what they are about.",
      Tangle: "Every letter is in some word, snaking any way. The words share letters: the little squares of a cell tell how many go through it. There is no list: you only know what they are about and how many letters each has.",
      Memory: "The letters are face down. Tap as many cells as the words have letters and they turn over: if they are a word of the list, they stay; if not, they turn back and you use up a try. The words snake, never diagonally, and every cell is in one.",
    },
  },
  de: {
    isIn: "Es liegt in {0}", between: "Zwischen {0} und {1}", tapHint: "{0}: tippen zum Aufdecken (−{1})", hidden: "Finde das versteckte Wort", look: "Finde",
    xp: "{0} EP", worth: "Wert {0}", hint: "Hinweis (−{0})", reveal: "Aufdecken", revealNote: "Zeigt das Land, ohne EP", guess: "Errate das Land",
    category: "Aus der Kategorie «{0}»", hintLabels: ["Kontinent", "Über das Land", "Über das Land", "Erster Buchstabe"], begins: "Beginnt mit {0}",
    timedWords: "{0} Wörter", timedSeconds: "in {0} Sekunden", seconds: "{0} s",
    snakes: "Jetzt auch als Schlange! Ein Wort darf abbiegen",
    title: "Endlos-Suchrätsel", level: "Level {0}", next: "Weiter", skip: "Überspringen", help: "Hilfe", go: "Los geht's!",
    find: "Finde die Wörter", count: "Findest du alle {0}?", duel: "Finde es vor dem Kätzchen!", isNew: "Neue Karte!",
    tip: "Zieh über die Buchstaben eines Wortes", swipe: "Wische zum nächsten", coins: "Münzen", streak: "Serie",
    record: "Neuer Rekord! Eine Serie von {0}", directions: "Neue Richtungen!", soundOn: "Ton einschalten", soundOff: "Ton ausschalten",
    says: { ready: "Mal sehen, wer gewinnt!", looking: "Ich suche…", got: "Ich hab es!", won: "So schnell!", lost: "Hab es!" },
    covers: { Paint: "Male das Bild", Maze: "Erreiche das Ziel", Paths: "Jeder Buchstabe zählt", PathFinder: "Folge dem Pfad", Tangle: "Verworrene Wörter", Memory: "Deck die Wörter auf" },
    painted: "Bild fertig!", mazeGoal: "Vom Start zum Ziel", pathGoal: "Folge dem Pfad ab ▶", tries: "Versuche: {0}", noTries: "Keine Versuche mehr",
    challenge: "Herausforderung", legendary: "Legendäre Prüfung", challengeGoal: "Finde das versteckte Wort", prize: "Preis: {0}", won: "{0} freigeschaltet!",
    worlds: ["Nächtlicher Wald", "Bonbonwelt", "Wattewelt", "Kissenwelt", "Strand im Abendrot", "Schneedorf", "Pilzwald", "Reise ins All"],
    names: { Count: "Wie viele?", Numbers: "Zahlen", Duel: "Blitzduell", Emoji: "Emojis", Hidden: "Verstecktes Wort", Timed: "Gegen die Uhr", Guess: "Rate mal", Symbols: "Symbole",
      Paint: "Malen", Maze: "Labyrinth", Paths: "Pfade", PathFinder: "Pfadfinder", Tangle: "Wirrwarr", Memory: "Gedächtnis" },
    rules: {
      Count: "Das Wort steht mehrmals im Gitter. Finde alle: Jedes zählt, auch wenn es Buchstaben mit einem anderen teilt.",
      Numbers: "Die Wörter sind erfundene Zahlen: Such sie Ziffer für Ziffer, wie jedes Wort.",
      Duel: "Ein Kätzchen sucht dasselbe Wort wie du. Finde es zuerst, um alle EP zu gewinnen.",
      Emoji: "Die Wörter sind Reihen von Emojis: Such sie in derselben Reihenfolge, als wären es Buchstaben.",
      Hidden: "Das Wort steht nicht in der Liste: Du weißt nur, worum es geht, wie viele Buchstaben es hat und einen davon. Jeder Hinweis zeigt einen weiteren.",
      Timed: "Finde die Wörter, bevor die Zeit abläuft: Jede übrige Sekunde gibt mehr EP. Läuft sie ab, bekommst du nur die Hälfte.",
      Guess: "Finde das Land anhand seiner Hinweise. Jeder kostet EP; mit allen vier kannst du es aufdecken, aber das gibt keine EP.",
      Symbols: "Die Wörter sind Reihen von Symbolen. Schau genau hin: Sie sehen sich sehr ähnlich.",
      Paint: "Suche das Wort auf dem Spielfeld: Wenn du es findest, werden seine Felder in seiner Farbe bemalt. Mit dem letzten ist das Bild fertig.",
      Maze: "Geh vom Start (▶) zum Ziel (der Fahne) über Wörter: Jedes beginnt am Start oder an einem Buchstaben eines Worts, das du schon gefunden hast. Die Wörter des richtigen Wegs haben etwas gemeinsam; die anderen enden in einer Sackgasse (✕).",
      Paths: "Jeder Buchstabe gehört zu einem Wort, und die Wörter schlängeln sich: jeder Buchstabe neben dem vorigen, nie diagonal.",
      PathFinder: "Ein einziger Pfad führt durch alle Buchstaben, ab dem Feld mit dem ▶. Jedes Wort beginnt mit dem letzten Buchstaben des vorigen und schlängelt sich, nie diagonal. Es gibt keine Liste: Du weißt nur, worum es geht.",
      Tangle: "Jeder Buchstabe gehört zu einem Wort, das sich in jede Richtung schlängelt. Die Wörter teilen sich Buchstaben: Die Kästchen eines Feldes sagen, wie viele hindurchgehen. Es gibt keine Liste: Du weißt nur, worum es geht und wie viele Buchstaben jedes hat.",
      Memory: "Die Buchstaben liegen verdeckt. Tippe so viele Felder an, wie die Wörter Buchstaben haben, und sie werden aufgedeckt: Sind sie ein Wort der Liste, bleiben sie offen; sonst werden sie wieder verdeckt und du verlierst einen Versuch. Die Wörter schlängeln sich, nie diagonal, und jedes Feld gehört zu einem.",
    },
  },
};

const $ = (id) => document.getElementById(id);
const scenery = new Scenery($("scenery"));
const stage = $("stage");
const banks = {}, groups = {};
let saved, progress, content, language, texts;
let emojiAtlas = null, emojiAtlasLoading = null;
// The page on screen, and the one after it made ahead.
let page = null, ahead = null;
// The page coming on screen while a finger drags the feed.
let side = null;
let moving = false;

// ---- Storage (a portal's frame may not allow it: then nothing is kept) ----

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || {};
  } catch (e) {
    return {};
  }
}

function save() {
  if (page && !page.entry.outcome) page.entry.seconds = page.seconds;
  try {
    localStorage.setItem(STORE, JSON.stringify({ language, sound: sound.enabled, seen: saved.seen, progress }));
  } catch (e) {}
}

const seen = (id) => saved.seen.includes(id);
const markSeen = (id) => { if (!seen(id)) saved.seen.push(id); };

// ---- Little helpers ----

const tr = (text, ...args) => args.reduce((all, arg, i) => all.replace(`{${i}}`, arg), text);

function el(spec, attributes = {}, ...children) {
  const [tag, ...classes] = spec.split(".");
  const element = document.createElement(tag);
  if (classes.length) element.className = classes.join(" ");
  for (const [name, value] of Object.entries(attributes)) {
    if (name === "style") Object.entries(value).forEach(([property, v]) => element.style.setProperty(property, v));
    else if (name.startsWith("on")) element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, value);
  }
  element.append(...children.filter((child) => child !== null && child !== undefined));
  return element;
}

const css = ([r, g, b]) => `rgb(${r},${g},${b})`;
const sameCell = (a, b) => a.row === b.row && a.col === b.col;
const vibrate = (pattern) => { try { navigator.vibrate?.(pattern); } catch (e) {} };

/** A picture of an atlas as an element's background. */
const atlasStyle = (columns, rows, at) => ({
  "background-size": `${columns * 100}% ${rows * 100}%`,
  "background-position": `${((at % columns) / (columns - 1)) * 100}% ${(Math.floor(at / columns) / Math.max(1, rows - 1)) * 100}%`,
});

function kittenPicture(index) {
  const sheet = core.KITTEN_SHEETS.find((s) => index >= s.first && index < s.first + s.count);
  const [file, columns, rows, at] = sheet ? [`kitten-${sheet.name}`, sheet.columns, Math.ceil(sheet.count / sheet.columns), index - sheet.first] : ["stickers", 6, 5, index];
  return el("div.kitten", { style: { "background-image": `url(${CONTENT}${file}.png)`, ...atlasStyle(columns, rows, at) } });
}

function emojiSpans(text) {
  const { columns, themes } = content.emoji;
  const rows = Math.ceil(themes.reduce((sum, theme) => sum + theme.characters.length, 0) / columns);
  return [...text].map((c) => el("span.emo", { style: atlasStyle(columns, rows, core.emojiIndex(c)) }));
}

/** The emoji's atlas, loaded with the first card of emoji. */
function loadEmojiAtlas(view) {
  if (emojiAtlas) return;
  emojiAtlasLoading ??= new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve((emojiAtlas = image));
    image.src = `${CONTENT}emoji-atlas.png`;
  });
  emojiAtlasLoading.then((image) => {
    view.emojiAtlas = image;
    view.dirty = true;
  });
}

// ---- A page: a card with its board ----

class Page {
  constructor(entry) {
    this.entry = entry;
    this.card = feed.makeCard(entry.spec, content);
    this.seconds = entry.seconds;
    this.tapped = [];
    this.dragged = [];
    // Where each target was found (a word may be there twice by chance).
    this.places = new Map(entry.found.map((i) => [i, this.card.targets[i].cells]));
    this.phase = entry.outcome ? "over" : "waiting";
    this.now = 0;
    // When it was solved here; before any time, if it came solved.
    this.solvedAt = -Infinity;
    // The letters of a wrong try face up, and for how long yet.
    this.peeking = null;
    this.build();
  }

  get isDuel() { return this.card.kind === Kind.Duel; }
  get isTimed() { return this.card.kind === Kind.Timed; }
  get isGuess() { return this.card.kind === Kind.Guess; }
  get isChallenge() { return !!this.card.spec.challenge; }
  get isHidden() { return this.card.kind === Kind.Hidden && !this.isChallenge; }
  get isPaint() { return this.card.kind === Kind.Paint; }
  get isMaze() { return this.card.kind === Kind.Maze; }
  get isChain() { return this.card.kind === Kind.PathFinder; }
  get isTangle() { return this.card.kind === Kind.Tangle; }
  get isMemory() { return this.card.kind === Kind.Memory; }
  get isSolved() { return this.entry.outcome === Outcome.Solved; }
  /** The first target not found: a picture's word whose turn it is, a chain's next one; -1 with all found. */
  get turn() { return this.card.targets.findIndex((_, i) => !this.entry.found.includes(i)); }
  get triesLeft() { return Math.max(0, this.card.triesAllowed - (this.entry.misses ?? 0)); }
  /** Every target found; in a maze, the end reached. */
  get isComplete() { return this.isMaze ? this.entry.found.includes(this.card.maze.path.at(-1)) : this.entry.found.length === this.card.targets.length; }

  build() {
    const { card } = this;
    this.canvas = el("canvas", { "aria-hidden": "true" });
    this.board = el("div.board", {}, this.canvas);
    this.count = el("span.count");
    this.help = this.isDuel || this.isChallenge ? null : el("button.help", { type: "button", onclick: () => this.buyHelp() }, el("b", {}, "?"), el("span", {}, texts.help), el("span.coin"), el("span", {}, String(feed.HELP_PRICE)));
    this.infoButton = texts.rules[card.kind] && !this.isChallenge ? el("button.info-button", { type: "button", "aria-label": texts.names[card.kind], onclick: () => this.showInfo() }, "i") : null;
    this.skip = el("button.skip", { type: "button", title: texts.skip, "aria-label": texts.skip, onclick: () => go(1) });
    this.skip.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10l7-7 7 7M3 17l7-7 7 7"/></svg>';
    this.onward = el("button.onward", { type: "button", onclick: () => go(1) });
    this.onward.innerHTML = '<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M2 31l10-7 10 7"/><path d="M2 20l10-7 10 7"/><path d="M2 9l10-7 10 7"/></svg>';
    this.onward.append(el("span", {}, matchMedia("(pointer: coarse)").matches ? texts.swipe : texts.next));
    this.tip = el("p.tip");
    this.reveal = this.isGuess ? el("button.reveal", { type: "button", title: texts.revealNote, onclick: () => this.giveUp() }, texts.reveal) : null;
    if (this.isTangle) this.shares = tangleShares(card.targets);
    this.root = el(this.isChallenge ? "section.page.challenge" : "section.page", {}, this.infoArea = el("div.info", {}, ...this.info()), this.board,
      this.under = el("div.under", {}, this.count, this.infoButton), el("div.foot", {}, this.tip, this.help, this.reveal, this.skip, this.onward));
    this.view = new BoardView({
      canvas: this.canvas, minimap: null, grid: card.grid, kind: card.alphabet.kind, letterHeight: LETTER_HEIGHT, cellsAcross: card.grid.width, startWidth: 400,
      colors: COLORS, selectionColor: SELECTION, emojiAtlas, emojiColumns: content.emoji.columns, fixed: true, raised: true, onTap: (cell) => this.tap(cell),
      underMarks: (...at) => this.drawUnderMarks(...at), underLetters: (...at) => this.drawUnder(...at), overLetters: (...at) => this.drawOver(...at),
      hidesMark: this.isMaze ? (cell) => this.circles.some(([circle]) => sameCell(circle, cell)) : null,
      letterShown: this.isPaint || this.isMemory ? (row, col) => this.letterShown({ row, col }) : null,
    });
    if (this.isChallenge) this.board.append(el("div.frame"));
    if (card.kind === Kind.Emoji) loadEmojiAtlas(this.view);
    // A picture's cells of no word are painted from the start.
    if (this.isPaint) for (const cell of card.paint.prepainted) this.view.animator.found([cell], this.pictureColor(cell), true);
    for (const i of this.entry.found) this.show(i, card.targets[i].cells, true);
    if (card.kind === Kind.Symbols) document.fonts.load('20px "Noto Sans Symbols 2"', card.alphabet.characters).then(() => (this.view.dirty = true)).catch(() => {});
    if (this.entry.outcome) this.showMissing();
    // A board against a clock is not seen until it starts.
    else if (this.isDuel || this.isTimed) this.coverClocked();
    else if (this.fresh) this.coverIntro();
    this.bindDrag();
    // Whatever changes the room the board has: the window, or the texts around it.
    new ResizeObserver(() => this.layout()).observe(this.board);
    this.render();
  }

  info() {
    const { card } = this, word = card.targets[0].word;
    if (this.isDuel) {
      this.rival = feed.duelRival(card.spec);
      this.says = el("span.says");
      this.rivalPicture = kittenPicture(this.rival.sticker);
      this.chips = [el("span.chip.target", {}, word.text)];
      return [el("div.duel", {}, this.rivalPicture, el("div", {}, el("div", {}, el("h2", {}, this.rival.name), this.says), this.chipRow = el("div", {}, ...this.chips)))];
    }
    if (card.kind === Kind.Count) {
      this.chips = [el("span.chip.target.spaced", {}, word.text)];
      return [el("h2", {}, tr(texts.count, card.targets.length).toUpperCase()), this.chipRow = el("div.chips", {}, ...this.chips)];
    }
    if (this.isGuess) {
      this.hints = card.hints.map((_, i) => el("button.hint", { type: "button", onclick: () => this.showHint(i) }));
      return [el("div.hints", {}, ...this.hints)];
    }
    const chip = (text) => el("span.chip", {}, text), name = (id) => content.bank.get(id)?.name ?? id;
    if (this.isChallenge) {
      this.clue = el("span.prize-chip", {}, card.hints[0]);
      return [el("h2.legend", {}, texts.challenge.toUpperCase()), this.clue];
    }
    if (this.isPaint) {
      this.label = el("p.label");
      this.swatch = el("i.swatch");
      this.fitted = [el("span.chip", {}, this.swatch, this.word = el("span"))];
    } else if (this.isMaze) {
      this.label = el("p.label", {}, texts.mazeGoal);
      this.fitted = [chip(name(card.maze.group.category))];
    } else if (this.isChain) {
      this.label = el("p.label", {}, texts.pathGoal);
      this.fitted = card.categories.map((id) => chip(name(id)));
    } else if (this.isTangle) {
      this.label = el("h2", {}, name(card.topic));
      this.slots = card.targets.map(() => el("span"));
      this.chips = card.targets.map(({ cells }, i) => el("span.chip.slots", {}, el("b", {}, String(cells.length)), this.slots[i]));
    }
    if (this.label) return [this.label, this.chipRow = el("div.chips", {}, ...(this.chips ?? this.fitted))];
    if (this.isHidden) {
      this.letters = [...word.letters].map(() => el("span.letter"));
      this.hint = el("button.more", { type: "button", onclick: () => this.showHint(this.entry.shown) });
      return [el("h2.told", {}, card.hints[0]), el("div.letters", {}, ...this.letters, this.hint)];
    }
    if (this.isTimed) this.time = el("i");
    const invented = [Kind.Numbers, Kind.Emoji, Kind.Symbols].includes(card.kind);
    this.chips = card.targets.map(({ word: { text } }) => card.kind === Kind.Emoji ? el("span.chip.emoji", {}, ...emojiSpans(text))
      : el(invented ? `span.chip.${card.kind.toLowerCase()}` : "span.chip", {}, text));
    return [this.chipRow = el("div.chips", {}, ...this.chips), this.time ? el("div.time", {}, this.time) : null];
  }

  /** The chips as big as they fit, in rows, in their room (LayChips in the game). */
  fitChips() {
    if (!this.chipRow || !this.root?.isConnected) return;
    const unit = parseFloat(getComputedStyle(this.count).lineHeight) / 40, wide = innerWidth >= innerHeight;
    const across = (this.isDuel ? this.infoArea.clientWidth - 116 * unit : this.chipRow.clientWidth) - 1;
    const high = (wide ? this.infoArea.clientHeight - 24 * unit : CHIP.rows * unit) - (wide && this.label ? 40 * unit : 0);
    const now = this.fit ?? 1, sizes = (this.chips ?? this.fitted).map((chip) => chip.getBoundingClientRect().width / now);
    if (!across || !sizes[0]) return;
    let fit = 1;
    for (; fit > CHIP.least; fit -= 0.03) {
      let rows = 1, used = 0;
      const tooWide = sizes.some((size) => size * fit > across);
      for (const size of sizes) {
        const width = size * fit;
        if (used && used + CHIP.gap * unit + width > across) [rows, used] = [rows + 1, 0];
        used += (used ? CHIP.gap * unit : 0) + width;
      }
      if (!tooWide && rows * CHIP.row * fit + (rows - 1) * CHIP.gap <= high / unit) break;
    }
    if (Math.abs(fit - now) < 0.001) return;
    this.fit = fit;
    this.chipRow.style.setProperty("--fit", fit);
  }

  /** Not played yet: it comes with its cover. */
  get fresh() { return !this.entry.outcome && this.entry.seconds === 0 && !this.entry.found.length && !this.entry.shown && !this.entry.helped.length; }

  /** The colour a target found has under the board and in its chip: by the order they were found in. */
  finalColor(i) { return FINAL_COLORS[Math.max(0, this.entry.found.indexOf(i)) % FINAL_COLORS.length]; }

  /** The colour of the picture on a cell. */
  pictureColor({ row, col }) {
    const { picture } = this.card.paint;
    return picture.colors[picture.cells[row * picture.width + col]];
  }

  /** The colour a target found takes: a picture's word, its own; a maze's, by the order they were found in (not to tell the path's). */
  colorOf(i) {
    if (this.isPaint) return this.pictureColor(this.card.targets[i].cells[0]);
    if (this.isMaze) {
      const order = this.entry.found.indexOf(i);
      return hexColor(PALETTE[(order < 0 ? this.entry.found.length : order) % PALETTE.length]);
    }
    return this.paletteColor(i);
  }

  paletteColor(i) { return hexColor(PALETTE[(i + (this.card.spec.seed % PALETTE.length)) % PALETTE.length]); }

  // -- What changes --

  render() {
    const { card, entry } = this;
    this.renderCount();
    if (this.hints) this.renderGuess();
    if (this.letters) this.renderHidden();
    if (this.isPaint) this.renderPaint();
    if (this.isMaze && (entry.helps > 0 || this.isComplete)) {
      this.fitted[0].textContent = card.maze.group.name;
      this.fitted[0].classList.add("link");
    }
    this.slots?.forEach((slot, i) => {
      const { word } = card.targets[i], shown = feed.tangleShown(entry.helped, i), known = entry.found.includes(i) || entry.outcome;
      slot.textContent = known ? word.text : [...word.letters].map((letter, at) => (shown.includes(at) ? letter : "_")).join("\u2009");
    });
    if (this.isChallenge && this.isSolved) this.clue.textContent = card.targets[0].word.text.toUpperCase();
    this.linkWords();
    if (this.label) this.fitChips();
    const paint = (element, color) => {
      element.style.setProperty("--color", css(color));
      element.style.setProperty("--ink", css(letterOn(color)));
    };
    this.chips?.forEach((chip, i) => {
      const found = card.kind === Kind.Count ? entry.found.length === card.targets.length : entry.found.includes(i);
      const missing = !found && !!entry.outcome;
      chip.classList.toggle("found", found);
      chip.classList.toggle("missing", missing);
      if (found) paint(chip, card.kind === Kind.Count ? FINAL_COLORS[0] : this.finalColor(i));
      else if (missing) paint(chip, entry.outcome === Outcome.Lost ? KITTEN_COLOR : MISSING_COLOR);
    });
    this.letters?.forEach((letter) => paint(letter, FINAL_COLORS[0]));
    this.skip.hidden = !!entry.outcome;
    this.onward.hidden = !entry.outcome;
    if (this.infoButton) this.infoButton.hidden = !!entry.outcome;
    if (this.help) {
      this.help.hidden = !!entry.outcome;
      this.help.disabled = progress.coins < feed.HELP_PRICE || feed.helpTarget(card, entry) === null;
    }
    this.tip.textContent = entry.outcome || seen("found") ? "" : texts.tip;
    if (this.says) {
      this.says.textContent = entry.outcome === Outcome.Lost ? texts.says.lost : entry.outcome ? texts.says.won
        : this.phase !== "playing" ? texts.says.ready : this.kitten?.isSelecting ? texts.says.got : texts.says.looking;
    }
    if (this.rivalPicture) {
      this.rivalPicture.classList.toggle("looking", this.phase === "playing");
      this.rivalPicture.classList.toggle("won", entry.outcome === Outcome.Lost);
      this.rivalPicture.classList.toggle("lost", entry.outcome === Outcome.Solved);
    }
    this.view.dirty = true;
  }

  /** How many are found, the seconds left, or what a card with hints is worth now. */
  renderCount() {
    const { card, entry } = this;
    let text = `${entry.found.length}/${card.targets.length}`, color = null;
    if (entry.found.length > 0 && card.targets.length > 1) color = FINAL_COLORS[(entry.found.length - 1) % FINAL_COLORS.length];
    if (this.isChallenge) {
      const world = texts.worlds[feed.worldOf(card.spec.challenge)];
      this.count.classList.add(this.isSolved ? "won" : "prize");
      this.count.textContent = tr(this.isSolved ? texts.won : texts.prize, world);
      return;
    }
    if (this.isMemory && !entry.outcome) {
      this.count.classList.add("long");
      text += ` · ${tr(texts.tries, this.triesLeft)}`;
      if (this.triesLeft <= FEW_TRIES) color = hexColor(0xe5484d);
    }
    if (entry.outcome === Outcome.OutOfTries) [text, color] = [`${texts.noTries} · +${tr(texts.xp, entry.xp)}`, hexColor(0xe5484d)];
    else if (entry.outcome) [text, color] = [`+${tr(texts.xp, entry.xp)}`, hexColor(0x2f9563)];
    else if (this.isDuel || this.isGuess || this.isHidden || this.isMaze) text = tr(texts.worth, tr(texts.xp, this.worth(entry.shown)));
    else if (this.isTimed) {
      const left = Math.max(0, Math.ceil(card.timeLimit - this.seconds)), hurry = left <= HURRY_SECONDS;
      text += ` · ${tr(texts.seconds, left)}`;
      if (hurry) color = hexColor(0xe5484d);
      this.root.classList.toggle("hurry", hurry);
    }
    if (this.count.textContent !== text) this.count.textContent = text;
    this.count.style.background = color ? css(color) : "";
    this.count.style.color = color ? css(letterOn(color)) : "";
    if (this.time) this.time.style.width = `${entry.outcome ? 0 : 100 * Math.max(0, 1 - this.seconds / card.timeLimit)}%`;
  }

  worth(shown) { return feed.xpFor(this.card, Outcome.Solved, shown, this.seconds, progress.streak + 1); }
  /** What the next hint takes off. */
  get hintCost() { return tr(texts.xp, this.worth(this.entry.shown) - this.worth(this.entry.shown + 1)); }

  /** A country's hints: the ones shown, the next one to tap with what it costs, and the others waiting. */
  renderGuess() {
    const { card, entry } = this;
    this.hints.forEach((hint, i) => {
      const shown = i < entry.shown, next = i === entry.shown && !entry.outcome;
      hint.classList.toggle("shown", shown);
      hint.classList.toggle("next", next);
      hint.disabled = !next;
      const label = texts.hintLabels[i], continents = card.hints[0].split(", ");
      const told = [continents.length > 1 ? tr(texts.between, ...continents) : tr(texts.isIn, continents[0]), card.hints[1], card.hints[2], tr(texts.begins, card.hints[3])];
      hint.replaceChildren(el("b", {}, String(i + 1)), el("span", {}, shown ? told[i] : next ? tr(texts.tapHint, label, this.hintCost) : label));
    });
    this.reveal.hidden = !!entry.outcome || entry.shown < GUESS_HINTS;
  }

  /** The picture's word whose turn it is, with its colour; finished, its name. */
  renderPaint() {
    const { turn, card } = this;
    this.label.textContent = turn < 0 ? texts.painted : texts.covers.Paint;
    this.swatch.hidden = turn < 0;
    this.word.textContent = turn < 0 ? card.paint.picture.names[language] : card.targets[turn].word.text;
    if (turn >= 0) this.swatch.style.background = css(this.colorOf(turn));
  }

  /** The squares of each word found joined, where squares side by side would not tell where a word ends. */
  linkWords() {
    if (!(this.isChain || this.isMemory || this.card.kind === Kind.Paths)) return;
    const known = this.entry.outcome ? this.card.targets.map((_, i) => i) : this.entry.found;
    this.view.links = known.flatMap((i) => this.card.targets[i].cells.slice(1).map((cell, at) => [this.card.targets[i].cells[at], cell]));
  }

  /** A hidden word's letters: the ones its hints show, or all of them once it is over. */
  renderHidden() {
    const { card, entry } = this;
    const word = card.targets[0].word.letters, mask = card.hints[1 + Math.min(entry.shown, feed.hiddenHints(card))];
    this.letters.forEach((letter, i) => {
      const shown = !!entry.outcome || mask[i] !== "?";
      letter.textContent = shown ? word[i] : "";
      letter.classList.toggle("shown", shown);
      letter.classList.toggle("found", !!entry.outcome);
    });
    const more = !entry.outcome && entry.shown < feed.hiddenHints(card);
    this.hint.hidden = !more;
    if (more) this.hint.textContent = tr(texts.hint, this.hintCost);
  }

  showHint(i) {
    if (this.phase !== "playing" || i !== this.entry.shown) return;
    this.entry.shown++;
    play("hint");
    this.render();
    save();
  }

  giveUp() {
    if (this.phase === "playing" && this.entry.shown >= GUESS_HINTS) this.finish(Outcome.GaveUp);
  }

  /** What was not found, in its own colour (the kitten's in a duel). */
  showMissing() {
    if (this.isSolved) return;
    for (const i of this.pending()) this.view.animator.found(this.card.targets[i].cells, this.isPaint ? this.colorOf(i) : this.entry.outcome === Outcome.Lost ? KITTEN_COLOR : MISSING_COLOR, true);
  }

  showSelection() {
    const mark = (color) => (cell) => ({ cell, color, reveal: 1, scale: 1, white: 1 });
    const marks = this.isMemory ? [] : this.dragged.map(mark(SELECTION));
    const kitten = this.phase === "playing" ? this.kitten : null;
    if (kitten) {
      marks.push(...kitten.selected.map(mark(KITTEN_COLOR)));
      if (kitten.isSelecting) {
        const fill = 1 - (1 - Math.min(1, kitten.lookProgress / 0.5)) ** 2;
        marks.push({ cell: kitten.look.cell, color: KITTEN_COLOR, reveal: fill, scale: 1, white: fill });
      }
    }
    this.view.extraMarks = marks;
    this.view.dirty = true;
  }

  layout() {
    const { clientWidth: w, clientHeight: h } = this.board;
    if (w <= 0 || h <= 0) return;
    this.view.setView(0, 0, w, h);
    // The board's size, for what goes over it.
    const { zoom } = this.view, { grid } = this.card;
    for (const [name, value] of [["--side", grid.width * zoom], ["--high", grid.height * zoom], ["--round", 0.3 * zoom]]) this.board.style.setProperty(name, `${value}px`);
    this.fitChips();
  }

  // -- Coming on screen and leaving it --

  enter() {
    if (this.phase === "over") return;
    const id = `kind-${this.card.kind}`;
    if (texts.rules[this.card.kind] && !this.isChallenge && !seen(id)) this.explain(id);
    else this.start();
  }

  /** What a kind is about, before its first card, or again (`again`) from its «i». */
  explain(id, again = false) {
    this.phase = "explained";
    const go = el("button.primary", { type: "button", onclick: () => {
      this.news.remove();
      this.news = null;
      markSeen(id);
      if (again) this.phase = "playing";
      else this.start();
      save();
    } }, texts.go);
    const { kind } = this.card, color = kindColor(kind);
    this.news = el("div.news", { style: { "--cover": css(color), "--ink": css(letterOn(color)) } }, kittenPicture(NEWS_KITTENS[Object.keys(texts.names).indexOf(kind)]),
      again ? null : el("span.tag", {}, texts.isNew), el("h3", {}, texts.names[kind]), el("p", {}, texts.rules[kind]), go);
    this.root.append(this.news);
    go.focus({ preventScroll: true });
  }

  showInfo() {
    if (this.phase !== "playing") return;
    this.clearSelection();
    this.explain(`kind-${this.card.kind}`, true);
  }

  start() {
    if (this.isDuel || this.isTimed) {
      this.phase = "countdown";
      this.clock = COUNTDOWN;
      this.shownNumber = 0;
      this.coverClocked();
    } else if (this.fresh) {
      this.phase = "intro";
      this.clock = (this.isChallenge ? CHALLENGE_HOLD : INTRO_HOLD) + INTRO_SHRINK;
      if (!this.cover) this.coverIntro();
      if (this.isChallenge) {
        confetti(marks.CHALLENGE_COLORS);
        play("complete", -0.25);
      }
    } else {
      this.hideCover();
      this.phase = "playing";
    }
    this.render();
  }

  /** The board covered in the kind's colour: what to do and the directions that count. */
  coverIntro() {
    const { card } = this, { kind, targets } = card, color = kindColor(kind);
    if (this.isChallenge) {
      const ways = directionTiles(card.shapes);
      this.showCover("div.cover.legendary", el("p.stars", { "aria-hidden": "true" }, ...[..."★★★★★"].map((star) => el("span", {}, star))),
        el("h3", {}, texts.legendary.toUpperCase()), el("p", {}, texts.challengeGoal), el("span.prize-chip", {}, card.hints[0]),
        el("div.ways", { style: { "--way": `calc(var(--side) * ${ways.length > 5 ? 0.075 : 0.095})` } }, ...ways),
        el("p.prize", {}, tr(texts.prize, texts.worlds[feed.worldOf(card.spec.challenge)])));
      return;
    }
    const title = kind === Kind.Count ? tr(texts.count, targets.length).toUpperCase() : this.isGuess ? texts.guess : this.isHidden ? texts.hidden : texts.covers[kind] ?? texts.find;
    const word = kind === Kind.Count ? el("span.word", {}, [...targets[0].word.text].join(" ")) : this.isHidden ? el("span.word.small", {}, card.hints[0]) : null;
    const ways = directionTiles(card.shapes);
    this.showCover("div.cover", el("h3", {}, title), word, el("div.ways", { style: { "--way": `calc(var(--side) * ${ways.length > 5 ? 0.105 : 0.135})` } }, ...ways));
    this.cover.style.setProperty("--cover", css(color));
    this.cover.style.setProperty("--ink", css(letterOn(color)));
  }

  /** Over a board against a clock until it starts: the duel's word, or how many words in how long, and 3-2-1. */
  coverClocked() {
    this.number = el("span.number", {}, String(COUNTDOWN));
    const { targets, timeLimit } = this.card;
    const [title, under] = this.isDuel ? [targets[0].word.text.toUpperCase(), content.bank.get(this.card.topic)?.name ?? ""] : [tr(texts.timedWords, targets.length), tr(texts.timedSeconds, timeLimit)];
    this.showCover("div.cover.clock", el("p", {}, texts.look), el("h3", {}, title), el("p", {}, under), this.number);
  }

  leave() {
    if (this.phase === "over") return;
    this.entry.seconds = this.seconds;
    this.peeking = null;
    this.clearSelection();
    this.news?.remove();
    this.news = null;
    this.hideCover();
    this.kitten = null;
    this.phase = "waiting";
  }

  showCover(spec, ...children) {
    this.hideCover();
    this.cover = el(spec, {}, ...children);
    this.board.append(this.cover);
  }

  hideCover() {
    this.cover?.remove();
    this.cover = null;
  }

  // -- Selecting: a drag along a line, or taps --

  cellAt(e) {
    const rect = this.canvas.getBoundingClientRect();
    const at = this.view.toWorld(e.clientX - rect.left, e.clientY - rect.top);
    const cell = { row: Math.floor(at.y), col: Math.floor(at.x) };
    return { cell, at, inside: this.card.grid.contains(cell) };
  }

  bindDrag() {
    let from = null, pointer = null, last = null;
    const snakes = (this.card.shapes & feed.SNAKES) !== 0;
    const end = (e, released) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      const cells = this.dragged;
      this.dragged = [];
      if (this.isMemory) return;
      this.showSelection();
      if (!released || this.phase !== "playing" || cells.length === 0) return;
      if (cells.length === 1) this.tap(cells[0]);
      else if (!this.tryLine(cells) && snakes) this.tryLine(this.line(from, last));
    };
    this.canvas.addEventListener("pointerdown", (e) => {
      if (this.phase !== "playing" || pointer !== null || e.button !== 0) return;
      const { cell, inside } = this.cellAt(e);
      if (!inside) return;
      from = { ...cell, x: e.clientX, y: e.clientY };
      last = this.cellAt(e).at;
      pointer = e.pointerId;
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pointer || this.phase !== "playing") return;
      if (this.dragged.length === 0 && Math.hypot(e.clientX - from.x, e.clientY - from.y) <= SWIPE_SLOP) return;
      const { at } = this.cellAt(e);
      const cells = snakes ? this.path(this.dragged.length ? this.dragged : [{ row: from.row, col: from.col }], last ?? at, at) : this.line(from, at);
      last = at;
      if (cells.length === this.dragged.length && sameCell(cells[cells.length - 1], this.dragged[cells.length - 1])) return;
      this.dragged = cells;
      // Face down, the letters gone over are tapped.
      if (this.isMemory) {
        for (const cell of cells) {
          if (this.isFoundCell(cell) || this.tapped.some((c) => sameCell(c, cell))) continue;
          this.tap(cell);
          // A word found or a try spent: the drag is over.
          if (this.tapped.length === 0 || this.peeking) {
            pointer = null;
            this.dragged = [];
            break;
          }
        }
        return;
      }
      play("tick", -0.4 + 0.06 * cells.length);
      this.showSelection();
    });
    this.canvas.addEventListener("pointerup", (e) => end(e, true));
    this.canvas.addEventListener("pointercancel", (e) => end(e, false));
  }

  /** The cells from one to a point, along the closest of the eight directions. */
  line(from, to) {
    const dx = to.x - (from.col + 0.5), dy = to.y - (from.row + 0.5);
    const turn = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
    const col = Math.round(Math.cos(turn)), row = Math.round(Math.sin(turn));
    const steps = Math.round(Math.max(Math.abs(dx), Math.abs(dy)));
    const cells = [{ row: from.row, col: from.col }];
    for (let i = 1; i <= steps; i++) {
      const cell = { row: from.row + row * i, col: from.col + col * i };
      if (!this.card.grid.contains(cell)) break;
      cells.push(cell);
    }
    return cells;
  }

  /** The cells of a free drag, `cells` and the ones from a point to another: each next to the one before; going back lets go. */
  path(cells, from, to) {
    cells = [...cells];
    const samples = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 0.15));
    for (let i = 1; i <= samples; i++) {
      const x = from.x + ((to.x - from.x) * i) / samples, y = from.y + ((to.y - from.y) * i) / samples;
      const cell = { row: Math.floor(y), col: Math.floor(x) }, end = cells[cells.length - 1];
      if (!this.card.grid.contains(cell) || Math.hypot(x - cell.col - 0.5, y - cell.row - 0.5) > SNAKE_REACH) continue;
      if (cells.length > 1 && sameCell(cells[cells.length - 2], cell)) cells.pop();
      else if (!cells.some((c) => sameCell(c, cell)) && Math.max(Math.abs(cell.row - end.row), Math.abs(cell.col - end.col)) === 1) cells.push(cell);
    }
    return cells;
  }

  pending() { return this.card.targets.map((_, i) => i).filter((i) => !this.entry.found.includes(i)); }

  /** The targets that can be found now: in a maze, the ones leaving from the start or a word found; in a chain, the next one. */
  reachable() {
    if (this.isChain) return this.turn < 0 ? [] : [this.turn];
    if (!this.isMaze) return this.pending();
    return this.pending().filter((i) => this.card.targets[i].from < 0 || this.entry.found.includes(this.card.targets[i].from));
  }

  isFoundCell(cell) { return this.entry.found.some((i) => this.card.targets[i].cells.some((c) => sameCell(c, cell))); }

  /** Of some cells of a picture, the ones of the colour whose turn it is, not painted yet. */
  openCells(cells) {
    const { picture, prepainted } = this.card.paint, { color } = this.card.targets[this.turn];
    return cells.filter((cell) => picture.cells[cell.row * picture.width + cell.col] === color && !this.isFoundCell(cell) && !prepainted.some((c) => sameCell(c, cell)));
  }

  /** The most letters selected at once, one more dropping the first: as the longest word (or the board's side, where that would tell too much). */
  get mostSelected() {
    const longest = Math.max(...this.card.targets.map(({ cells }) => cells.length));
    return this.isDuel || this.isMemory || this.isChallenge ? Math.max(longest, this.card.grid.width) : longest;
  }

  /** The target the letters tapped are, in any order: { target, cells }, or null. */
  matchTapped() {
    const { tapped, turn } = this, { grid, targets, shapes, kind } = this.card;
    const all = (cells) => cells.every((cell) => tapped.some((c) => sameCell(c, cell)));
    if (this.isPaint) {
      const match = turn >= 0 && core.matchSelection(grid, this.openCells(tapped), [targets[turn].word], shapes);
      return match ? { target: turn, cells: match.cells } : null;
    }
    // A maze's longest word, if two are.
    const exact = this.reachable().filter((i) => all(targets[i].cells.slice(this.isChain ? 1 : 0)));
    if (exact.length) {
      const target = this.isMaze ? exact.reduce((best, i) => (targets[i].cells.length > targets[best].cells.length ? i : best)) : exact[0];
      return { target, cells: targets[target].cells };
    }
    if (kind === Kind.Count || this.isMaze || this.isChain || this.isMemory) return null;
    const pending = this.pending(), match = core.matchSelection(grid, tapped, pending.map((i) => targets[i].word), shapes);
    return match && { target: pending.find((i) => targets[i].word === match.word), cells: match.cells };
  }

  /** Whether the cells dragged over are a word to find (then it is found). */
  tryLine(cells) {
    // On a count card every place is a target of its own; elsewhere, the word may also be somewhere else by chance.
    const ends = [cells[0], cells[cells.length - 1]], { turn } = this;
    if (this.isPaint) {
      const match = turn >= 0 && this.openCells(cells).length === cells.length && core.validatePath(this.card.grid, cells, [this.card.targets[turn].word], this.card.shapes);
      if (match) this.found(turn, match.cells);
      return !!match;
    }
    const exact = this.reachable().find((i) => {
      let target = this.card.targets[i].cells;
      // A chain's word starts on a letter found already, which may be left out.
      if (this.isChain && cells.length === target.length - 1) target = target.slice(1);
      const [first, last] = [target[0], target[target.length - 1]];
      return target.length === cells.length && target.every((cell) => cells.some((c) => sameCell(c, cell)))
        && ((sameCell(first, ends[0]) && sameCell(last, ends[1])) || (sameCell(first, ends[1]) && sameCell(last, ends[0])));
    });
    if (exact !== undefined) {
      this.found(exact, this.card.targets[exact].cells);
      return true;
    }
    if (this.card.kind === Kind.Count || this.isMaze || this.isChain) return false;
    const pending = this.pending();
    const match = core.validatePath(this.card.grid, cells, pending.map((i) => this.card.targets[i].word), this.card.shapes);
    if (match) this.found(pending.find((i) => this.card.targets[i].word === match.word), match.cells);
    return match !== null;
  }

  tap(cell) {
    if (this.phase !== "playing" || this.peeking || (this.isMemory && this.isFoundCell(cell))) return;
    const at = this.tapped.findIndex((c) => sameCell(c, cell));
    if (at >= 0) this.tapped.splice(at, 1);
    else this.tapped.push(cell);
    this.view.animator.setSelected(cell, at < 0);
    this.view.dirty = true;
    play("tick", at < 0 ? -0.4 + 0.06 * this.tapped.length : -0.7);
    if (at >= 0) return;
    if (this.tapped.length > this.mostSelected) this.view.animator.setSelected(this.tapped.shift(), false);
    const match = this.matchTapped();
    if (match) this.found(match.target, match.cells);
    else if (this.isMemory && this.tapped.length === this.card.targets[0].cells.length) this.miss();
  }

  /** As many letters face down turned over as a word has, and they are none: they show for a moment, and a try less. */
  miss() {
    this.entry.misses = (this.entry.misses ?? 0) + 1;
    this.peeking = this.tapped.slice();
    this.peekLeft = PEEK_SECONDS;
    if (this.triesLeft <= FEW_TRIES) play("tick", 0.3);
    this.render();
    save();
  }

  clearSelection() {
    for (const cell of this.tapped) this.view.animator.setSelected(cell, false);
    this.tapped = [];
    this.dragged = [];
    this.showSelection();
  }

  found(i, cells) {
    this.clearSelection();
    progress.markFound(i);
    this.places.set(i, cells);
    if (this.isComplete) this.solvedAt = this.now;
    this.show(i, cells);
    this.fly(i, cells);
    markSeen("found");
    vibrate(20);
    if (this.isComplete) this.finish(Outcome.Solved);
    else {
      play("found");
      this.render();
      save();
    }
  }

  /** A target found, in its colour; a maze's, but the letter it leaves from if another word has it, and with its dead ends in grey. */
  show(i, cells, instant = false) {
    const { animator } = this.view, { targets } = this.card, { found } = this.entry;
    if (!this.isMaze) return animator.found(cells, this.colorOf(i), instant);
    const shared = found.some((other) => other !== i && targets[other].cells.some((cell) => sameCell(cell, cells[0])));
    animator.found(shared ? cells.slice(1) : cells, this.colorOf(i), instant);
    if (this.isDeadEnd(i)) animator.found([cells[cells.length - 1]], MISSING_COLOR, instant);
    if (!this.isComplete) return;
    // The end reached: the wrong turns turn grey, but where they cross the path.
    const path = this.card.maze.path.flatMap((word) => targets[word].cells);
    for (const other of found) {
      const wrong = targets[other].onPath ? [] : targets[other].cells.filter((cell) => !path.some((c) => sameCell(c, cell)));
      if (wrong.length) animator.found(wrong, MISSING_COLOR, instant);
    }
  }

  /** Whether nothing goes on from the last letter of a maze's word, and it is not the end. */
  isDeadEnd(i) {
    const { words, end } = this.card.maze, last = words[i].cells[words[i].cells.length - 1];
    return !sameCell(last, end) && !words.some(({ from, cells }) => from === i && sameCell(cells[0], last));
  }

  /** The word found comes off the board letter by letter and lands in a row under it; then it goes, and the count comes back. */
  fly(i, cells) {
    this.under.querySelectorAll(".tile").forEach((tile) => tile.remove());
    clearTimeout(this.landing);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !cells.length) return;
    const home = this.under.getBoundingClientRect(), board = this.canvas.getBoundingClientRect(), from = this.colorOf(i), to = this.finalColor(i);
    const unit = parseFloat(getComputedStyle(this.count).lineHeight) / 40, side = Math.min(TILE.side * unit, home.width / cells.length - TILE.gap * unit), step = side + TILE.gap * unit;
    const stagger = Math.min(TILE.stagger, TILE.all / Math.max(1, cells.length - 1)), landed = stagger * (cells.length - 1) + TILE.lift + TILE.fly + TILE.bounce, all = landed + TILE.hold + TILE.fade;
    const { zoom } = this.view, big = (0.86 * zoom) / side;
    cells.forEach((cell, at) => {
      const start = this.view.toScreen(cell.col + 0.5, cell.row + 0.5), letter = this.card.grid.at(cell.row, cell.col);
      const x0 = board.left - home.left + start.x - side / 2, y0 = board.top - home.top + start.y - side / 2;
      const x1 = home.width / 2 + (at - (cells.length - 1) / 2) * step - side / 2, y1 = home.height - side;
      const tile = el("span.tile", { style: { width: `${side}px`, height: `${side}px`, "font-size": `${side * 0.7}px` } }, ...(core.isEmoji(letter) ? emojiSpans(letter) : [letter]));
      if (this.card.kind === Kind.Symbols) tile.style.fontFamily = '"Noto Sans Symbols 2"';
      const place = (x, y, scale) => `translate(${x}px, ${y}px) scale(${scale})`, on = { background: css(from), color: css(letterOn(from)) }, off = { background: css(to), color: css(letterOn(to)) };
      const begin = at * stagger, when = (ms) => (begin + ms) / all;
      this.under.append(tile);
      tile.animate([
        { offset: 0, transform: place(x0, y0, big), opacity: 0, ...on },
        { offset: when(0), transform: place(x0, y0, big), opacity: begin ? 0 : 1, ...on },
        { offset: when(1), transform: place(x0, y0, big), opacity: 1, ...on },
        { offset: when(TILE.lift), transform: place(x0, y0, big * 1.15), opacity: 1, easing: "ease-in-out", ...on },
        { offset: when(TILE.lift + TILE.fly), transform: place(x1, y1, 1), opacity: 1, ...off },
        { offset: when(TILE.lift + TILE.fly + TILE.bounce / 2), transform: place(x1, y1 - 6 * unit, 1), opacity: 1, ...off },
        { offset: when(TILE.lift + TILE.fly + TILE.bounce), transform: place(x1, y1, 1), opacity: 1, ...off },
        { offset: 1 - TILE.fade / all, transform: place(x1, y1, 1), opacity: 1, ...off },
        { offset: 1, transform: place(x1, y1, 1), opacity: 0, ...off },
      ], { duration: all, fill: "both" });
    });
    this.under.classList.add("flying");
    this.landing = setTimeout(() => {
      this.under.classList.remove("flying");
      this.under.querySelectorAll(".tile").forEach((tile) => tile.remove());
    }, all);
  }

  buyHelp() {
    const target = feed.helpTarget(this.card, this.entry);
    if (this.phase !== "playing" || target === null || !progress.buyHelp(target)) return;
    play("hint");
    renderBars();
    // On a count card the help is one found.
    if (this.card.kind === Kind.Count) this.found(target, this.card.targets[target].cells);
    else this.render();
    save();
  }

  // -- The end --

  finish(outcome) {
    this.phase = "over";
    this.view.highlight = null;
    this.clearSelection();
    const reward = progress.finish(this.card, outcome, this.seconds);
    this.showMissing();
    this.render();
    renderBars();
    save();
    const solved = outcome === Outcome.Solved;
    if (reward.world) {
      confetti(marks.CHALLENGE_COLORS);
      play("complete", 0.3);
      vibrate([40, 60, 40]);
      return prepare();
    }
    if (reward.xp > 0) pop(el(`div.xp-pop${solved ? "" : ".lost"}`, {}, `+${tr(texts.xp, reward.xp)}`), 1500);
    if (reward.levels > 0) {
      play("complete");
      vibrate([40, 60, 40]);
      setTimeout(() => {
        pop(el("div.level-up", {}, tr(texts.level, progress.level), el("span", {}, `+${reward.coins} `, el("span.coin"))), 2200);
        confetti();
      }, 700);
    } else play(solved ? "complete" : "hint", solved ? 0.15 : -0.3);
    if (reward.recordBeaten > 0) toast(tr(texts.record, progress.streak));
    prepare();
  }

  // -- Each frame --

  update(seconds) {
    if (this.phase === "intro") {
      this.clock -= seconds;
      if (this.clock <= INTRO_SHRINK) this.cover?.classList.add("leaving");
      if (this.clock <= 0) {
        this.hideCover();
        this.phase = "playing";
        this.render();
      }
    } else if (this.phase === "countdown") {
      this.clock -= seconds;
      const number = Math.ceil(this.clock);
      if (number <= 0) {
        this.hideCover();
        if (this.isDuel) this.kitten = feed.duelKitten(this.card);
        this.phase = "playing";
        this.render();
      } else if (number !== this.shownNumber) {
        this.shownNumber = number;
        this.number.textContent = number;
        this.number.classList.remove("pop");
        void this.number.offsetWidth;
        this.number.classList.add("pop");
        play("tick", -0.5);
      }
    } else if (this.phase === "playing") {
      this.seconds += seconds;
      if (this.peeking && (this.peekLeft -= seconds) <= 0) {
        this.peeking = null;
        this.clearSelection();
      }
      if (this.isMemory && this.triesLeft === 0 && !this.peeking) return this.finish(Outcome.OutOfTries);
      if (this.isTimed) {
        if (this.seconds >= this.card.timeLimit) return this.finish(Outcome.TimedOut);
        this.renderCount();
      }
      if (this.kitten) {
        const wasSelecting = this.kitten.isSelecting;
        this.kitten.advance(seconds);
        if (this.kitten.found) this.finish(Outcome.Lost);
        else {
          this.showSelection();
          if (this.kitten.isSelecting !== wasSelecting) this.render();
        }
      }
      this.pulse();
    }
  }

  /** The first letter of the last word helped with beats until it is found. */
  pulse() {
    const helped = this.isTangle ? undefined : [...this.entry.helped].reverse().find((i) => !this.entry.found.includes(i));
    if (helped === undefined) {
      if (this.view.highlight) this.view.dirty = true;
      this.view.highlight = null;
      return;
    }
    const beat = 0.5 + 0.5 * Math.sin(this.seconds * 6);
    // Where words may leave from the same letter, the way it goes too.
    this.view.highlight = { cells: this.card.targets[helped].cells.slice(0, this.isMaze || this.isChain ? 2 : 1), color: `rgba(245,176,30,${HELP_FADE + 0.3 * beat})`, width: 0.85 + 0.35 * beat };
  }

  draw(seconds) {
    this.now += seconds;
    // What beats on the board, or is still coming in.
    if (((this.isMaze || this.isChain) && !this.entry.outcome) || this.now - this.solvedAt < 4) this.view.dirty = true;
    this.view.update(seconds);
    this.view.draw();
  }

  /** How much a letter shows: not the ones face down, nor the ones painted. */
  letterShown(cell) {
    if (this.isMemory) return this.isCovered(cell) ? 0 : 1;
    return this.view.animator.look(cell).found ? 0 : 1;
  }

  isCovered(cell) { return !this.entry.outcome && !this.isFoundCell(cell) && !this.peeking?.some((c) => sameCell(c, cell)); }

  /** A maze's round cells, with their colours. */
  get circles() { return marks.mazeCircles(this.card.maze, this.entry.found); }

  drawUnderMarks(ctx, origin, z) {
    if (!this.isMemory) return;
    const { width, height } = this.card.grid;
    marks.drawCovered(ctx, Array.from({ length: width * height }, (_, i) => ({ row: Math.floor(i / width), col: i % width })).filter((cell) => this.isCovered(cell)), origin, z);
  }

  drawUnder(ctx, origin, z) {
    if (this.isDuel) this.drawKitten(ctx, origin, z, false);
    if (!this.isMaze) return;
    const { maze } = this.card, selected = [...this.tapped, ...this.dragged];
    marks.drawMazeCircles(ctx, this.circles, (cell) => selected.some((c) => sameCell(c, cell)), origin, z);
    if (this.isComplete) marks.drawMazePath(ctx, maze, Math.min(200, Math.floor((this.now - this.solvedAt) / PATH_LIGHT_STEP) + 1), origin, z);
  }

  drawOver(ctx, origin, z) {
    if (this.isDuel) this.drawKitten(ctx, origin, z, true);
    if (this.isMaze) marks.drawMazeMarks(ctx, this.card.maze, this.entry.found, (i) => this.isDeadEnd(i), origin, z, this.now);
    if (this.isChain && this.turn >= 0) marks.chainStart(ctx, this.card.targets[this.turn].cells[0], origin, z, this.now);
    if (this.isTangle) marks.drawShares(ctx, this.shares, this.entry.found, origin, z);
    if (this.isMemory && !this.peeking) marks.drawCountdown(ctx, this.tapped, this.card.targets[0].cells.length, SELECTION, origin, z);
    if (this.isPaint && this.isComplete) {
      const alpha = Math.min(1, Math.max(0, (this.now - this.solvedAt - PAINT_SETTLE) / PICTURE_FADE));
      if (alpha > 0) marks.drawPicture(ctx, this.card.paint.picture, alpha, origin, z);
    }
  }

  /** The kitten on the board: a band under the letters that fit, its trail and its paw over them. */
  drawKitten(ctx, origin, z, over) {
    const search = this.kitten;
    if (this.phase !== "playing" || !search?.look) return;
    const center = (cell) => ({ x: origin.x + (cell.col + 0.5) * z, y: origin.y + (cell.row + 0.5) * z });
    const tint = (alpha) => `rgba(${KITTEN_COLOR.join(",")},${alpha})`;
    if (!over) {
      const matched = search.matched;
      if (matched.length === 0) return;
      const first = center(matched[0]), last = center(matched[matched.length - 1]);
      ctx.strokeStyle = tint(0.45);
      ctx.lineWidth = 0.72 * z;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      ctx.lineTo(last.x + 0.001, last.y);
      ctx.stroke();
      return;
    }
    const disc = (p, radius, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    const { trail, selected } = search;
    trail.forEach((cell, i) => disc(center(cell), z * 0.12, tint(0.5 * ((i + 1) / (trail.length + 1)))));
    const to = center(search.look.cell);
    const previous = search.isSelecting ? selected[selected.length - 1] : trail[trail.length - 1];
    const from = previous ? center(previous) : to;
    const eased = 1 - (1 - Math.min(1, search.lookProgress * 3)) ** 2;
    const at = { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased };
    disc(at, z * 0.5, tint(0.25));
    ctx.save();
    ctx.translate(at.x + z * 0.18, at.y + z * 0.3);
    ctx.rotate(-0.35);
    ctx.scale(z * 0.62, z * 0.62);
    ctx.fillStyle = tint(0.9);
    ctx.beginPath();
    ctx.ellipse(0, 0.17, 0.27, 0.22, 0, 0, Math.PI * 2);
    for (const [x, y, r] of [[-0.33, -0.1, 0.11], [-0.13, -0.3, 0.115], [0.13, -0.3, 0.115], [0.33, -0.1, 0.11]]) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }
}

/** A page whose board is still being made (see makeAhead): it turns into the card's page once it is. */
class WaitingPage {
  constructor(entry) {
    this.entry = entry;
    this.card = { spec: entry.spec, shapes: 0 };
    this.seconds = entry.seconds;
    this.phase = "waiting";
    this.root = el("section.page.making", {}, el("div.spinner"));
    makeAhead(entry.spec).then(() => { if (page === this && !moving) this.turn(); });
  }

  get isReady() { return feed.isCardMade(this.entry.spec, language); }
  enter() { if (this.isReady) this.turn(); }

  turn() {
    this.root.remove();
    page = new Page(this.entry);
    place(page, 0);
    arrive();
  }

  layout() {}
  render() {}
  leave() {}
  update() {}
  draw() {}
}

/** The page of a card; one that takes a moment to make, waiting while it is not made. */
const pageOf = (entry) => (feed.SLOW_KINDS.includes(entry.spec.kind) && !feed.isCardMade(entry.spec, language) ? new WaitingPage(entry) : new Page(entry));

// The worker that makes the boards that take a moment, and the ones asked for: by its spec and language, who waits for it.
let maker = null;
const making = new Map();

/** Makes a card's board out of the way (or here, where there are no module workers); it is kept for makeCard (feed.js). */
function makeAhead(spec) {
  const asked = { language, spec }, key = JSON.stringify(asked), { bank } = content;
  if (making.has(key)) return making.get(key).promise;
  const job = { asked, here: () => { feed.makeCard(spec, { ...content, bank, groups: groups[asked.language] }); job.done(); } };
  job.promise = new Promise((resolve) => { job.done = () => { making.delete(key); resolve(); }; });
  making.set(key, job);
  try {
    if (!maker) {
      maker = new Worker(new URL("maker.js", import.meta.url), { type: "module" });
      maker.onmessage = ({ data }) => {
        const waiting = making.get(JSON.stringify({ language: data.language, spec: data.spec }));
        if (!data.card) return waiting?.here();
        feed.keepCard(data.spec, data.language, data.card);
        waiting?.done();
      };
      // None here: every board on the page itself.
      maker.onerror = () => {
        maker = { postMessage: (data) => setTimeout(() => making.get(JSON.stringify(data))?.here(), 50) };
        for (const waiting of making.values()) maker.postMessage(waiting.asked);
      };
    }
    maker.postMessage(asked);
  } catch (e) {
    setTimeout(job.here, 50);
  }
  return job.promise;
}

// ---- The bars, and what pops up ----

const FLAME = '<svg viewBox="0 0 22 26" aria-hidden="true"><path fill="#ff7a1a" d="M11 0c1 5 9 8 9 16a9 9 0 0 1-18 0c0-4 2-6 4-9 0 3 1 4 2 5 2-4 3-7 3-12z"/><path fill="#ffd23f" d="M11 12c1 3 4 4 4 8a4 4 0 0 1-8 0c0-3 3-4 4-8z"/></svg>';
const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="full" d="M4 9v6h4l5 4V5L8 9z"/>';

let shownLevel = 0;
function renderBars() {
  const { level, xp } = feed.levelOf(progress.xp), needed = feed.levelXp(level), bar = $("bottom");
  const label = bar.querySelector("b");
  label.textContent = tr(texts.level, level);
  if (shownLevel && level > shownLevel) {
    label.classList.remove("pop");
    void label.offsetWidth;
    label.classList.add("pop");
  }
  shownLevel = level;
  bar.querySelector(".xp").textContent = tr(texts.xp, `${xp}/${needed}`);
  bar.querySelector("i").style.width = `${(100 * xp) / needed}%`;
  const factor = feed.streakFactor(progress.streak);
  $("streak").innerHTML = `${FLAME}${progress.streak}${factor > 1 ? `<small>×${factor}</small>` : ""}`;
  $("streak").classList.toggle("off", progress.streak === 0);
  $("streak").classList.toggle("hot", factor > 1);
  $("streak").title = texts.streak;
  $("coins").replaceChildren(el("span.coin"), String(progress.coins));
  $("coins").title = texts.coins;
  $("sound").innerHTML = SPEAKER + (sound.enabled ? '<path d="M16 9q2 3 0 6M19 6q4 6 0 12"/></svg>' : '<path d="M17 9l5 6M22 9l-5 6"/></svg>');
  $("sound").setAttribute("aria-label", sound.enabled ? texts.soundOff : texts.soundOn);
}

/** The directions as tiles with an arrow, then the snakes. */
function directionTiles(shapes) {
  const tile = (inside) => {
    const span = el("span");
    span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${inside}</svg>`;
    return span;
  };
  const tiles = core.STEPS.filter(([shape]) => shapes & shape)
    .map(([, row, col]) => tile(`<path d="M3 12h17M13 5l7 7-7 7" transform="rotate(${(Math.atan2(row, col) * 180) / Math.PI} 12 12)"/>`));
  if (shapes & core.Shape.SnakeOrthogonal) tiles.push(tile('<path d="M3 19h6V6h7v8h5M18 11l3 3-3 3"/>'));
  if (shapes & core.Shape.Snake) tiles.push(tile('<path d="M3 17q4 5 6-3t6-5 6 5M21 9v5h-5"/>'));
  return tiles;
}

function pop(element, time) {
  stage.append(element);
  setTimeout(() => element.remove(), time);
}

const toast = (...children) => pop(el("div.toast", {}, ...children), 3000);

function confetti(colors = ["#f5c542", "#ffd966", "#fff176", "#b38bfa", "#fc5185"]) {
  const pieces = Array.from({ length: 60 }, (_, i) => el("i", { style: {
    left: `${Math.random() * 100}%`, background: colors[i % colors.length], "--drift": `${Math.random() * 120 - 60}px`, "--turn": `${Math.random() * 1000}deg`,
    "animation-duration": `${1.4 + Math.random() * 1.2}s`, "animation-delay": `${Math.random() * 0.4}s`,
  } }));
  pop(el("div.confetti", {}, ...pieces), 3200);
}

// ---- Moving through the feed ----

const newEntry = (spec) => ({ spec, language, found: [], shown: 0, helps: 0, helped: [], misses: 0, seconds: 0, outcome: null, xp: 0 });
const sameSpec = (a, b) => a.kind === b.kind && a.level === b.level && a.seed === b.seed && a.challenge === b.challenge;

/** The page after the one on screen: one gone back from, or a new card (made ahead, if it still is the one to come). */
function pageAfter() {
  if (progress.after) return pageOf(progress.after);
  const spec = progress.peekNew(content);
  if (!ahead || !sameSpec(ahead.card.spec, spec) || ahead.isReady) ahead = pageOf(newEntry(spec));
  return ahead;
}

let preparing = 0;
/** Makes the next card while this one is played, so that swiping does not wait for it. */
function prepare() {
  clearTimeout(preparing);
  preparing = setTimeout(() => { if (!moving && !progress.after) pageAfter(); }, 350);
}

/** Moves the feed: `way` 1 to the next card, -1 to the one before; the coming page may be on its way already. */
function go(way, coming = null) {
  if (moving || !page) return;
  if (way < 0 && !progress.before) return;
  moving = true;
  stage.querySelectorAll(".xp-pop").forEach((shown) => shown.remove());
  const leaving = page;
  leaving.leave();
  coming ??= way > 0 ? pageAfter() : pageOf(progress.before);
  if (!coming.root.isConnected) {
    place(coming, way);
    void coming.root.offsetHeight;
  }
  scenery.pass(way);
  const entry = way > 0 ? progress.forward(content) : progress.back();
  coming.entry = entry;
  ahead = null;
  markSeen("swiped");
  page = coming;
  side = null;
  slide(leaving, -way);
  slide(coming, 0);
  setTimeout(() => {
    leaving.root.remove();
    coming.root.classList.remove("moving");
    moving = false;
    arrive();
  }, MOVE_TIME);
  renderBars();
  save();
}

/** The page on screen is in its place: it starts, and tells the directions its level brings in. */
function arrive() {
  scenery.show(feed.worldOf(progress.worldsWon));
  page.render();
  page.enter();
  const { level } = page.card.spec, id = `shapes-${level}`;
  const added = feed.newShapes(level) & page.card.shapes;
  if (added && !page.entry.outcome && !seen(id)) {
    markSeen(id);
    const arrow = (row, col) => ["↖↑↗", "← →", "↙↓↘"][row + 1][col + 1];
    if (added & feed.SNAKES) toast(texts.snakes);
    else toast(texts.directions, " ", core.STEPS.filter(([shape]) => added & shape).map(([, row, col]) => arrow(row, col)).join(" "));
  }
  prepare();
}

function place(shown, at) {
  shown.root.style.transform = `translateY(${at * 100}%)`;
  if (!shown.root.isConnected) stage.prepend(shown.root);
  shown.layout();
}

function slide(shown, at) {
  shown.root.classList.add("moving");
  shown.root.style.transform = `translateY(${at * 100}%)`;
}

function bindSwipe() {
  let swipe = null, wheeled = 0;
  stage.addEventListener("pointerdown", (e) => {
    if (moving || swipe || e.button !== 0) return;
    // On a board being played a drag selects.
    if (page?.phase === "playing" && e.target === page.canvas && page.cellAt(e).inside) return;
    swipe = { id: e.pointerId, y: e.clientY, time: e.timeStamp, dy: 0, way: 0, coming: null };
  });
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerId !== swipe?.id) return;
    let dy = e.clientY - swipe.y;
    if (!swipe.way && Math.abs(dy) <= SWIPE_SLOP) return;
    if (!swipe.way) stage.setPointerCapture(e.pointerId);
    const way = dy < 0 ? 1 : -1;
    if (way !== swipe.way) {
      if (swipe.coming) swipe.coming.root.remove();
      swipe.way = way;
      swipe.coming = way > 0 ? pageAfter() : progress.before ? pageOf(progress.before) : null;
      side = swipe.coming;
      if (side) place(side, way);
    }
    if (!swipe.coming) dy *= 0.25;
    swipe.dy = dy;
    page.root.style.transform = `translateY(${dy}px)`;
    if (swipe.coming) swipe.coming.root.style.transform = `translateY(calc(${way * 100}% + ${dy}px))`;
  });
  const end = (e, released) => {
    if (e.pointerId !== swipe?.id) return;
    const { dy, way, coming, time } = swipe;
    swipe = null;
    if (!way) return;
    const fast = Math.abs(dy) / Math.max(1, e.timeStamp - time) > FLICK && Math.abs(dy) > 30;
    if (released && coming && (fast || Math.abs(dy) > stage.clientHeight * SWIPE_SHARE)) return go(way, coming);
    // Back to its place.
    moving = true;
    slide(page, 0);
    if (coming) slide(coming, way);
    setTimeout(() => {
      page.root.classList.remove("moving");
      coming?.root.classList.remove("moving");
      coming?.root.remove();
      side = null;
      moving = false;
    }, MOVE_TIME);
  };
  stage.addEventListener("pointerup", (e) => end(e, true));
  stage.addEventListener("pointercancel", (e) => end(e, false));
  // One notch or one swipe of a trackpad, one card.
  window.addEventListener("wheel", (e) => {
    const now = performance.now(), rested = now - wheeled > WHEEL_REST;
    if (Math.abs(e.deltaY) < 8 || moving || !rested) return;
    wheeled = now;
    go(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });
  window.addEventListener("keydown", (e) => {
    if (e.target.closest("select") || e.repeat) return;
    const way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    go(way);
  });
}

// ---- Start ----

async function useLanguage(code) {
  language = code;
  texts = TEXTS[code];
  document.documentElement.lang = code;
  document.title = texts.title;
  $("language").value = code;
  if (!banks[code]) {
    const [words, common] = await Promise.all([fetchJson(`words-${code}.json`), fetchJson(`groups-${code}.json`)]);
    banks[code] = core.makeWordBank(words, (name) => tr(texts.category, name));
    groups[code] = makeWordGroups(common, banks[code]);
  }
  content.bank = banks[code];
  content.groups = groups[code];
}

const fetchJson = async (name) => {
  const response = await fetch(CONTENT + name);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
};

/** Shows the card the feed is on, or its first one. */
function open() {
  progress.keepLanguage(language);
  if (!progress.current) progress.forward(content);
  stage.replaceChildren();
  ahead = null;
  page = pageOf(progress.current);
  place(page, 0);
  renderBars();
  arrive();
  save();
}

function pickLanguage() {
  const asked = new URLSearchParams(location.search).get("lang");
  const candidates = [asked, saved.language, ...(navigator.languages || []).map((code) => code.slice(0, 2).toLowerCase())];
  return candidates.find((code) => TEXTS[code]) ?? "en";
}

async function main() {
  saved = load();
  if (!Array.isArray(saved.seen)) saved.seen = [];
  sound.enabled = saved.sound !== false;
  progress = new feed.FeedProgress(saved.progress);
  scenery.load();
  progress.begin(() => 1 + Math.floor(Math.random() * 2147483645));
  const [emoji, countries, paint] = await Promise.all([fetchJson("emoji.json"), fetchJson("guess-countries.json"), fetchJson("paint.json")]);
  content = { emoji: core.makeEmojiCatalog(emoji), countries: makeGuessCatalog(countries), paintings: makePaintCatalog(paint) };
  await Promise.all([useLanguage(pickLanguage()), document.fonts.load('20px "Ubuntu Mono"').catch(() => {})]);
  open();
  bindSwipe();
  // Not in a portal's frame, where links out are not welcome.
  $("home").hidden = window.top !== window;
  $("sound").addEventListener("click", () => {
    sound.enabled = !sound.enabled;
    renderBars();
    save();
  });
  $("language").addEventListener("change", async (e) => {
    await useLanguage(e.target.value);
    e.target.blur();
    open();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
  window.addEventListener("pagehide", save);
  let last = 0;
  requestAnimationFrame(function tick(now) {
    requestAnimationFrame(tick);
    const seconds = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (!moving) page.update(seconds);
    scenery.update(seconds);
    page.draw(seconds);
    if (side && side !== page) side.draw(seconds);
  });
}

main();
