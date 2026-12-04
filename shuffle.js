// «Another puzzle» on the topic and seasonal pages: a new board in the browser, with the web game's generator, beside
// the page's own (the one search engines read, which stays as tools/build-pages.py wrote it).
// A topic's board takes other words of its category (the game picks them by the seed, as a shared link does); a seasonal
// one picks `count` of its longer list of own words, so its «play» link carries them (w=…).
// The new board's seed goes in the page's link (?seed=…), which gives the same board again.
import * as core from "/play/js/core.js";
import * as own from "/play/js/own-words.js";
import { boardMarkup } from "/wsboard.js";

const box = document.getElementById("shuffle");
const config = JSON.parse(box.getAttribute("data-config"));
let bank = null;

const newSeed = () => 100000 + Math.floor(Math.random() * 900000);

async function topicBoard(seed) {
  bank ??= core.makeWordBank(await (await fetch(`/play/content/words-${config.lang}.json`)).json(), (name) => name);
  const custom = { ...core.defaultCustom(), size: 0, amount: 1, horizontal: true, vertical: true, diagonal: true,
                   categories: [config.category] };
  return {
    puzzle: core.generate(core.customSpec(custom, bank, seed, null), bank, seed),
    play: `/play/?seed=${seed}&lang=${config.lang}&${config.options}&cats=${config.category}`,
  };
}

/** `count` words of the list, picked by the seed. */
function pick(words, count, seed) {
  const random = new core.DotNetRandom(seed);
  const list = [...words];
  for (let i = list.length - 1; i > 0; i--) {
    const j = random.next(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, count);
}

function ownBoard(seed) {
  const words = own.parseOwnWords(pick(config.words, config.count, seed).join(","), config.lang).words;
  const custom = { ...core.defaultCustom(), size: 0, amount: 1, horizontal: true, vertical: true, diagonal: true,
                   own: { words, title: config.title, lang: config.lang } };
  const ownBank = own.ownWordsBank(custom.own, config.lang, config.title);
  const params = new URLSearchParams({ seed: String(seed), size: "20", shapes: "hvd", w: words.join(","), title: config.title });
  return {
    puzzle: core.generate(own.ownSpec(custom, ownBank, seed), ownBank, seed),
    play: `/play/?${String(params).replace(/%2C/g, ",")}&lang=${config.lang}`,
  };
}

function addButton() {
  const button = document.createElement("button");
  button.className = "button secondary";
  button.type = "button";
  button.textContent = config.label;
  button.addEventListener("click", () => show(newSeed()).catch((error) => console.error(error)));
  box.querySelector(".ws-actions").appendChild(button);
}

async function show(seed) {
  const { puzzle, play } = config.words ? ownBoard(seed) : await topicBoard(seed);
  box.innerHTML = boardMarkup(puzzle, config.labels, play);
  addButton();
  history.replaceState(null, "", `${location.pathname}?seed=${seed}`);
}

const linked = Number(new URLSearchParams(location.search).get("seed"));
if (Number.isInteger(linked) && linked > 0 && linked < 2147483647) show(linked).catch((error) => console.error(error));
else addButton();
